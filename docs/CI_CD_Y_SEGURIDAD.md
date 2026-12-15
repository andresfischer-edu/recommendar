# CI/CD, Promoción Inmutable y Protección de Entornos

Guía operativa completa del pipeline de integración continua, entrega por digest inmutable en GHCR (`andresfischer-edu/recommendar`) y aislamiento de `staging` (`dev.recommend.ar`) y `production`.

---

## 1. Arquitectura del ciclo CI/CD

```mermaid
flowchart LR
  PR["Pull Request -> main"] --> CI["Workflow CI (.github/workflows/ci.yml)"]
  CI --> Q["quality: lint, 6 suites, vitest, build, compose"]
  CI --> S["security: Gitleaks + npm audit"]
  CI --> D["docker-check: build runtime + Trivy"]
  MAIN["Push / Merge a main"] --> VER["deploy.yml: verify"]
  VER --> GHCR["Build ARM64 -> ghcr.io/andresfischer-edu/recommendar@sha256:..."]
  GHCR --> TRIVY["Trivy scan (CRITICAL blocking)"]
  TRIVY --> STG["Environment: staging (dev.recommend.ar, APP_NOINDEX=true)"]
  STG -->|"workflow_dispatch con image_digest + Required Reviewer"| PROD["Environment: production (APP_NOINDEX=false)"]
```

### Principios aplicados
- **Build Once, Deploy Anywhere:** la imagen Docker ARM64 (`target: runtime`) se compila **una sola vez** en GitHub Actions y se promociona por **digest inmutable** (`@sha256:...`). Ninguna VM de `staging` ni `production` compila código ni instala `devDependencies`.
- **Configuración pública en runtime:** `server.ts` + `src/server/runtimeConfig.ts` inyectan `window.__RECOMMEND_CONFIG__` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PASSWORD_PEPPER`, `VITE_DEMO_MODE`) al servir `index.html`, por lo que exactamente la misma imagen corre en `dev`, `staging` y `production`.
- **Supply Chain Hardening (OWASP CI/CD):** todas las Actions de terceros están fijadas por commit SHA de 40 caracteres, `permissions: contents: read` por defecto (escalando `packages: write` solo en el job `build-and-push`), `Dependabot` semanal en `.github/dependabot.yml` y contenedores runtime corriendo como `node` con `no-new-privileges:true`, `cap_drop: [ALL]` y `read_only: true`.
- **Zero-trust en `staging`:** `APP_NOINDEX=true` bloquea crawlers (`X-Robots-Tag: noindex, nofollow, noarchive` + `GET /robots.txt -> Disallow: /`), complementado con **Cloudflare Access** delante del dominio público.

---

## 2. Checklist paso a paso en GitHub Pro (`andresfischer-edu/recommendar`)

### 2.1. Seguridad del repositorio
En **Settings → General / Code security**:
1. Visibilidad: **Private**.
2. Activar **Secret scanning** y **Push protection** (bloquea futuros commits con tokens antes de entrar al remoto).
3. Activar **Dependabot alerts** y **Dependabot security updates** (ya complementado por `.github/dependabot.yml`).

### 2.2. Branch Protection / Ruleset sobre `main`
En **Settings → Branches** (o **Rules → Rulesets**):
- Target branch: `main`.
- Activar:
  - **Require a pull request before merging**.
  - **Require status checks to pass before merging**, seleccionando los 3 checks obligatorios de CI:
    - `quality` (`Lint, Tests, Build & Compose`)
    - `security` (`Secret & Dependency Scan`)
    - `docker-check` (`Container Build & Trivy Scan`)
  - **Block force pushes** y **Restrict deletions**.

### 2.3. Variable de repositorio (`Settings → Secrets and variables → Actions → Variables`)
| Variable | Valor recomendado | Uso |
| --- | --- | --- |
| `AUTO_DEPLOY_STAGING` | `true` (cuando ya cargaste los secrets de `staging`) | Despliega automático a `staging` tras cada push a `main`. Mientras esté sin definir o en `false`, `deploy.yml` igual construye y publica la imagen en GHCR sin fallar por SSH faltante. |

### 2.4. Environments (`Settings → Environments`)

Crear dos Environments: **`staging`** y **`production`**.
En **`production`**, habilitar **Required reviewers** con tu usuario antes de cualquier despliegue.

#### Secrets requeridos por Environment (`staging` y `production`)
| Secret | Obligatorio | Descripción |
| --- | --- | --- |
| `SSH_HOST` | Sí | Hostname o IP del servidor Oracle Linux. |
| `SSH_PORT` | No (default `22`) | Puerto SSH. |
| `SSH_USER` | Sí | Usuario dedicado de deploy en la VM (ej. `opc` o usuario `deploy` en grupo `docker`). |
| `SSH_PRIVATE_KEY` | Sí | Clave privada Ed25519 **dedicada exclusivamente a CI/CD** (ver §3). |
| `SSH_KNOWN_HOSTS` | Sí | Salida de `ssh-keyscan -H <SSH_HOST>` para validar identidad con `StrictHostKeyChecking=yes`. |
| `GHCR_READ_TOKEN` | Sí (si repo privado) | Fine-grained PAT o token clásico solo con permiso `read:packages` para que la VM haga `docker pull` de GHCR. |
| `DATABASE_URL` | Solo si corrés `run_migrations=true` | Cadena Postgres del **Session pooler** correspondiente al entorno (`staging` o `production`). |
| `CF_ACCESS_CLIENT_ID` | Solo si `staging`/health está detrás de Cloudflare Access | Client ID de Service Token para el smoke test post-deploy. |
| `CF_ACCESS_CLIENT_SECRET` | Solo si `staging`/health está detrás de Cloudflare Access | Client Secret de Service Token para el smoke test post-deploy. |

#### Variables por Environment (`staging` y `production`)
| Variable | Ejemplo `staging` | Ejemplo `production` |
| --- | --- | --- |
| `DEPLOY_DIR` | `/home/opc/apps/recommend.ar` | `/home/opc/apps/recommend-prod` |
| `GHCR_USERNAME` | `andresfischer-edu` | `andresfischer-edu` |
| `STAGING_PUBLIC_URL` | `https://dev.recommend.ar` | — |
| `STAGING_HEALTH_URL` | `https://dev.recommend.ar/api/health` | — |
| `PROD_PUBLIC_URL` | — | `https://recommend.ar` |
| `PROD_HEALTH_URL` | — | `https://recommend.ar/api/health` |
| `PROD_DOMAIN` | — | `recommend.ar` (requerido para `docker-compose.prod.yml`) |
| `PROD_COMPOSE_PROFILES` | — | Vacío (usa Caddy) o `tunnel` (si usa Cloudflare Tunnel) |

