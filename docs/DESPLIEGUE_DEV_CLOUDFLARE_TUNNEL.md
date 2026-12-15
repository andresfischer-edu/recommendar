# Despliegue dev/staging con Cloudflare Tunnel

> **ESTADO: Operativo (dev/staging).** Documenta el despliegue real del entorno de pruebas
> detrás de Cloudflare Tunnel. No reemplaza la propuesta general de
> [`ARQUITECTURA_DESACOPLADA_Y_DESPLIEGUE.md`](ARQUITECTURA_DESACOPLADA_Y_DESPLIEGUE.md);
> la complementa con el procedimiento concreto usado.

## Resumen

| Ítem | Valor |
| --- | --- |
| Entorno | `dev/staging` |
| URL pública | `https://dev.recommend.ar` |
| Servidor | Oracle Cloud VM `<VM_IP>` (Oracle Linux 10.2, `aarch64`) |
| Usuario SSH | `opc` |
| Clave SSH | `<ruta-a-tu-clave-ssh.key>` (local, no versionada) |
| Origen de la app | copia del repo en `~/apps/recommend.ar` (build local, sin GHCR) |
| Proyecto Supabase | dev `tlqsuskyxwwgqfcoupio` (`https://tlqsuskyxwwgqfcoupio.supabase.co`) |
| Ingreso | Cloudflare Tunnel (sin puertos 80/443 públicos en el origen) |

## DNS / Cloudflare

- Registro: `dev.recommend.ar` → `CNAME <TUNNEL_UUID>.cfargotunnel.com` (Proxied).
- El registro `A dev -> <VM_IP>` se eliminó para evitar conflicto con el CNAME del túnel.
- El CNAME del túnel se puede crear desde el Public Hostname del túnel; si no aparece automático (por conflicto previo), se crea manualmente en DNS.

Configuración del Public Hostname (Zero Trust → Networks → Tunnels):

```text
Hostname: dev.recommend.ar
Service:  HTTP
URL:      http://app:3000
```

`http://app:3000` funciona porque `cloudflared` corre como contenedor en la misma red Docker que el servicio `app`. El servicio habla HTTP plano en el puerto 3000; TLS lo termina Cloudflare en el borde.

## Arquitectura en el servidor

```text
Internet
  -> Cloudflare (TLS, proxy, WAF/CDN)
    -> Cloudflare Tunnel (QUIC, conexión saliente desde el servidor)
      -> cloudflared (contenedor Docker, red recommend_web)
        -> app:3000 (Express, sirve API + SPA desde dist/)

Debug local (solo host):
  localhost:8080 -> caddy:8080 -> app:3000
```

No se requiere abrir 80/443 entrantes en Oracle/`firewalld` para el acceso público. El túnel usa conexión saliente.

## Archivos relevantes

| Archivo | Rol |
| --- | --- |
| `docker-compose.yml` | Base: servicio `app`, healthcheck `/api/health`, red `web`. |
| `docker-compose.dev.yml` | Override dev: build local, Caddy en `127.0.0.1:8080:8080`, y `cloudflared` opcional con profile `tunnel` (`CLOUDFLARED_IMAGE` configurable). |
| `deploy/Caddyfile.dev` | Caddy local sin ACME; inyecta `X-Forwarded-Proto: https`. |
| `deploy/recommend.env.example` | Plantilla de variables para el servidor. |
| `server.ts` | `TRUST_PROXY=true` (1 salto) o entero `1..5`, priorizando `CF-Connecting-IP` / `req.ip`. |
| `src/server/runtimeConfig.ts` | Inyección en runtime de `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_PASSWORD_PEPPER` y `VITE_DEMO_MODE` en `index.html` (una misma imagen Docker sirve en dev/staging/prod). |

## Variables de entorno (servidor)

El archivo real es `~/apps/recommend.ar/.env` en el servidor (`chmod 600`, no versionado). Valores necesarios:

```env
NODE_ENV=production
APP_PUBLIC_URL=https://dev.recommend.ar
VITE_SUPABASE_URL=https://tlqsuskyxwwgqfcoupio.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key-dev>
SUPABASE_SERVICE_ROLE_KEY=<service-role-dev>
TRUST_PROXY=true
CLOUDFLARED_TUNNEL_TOKEN=<token-del-tunnel>
# Opcionales:
# CLOUDFLARED_IMAGE=cloudflare/cloudflared:latest
# GEMINI_API_KEY=...
# Google_Maps_Platform_KEY=...
# ADMIN_PASSWORD=...
# ADMIN_SESSION_SECRET=...
# EMAIL_TOKEN_SECRET=...
```

