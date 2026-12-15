#!/usr/bin/env bash
set -euo pipefail

# Despliegue remoto idempotente por digest inmutable + rollback automático.
# Uso esperado desde CI/CD o manual por SSH en el directorio de despliegue:
#   DEPLOY_ENV=staging APP_IMAGE=ghcr.io/andresfischer-edu/recommendar@sha256:... \
#   APP_VERSION=sha-abcdef1 bash scripts/deploy_remote.sh

DEPLOY_ENV="${DEPLOY_ENV:?Definí DEPLOY_ENV (staging | production)}"
APP_IMAGE="${APP_IMAGE:?Definí APP_IMAGE (referencia inmutable con @sha256:...)}"
APP_VERSION="${APP_VERSION:-unknown}"
DEPLOY_DIR="${DEPLOY_DIR:-$(pwd)}"
HEALTH_TIMEOUT_SECONDS="${HEALTH_TIMEOUT_SECONDS:-90}"

cd "$DEPLOY_DIR"

case "$DEPLOY_ENV" in
  staging)
    COMPOSE_OVERRIDE="docker-compose.staging.yml"
    ;;
  production)
    COMPOSE_OVERRIDE="docker-compose.prod.yml"
    if [ -z "${APP_DOMAIN:-}" ]; then
      echo "ERROR: APP_DOMAIN es obligatorio para DEPLOY_ENV=production." >&2
      exit 1
    fi
    ;;
  *)
    echo "ERROR: DEPLOY_ENV inválido '$DEPLOY_ENV' (esperado: staging | production)." >&2
    exit 1
    ;;
esac

if [ ! -f docker-compose.yml ] || [ ! -f "$COMPOSE_OVERRIDE" ]; then
  echo "ERROR: faltan docker-compose.yml o $COMPOSE_OVERRIDE en $DEPLOY_DIR." >&2
  exit 1
fi

COMPOSE_ARGS=(-f docker-compose.yml -f "$COMPOSE_OVERRIDE")
if [ -n "${COMPOSE_PROFILES:-}" ]; then
  export COMPOSE_PROFILES
fi

export APP_IMAGE
export APP_VERSION

PREV_IMAGE="$(docker inspect --format='{{.Config.Image}}' recommend-app-1 2>/dev/null || true)"
echo "Deploy $DEPLOY_ENV -> image=$APP_IMAGE version=$APP_VERSION (prev=${PREV_IMAGE:-none})"

rollback() {
  if [ -n "$PREV_IMAGE" ] && [ "$PREV_IMAGE" != "$APP_IMAGE" ]; then
    echo "FALLÓ el deploy; ejecutando rollback automático a $PREV_IMAGE..." >&2
    APP_IMAGE="$PREV_IMAGE" docker compose "${COMPOSE_ARGS[@]}" up -d --remove-orphans || true
  fi
}

echo "Descargando imagen $APP_IMAGE..."
docker compose "${COMPOSE_ARGS[@]}" pull app

echo "Levantando contenedores..."
if ! docker compose "${COMPOSE_ARGS[@]}" up -d --remove-orphans; then
  rollback
  exit 1
fi

echo "Esperando estado healthy en recommend-app-1 (máx ${HEALTH_TIMEOUT_SECONDS}s)..."
MAX_ATTEMPTS=$((HEALTH_TIMEOUT_SECONDS / 2))
if [ "$MAX_ATTEMPTS" -lt 1 ]; then
  MAX_ATTEMPTS=1
fi

HEALTH_STATUS="unknown"
for _ in $(seq 1 "$MAX_ATTEMPTS"); do
  HEALTH_STATUS="$(docker inspect --format='{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' recommend-app-1 2>/dev/null || echo "missing")"
  if [ "$HEALTH_STATUS" = "healthy" ]; then
    break
  fi
  sleep 2
done

if [ "$HEALTH_STATUS" != "healthy" ]; then
  echo "ERROR: recommend-app-1 quedó en estado '$HEALTH_STATUS'." >&2
  docker compose "${COMPOSE_ARGS[@]}" logs --tail=40 app >&2 || true
  rollback
  exit 1
fi

echo "Verificando /api/health y versión dentro del contenedor..."
if ! docker exec -e EXPECTED_VERSION="$APP_VERSION" recommend-app-1 node -e "
  fetch('http://127.0.0.1:3000/api/health')
    .then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))
    .then(body => {
      if (body.status !== 'ok') throw new Error('status=' + body.status);
      if (process.env.EXPECTED_VERSION && process.env.EXPECTED_VERSION !== 'unknown' && body.version !== process.env.EXPECTED_VERSION) {
        throw new Error('version mismatch: got ' + body.version + ' expected ' + process.env.EXPECTED_VERSION);
      }
      console.log('Healthcheck OK:', JSON.stringify(body));
    })
    .catch(err => { console.error(err); process.exit(1); });
"; then
  rollback
  exit 1
fi

echo "Deploy $DEPLOY_ENV completado con éxito."
