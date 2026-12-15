# Playbook Técnico — Recomendaciones, Bugs y Alineación de Producción (Recommend.ar)

Recopilación de hallazgos recientes que vale la pena conservar. Idioma: español.
Complementa a [`PLANES_PREMIUM_Y_RECLAMO_DE_LUGARES.md`](PLANES_PREMIUM_Y_RECLAMO_DE_LUGARES.md) y [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md).

---

## 1. Bug: "Uncaught TypeError: Illegal constructor" + tab Turnos en cuenta free

### Síntoma
Desde una cuenta free, click en el tab "Turnos Solicitados" en el dashboard → pantalla en blanco.
Consola: `Uncaught TypeError: Illegal constructor` lanzado durante React render
(`renderWithHooks → updateFunctionComponent → beginWork`), originado en el `onClick` de
`DashboardView`.

### Causa raíz
`src/components/dashboard/AppointmentsManager.tsx` usaba `<Lock />` en el nuevo card
bloqueado de plan free (línea ~236) **sin importar `Lock` desde `lucide-react`**.

**Por qué `tsc` no lo detectó:** TypeScript expone un global `Lock` a través de
`lib.dom` (la Web Locks API: `interface Lock`, `navigator.locks`). Ese nombre de scope
"enmascara" la falta de import, así que `tsc --noEmit` pasó sin errores.

**Por qué explota en runtime:** `Lock` no existe como valor global del navegador
(vaciío/undefined para el bundler), y React lo trata como tipo de elemento componente:
internamente ejecuta `new Lock(...)` → `TypeError: Illegal constructor`.

El path solo se renderizaba para usuarios no-premium (el nuevo gating), por eso solo
fallaba en cuentas free.

### Fix
Agregar `Lock` al import de `lucide-react` en `AppointmentsManager.tsx`.

### Lección (blind spot de tsc)
Identificadores de componentes que coinciden con globales del DOM pueden pasar sin
import mientras `tsc` esté feliz y explotar en runtime. Nombres de riesgo (también
existen en lucide): `Lock`, `File`, `Image`, `Audio`, `Video`, `Text`, `Clipboard`,
`Node`, `Map`, `FormData`, `Blob`, `URL`, etc.

### Auditoría JSX (método)
Script de un solo nodo: por archivo `.tsx`, listar imports + definiciones locales, y
reportar cualquier tag JSX `<X>` que colisione con un global de DOM/JS y no esté
importado/definido en el archivo. En la auditoría de 2026-09-17 solo `Lock` era real
(los hits de `File` eran anotaciones de tipo `useState<File>`).

---

## 2. Alineación de la DB desplegada con el schema generado

### Descubrimiento
`DATABASE_URL` en `.env` es un placeholder (`db.your-project-id.supabase.co`): NO se
puede inspeccionar la DB de producción desde el entorno de desarrollo. Verificación de
schema desplegado debe hacerse vía SQL Editor de Supabase.

### Flujo diagnóstico → alineación (solo aditivo, sin pérdida de datos)
1. **Diagnóstico read-only** (`supabase/diagnostics.sql`): devuelve un JSON con
   `missing_tables`, `missing_columns`, `rls_disabled`, `functions_missing`,
   `buckets_missing`, tipo de `profile_disputes.id`, nombre de la tabla de auditoría
   (`dispute_audit_log` vs `dispute_audit_logs`) y conteo de policies por tabla.
   Errores de sintaxis vistos y corregidos en el camino:
   - `unnest(ARRAY[...] ORDER BY 1)` no es válido (quitar ORDER BY dentro de `unnest`).
   - `string_agg(x ORDER BY x)` exige delimiter: `string_agg(x::text, ', ' ORDER BY ...)`
     (las columnas de `information_schema` son `sql_identifier`, castear a `text`).
2. **Resultado 2026-09-17**: todo alineado salvo la función `public.is_place_owner`
   (faltante). Bucket storage `dispute-documents` también faltaba pero el código actual
   NO lo usa (herencia de la migración 0007 legada) → no se crea.
3. **Migraciones incrementales idempotentes ya corridas**: `0008_premium_requests.sql`
   (autocontenida: crea `is_person_owner` con `CREATE OR REPLACE` porque la DB desplegada
   no tenía las funciones helper) y `0009_document_extraction.sql`.
