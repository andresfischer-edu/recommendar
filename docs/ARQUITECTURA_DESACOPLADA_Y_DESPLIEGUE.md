# Arquitectura desacoplada, caché en el borde y despliegue gratuito (Recommend.ar)

> **ESTADO: Propuesta de diseño — NO implementado.** Este documento describe el **plan final** para
> desacoplar los servicios, cachear tráfico antes de llegar al servidor y repartir cómputo entre
> capas gratuitas. No hay cambios de código asociados todavía. El **estado real** de lo implementado
> está en [`API_REFERENCIA.md`](API_REFERENCIA.md), [`PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md`](PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md)
> y [`EMAIL_Y_NOTIFICACIONES.md`](EMAIL_Y_NOTIFICACIONES.md).
>
> **Excepción (implementado):** la **Fase 0** — contenedores, entornos dev/prod y promoción del
> mismo artefacto — ya está en el repo; ver **§12**.

---

## 1. Objetivo

Definir una arquitectura donde:

1. **Nada de tráfico estático toque el servidor de origen** (se cachea en el borde).
2. El **cómputo se reparta solo donde aporta valor** entre capas gratuitas, sin fragmentar el estado.
3. Los **trabajos caros** (búsquedas externas facturables, imágenes, correo) se aíslen o se cacheen.
4. Todo siga siendo **desplegable en capas gratuitas** y reproducible desde el repositorio.

**Principio rector:** *un origen + caché en el borde + 1–2 servicios especializados.*
No repartir el sistema en cinco servicios haciendo cada uno un pedacito.

---

## 2. Punto de partida: arquitectura actual (verificada en el código)

### 2.1. Flujo real hoy

- **El cliente habla directo con Supabase** (`src/lib/supabase.ts`, `supabase-js` + anon key) para
  casi todos los datos de negocio. **Ese tráfico ya NO pasa por el servidor Express.**
- El **servidor Express** (`server.ts`) atiende solo:
  - `POST /api/auth/admin/login`, `POST /api/auth/admin/logout`, `GET /api/auth/admin/session`
  - `POST /api/auth/register`
  - `GET /api/auth/confirm-email`, `POST /api/auth/resend-confirmation`
  - `GET /api/mail/status`, `POST /api/mail/test`
  - `POST /api/admin/action`
  - `GET /api/health`
  - `POST /api/places/search`, `POST /api/places/details`
  - En producción sirve el SPA (`dist/`) y `index.html` para el resto de rutas.
- El **correo saliente ya está desacoplado** (Brevo/Mailjet/Resend vía `src/server/mailer.ts`), con
  failover propio. No requiere cambios para esta propuesta.

### 2.2. Hallazgos relevantes (evidencia)

| # | Hallazgo | Evidencia | Impacto |
| --- | --- | --- | --- |
| H1 | Estáticos sin cabeceras de caché ni compresión | `server.ts:1132` usa `express.static(distPath)` sin `maxAge`/`immutable`; no hay middleware `compression` | Cada visita transfiere el SPA completo desde el origen y sin gzip/brotli |
| H2 | Resultados de Google Places sin caché | `server.ts:966` y `server.ts:1034` llaman a la API de Google en cada request | **Costo por request** en Google + CPU del origen |
| H3 | Avatares/fotos como base64 dentro de la fila | `src/lib/imageUtils.ts` (`compressAvatarImage`) → `avatar_url` en `DashboardView.tsx:676` | Infla la DB y **cada query de personas** (~30 KB/foto) |
| H4 | Rate limit en memoria del proceso | `server.ts:56` (`const rateLimitMap = new Map()`) | Se pierde al reiniciar y queda incoherente si se reparte cómputo |
| H5 | La DB de Supabase free es acotada | plan Free: ≈500 MB | Las fotos base64 (H3) compiten con datos reales |

---

## 3. Arquitectura objetivo (desacoplada)