---

## 3. Preparación de llaves SSH y acceso GHCR en la VM

1. **Generar par Ed25519 exclusivo para GitHub Actions** (en tu máquina local, sin passphrase porque corre desatendido):
   ```bash
   ssh-keygen -t ed25519 -C "github-actions-deploy" -f /tmp/gha_deploy_key -N ""
   # Copiar /tmp/gha_deploy_key al secret SSH_PRIVATE_KEY y luego borrar el archivo temporal:
   shred -u /tmp/gha_deploy_key
   ```
2. **Autorizar la pública en la VM:** agregar el contenido de `/tmp/gha_deploy_key.pub` en `~/.ssh/authorized_keys` del servidor y borrar `/tmp/gha_deploy_key.pub`.
3. **Obtener `SSH_KNOWN_HOSTS` verificable:**
   ```bash
   ssh-keyscan -t ed25519 <IP_O_HOST_VM>
   ```
   Pegar esa línea en el secret `SSH_KNOWN_HOSTS`.
4. **Restringir puerto 22 en Oracle Security List** *(recomendado)*: aceptar SSH únicamente desde VPN/Cloudflare WARP o IPs necesarias (si usás runners estándar de GitHub, o emplear un self-hosted runner dentro de la red privada/Cloudflare Tunnel si querés cerrar el 22 por completo).

---

## 4. Protección de `dev.recommend.ar` con Cloudflare Access (Zero Trust)

Para que la versión `dev`/`staging` **no tenga acceso público abierto**:
1. En **Cloudflare Zero Trust → Access → Applications → Add an application → Self-hosted**:
   - Domain: `dev.recommend.ar`
   - Policy name: `Solo equipo Recommend.ar`
   - Action: **Allow**
   - Include: `Emails` → tu correo (y el de testers autorizados).
2. *(Opcional para que CI pueda verificar `/api/health` sin login interactivo)*:
   - Crear un **Service Token** en **Zero Trust → Access → Service Auth → Service Tokens**.
   - Agregar en la app de `dev.recommend.ar` una segunda política **Service Auth** para `/api/health` con ese Service Token, y cargar `CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET` en el Environment `staging`.
3. En la app: [docker-compose.staging.yml](file:///home/andres/Projects/recommendar/docker-compose.staging.yml) fuerza `APP_NOINDEX=true`, por lo que Express emite `X-Robots-Tag: noindex, nofollow, noarchive` y `/robots.txt` devuelve `Disallow: /`.

---

## 5. Promoción a Producción y Rollback

### Promover la imagen ya validada en `staging`
1. Abrir el último run exitoso de **`Build & Deploy`** y copiar el digest exacto desde el resumen (`sha256:<64-hex>`).
2. Ir a **Actions → Build & Deploy → Run workflow**:
   - `target`: `production`
   - `image_digest`: `sha256:<64-hex>`
   - `run_migrations`: `true` únicamente si hay migraciones nuevas en `supabase/migrations/`.
3. Aprobar el gate del Environment `production`. `deploy.yml` saltea el rebuild y despliega bit-a-bit la misma imagen evaluada en `staging`.

### Rollback
- **Automático durante el deploy:** [deploy_remote.sh](file:///home/andres/Projects/recommendar/scripts/deploy_remote.sh) guarda `PREV_IMAGE`; si el nuevo contenedor no alcanza estado `healthy` o falla `/api/health` (o no coincide `version`), revierte automáticamente al contenedor anterior y falla el job.
- **Manual posterior:** ejecutar **Run workflow** pasando el `image_digest` anterior conocido como sano, o en la VM:
  ```bash
  DEPLOY_ENV=production APP_IMAGE=ghcr.io/andresfischer-edu/recommendar@sha256:<digest-anterior> \
  APP_DOMAIN=recommend.ar bash scripts/deploy_remote.sh
  ```