4. **Alineación aditiva** (`supabase/migrations/align_production.sql`): crea
   `public.is_place_owner` (definición oficial del generador). Sin DROP/TRUNCATE.
  5. **Tablas legacy sin uso, presentes pero inofensivas**: `appointments` (la app usa
    `appointment_requests`) y `claim_attempts`.
- **Trampa de columnas que solo viven en el schema generado**: `credentials.verification_status`
  e `credentials.is_visible` están en `generate_supabase_sql.ts` pero **no en ninguna
    migración incremental**. Ver sección 8.

### NO ejecutar `0007_identity_disputes.sql`
Es una migración legada de un schema anterior y **choca** con el schema actual:
- Crea `dispute_audit_log` (singular); la app usa `dispute_audit_logs` (plural).
- `profile_disputes`/`target_person_id` en `uuid` vs `persons.id` TEXT actual (falla FK).
- Policies `auth.uid() = claimant_auth_user_id` comparan `uuid` con TEXT.
- Policies sin `IF NOT EXISTS` (fallan al re-ejecutar).
- El RPC `resolve_profile_dispute` no lo usa ningún código actual.
Toda su funcionalidad está cubierta por el schema generado (`schema.sql`/
`complete_setup.sql`).

---

## 3. Cámara de DNI en móvil (Android Chrome) + rastro de diagnóstico

### Síntoma
En Android (Chrome), al abrir la cámara para fotografiar el DNI el navegador puede
**ocultar/suspender la página** (por foco, memoria o el acto de tomar la foto con la
intención interna). Al volver, `getUserMedia` ya no re-adquiere el stream y el modal de
cámara queda en blanco o "congelado", sin errores visibles.

### Diagnóstico instrumentado
- `src/lib/debugLog.ts` escribe un **breadcrumb trail** en `localStorage` (sobrevive a
  recargas y a la restauración de la tab del móvil).
- `src/App.tsx` registra eventos `pagehide` / `visibilitychange → hidden` como
  `page_hidden` en ese trail, para ver exactamente cuándo el navegador mató/ocultó la
  página durante el flujo de foto.
- Overlay flotante de diagnóstico: añadir `?dbg=1` a la URL (renderiza el trail en una
  esquina con botón "limpiar").

### Fix UX
`src/components/ui/CameraCaptureModal.tsx` ofrece en la misma vista los botones
**"Sacar foto"** (cámara) y **"Galería"** (input de archivo oculto).
- Si `getUserMedia` falla: error claro "No se pudo acceder a la cámara. Revisá los
  permisos del navegador o usá Galería" — nunca un modal en blanco.
- En el formulario de verificación de identidad de `DashboardView` (viaje de la tarjeta
  de identidad/licencia) también hay acceso directo a "Galería / PDF".

---

## 4. Persistencia real de la verificación de identidad (docs de imagen)

### Antes
`submitIdentityVerification` (AppContext) calcaba el DNI y actualizaba el estado de la
persona pero **no persistía los documentos de imagen**; la cola de verificación del admin
se poblaba solo con lo que hubiera llegado del seed. Cualquier doc subido se perdía.

### Ahora
- Los documentos (frente/dorso/licencia) se convierten a **data-URL** antes de persistir
  (`blobUrlToDataUrl`), se registran con `persistVerificationDoc` en
  `person_verification_docs` y aparecen en el estado del admin tras refrescar.
- La cola del admin se alimenta **por proxy server con service-role**: `list_verifications`
  (server.ts) + `adminListVerifications` (adminAuth.ts) + `refreshAdminVerifications`
  (AppContext). Motivación: el admin entra por cookie HttpOnly y **no tiene sesión
  Supabase**, por lo que `supabase.from('person_verification_docs').select('*')` devolvería
  filas ajenas vacías; el server omite RLS.
- `AdminPanelView` lista esas solicitudes, muestra estado/badge por persona y permite
  aprobar (persistencia del `verification_status` en `persons`) o rechazar.
- El caso "auto-verificado" (una identidad que pasa extracción de documento sin revisión)
  sigue soportado por `auto_verified`.