```mermaid
flowchart TD
  U[Usuario / navegador] --> CF[Cloudflare<br/>DNS + CDN + WAF + SSL + brotli]

  CF -->|estáticos /assets, /img| PAGES[Cloudflare Pages<br/>SPA estática global]
  CF -->|/api/* GET públicos| WRK[Cloudflare Worker<br/>cache + rate limit + guard]
  CF -->|/api/* resto| ORIGIN[Oracle Always Free<br/>Express: SMTP, admin, Places]

  WRK --> REDIS[(Upstash Redis<br/>rate limit / caché compartida)]
  WRK -->|cache miss| ORIGIN

  ORIGIN --> SUPA[(Supabase<br/>DB / Auth / Storage)]
  PAGES --> R2[(Cloudflare R2 o Supabase Storage<br/>imágenes y documentos)]
  ORIGIN --> R2
  R2 -->|vía CDN| U
```

**Lectura del diagrama:**

- **Cloudflare** es la única puerta de entrada: cachea estáticos, absorbe DDoS, comprime y oculta la
  IP del origen.
- El **SPA** se sirve desde **Cloudflare Pages** (global, sin cold start). El origen deja de servir HTML/JS.
- Un **Worker** intercepta `/api/*`: aplica rate limit (en Upstash), cachea GET públicos y reenvía a Oracle.
- El **Express (Oracle)** conserva lo pesado/stateful: SMTP, admin, Places (si no se cachea antes).
- Los **objetos** (avatares, documentos) viven en **R2** o **Supabase Storage** y se sirven por CDN.
- **Supabase** sigue siendo DB/Auth/Storage y ya recibe el grueso del tráfico de datos.

---

## 4. Catálogo de servicios y responsabilidades

| Servicio | Rol en la arquitectura | Qué le delegamos | Límite free (≈, ver §11) |
| --- | --- | --- | --- |
| **Cloudflare (proxy/CDN)** | Borde de entrada | Caché de estáticos, TLS, brotli, DDoS, WAF básico, ocultar IP de origen | Ancho de banda CDN ilimitado |
| **Cloudflare Pages** | Hosting estático | Servir el SPA (`dist/`) | Ancho de banda ilimitado, sin cold start |
| **Cloudflare Workers** | Cómputo en el borde | `/api`: rate limit, guard, CORS, caché de respuestas | 100.000 req/día |
| **Cloudflare R2** | Almacenamiento de objetos | Avatares, documentos de verificación, adjuntos | 10 GB + **egress $0** |
| **Supabase Edge Functions** | Funciones cerca de la DB | `confirm-email`, `resend-confirmation`, webhooks | ≈500.000 invocaciones/mes |
| **Supabase Storage** | Almacenamiento de objetos (alt.) | Fotos de perfil (sacar el base64 de la DB) | ≈1 GB |
| **Upstash Redis** | Estado/caché compartida | Rate limit y caché entre servicios (reemplaza H4) | ≈500.000 comandos/mes |
| **GitHub Actions** | Automatización | Cron, respaldos, mantenimiento | Minutos gratis |
| **Oracle Always Free** | Origen de cómputo | Express: SMTP, admin, Places, lógica server | Ver §8 |
| **Mailer propio (Brevo/Mailjet/Resend)** | Correo saliente | Ya implementado con failover | Planes free de cada proveedor |

---

## 5. Detalle por componente

### 5.1. Cloudflare delante de Oracle (mayor beneficio, mínimo esfuerzo)

- Poner el dominio en Cloudflare con **proxy activado** (nube naranja).
- **Cache Rules**:
  - `Cache Everything` + TTL largo para `/assets/*`, `*.js`, `*.css`, `/img/*`, fuentes.
    Vite ya genera nombres con hash → seguros con `immutable`.
  - `Bypass cache` para `/api/*` (excepto los GET públicos que cachee el Worker).
  - `index.html` siempre revalidado (`no-cache`).
- **Firewall del origen**: permitir solo los rangos IP de Cloudflare (evita exponer la VM).
- Beneficio directo: reduce egress del origen, CPU y latencia; absorbe picos sin tocar Oracle.

### 5.2. Cloudflare Pages para el SPA

- Publicar `dist/` en Pages con dominio propio. El origen deja de servir el frontend.
- Alternativa intermedia (menos cambios): mantener el SPA en Express pero con H1 corregido.

### 5.3. Cloudflare Worker para `/api`

- Capa fina delante de Oracle: guard de auth, CORS, **rate limiting** (usando Upstash) y **caché de
  respuestas** para GET públicos (Cache API / KV).