Notas:
- No copiar secretos al repo ni pegarlos en issues/chats. Guardar el token en un secret store o archivo local fuera del repositorio y cargarlo al servidor por SSH.
- `TRUST_PROXY=true` (1 salto) o `2` (si pasa por Cloudflare + Caddy) es obligatorio para que Express confíe de forma acotada en `CF-Connecting-IP` / `X-Forwarded-*` sin abrir spoofing arbitrario.
- `server.ts` inyecta las variables públicas `VITE_*` en runtime vía `window.__RECOMMEND_CONFIG__` al servir `index.html`, por lo que no hace falta recompilar la imagen Docker para cada entorno ni pasarlas como `build.args`.
- No se cargó `DATABASE_URL` en este despliegue; el schema dev ya estaba aplicado. Para migraciones usar el job `migrate` o el SQL Editor de Supabase.

## Despliegue realizado

### 1. Preparación del servidor

```bash
ssh -i "<ruta-a-tu-clave-ssh.key>" opc@<VM_IP>

sudo dnf -y install dnf-plugins-core git
sudo dnf config-manager --add-repo https://download.docker.com/linux/rhel/docker-ce.repo
sudo dnf -y install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo usermod -aG docker opc
```

Resultado verificado: Docker `29.10.2`, Docker Compose `v5.8.1`, Git `2.52.1`.

### 2. Copia del código

Se copió el workspace al servidor como `~/apps/recommend.ar` (tar por SSH), excluyendo `node_modules`, `dist`, `.env`, `.git` y artefactos locales. Alternativa equivalente:

```bash
git clone <repo> ~/apps/recommend.ar
```

### 3. Archivo `.env`

Se creó `~/apps/recommend.ar/.env` con permisos `600`, con las variables de dev y `CLOUDFLARED_TUNNEL_TOKEN`.

### 4. Levantar stack + túnel

```bash
cd ~/apps/recommend.ar
sudo docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile tunnel up -d --build
```

Servicios esperados:

```text
recommend-app-1          healthy
recommend-caddy-1        up (8080 local)
recommend-cloudflared-1  up (profile tunnel)
```

## Verificación

Local en el servidor:

```bash
cd ~/apps/recommend.ar
sudo docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile tunnel ps
curl -sS -i http://localhost:8080/api/health | head -5
sudo docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile tunnel logs --tail=40 cloudflared
```

Público:

```bash
curl -I https://dev.recommend.ar/api/health
```

Resultado verificado (2026-12-15): `HTTP/2 200` y cuerpo `{"status":"ok",...}`.

## Operación

```bash
# estado
sudo docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile tunnel ps

# logs
sudo docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile tunnel logs -f app
sudo docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile tunnel logs -f cloudflared

# reconstruir tras cambios
sudo docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile tunnel up -d --build

# detener
sudo docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile tunnel down
```

## Seguridad y pendientes

- [ ] Confirmar que `https://dev.recommend.ar` esté en Supabase Auth → Redirect URLs (el usuario indicó que ya lo hizo; validar si falla OAuth).
- [ ] Confirmar que todas las credenciales y tokens del entorno hayan sido rotados antes de promover a producción.
- [x] Caddy bindeado a localhost (`127.0.0.1:8080:8080`) en `docker-compose.dev.yml`.
- [ ] No abrir 80/443 en la VM mientras el ingreso sea solo por túnel.
- [ ] Mantener Cloudflare SSL/TLS en **Full (strict)** cuando haya origen HTTPS; con túnel a HTTP interno, el TLS público lo termina Cloudflare.
- [ ] Los cambios locales que habilitan este despliegue (`server.ts`, `docker-compose.dev.yml`, esta doc) deben commitearse/pushearse según el flujo del repo.
- [ ] No se ejecutaron migraciones desde el servidor. El endpoint `/api/health` confirma que el proceso responde, no que el schema esté completo.

## Troubleshooting

- **`cloudflared` no conecta**: revisar `TUNNEL_TOKEN` y logs del contenedor. El token no se imprime.
- **DNS no resuelve**: verificar CNAME `dev -> <uuid>.cfargotunnel.com` (Proxied) y que no exista un `A` conflictivo.
- **530 en Cloudflare**: el hostname no está asociado al túnel o el DNS no apunta al túnel correcto.
- **Redirects/cookies raras**: confirmar `TRUST_PROXY=true` y `APP_PUBLIC_URL=https://dev.recommend.ar`.
- **OAuth falla**: agregar `https://dev.recommend.ar` en Supabase Auth Redirect URLs.
- **Build falla en ARM**: la VM es `aarch64`; las imágenes base usadas (`node:24-bookworm-slim`, `caddy:2-alpine`, `cloudflare/cloudflared:latest`) soportan multi-arch.
