# Planes Profesionales, Solicitudes Premium y Reclamo de Lugares (Recommend.ar)

## 1. Objetivo
Documentar el modelo de suscripciones de la plataforma y la feature de reclamo de lugares, incluyendo: qué habilita cada plan, el comportamiento de UI "mostrar pero bloqueado", el flujo de solicitud/aprobación de Premium y la persistencia en Supabase (tabla `premium_requests`, columnas de reclamo en `places`, políticas RLS y migración).

---

## 2. Modelo de Suscripciones

| Plan | Qué habilita | Asignado por |
|---|---|---|
| `free` (default) | Perfil público básico, edición de nombre/bio/foto, búsqueda en directorio | Alta de cuenta |
| `pro` | Validación de identidad y credenciales → boost de posicionamiento (×1.2) + badge de color | Administración |
| `premium` | Turnero online, solicitudes de presupuesto/proformas, reclamo de lugares y personalización de la página pública (`Personalizar Widgets`) | Administración (aprobación de solicitud) |

- El plan se lee con `(person.plan || 'free')` porque los perfiles seed pueden no tener `plan` (`src/context/AppContext.tsx`, `PublicProfileView`, `DashboardView`, `PublicPlaceView`).
- **No hay billing integrado:** el plan solo cambia por acción del administrador vía `grantPlanManual` (`AppContext.tsx:4070`). En el futuro la aprobación será automática tras el pago; hoy el admin otorga el plan manualmente cuando aprueba la solicitud.

---

## 3. Comportamiento de UI: Mostrar pero Bloqueado
Decisión de producto: las features pagas **se ven pero están bloqueadas**, con un CTA que navega al tab **Mi cuenta** del dashboard (`onNavigate('dashboard','plan')` o `setActiveTab('plan')`). Los visitantes no ven los botones de turno/presupuesto en perfiles free/pro (la feature no existe para ese profesional).

Puntos de gating:

| Ubicación | Gate | Resultado |
|---|---|---|
| `AppContext.claimPlace` (`:3455`) | solo `premium` o admin | bloqueo → CTA a Mi cuenta/plan |
| `AppContext.createAppointmentRequest` (`:1551`) | profesional premium | error "disponible solo para profesionales con plan Premium" |
| `AppContext.createQuoteRequest` (`:1868`) | profesional premium | error "disponible solo para profesionales con plan Premium" |
| `AppContext.updateProfileWidgets`/`resetProfileWidgets` (`:3095`, `:3119`) | solo `premium` o admin | bloquea personalización de widgets |
| `PublicProfileView` (`:179` `isPremiumPerson`) | botones de visitante (`:719`, `:729`) | solo se renderizan si el dueño es premium |
| `PublicProfileView` Personalizar Widgets (`:643`) | dueño no-premium | botón bloqueado con candado → CTA |
| `PublicProfileView` badge dueño (`:757`) | dueño no-premium | "Turnero y Presupuestos en plan Premium" con CTA |
| `BookingWidget` (`:16`, `:30` `planLocked`) | `planLocked` | card "Turnero disponible con el plan Premium" |
| `PublicPlaceView.handleClaimClick` (`:105`) | claimante no-premium | → `onNavigate('dashboard','plan')`; admin exento |
| `DashboardView` toggles de turnos/presupuesto | no-premium | toggles en estado bloqueado → CTA tab plan |
| `AppointmentsManager`/`QuotesManager` (`isPremium=false`) | card bloqueada + "Ver Plan Premium" | la vista de gestión no se renderiza para free/pro |

`DashboardView.isPremium` (`:492`) calcula el estado actual; `profile/plan` tab (Mi cuenta) lista beneficios y el botón **Solicitar Plan Premium**, con mensaje de resultado vía `premiumReqMsg` (`:502`, render `:4336`).

---

## 4. Flujo de Solicitud de Plan Premium

### 4.1. Tipos (src/types.ts)
- `PremiumRequestStatus = 'pending' | 'approved' | 'rejected'`
- `PremiumRequest { id, person_id, requester_name?, notes?, status, created_at, reviewed_by?, reviewed_at? }`

### 4.2. Persistencia
- `src/lib/storage.ts`: `premiumRequests: PremiumRequest[]` en `AppState` + `premiumRequests: []` en `getInitialState`.
- `src/lib/supabaseService.ts`: query `supabase.from('premium_requests').select('*')` incluida en la carga de estado (merge con estado local) y export `persistPremiumRequest`.

### 4.3. Acciones (src/context/AppContext.tsx)
- `requestPremium(notes?)` (`:3367`): crea solicitud con status `pending`, **deduplica** (no permite una segunda solicitud si ya hay una pendiente) y rechaza si el usuario ya es premium. Persiste vía `persistPremiumRequest`.
- `approvePremiumRequest(id)` (`:3406`): exclusivo admin; otorga `grantPlanManual(person_id,'premium',null)` y persiste el update **por server con service-role** (`runAdminAction('update_plan')` en server.ts). El admin entra con cookie (sin sesión Supabase), por lo que la actualización de `persons.plan` de un tercero no pasaría RLS desde el cliente. Confirmado operativo end-to-end en auditoría 2026-09-23.
- `rejectPremiumRequest(id)` (`:3432`): exclusivo admin; marca la solicitud `rejected` y persiste.