- Permite servir respuestas cacheadas sin tocar Oracle y frenar abuso en el borde.

### 5.4. Almacenamiento de objetos (R2 o Supabase Storage)

- **Mover las fotos fuera de la DB** (resuelve H3): guardar solo la URL pública del objeto.
- R2 tiene **egress $0** y se integra nativamente con Cloudflare (cacheado por el mismo CDN).
- Supabase Storage es la opción si se prefiere no agregar proveedores.

### 5.5. Supabase Edge Functions

- Mover endpoints livianos y cercanos a la DB: `confirm-email`, `resend-confirmation`, webhooks.
- Al ya usar Supabase, no agrega un proveedor nuevo ni duplica credenciales de DB.

### 5.6. Upstash Redis

- **Almacén compartido de rate limit y caché** (resuelve H4). Sin él, repartir cómputo deja el
  rate limit incoherente entre Worker y Oracle.

### 5.7. GitHub Actions

- Cron para tareas programadas (limpiezas, respaldos, sincronización de Places) sin ocupar Oracle.

### 5.8. Oracle Always Free (origen)

- Conserva lo **stateful/pesado**: SMTP del mailer, panel admin, proxy de Places (si no se cachea antes).
- Se recomienda **Caddy** (TLS automático) + **PM2** o `systemd` para el proceso.

---

## 6. Cambios de código necesarios (checklist)

- [x] **C1 — Caché estáticos en Express** (`server.ts`) *(parcial: implementado `express.static(..., { maxAge: '1y', immutable: true })` para `/assets` + `index.html` con `Cache-Control: no-cache`; compresión gzip/Brotli delegable a Caddy/Cloudflare)*.
- [x] **C2 — Caché de Google Places**: implementado `PlacesTtlCache` en memoria en `src/server/placesProxy.ts` (TTL 15 min para `/api/places/search` y 60 min para `/api/places/details`). *(Opcional futuro: persistencia en tabla `google_place` o caché distribuida en Worker).*
- [x] **C3 — Fotos fuera de la DB**: implementado en Bloque 4 con buckets `avatars` y `verification-docs` en Supabase Storage + flujo en `DashboardView`/`ProfileIdentityTab`. *(Pendiente solo migración de registros heredados si existieran base64 previos).*
- [ ] **C4 — Rate limit compartido**: extraer el `Map` en memoria a Upstash/Redis o al Worker.
- [x] **C5 — `render`/guía de despliegue**: documentado en `DESPLIEGUE_DEV_CLOUDFLARE_TUNNEL.md` (Oracle + Docker + Cloudflare Tunnel) y `CI_CD_Y_SEGURIDAD.md` (CI/CD GHCR + Cloudflare Access + promoción por digest). *(Opcional futuro: mover SPA a Cloudflare Pages si se desacopla del origen).*
- [x] **C6 — Cabeceras de seguridad/estáticos** implementadas en `server.ts` (`X-Content-Type-Options`, `Referrer-Policy`, `X-XSS-Protection`, `Permissions-Policy`, `Strict-Transport-Security` en producción y cache control en origen).

---

## 7. Plan por fases (orden de mayor a menor impacto)

1. **Fase 1 — Cloudflare delante de Oracle** + reglas de caché (H1 mitigado sin tocar código).
2. **Fase 2 — SPA a Cloudflare Pages**; el origen queda solo para `/api/*`.
3. **Fase 3 — Fotos a Storage/R2** (C3): reduce DB y payloads.
4. **Fase 4 — Caché de Places** (C2): corta el gasto por request y CPU.
5. **Fase 5 — Edge Functions + Worker + Upstash** (C4): reparto de cómputo y estado coherente.
6. **Fase 6 — Optimizaciones de build/cliente**: code-splitting, imágenes WebP/AVIF, `font-display`.

---

## 8. Variantes de hosting (comparativa de planes gratuitos)

Resumen de la evaluación para elegir dónde corre el **origen** (estado: octubre 2026).

