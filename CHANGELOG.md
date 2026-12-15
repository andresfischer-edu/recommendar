# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.1.0/) y
[Semantic Versioning](https://semver.org/lang/es/). Los cambios siguen las categorías:
**Añadido**, **Cambiado**, **Corregido** y **Eliminado**.

Toda entrada de `Unreleased` debe moverse a una versión al desplegar.

---

## [Unreleased]

### Añadido

#### Verificación de identidad y credenciales
- **Nivel 2 = DNI auditado**: la validación de identidad exige exclusivamente el DNI
  (frente y dorso). Matrículas y títulos dejan de formar parte del Nivel 2 y se auditan
  **por separado** como credenciales (`license_or_degree`), de forma independiente.
- **Lectura de CUIT/CUIL desde el DNI**: `dni-argentina.ts` extrae el CUIT/CUIL (11 dígitos,
  prefijo 20/23/24/27) desde el PDF417 del dorso y por OCR; el widget "Identidad Fiscal y
  Datos Protegidos" se autocompleta con CUIT/CUIL y fecha de nacimiento al procesar el DNI.
- **Persistencia de `tax_id_raw`**: `updateIdentityFields` guarda el CUIT/CUIL confirmado
  por el propio usuario; la visibilidad pública sigue atada a `tax_id_is_public` y
  `national_id_raw` permanece en `NULL` (solo hashes `sha256$`).
- **Metadata completa del DNI persistida** por documento (`fields`, `evaluatedFields`,
  `barcodes`, `warnings`, confianza) para auditoría del admin.

#### Cola de verificación del admin
- Cola **agrupada por persona**: una entrada por profesional con frente/dorso/título
  agrupados, deduplicación de re-subidas y estado derivado de la última subida.
- **Preview inline de documentos** `data:` URL en modal in-app (imágenes y PDFs vía blob
  URL), tanto en la cola como en las disputas de identidad.
- `list_verifications` amplía el `select` de `persons` para alimentar la cola y devuelve `preview_url` firmada para archivos almacenados en `verification-docs`.

#### CV y credenciales
- **Parser de CV de LinkedIn robusto** (`parseCVText` en `src/lib/cvParser.ts`): soporta el
  interleave de columnas de los exports de LinkedIn y detecta secciones en español e inglés
  (perfil, aptitudes, experiencia, educación, certificaciones, idiomas, contacto), con
  `rejoinContinuationLines` para certificaciones partidas por el salto de línea del PDF.
- **Precarga de credenciales desde el CV**: las certificaciones y títulos detectados se
  agregan como credenciales `unverified` (sin documento, `is_visible: false`,
  `extracted_metadata.cv_source: true`). El usuario adjunta la foto/PDF desde la lista y
  `attachCredentialDocument()` pasa la credencial a `pending` creando el
  `PersonVerificationDoc` `license_or_degree` para la cola del admin.
- `textLayer` conserva los saltos de línea nativos (`hasEOL`) para que los headers del CV
  se detecten como línea propia.

#### Persistencia
- Migración `0011_person_emails_dedupe.sql`: deduplica `person_emails` por
  `(person_id, email)` case-insensitive, garantiza al menos un `is_primary` por persona e
  impone el índice **UNIQUE** `(person_id, email)`. Aplicada el 2026-09-25.
- Migración `0013_credentials_verification_flow.sql` (renumerada desde `0012` al integrar la
  `0012_person_emails_confirmation.sql` del correo propio): alinea `credentials` con el schema
  generado (`verification_status`, `is_visible`, `extracted_metadata`) e indexa la cola
  `(person_id, verification_status)`. Aplicada el 2026-09-25.
- `supabase/diagnostics.sql` ahora verifica `credentials.verification_status` e
  `credentials.is_visible`.
- Migración `0014_public_places_view.sql`: expone `claim_status` y `google_place` al final
  de la vista `public_places` y sincroniza el esquema consolidado. Aplicada el 2026-11-24.
- Migración `0015_bloque4_integrity_rls_storage.sql`: tabla `privacy_deletion_requests` (RLS exclusivo `service_role`), triggers `SECURITY DEFINER` (`enforce_endorsement_integrity` y `recalculate_role_metrics_for`), constraint `chk_endorsements_no_self_vote`, índices únicos en `user_connections` `(user_id, person_id)`, `endorsements` `(voter_person_id, person_id, profession_id)` y `role_metrics` `(person_id, profession_id)`, y buckets Supabase Storage `avatars` (público) y `verification-docs` (privado). Aplicada el 2026-11-24.
- Generadores y cargadores idempotentes de seeds para entorno dev (`scripts/generate_seed_top_200_sql.ts`, `scripts/seed_top_200.ts`, `supabase/seed_top_200.sql`, `scripts/generate_catalogo_profesiones_sql.ts`, `scripts/seed_catalogo_profesiones.ts`, `supabase/seed_catalogo_profesiones.sql`) documentados en `docs/SEED_TOP_200.md` y `docs/CATALOGO_PROFESIONES.md`.

#### Integridad, Storage y API server-side
- Motor puro de reputación extraído a `src/lib/reputationCalc.ts` (`clampEndorsementScores`, `recalculateRoleMetrics`, `getGlobalTrustScore`), compartido entre cliente y servidor.
- Endpoints en `server.ts`: `POST /api/endorsements` (validación y recálculo autoritativo de `role_metrics`), `POST /api/account/delete` (purga completa y anonimización de avales emitidos), `POST /api/privacy/deletion-request` (ingesta Ley 25.326 / tickets `#DPO-`), `POST /api/storage/upload` (validación por magic bytes) y `POST /api/storage/signed-url`.
- Nuevas acciones admin (`sign_storage_url`, `list_premium_requests`, `approve_premium_request`, `reject_premium_request`, `list_disputes`, `list_deletion_requests`, `resolve_deletion_request`) y carga de avatares/documentos hacia Supabase Storage (`avatars` y `verification-docs`).

#### Arquitectura, routing, modularización y rendimiento
- Router puro con History API (`src/lib/router.ts`): navegación con `pushState`/`popstate`,
  `document.title` y `<link rel="canonical">` dinámicos, estado `isHydrating` para deep links
  y soporte directo para `/es/p/:slug`, `/es/p/:slug/recommend`, `/place/:slug`, `/claim/:slug`,
  `/dispute/:slug`, `/dashboard/:tab` y `/admin`.
- Code-splitting por vista con `React.lazy` + `Suspense`, `manualChunks` en Vite (`vendor-react`,
  `vendor-supabase`, `vendor-ocr-pdf`) y carga dinámica bajo demanda de `document-extraction`.
- Seguridad y cache HTTP en `server.ts`: cabecera `Permissions-Policy`, `/assets` servido como
  `immutable` con `404` explícito para assets inexistentes y `Cache-Control: no-cache` en el
  fallback SPA de `index.html`.
- Escalabilidad de carga y paginación (`src/lib/supabaseService.ts`, `src/components/views/SearchExploreView.tsx`):
  bootstrap acotado con `.range(0, 59)` para `public_persons` y `.range(0, 99)` para `public_places`,
  catálogos de referencia cacheados en `sessionStorage` (`loadReferenceCatalogs`), carga separada de
  tablas privadas solo tras autenticación (`loadAuthenticatedUserDataFromSupabase`), hidratación on-demand
  por slug para deep links (`hydratePersonBySlug`, `hydratePlaceBySlug`), búsqueda remota paginada
  (`searchPublicDirectory`) con carga progresiva en `SearchExploreView` (`PAGE_SIZE = 24`), fusión segura
  de estado (`mergeAppStatePartial`) y propagación explícita de errores mediante `PersistResult`.
- Descomposición modular del frontend: `DashboardView.tsx` dividido en subcomponentes bajo
  `src/components/dashboard/` (`DashboardAuthViews`, `OverviewTab`, `SchedulesTab`, `PlanBillingTab`,
  `CredentialsTab`, `PlacesTab`, `EndorsementsTab`, `ProfileIdentityTab`) y `AppContext.tsx` dividido
  en dominios bajo `src/context/domains/` (`selectorsDomain`, `appointmentsQuotesDomain`,
  `placesCredentialsConnectionsDomain`).
- OpenGraph SSR y caché de Google Places (`src/server/openGraph.ts`, `src/server/placesProxy.ts`):
  inyección dinámica de `<title>` y meta tags OpenGraph/Twitter en producción para perfiles y lugares
  con caché TTL (5 min), y proxy `/api/places/search` (TTL 15 min) + `/api/places/details` (TTL 60 min)
  respaldado por `PlacesTtlCache`.
- Nueva suite de verificación `src/__tests__/bloque5_scalability_modular_seo.test.ts` integrada en `npm test`.

### Cambiado
- El perfil del profesional ya **no** ofrece sincronización externa de datos: solo la carga
  del CV propio, ubicada al final del flujo del perfil.
- La **matrícula profesional** se maneja desde la pestaña "Credenciales", identificada solo
  por número (sin documento obligatorio), en lugar de vivir en los datos de identidad.
- El dashboard muestra el panel de profesional junto al **perfil público**.
- Aislamiento de `seedData` detrás de `VITE_DEMO_MODE` (`IS_DEMO_MODE = false` por defecto) con catálogos separados en `src/data/referenceCatalogs.ts` y desacople de `vite` en runtime de producción (`server.ts`, `package.json`, `Dockerfile`).

### Corregido
- **Duplicados de `person_emails` en cada sesión**: `persistPersonEmail` (cliente) y el
  registro (server) insertaban con id nuevo (`em_<Date.now()>`) en cada login, acumulando
  N filas idénticas por persona. Corregido en cliente y documentado en SQL; el índice único
  de `0011` cierra la puerta en la base.
- `persistCredential` fallaba **en silencio** contra bases desplegadas sin
  `credentials.verification_status` (el upsert de fila completa devolvía el error solo por
  `console.error`); cubierto por la migración `0013`.
- Eliminación del teléfono ficticio en `POST /api/auth/register` y del fallback hardcodeado de
  DNI `'34567890'` en la cola de verificación admin.
- Separación estricta en admin y contexto entre DNI Nivel 2 (frente+dorso) y credenciales individuales (`license_or_degree`), sincronizando el estado de cada credencial por `credential_id`.
- Preservación de datos operativos en `loadStateFromSupabase()` mediante nullish coalescing (`??`) cuando faltan campos opcionales en respuestas remotas.
- **Políticas RLS invertidas y limpieza en `user_connections`**: las políticas usan `public.is_connection_owner(user_id)` en lugar de `is_person_owner(person_id)`, y `deletePersonFromSupabase` usa `person_id` en lugar de `professional_person_id`.
- **Endurecimiento de RLS en `premium_requests`**: lectura e inserción restringidas al dueño (`Owner read on premium_requests`, `status = 'pending'`), y aprobación/rechazo exclusivos vía `service_role`.
- **Eliminación directa de upserts cliente en `role_metrics`**: se removió `persistRoleMetrics` del servicio cliente.
- **Botón de simulación en `IdentityDisputeView`** oculto en producción detrás de `IS_DEMO_MODE`.
- **Derecho al Olvido / DPO real**: baja efectiva desde Dashboard y canal público `RightToBeForgottenView` persistido en servidor (`privacy_deletion_requests`), con panel admin para resolver solicitudes.

### Eliminado
- Limpieza de directorios/archivos duplicados en raíz (`lib/`, `components/`, `bun.lock`, `.opencode.json`) y `@google/genai` sin uso; estandarización a `opencode.json`.

## [0.1.0] - 2026-09-23

Primera versión consolidada del proyecto con **persistencia en Supabase (PostgreSQL + RLS)**,
autenticación por contraseña + OAuth, endpoints server-side y extracción documental en el cliente.

### Añadido

#### Autenticación y seguridad
- Registro server-side `POST /api/auth/register`: crea el Auth user de Supabase y, de forma
  secuencial, las filas `persons`, `person_emails` y `person_identities` con la service role key.
  Soporta **profesiones custom** pendientes de moderación (`ref_professions` con `status: pending`).
- Login social **OAuth/OIDC** con Google y LinkedIn vía Supabase Auth (`authService.ts`,
  botones "Continuar con Google/LinkedIn" en `AuthQuickModal`), con reconciliación/creación
  automática de la `Person` por email en `AppContext (syncSupabaseAuthUser)`.
- **Login de administrador server-side**: `POST /api/auth/admin/login` con comparación en tiempo
  constante y cookie `recommend_admin_session` (HttpOnly, SameSite=Lax, TTL 8 h); validación de la
  cookie al iniciar la app (`GET /api/auth/admin/session`). Requiere `ADMIN_PASSWORD`/`ADMIN_SESSION_SECRET`.
- Proxy de mutaciones admin `POST /api/admin/action` (aprueba/rechaza documentos N2, verificación
  de lugares, planes, fusión de profesiones, resolución de disputas, `confirm_level2` con ≥3
  documentos aprobados).
- **Security headers** (`nosniff`, `Referrer-Policy`, `X-XSS-Protection`, `Permissions-Policy`,
  HSTS en producción), redirección HTTP→HTTPS en producción y **rate limiter** (60 req/min por IP
  sobre `/api`, con `TRUST_PROXY` opcional).

#### Persistencia e integraciones
- Persistencia en **Supabase** como fuente de verdad (migraciones incremental en
  `supabase/migrations/` y `complete_setup.sql` regenerables desde `scripts/generate_supabase_sql.ts`),
  con diagnostico en `supabase/diagnostics.sql` y provisión de Auth users en
  `scripts/provision_auth_users.ts`.
- **Google Places (New)** con proxy server-side: `POST /api/places/search` y
  `POST /api/places/details`; modelo `google_place` (JSONB) en `places`; widget
  `GooglePlaceWidget` (rating, reseñas, horarios, atribución) y modal `GooglePlacesSyncModal`
  (búsqueda + sincronización + desvinculación).
- **Extracción documental 100% en el navegador** (`src/lib/document-extraction/`): detección de
  formato, capa de texto PDF nativo / OCR de PDF escaneado e imágenes en Web Worker, códigos de
  barra (PDF417 del DNI argentino), clasificación determinista, extractores de DNI/título/
  capacitación y evaluación de confianza por campo; columnas `extracted_metadata` y
  `extraction_warnings` (migración `0009`).
- **Importación de CV/PDF de LinkedIn** (`src/lib/cvParser.ts`): extrae resumen, experiencia,
  aptitudes y profesiones detectadas; versión genérica para CVs comunes.
- **Exportación vCard 3.0** (`src/lib/vcard.ts`): `generateVCardData` + `downloadVCardFile` (.vcf)
  para guardar contacto desde el perfil público y la libreta de conexiones.
- Rama de **derecho al olvido** (`RightToBeForgottenView`) y **disputa de identidad**
  (`IdentityDisputeView`) con soporte de adjuntos documentales.
- Suite de **tests** `src/__tests__/security.test.ts` (validación de schema/RLS/secrets admin) y
  `src/lib/document-extraction/__tests__/extractors.test.ts`.

### Cambiado
- Login por **correo + contraseña** como camino principal (queda atrás el soft-auth por DNI/nombre);
  los botones de acceso rápido demo usan la contraseña `demo2026`.
- `ADMIN_SESSION_SECRET` reemplaza/deriva de `ADMIN_PASSWORD` para firmar la cookie admin.
- Reordenamiento del inicio: validación de la sesión admin ocurre antes de renderizar el rol.
- Proveído el starter `.env.example` completo (Supabase, Google Maps, admin, Gemini, APP_URL).

### Corregido
- Inserciones del registro ordenadas para evitar **violaciones de FK** por carreras entre
  `person_emails`/`person_identities` y `persons` (los hijos ahora se insertan tras el padre).
- Migraciones ahora usan **guardas `DO $$ ... $$`/existencia** (p. ej. `0007_identity_disputes`)
  porque `CREATE POLICY IF NOT EXISTS` no existe en PostgreSQL; sin embargo, la migración `0007`
  legada se **omite** en `db:migrate` para no chocar con el schema actual (ver
  [`docs/PLANES_PREMIUM_Y_RECLAMO_DE_LUGARES.md`](docs/PLANES_PREMIUM_Y_RECLAMO_DE_LUGARES.md)).
- `resolve_dispute` acepta solo `decision` en whitelist (`approve`/`reject`) — sin default-approve.
- El rate limiter ya no confía ciegamente en `X-Forwarded-For` salvo `TRUST_PROXY=true`.

### Eliminado
- Directorio `doc/`: los duplicados `diagramasflujos.md` y `PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md`
  se consolidaron en `docs/`, y los 6 specs restantes (`AUTH_AND_OAUTH_SPEC`, `DATA_IMPORT_OAUTH_SPEC`,
  `FLUJOS_DEL_SISTEMA`, `FUNCIONES_Y_LOGICA`, `GOOGLE_PLACES_INTEGRATION_SPEC`, `USUARIOS`) se
  movieron a `docs/`, dejando **un único directorio de documentación** (índice: `docs/README.md`).

---

## Cambios anteriores (pre-consolidación)

- `2026-09-14 — 5863563`: **redirect-after-login** — tras iniciar sesión, el usuario vuelve a la
  vista/acción que lo había interrumpido. (precedido por `d40919b` build inicial y `f199476`
  primer commit).