---

## 5. Flujos de negocio alineados con persistencia real (profesiones, lugares, planes)

Auditoría 2026-09-23 de los tres flujos que dependen del panel admin:

- **Planes (Premium)**: funcionaba end-to-end. `requestPremium` persiste en
  `premium_requests`; al aprobar, `approvePremiumRequest → grantPlanManual` ejecuta la
  acción server `update_plan` que actualiza `persons.plan` con service-role (RLS no
  permitiría al admin actualizar ajeno desde el cliente). La carga de `premiumRequests`
  viene en `loadStateFromSupabase`.
- **Profesiones nuevas (custom)**: roto → corregido.
  - El registro (`POST /api/auth/register`) acepta `custom_profession_name`/`branch_id` y
    **persiste la profesión como `ref_professions` con `status='pending'`** usando el
    service-role (el esquema solo tiene policy de lectura pública en esa tabla, el
    cliente no puede insertar).
  - El admin aprueba desde la cola (`approve_profession`); y `merge_profession`
    (server.ts) permite **fusionar una pendiente en una profesión existente**:
    reapunta `roles.profession_id` y reemplaza `persons.declared_professions` (JSONB,
    no TEXT[]) por persona, borrando la pendiente. `AppContext.mergeProfession` la
    dispara vía `runAdminAction`.
- **Lugares + verificación**: roto → corregido.
  - `createPlaceAndRole` y `createRoleForExistingPlace` ahora persisten `places`/`roles`
    (RLS `is_place_owner` permite insertar del dueño autenticado); antes quedaban solo en
    memoria y desaparecían al recargar.
  - `submitPlaceVerification` (`AppContext` ~4136) crea `place_verifications`
    (`document_type: 'Habilitación Comercial'`, `file_url: place.website || ''`,
    `score_awarded: 25`), evita duplicados pending/approved y persiste con
    `persistPlaceVerification`. UI: sección "Verificación del Establecimiento" en
    `EditPlaceModal` con badges "En revisión"/"Verificado".
  - La cola del admin (`list_place_verifications` server + `adminListPlaceVerifications` +
    `refreshAdminPlaceVerifications`) usa el mismo patrón de **proxy service-role** que la
    verificación de identidad. `approve_place_verification` suma el
    `score_awarded` de la solicitud al `verification_score` del lugar.
  - El tab Lugares de `AdminPanelView` se corrigió: antes renderizaba campos inexistentes
    (`verification_method`, `points_awarded`, `notes`) que no están en el tipo
    `PlaceVerification`; ahora usa `document_type`, `score_awarded`, fechas reales y
    revisor.

Patrón reutilizable: **toda operación admin sobre filas ajenas debe ir por
`POST /api/admin/action` (server con service-role)**; el cliente no tiene privilegios
para leer/modificar datos de otros usuarios.

---

## 6. Integración de actualización de DB (runner incremental)

`DATABASE_URL` en `.env` es un placeholder → las migraciones se corren contra la base de
producción apuntando esa variable a la cadena real.

- **`scripts/apply_migrations.ts`** (`npm run db:migrate`): aplica los `.sql` de
  `supabase/migrations/` en orden, cada archivo en su transacción, y registra cada una en
  la tabla `schema_migrations` solo si terminó OK (re-ejecutable). Al final imprime
  conteos de las tablas clave como verificación.
- **Omite la migración legada `0007_identity_disputes.sql`** (ver sección 2): el runner la
  ignora explícitamente porque aunque se hizo idempotente, sus policies comparan `uuid`
  contra el `TEXT` del schema actual y fallaría.
- **`supabase/migrations/0010_place_verification_flow.sql`** (idempotente/aditiva):
  agrega `ref_professions.updated_at` (lo usan `approve_profession`/`merge_profession`),
  garantiza columnas de `place_verifications`, funciones `is_person_owner`/`is_place_owner`
  en `CREATE OR REPLACE`, y RLS para `ref_professions`/`places`/`roles`/
  `place_verifications`/`premium_requests`.