| Opción | Qué da gratis (permanente) | Dominio propio | Conclusión |
| --- | --- | --- | --- |
| **Oracle Cloud Always Free** | 2× AMD micro (1 GB) **+ ARM ≈2 OCPU / 12 GB**, 200 GB disco, **10 TB/mes** egress, 1 LB, 3.000 mails/mes | ✅ (Caddy) | **La más potente. Recomendada para el origen.** |
| **Google Cloud (e2-micro always free)** | 1 VM e2-micro + 30 GB, solo US | ✅ | Peor: **1 GB de egress/mes** → inservible para web real |
| **Google App Engine (free)** | 28 h/día F1 + 1 GB/día egress | ✅ | Viable sin ops; Node y cuotas más complejas |
| **Azure App Service F1** | 1 GB RAM, **60 min CPU/día**, permanente | ✅ (cert. gestionado requiere Basic) | Buen “sin ops”, recursos muy justos |
| **Cloudflare Workers/Pages** | 100.000 req/día (Workers); Pages ilimitado | ✅ + SSL gratis | Excelente para estáticos/edge; el Express actual no corre tal cual |
| **Hugging Face Spaces** | Solo **Static** gratis; **Docker/Gradio requieren PRO (US$9/mes)**; dominio propio y Dev Mode también PRO | ❌ en free | **Descartado** como opción gratuita para app Node |
| **AWS / Azure / Alibaba / Tencent** | Trial 12 meses o créditos | ✅ | **No permanentes**; no compiten con Always Free |

**Conclusión:** para cómputo permanente gratuito, **Oracle Always Free** sigue siendo el mejor.
Las alternativas “sin administración” (Azure F1, Cloudflare, Render) ceden recursos; las demás o son
temporales o dejaron de ser gratis para este caso de uso.

### 8.1. Notas de riesgo de Oracle

- Reclamo por inactividad si el p95 de CPU/red/memoria < 20 % durante 7 días.
- “Out of host capacity” frecuente para ARM A1.
- Puerto 25 saliente bloqueado (el correo ya usa APIs/SMTP por otros puertos, así que no afecta).
- Requiere verificación con tarjeta; región “home” fija.

---

## 9. Anti-patrones y advertencias

- **No fragmentar el estado**: sesiones, rate limit y colas necesitan un almacén compartido
  (Upstash/Redis) o el comportamiento será incoherente entre capas.
- **No repartir lógica de negocio entre proveedores** sin necesidad: duplica secretos, agrega
  CORS/cookies, cold starts, latencias y dificulta el debugging.
- **Preferir “un origen + borde + 1–2 servicios especializados”** sobre muchos servicios parciales.
- **No mover a edge lo que depende de estado de proceso** (circuit breaker en memoria del mailer,
  rate limit local) sin externalizarlo antes.
- **Cuidado con CORS y cookies** (`recommend_admin_session`, `HttpOnly`) al separar el SPA del API:
  conviene mantener **mismo dominio** y enrutar `/api` por el Worker/Proxy.

---

## 10. Decisiones pendientes / próximos pasos

1. Confirmar si se usa **Cloudflare Pages** (SPA) o se mantiene el frontend en Express con C1.
2. Elegir almacenamiento de objetos: **R2** (egress $0) vs **Supabase Storage** (menos proveedores).
3. Decidir dónde vive el rate limit: **Worker** vs **Upstash** directo desde Oracle.
4. Definir si Places se cachea en **tabla `google_place` (TTL)** o en **Worker/Cache API**.
5. Implementar la **Fase 1** (Cloudflare + reglas de caché) como primer entregable verificable.

### Pendientes relacionados (fuera de alcance de esta propuesta)

- Sanear `.env.example` (contiene secretos reales) antes de cualquier publicación.
- Aplicar la migración `0012_person_emails_confirmation.sql` para activar la validación propia.
- Verificar en navegador la persistencia de foto/teléfono del perfil.

---

## 11. Anexo: límites “free” verificados (octubre 2026) y fuentes

Límites consultados a la fecha de este documento; **verificar antes de depender de ellos** (los
planes gratuitos cambian con frecuencia).