### 4.4. Interfaz
- **Profesional** (`DashboardView`, tab Mi cuenta): botón "Solicitar Plan Premium"; si hay solicitud pendiente muestra aviso ámbar con la fecha de envío.
- **Admin** (`AdminPanelView`, tab de administración de cuentas): sección "Solicitudes de Plan Premium Pendientes" con contador, lista (profesional, slug, fecha, nota, aviso si ya es premium) y botones **Aprobar (otorgar Premium)** / **Rechazar**, más historial reciente de resueltas. Los datos llegan por el `state.premiumRequests` global.

---

## 5. Reclamo de Lugares

### 5.1. Columnas en `places`
`created_by_person_id`, `owner_person_id`, `claimed_by_person_id`, `claimed_at`, `claim_status` (`unclaimed | pending | claimed`), `claim_details JSONB`, `google_place JSONB`.

### 5.2. Flujo
- En `PublicPlaceView.handleClaimClick` (`:105`): lugar sin dueño → botón siempre visible; al hacer clic, el claimante debe ser **premium** (o admin). Si no: `onNavigate('dashboard','plan')`. Los módales de reclamo se montan dentro del return de detalle, lo que resolvió el bug de doble-claim/estado.
- `claimPlace` (`AppContext.tsx:3455`) persiste el claim y el estado en Supabase (`places`).

### 5.3. RLS
`public.is_place_owner` (`scripts/generate_supabase_sql.ts`) considera `created_by_person_id`, `owner_person_id` y `claimed_by_person_id` al evaluar propiedad para las policies de `places`.

### 5.4. Verificación de lugares (`place_verifications`)
- **`submitPlaceVerification`** (`AppContext.tsx` ~4136): crea una solicitud con
  `document_type: 'Habilitación Comercial'`, `file_url: place.website || ''` y
  `score_awarded: 25`. Valida que el usuario sea dueño del lugar y **no duplica**
  solicitudes pending/approved. Persiste con `persistPlaceVerification` (RLS
  `is_place_owner`).
- **UI**: `EditPlaceModal` muestra la sección "Verificación del Establecimiento" con
  botón "Solicitar verificación" y badges "En revisión" / "Verificado".
- **Cola del admin**: se alimenta por **proxy server con service-role**
  (`list_place_verifications` en server.ts + `adminListPlaceVerifications` en adminAuth.ts
  + `refreshAdminPlaceVerifications` en AppContext); el admin no tiene sesión Supabase y
  no puede leer filas ajenas desde el cliente. `AdminPanelView` la refresca al montar,
  al entrar como admin y tras aprobar.
- **`approve_place_verification`** (server.ts): suma el `score_awarded` de la solicitud (25)
  al `verification_score` del lugar. Nota: la fila seed `plv_espacio_tcc` no existe en la
  DB desplegada; aprobarla devuelve 404 que el cliente descarta silenciosamente.
- **Tab admin de Lugares**: usa campos reales del tipo `PlaceVerification`
  (`document_type`, `score_awarded`, fechas, revisor) — antes renderizaba campos
  inexistentes (`verification_method`, `points_awarded`, `notes`).

### 5.5. Profesiones nuevas (custom) + fusión
- `POST /api/auth/register` acepta `custom_profession_name`/`branch_id` y **persiste la
  profesión** como `ref_professions` con `status='pending'` vía service-role (esa tabla
  solo tiene policy de lectura pública; el cliente no puede insertar). El admin la aprueba
  desde la cola (`approve_profession`), que ahora funciona (actualiza `updated_at`).
- `merge_profession` (server.ts): fusiona una pendiente con una existente — reapunta
  `roles.profession_id` y reemplaza `persons.declared_professions` (JSONB) persona por
  persona, y borra la pendiente. Se dispara con `AppContext.mergeProfession` →
  `runAdminAction('merge_profession')`.

---

## 6. Persistencia en Supabase (SQL)

### 6.1. Tabla `premium_requests`
```
premium_requests (
  id TEXT PRIMARY KEY,
  person_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  requester_name TEXT,
  notes TEXT,
  status VARCHAR(30) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ
)
```
- Índice: `idx_premium_requests_person (person_id, status)`.
- RLS: lectura autenticada (la administración revisa todas), inserción propia (`is_person_owner(person_id)`), update autenticado para el admin.