- **`scripts/generate_supabase_sql.ts`** queda como fuente canónica del schema: ya genera
  `ref_professions.updated_at` y los índices `idx_ref_professions_status` e
  `idx_place_verifications_status`. Regenerado el 2026-09-23 (`schema.sql`, `seed.sql`,
  `complete_setup.sql`).

### 6.1. Trampa: `CREATE POLICY IF NOT EXISTS` no existe en PostgreSQL

Error visto al aplicar por SQL Editor: `42601: syntax error at or near "NOT"` en la línea
`CREATE POLICY IF NOT EXISTS "Public read on ref_professions" ...`. **PostgreSQL no
admite `IF NOT EXISTS` en `CREATE POLICY`** (es de MySQL/otros motores). Las migraciones
`0008` y `0010` usaban esa sintaxis inválida; se corrigieron con un guard por política:

```sql
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='...' AND policyname='...'
  ) THEN
    CREATE POLICY "..." ON ... FOR ...;
  END IF;
END $$;
```

Idempotente y **no destructivo** (no dropea ni sobrescribe una definición existente).
`0007` tiene policies sin guard (otra razón para no ejecutarla) y `0008`/`0010` quedaron
re-ejecutables.

### 6.2. Conexión directa vs pooler (IPv4/IPv6)

La cadena **"Direct connection"** de Supabase (`db.<ref>.supabase.co:5432`) escucha solo
por **IPv6**; desde redes sin ruta IPv6 (nat/túnel) `pg`/`tsx` dan `timeout expired`. Para
migraciones desde el entorno local usar la cadena del **"Session pooler"**
(`aws-0-<region>.pooler.supabase.com:5432`, usuario `postgres.<ref>`), que funciona por
IPv4. El fallo típico: `npm run db:migrate` → `Error durante la migración: timeout expired`
sin haber aplicado nada.

### 6.3. Estado de la DB desplegada

- `0010_place_verification_flow.sql` fue aplicada **manualmente por SQL Editor** (el runner
  no se usó porque `DATABASE_URL` apunta al host directo IPv6). No se llenó
  `schema_migrations`; si después corre `npm run db:migrate` con el pooler, re-ejecutará
  `0008→0009→0010→align_production` (todas idempotentes) y las registrará.
- Quedaron operativas: `ref_professions.updated_at`, columnas/flujo de
  `place_verifications`, funciones `is_person_owner`/`is_place_owner` y las 13 políticas
  de `0010` (verificar con:
  `SELECT tablename, policyname FROM pg_policies WHERE schemaname='public' ORDER BY 1,2;`).

### 6.4. Migraciones 0011 y 0013 (2026-09-25) — APLICADAS

> Nota: la de credenciales nació como `0012`; al integrar la `0012_person_emails_confirmation.sql`
> del correo propio (origin) se renumeró a **`0013`** para evitar la colisión de numeración.

- **`0011_person_emails_dedupe.sql`**: causa raíz de los duplicados de emails.
  `persistPersonEmail` (cliente) y `POST /api/auth/register` (server) insertaban con id
  nuevo (`em_<Date.now()>`) en cada sesión/login → N filas idénticas por persona. La
  migración deduplica por `(person_id, email)` case-insensitive conservando la más antigua,
  garantiza un `is_primary` y crea el índice **UNIQUE** `(person_id, email)`.
- **`0013_credentials_verification_flow.sql`**: ver sección 8.

Ambas se aplicaron **manualmente por SQL Editor** (2026-09-25), por el mismo motivo de
IPv6 que `0010`. Ninguna quedó registrada en `schema_migrations`.

> **Pendiente de reconciliación:** cuando haya una `DATABASE_URL` real apuntando al
> *Session pooler*, correr `npm run db:migrate`. Re-ejecutará `0008→0015` — todas
> idempotentes — y recién ahí `schema_migrations` quedará trustworthy. Ese runner es la
> única fuente de verdad del estado de migraciones; hasta entonces, **el SQL Editor es el
> registro de facto**.

### 6.5. Migraciones 0014 y 0015 (2026-11-24) — APLICADAS

- **`0014_public_places_view.sql`**: expone `claim_status` y `google_place` al final de la
  vista pública `public_places` (sin exponer PII).
