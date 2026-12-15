# Recommend.ar

Plataforma de **reputación profesional verificada y portabilidad de prestigio**: profesionales independientes construyen un perfil digital respaldado por avales de clientes reales (10 dimensiones), verificaciones de identidad oficial (Nivel 1 y 2), integración con Google Places y un Trust Score transparente.

Frontend React + TypeScript (Vite), backend Express y persistencia/autenticación en **Supabase** (PostgreSQL + Auth + RLS).

---

## Tabla de contenidos

- [Requisitos](#requisitos)
- [Instalación](#instalación)
- [Variables de entorno](#variables-de-entorno)
- [Comandos](#comandos)
- [Base de datos (Supabase)](#base-de-datos-supabase)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Documentación](#documentación)
- [Testing](#testing)

---

## Requisitos

- **Node.js 18+** y **npm** (o **bun**, que ya está soportado por el lockfile).
- Un proyecto de **Supabase** (URL + anon key + service role + `DATABASE_URL`).
- (Opcional) Clave de **Google Maps Platform** (Places API New) para vincular establecimientos.
- (Opcional) `ADMIN_PASSWORD`/`ADMIN_SESSION_SECRET` (mín. 16 caracteres) para habilitar el panel de administración.

## Instalación

```bash
npm install
```

Luego copiá `.env.example` a `.env` y completá las variables (ver sección siguiente):

```bash
cp .env.example .env
```

## Variables de entorno

| Variable | Dónde se usa | Obligatoria | Notas |
| --- | --- | :---: | --- |
| `VITE_SUPABASE_URL` | Cliente (Vite) | Sí para auth/DB | URL del proyecto Supabase (Project Settings → API). |
| `VITE_SUPABASE_ANON_KEY` | Cliente (Vite) | Sí para auth/DB | Clave pública `anon`; respeta RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Solo servidor** / scripts | Sí para admin/register | **Nunca** exponer en el bundle; prohibido prefijo `VITE_`. |
| `DATABASE_URL` | Migraciones / scripts | Para `db:*` | Usar la cadena del **Session pooler** (IPv4); la conexión directa es IPv6. |
| `VITE_PASSWORD_PEPPER` | Build-time del frontend | Recomendada | Pepper para hashes de contraseña. Cambiarlo invalida los hashes demo (`demo2026`). |
| `ADMIN_PASSWORD` | **Solo servidor** | Recomendada | Clave del administrador (mín. 16 caracteres). Sin ella, el login admin queda deshabilitado. |
| `ADMIN_SESSION_SECRET` | **Solo servidor** | Opcional | Si se omite, se deriva de `ADMIN_PASSWORD`. |
| `Google_Maps_Platform_KEY` | **Solo servidor** | Para Google Places | También se aceptan `GOOGLE_PLACES_KEY`, `GOOGLE_MAPS_API_KEY`, etc. (ver `getGoogleMapsApiKey()` en `server.ts`). |
| `GEMINI_API_KEY` | IA (Gemini) | Para extracción OCR/IA | Inyectada por AI Studio en runtime. |
| `APP_URL` | Enlaces canónicos / OAuth | Opcional | URL pública donde está alojada la app. |
| `VITE_DEMO_MODE` | Frontend (Vite) | Opcional | default `false`. Cuando es `"true"` carga perfiles demo ficticios y botones de acceso rápido demo. Solo en desarrollo. |
| `MAIL_PROVIDERS` | **Solo servidor** | Opcional | Correo propio con failover: orden de proveedores (`brevo,gmail,sendgrid`). Sin esto, se usa el correo de Supabase. Ver `docs/EMAIL_Y_NOTIFICACIONES.md`. |
| `MAIL_FROM` / `MAIL_FROM_NAME` | **Solo servidor** | Opcional | Remitente de los correos (`"Nombre <mail@dominio>"`), dominio verificado. |
| `MAIL_<NOMBRE>_*` | **Solo servidor** | Opcional | Credenciales de cada proveedor (`TYPE=smtp\|brevo\|resend\|sendgrid\|console` + `HOST/PORT/USER/PASS` o `API_KEY`). |
| `EMAIL_TOKEN_SECRET` | **Solo servidor** | Opcional | Secreto (≥16) para firmar los enlaces de confirmación. Si falta, usa `ADMIN_SESSION_SECRET`/`ADMIN_PASSWORD`. |
| `APP_PUBLIC_URL` | **Solo servidor** | Opcional | Base de los enlaces de confirmación (en local, `http://localhost:3000`). |
| `TRUST_PROXY` | Servidor | Solo detrás de proxy | `true` hace que el rate limiter confíe en `X-Forwarded-For`. |

> **Seguridad:** ningún secreto (service role, `ADMIN_PASSWORD`, client secret de OAuth) debe vivir en variables `VITE_*` (van a parar al bundle del cliente). Solo el servidor los consume.

## Comandos

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor Express + Vite en modo middlelware, puerto `3000`. |
| `npm run build` | Compila frontend (`dist/`) y servidor (`dist/server.cjs`) con esbuild. |
| `npm start` | Sirve `dist/` + API desde `node dist/server.cjs` (producción). |
| `npm run lint` | `tsc --noEmit` (typecheck). **No usar `npx tsc`** (resuelve el paquete equivocado `tsc@2.0.4`). |
| `npm test` | Corre las 6 suites de tests (`extractors`, `security` y `bloque1_2` a `bloque5`). |
| `npm run db:migrate` | Aplica migraciones incrementales de `supabase/migrations/` (requiere `DATABASE_URL` real). |
| `npm run db:setup` | Aplica `supabase/complete_setup.sql` desde cero (`scripts/run_migrations.ts`). |
| `npm run db:generate` | Regenera `schema.sql`/`seed.sql`/`complete_setup.sql` desde el generador. |
| `npm run seed:top200:sql` / `seed:top200:rest` | Genera SQL idempotente o carga por REST el dataset curado de 200 profesionales (`docs/SEED_TOP_200.md`). |
| `npm run seed:catalogo:sql` / `seed:catalogo:rest` | Genera SQL idempotente o carga por REST el catálogo de profesiones y especialidades (`docs/CATALOGO_PROFESIONES.md`). |

## Base de datos (Supabase)

El esquema vive en `supabase/` y se genera desde `scripts/generate_supabase_sql.ts`. Toda modificación de schema se edita en el generador y se regenera con `npm run db:generate`.

> **Al agregar una columna al generador, agregala también a una migración incremental.** El
> generador solo alimenta las bases **nuevas**; una base ya desplegada nunca lo vuelve a correr.
> Sin su migración, el código falla en runtime contra la base existente (a veces en silencio:
> `persistCredential` solo loguea el error). Ver `docs/PLAYBOOK_TECNICO.md` §8.

- **Setup inicial** (DB nueva): pegar `supabase/complete_setup.sql` en el SQL Editor, o `npm run db:setup`.
- **DB ya desplegada**: `npm run db:migrate` (incremental, idempotente, no resetea datos). La migración legada `0007_identity_disputes.sql` se omite a propósito (choca con el schema actual).
- **Diagnóstico**: correr `supabase/diagnostics.sql` en el SQL Editor.
- Requiere RLS activo en todas las tablas; el cliente opera con la anon key, el servidor con service role.

> **Estado 2026-11-24:** `0010`, `0011`, `0013`, `0014` y `0015` ya fueron aplicadas en Supabase
> (ver `docs/PLAYBOOK_TECNICO.md` §6.3–6.5). Si `DATABASE_URL` apunta al *Session pooler*,
> `npm run db:migrate` las re-ejecuta de forma idempotente y las registra en `schema_migrations`.

> **Migraciones incrementales recientes:**
> - `0014_public_places_view.sql`: expone `claim_status` y `google_place` en `public_places` (sin PII).
> - `0015_bloque4_integrity_rls_storage.sql`: tabla `privacy_deletion_requests`, triggers de integridad de avales/métricas (`recalculate_role_metrics_for`), índices únicos, RLS endurecido (`user_connections`, `premium_requests`) y buckets Supabase Storage (`avatars`, `verification-docs`).

Ver [`supabase/README.md`](supabase/README.md) y [`docs/PLANES_PREMIUM_Y_RECLAMO_DE_LUGARES.md`](docs/PLANES_PREMIUM_Y_RECLAMO_DE_LUGARES.md).

## Estructura del proyecto

```
├── server.ts                  # Servidor Express: admin auth, registro, proxy admin, Storage, endorsements, DPO, Places, SSR OG
├── src/
│   ├── App.tsx                # Enrutamiento con History API y lazy-loading de vistas
│   ├── types.ts               # Modelos de dominio (Person, Place, Endorsement, ...)
│   ├── context/               # AppContext.tsx + dominios en domains/ (selectors, appointmentsQuotes, placesCredentialsConnections)
│   ├── components/            # UI (views, dashboard/*, places, profile, ui, headless)
│   ├── server/                # Módulos Express: openGraph.ts (meta tags SSR) y placesProxy.ts (caché TTL Google Places)
│   ├── lib/                   # Utilidades: router, reputationCalc, authService, supabaseService, storage,
│   │                          # searchUtils, imageUtils, cvParser, vcard, profileWidgets, document-extraction (OCR/PDF), adminAuth, debugLog
│   ├── __tests__/             # security.test.ts, bloque1_2.test.ts, bloque3_router_lazy.test.ts, bloque4_integrity_rls_storage.test.ts, bloque5_scalability_modular_seo.test.ts
│   └── data/                  # referenceCatalogs.ts (catálogos base) + seedData.ts (demo bajo VITE_DEMO_MODE)
├── scripts/                   # Migraciones, generador de SQL, provision_auth_users
├── supabase/                  # schema.sql, seed.sql, complete_setup.sql, migrations/, diagnostics.sql
└── docs/                      # Toda la documentación: specs + operativa (ver docs/README.md)
```

## Documentación

Toda la documentación vive en un solo directorio, `docs/`, que reúne **specs de diseño** y
**documentación operativa del estado actual**. **Ver [`docs/README.md`](docs/README.md) como índice** y [`docs/CI_CD_Y_SEGURIDAD.md`](docs/CI_CD_Y_SEGURIDAD.md) para el pipeline CI/CD y la operación en GitHub Pro.

## Testing

```bash
npm test
```

Corre `src/lib/document-extraction/__tests__/extractors.test.ts`, `src/__tests__/security.test.ts`, `src/__tests__/bloque1_2.test.ts`, `src/__tests__/bloque3_router_lazy.test.ts`, `src/__tests__/bloque4_integrity_rls_storage.test.ts` y `src/__tests__/bloque5_scalability_modular_seo.test.ts` (o `npx vitest --run` para ejecutar todas las suites vía Vitest).

La suite de seguridad valida, entre otras cosas, que el schema generado incluya las columnas de claim de places, que los secretos no terminen en el bundle del cliente y que los endpoints de admin exijan sesión server-side.