### 6.2. Fuente única de verdad
- `scripts/generate_supabase_sql.ts` genera `supabase/schema.sql`, `supabase/complete_setup.sql` y `supabase/seed.sql`.
- **IMPORTANTE:** toda modificación de schema debe editarse primero en el generador y re-ejecutarse con:
  ```bash
  npx tsx scripts/generate_supabase_sql.ts
  ```
- Los archivos generados ya incluyen `premium_requests` y las columnas de claim en `places`. La tabla se dejó sin filas semilla.

### 6.3. Migración incremental
- `supabase/migrations/0008_premium_requests.sql`: ALTER `places` (columnas de claim + índices, idempotente con `IF NOT EXISTS`) y `CREATE TABLE IF NOT EXISTS premium_requests` + políticas. Es **autocontenida**: crea también el helper `public.is_person_owner` (`CREATE OR REPLACE`), por lo que no depende de haber ejecutado `complete_setup.sql`.
- `supabase/migrations/0009_document_extraction.sql`: agrega `credentials.extracted_metadata`, `profile_disputes.extraction_warnings` y `person_verification_docs.extracted_metadata` (idempotente).
- `supabase/migrations/align_production.sql`: alineación aditiva para DBs desplegadas parcialmente — crea `public.is_place_owner` si falta (sin DROP/TRUNCATE).
- `supabase/migrations/0010_place_verification_flow.sql` (2026-09-23): idempotente y
  aditiva — agrega `ref_professions.updated_at`, garantiza columnas de
  `place_verifications`, funciones `is_person_owner`/`is_place_owner` en
  `CREATE OR REPLACE` y RLS para `ref_professions`, `places`, `roles`,
  `place_verifications` y `premium_requests`. Las políticas usan un **guard en
  `pg_policies` dentro de bloques `DO $$`** (PostgreSQL no admite `CREATE POLICY
  IF NOT EXISTS`; 42601 al aplicarla por SQL Editor), lo que las hace idempotentes
  y no destructivas.
- **Runner incremental `scripts/apply_migrations.ts` (`npm run db:migrate`)**: aplica las
  migraciones de `supabase/migrations/` en orden contra `DATABASE_URL`, cada una en su
  transacción, con tracking en `schema_migrations` (re-ejecutable, no resetea datos).
  Omite explícitamente la legada `0007_identity_disputes.sql`.
- `supabase/diagnostics.sql`: diagnóstico read-only que compara la DB desplegada contra el schema esperado (tablas, columnas, RLS, funciones, bucket, tipo de `profile_disputes.id`, políticas por tabla).
- La tabla `premium_requests` se agregó a la verificación de conteos de `scripts/run_migrations.ts`.
- `0007_identity_disputes.sql` **NO se debe ejecutar**: es una migración legada de un schema anterior (uuid vs TEXT, `dispute_audit_log` singular vs `dispute_audit_logs`, sin `IF NOT EXISTS` en policies, RPC `resolve_profile_dispute` sin uso en el código). Toda su funcionalidad está cubierta por el schema generado.

### 6.4. Estado de la DB desplegada (2026-09-23, aplicada manualmente por SQL Editor)
- **`0010_place_verification_flow.sql` aplicada**: `ref_professions.updated_at`,
  columnas/flujo de `place_verifications`, helpers `is_person_owner`/`is_place_owner` y
  las 13 políticas de `0010` operativas. El runner no se utilizó (la `DATABASE_URL`
  local apunta al host directo IPv6, inalcanzable desde este entorno `timeout expired`;
  usar la cadena del **Session pooler** para migraciones por runner).
- **Aplicadas previamente**: `0008` (columnas de claim en `places` + `premium_requests`),
  `0009` (columnas de extracción) y `align_production.sql` (función `is_place_owner`).
- Si más adelante corre `npm run db:migrate` con el pooler, re-ejecutará
  `0008→0009→0010→align_production` (idempotentes, sin efecto) y recién ahí registrará
`schema_migrations`. Opcional verificar políticas con
   `SELECT policyname FROM pg_policies WHERE schemaname='public';` (deben listar las 16 de
   0008+0010 más las del schema base).
- Las 27 tablas del schema generado existen, todas las columnas esperadas están presentes,
  RLS habilitado en todas, `profile_disputes.id` es `text` (schema actual) y
  `dispute_audit_logs` (plural) correcto.
- **No se creó** el bucket storage `dispute-documents`: el código actual no lo referencia
  (herencia de la 0007 legada); innecesario.
- Tablas legacy presentes pero sin uso: `appointments` y `claim_attempts` (la app usa
  `appointment_requests`). Inofensivas; pueden dejarse o dropearse manualmente si se
  quiere limpiar.

---

## 7. Verificación
- `./node_modules/.bin/tsc --noEmit`
- `npm test` (2000 tests — `security.test.ts` valida que el schema contenga
  `created_by_person_id`/`owner_person_id`/`claimed_by_person_id`).
- `npm run build`
- `npm run db:migrate` (require `DATABASE_URL` real) para alinear la DB desplegada.