- **`0015_bloque4_integrity_rls_storage.sql`**:
  - Crea `privacy_deletion_requests` (RLS exclusivo `service_role`) para solicitudes de
    Derecho al Olvido / DPO (`POST /api/privacy/deletion-request`).
  - Agrega constraint `chk_endorsements_no_self_vote` y triggers `SECURITY DEFINER`
    (`enforce_endorsement_integrity`, `recalculate_role_metrics_for`) que recalculan
    `role_metrics` en la base ante `INSERT`/`UPDATE`/`DELETE` sobre `endorsements`.
  - Agrega índices únicos en `user_connections (user_id, person_id)`,
    `endorsements (voter_person_id, person_id, profession_id)` y
    `role_metrics (person_id, profession_id)`.
  - Corrige políticas RLS de `user_connections` (vía `is_connection_owner`) y endurece
    `premium_requests` (solo dueño lee/inserta en `pending`; aprobación/rechazo exclusivos vía `service_role`).
  - Provisiona buckets de Supabase Storage: `avatars` (público) y `verification-docs` (privado).

Ambas migraciones fueron confirmadas como **aplicadas** en Supabase (2026-11-24).

#### Verificación posterior a aplicar (2026-09-25)

```sql
-- Índice UNIQUE de person_emails
SELECT indexname FROM pg_indexes WHERE tablename = 'person_emails';
-- uq_person_emails_person_id_email

-- Cero duplicados case-insensitive restantes
SELECT count(*) FROM (
  SELECT 1 FROM person_emails GROUP BY person_id, lower(email) HAVING count(*) > 1
) d;
-- 0

-- Credenciales alineadas y normalizadas
SELECT verification_status, count(*) FROM credentials GROUP BY 1;
-- unverified | N   (pending solo para las adjuntadas a la cola del admin)
```

---

## 7. Bug: "Cambios guardados correctamente" pero nada persiste (campos solo-cliente en el upsert)

### Síntoma
Al guardar el perfil del profesional (foto y teléfono) en el dashboard, aparece
**"Cambios guardados correctamente"** y el estado local se actualiza, pero al recargar la
página la foto y el teléfono vuelven a su valor anterior. No hay error visible.

### Causa raíz
`persistPerson` (`src/lib/supabaseService.ts`) hacía `upsert({ ...person })` del objeto
`Person` **completo**. El tipo `Person` incluye campos **solo-cliente** que no son columnas
de la tabla `persons`: `cv_attachment` (y `password_hash`, que ya se descartaba).
`DashboardView` pasa `cv_attachment: cvAttachment` (inicializado en `null`), de modo que el
payload incluía `"cv_attachment": null` y PostgREST rechazaba **todo** el upsert:

```
PGRST204: Could not find the 'cv_attachment' column of 'persons' in the schema cache
```

El estado local igual quedaba actualizado de forma optimista → falso "guardado correcto".
Verificado contra la base real: la fila conservaba el avatar Unsplash por defecto y
`phones: []` aunque la UI hubiera mostrado éxito.

### Fix
`persistPerson` ahora construye el payload desde una **lista blanca** de columnas reales
(`PERSONS_COLUMNS`) en lugar de esparcir el objeto `Person`. Si se agrega un campo
solo-cliente nuevo, se descarta y el upsert no se rompe. Regresión cubierta en
`src/__tests__/security.test.ts` (grupo *"persistPerson whitelists real DB columns"*).

### Causa raíz 2: la sincronización de auth **re-escribía** el perfil con valores por defecto
Confirmado contra la base: el upsert **no daba error**, pero el cliente enviaba
`avatar_url` = Unsplash por defecto, `bio` por defecto y `phones: []`. El `currentPerson`
del estado **no era la fila de la base** sino un perfil **materializado desde los metadatos
de auth** (`materializeConfirmedAuthProfile`, `AppContext.tsx`): sus 20 campos, su avatar
(`photo-1535713875002…`) y su bio (`"Usuario registrado de la comunidad Recommend.ar."`)
coinciden exactamente con el payload persistido.