| Proveedor | Límites clave |
| --- | --- |
| **Cloudflare Workers** | 100.000 req/día; 10 ms CPU; 128 MB; 50 subrequests; 64 env vars |
| **Cloudflare R2** | 10 GB-mes almacenamiento; 1M Class A + 10M Class B/mes; **egress $0** |
| **Cloudflare Pages** | Peticiones y ancho de banda ilimitados en free |
| **Supabase Free** | 500 MB DB; ≈1 GB Storage; peticiones API sin tope de facturación; ≈500k invocaciones de Edge Functions/mes |
| **Upstash Redis** | ≈500.000 comandos/mes |
| **Oracle Always Free** | 2× AMD micro + ARM ≈2 OCPU/12 GB; 200 GB disco; 10 TB/mes egress; 1 LB; 3.000 mails/mes |
| **Google Cloud Free** | 1 e2-micro (US) + 30 GB; 1 GB egress/mes; Cloud Run 2M req/mes |
| **Hugging Face Spaces** | Static free; Docker/Gradio y dominio propio = **PRO** |

Fuentes consultadas: documentación oficial de Cloudflare (Workers/Pages/R2), Supabase Pricing,
Google Cloud Free Program, Azure Free Services, Hugging Face Hub docs (Spaces, Custom Domain, Dev
Mode, ZeroGPU) y Oracle Cloud Free Tier.

---

## 12. Fase 0 implementada: contenedores, entornos y promoción

> Base del modelo **build once, promote the same artifact**: una imagen Docker única
> que corre igual en dev y prod; cambiar de entorno cambia solo la configuración.
> Único cambio de código: `/api/health` queda **exceptuado** del redirect HTTP→HTTPS
> (los probes de salud no deben redirigir).

### 12.1. Archivos agregados

| Archivo | Rol |
| --- | --- |
| `Dockerfile` | Multi-stage: `builder` (instala todo + compila), `runtime` (solo deps de producción + `dist/`, usuario `node` no-root, `HEALTHCHECK`), `migrate` (job de migraciones). |
| `.dockerignore` | Excluye `node_modules`, `dist`, `.env*` y docs del contexto de build. |
| `docker-compose.yml` | Base: servicio `app` con `healthcheck` contra `/api/health`. |
| `docker-compose.dev.yml` | Dev: build local + **Caddy**, publicado en `http://localhost:8080`, toma `.env`. |
| `docker-compose.prod.yml` | Prod: imagen promovida desde GHCR + **Caddy** (TLS) + `deploy/recommend.env`. |
| `deploy/Caddyfile` | Reverse proxy con TLS automático y health check del upstream. |
| `deploy/Caddyfile.dev` | Caddy para dev local (HTTP en `:8080`, inyecta `X-Forwarded-Proto`). |
| `deploy/recommend.env.example` | Plantilla de variables de producción (el real va en `.gitignore`). |

### 12.2. Uso

**Desarrollo (paridad de prod, build local):**

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
# → http://localhost:8080
```

**Producción (VM Oracle):**

```bash
cp deploy/recommend.env.example deploy/recommend.env && chmod 600 deploy/recommend.env
# editar deploy/recommend.env con los valores reales

APP_DOMAIN=app.tu-dominio.com \
APP_IMAGE=ghcr.io/andresfischer-edu/recommendar:<sha|vX.Y.Z> \
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

**Migraciones (job de un solo uso, contra el `DATABASE_URL` del entorno):**

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm migrate
```

### 12.3. Decisiones

- **Un solo contenedor** sirve API + SPA (`dist/server.cjs` sirve `dist/`), sin partir nada todavía.
- **`vite` queda en `dependencies`** a propósito: `server.cjs` lo importa; por eso `npm ci --omit=dev`
  no lo elimina.
- **La imagen no se construye en la VM**: el build ocurre en CI (o en local con `--build`); la VM
  solo ejecuta. Clave para las instancias chicas de Oracle.
- **Caddy** aporta TLS y health check del upstream (base para un blue/green futuro).
- **`/api/health` exceptuado del redirect a HTTPS** (`server.ts`): los health checks (Docker,
  Caddy) van por HTTP plano dentro de la red privada y no deben recibir un `302`.

### 12.4. Pendiente (Fase 1+)

- CI en GitHub Actions (lint + test + build) y publicación de la imagen a **GHCR**.
- CD: deploy automático a dev/staging y promoción a prod con aprobación (GitHub Environments).
- IaC (Terraform/Ansible) para provisionar las VMs.