Al iniciar sesión hay una **carrera**: el listener de auth (`getSession` /
`INITIAL_SESSION`) corre **antes** de que resuelva `loadStateFromSupabase()` (que hace ~27
consultas). Como `prev.persons` todavía no contiene el perfil, la rama de
`recommendedPersonId` lo "materializaba" con valores por defecto y lo **persistía**,
sobrescribiendo la fila real (foto, teléfono, bio) en **cada login**. Por eso el guardado
parecía funcionar y luego desaparecía al recargar.

### Fix (causa 2)
En `syncSupabaseAuthUser` (`AppContext.tsx`), antes de materializar se lee la fila real con
`fetchOwnPersonWithSession()` (el mismo helper que usa el login por contraseña):
- si existe la fila → se adopta tal cual (sin persistir defaults);
- si la lectura falló (`null`, red transitoria) → no se toca nada (se reintenta al próximo
  evento/recarga);
- solo si la lectura **tuvo éxito y no hay fila** → se materializa desde los metadatos
  (caso “registro con confirmación de email postergada”).

Regresión en `src/__tests__/security.test.ts` (grupo *"auth sync never clobbers an existing
profile"*).

### Dónde vive la foto
No hay Supabase Storage (no hay buckets). La foto de perfil se **comprime en el navegador**
(canvas, `compressAvatarImage`) y se guarda como **data-URL base64** en
`persons.avatar_url` (text). Es el mismo patrón que los documentos de identidad
(`person_verification_docs.file_url`, también data-URL). El **CV (`cv_attachment`) no tiene
columna en `persons`**: se puede adjuntar en la UI pero nunca se persistió (gap de esquema
pendiente, fuera del alcance de este fix).

---

## 8. Recordatorio de comandos
- Lint/typecheck: `npm run lint` (= `./node_modules/.bin/tsc --noEmit`). **No** usar
  `npx tsc` (resuelve el paquete equivocado `tsc@2.0.4`).
- Tests: `npm test` (2000 tests). Build: `npm run build`.
- Regenerar SQL de Supabase: `npm run db:generate`
  (`npx tsx scripts/generate_supabase_sql.ts` — sobrescribe `schema.sql`,
  `complete_setup.sql`, `seed.sql`; editar primero el generador).
- Actualizar DB desplegada: `npm run db:migrate` (requiere `DATABASE_URL` real).
- Setup completo desde cero: `npx tsx scripts/run_migrations.ts` (aplica
  `complete_setup.sql`).

---

## 8. Bug silencioso: columnas de `credentials` que faltaban en las migraciones

### Síntoma
Las credenciales precargadas desde el CV (`unverified`, sin documento) **no se guardan** y
`attachCredentialDocument()` no las pasa a `pending` al adjuntar el documento.

### Causa raíz
`persistCredential()` (`src/lib/supabaseService.ts`) hace `upsert` de la **fila completa**
del objeto `Credential`. Entre sus columnas están `verification_status` e `is_visible`, que
existen en el schema generado (`generate_supabase_sql.ts`) pero **no estaban en ninguna
migración incremental**: `0009_document_extraction.sql` solo agrega
`credentials.extracted_metadata`.

Contra una base desplegada que solo corrió `0008→0011`, el upsert falla con
`column "verification_status" does not exist` — **en silencio**, porque el error solo va a
`console.error` y la UI no lo refleja.

Regla general: cuando agregás una columna al generador, agregala también a una migración
incremental. El generador solo alimenta las bases **nuevas** (`complete_setup.sql`); una
base ya desplegada nunca lo vuelve a correr.

### Fix
- **`supabase/migrations/0013_credentials_verification_flow.sql`**: aditiva e idempotente;
  agrega `verification_status`, `is_visible` y `extracted_metadata` con
  `ADD COLUMN IF NOT EXISTS`, normaliza estados legacy (`NULL`/`''` → `'unverified'`,
  `is_visible IS NULL` → `true`) e indexa la cola `(person_id, verification_status)`.
- **`supabase/diagnostics.sql`**: ahora chequea `credentials.verification_status` e
  `credentials.is_visible` en `expected_columns`.
- `generate_supabase_sql.ts`: agregado `idx_credentials_person_verification` para que el
  índice exista también en las bases nuevas (regenerado con `npm run db:generate`).

### Verificación
```sql
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'credentials' AND column_name IN
  ('verification_status', 'is_visible', 'extracted_metadata');
```