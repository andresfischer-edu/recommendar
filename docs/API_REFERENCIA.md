# Referencia de la API del Servidor

Servidor Express (`server.ts`, puerto 3000) que sirve el **frontend** (Vite en dev / `dist/` en
producción) y expone la API `https://<host>/api/*`. Toda la autenticación de personas y OAuth va por
**Supabase Auth** (desde el cliente); el servidor agrega el **login admin** (cookie HttpOnly) y el
**proxy server-side** de **Google Places** y de mutaciones administrativas.

---

## 1. Middleware global

| Middleware | Comportamiento |
| --- | --- |
| Security headers | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-XSS-Protection: 1; mode=block`, `Permissions-Policy: camera=(self), microphone=(), geolocation=(self), payment=()`. En `NODE_ENV=production` agrega HSTS. `X-Frame-Options` intencionalmente **omitido** (la app corre en el iframe de AI Studio). |
| HTTP → HTTPS | En producción redirige a `https://` cuando `X-Forwarded-Proto` no es `https`. |
| `express.json` | Body JSON con **límite de 100 KB** (anti body-inflation). |
| Rate limiter | **60 req/min por IP** sobre `/api`, ventana deslizante en memoria (`429` "Demasiadas solicitudes..."). `TRUST_PROXY=true` hace que confíe en `X-Forwarded-For` (solo detrás de proxy de confianza). |

## 2. Autenticación de administrador (resumen)

- Sesión = cookie **`recommend_admin_session`** con token `HMAC-SHA256` firmado con
  `ADMIN_SESSION_SECRET` (o `ADMIN_PASSWORD`), **TTL 8 h**, flags `HttpOnly; SameSite=Lax; Path=/`
  (+ `Secure` en HTTPS/producción).
- Habilitada solo si el secreto tiene **≥ 16 caracteres**; si no, `/api/auth/admin/login` → `503`.
- La firma y validación usan comparación en **tiempo constante** (`timingSafeEqual`); no se aceptan
  tokens malformados ni expirados.
- `GET /api/auth/admin/session` valida la cookie al **inicio** de la app (el rol `admin` del cliente
  nunca es confiable por sí solo).

---

## 3. Inventario de endpoints

### `GET /api/health`
Health check.
- **Respuesta** `200`: `{ "status": "ok", "time": "<ISO>" }`

---

### `POST /api/auth/admin/login`
Valida credenciales del Super Administrador y establece la cookie de sesión.

- **Requiere** `ADMIN_PASSWORD`/`ADMIN_SESSION_SECRET` configurada (≥16 chars).
- **Body**: `{ "email": "admin@recommend.ar" | "admin", "password": "<ADMIN_PASSWORD>" }`
- **Respuestas**:
  - `200` → `{ "success": true, "admin": { "email": "admin@recommend.ar", "name": "..." } }` + `Set-Cookie`.
  - `401` → `{ "error": "Credenciales inválidas." }`
  - `503` → `{ "error": "Acceso de administrador no configurado en el servidor." }`

### `POST /api/auth/admin/logout`
Invalida la cookie (Max-Age 0).
- **Respuesta** `200` → `{ "success": true }`

### `GET /api/auth/admin/session`
Comprueba la sesión admin del usuario mediante la cookie.
- `200` → `{ "success": true, "isAdmin": true, "email": ..., "name": ... }` o `{ "success": true, "isAdmin": false }`

---

### `POST /api/auth/register`
Registro de cliente o profesional **server-side** (crea el Auth user + filas de perfil con la
service role key, sorteadas en orden por las FK).

- **Requiere** `VITE_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`. Sin ellas → `503`.
- **Body**:
  ```json
  {
    "email": "usuario@correo.com",
    "password": "mínimo 6 caracteres",
    "first_name": "...",
    "last_name": "...",
    "national_id_hash": "sha256... (opcional)",
    "license_number_hash": "sha256... (opcional)",
    "profession_id": "p_xxx (opcional)",
    "profile_type": "client | professional",
    "email_confirm": true | false,
    "custom_profession_name": "Solo si se propone una profesión nueva (opcional)",
    "branch_id": "br_salud (opcional)",
    "phone": "teléfono (opcional)"
  }
  ```
- **Comportamiento**: no se inyecta ningún teléfono ficticio por defecto (solo se guarda `phone` si se envía). Crea el Auth user con `email_confirm` estrictamente booleano
  (`true` reservado al flujo de profesional que ya probó el correo con OTP); upserts de
  `persons` + `person_emails` (+ `person_identities` si hay hashes) y, si se pidió profesión
  custom, crea `ref_professions` con `status: 'pending'` (slug único con reintentos).
- **Validación propia (ver [`EMAIL_Y_NOTIFICACIONES.md`](EMAIL_Y_NOTIFICACIONES.md))**: cuando el
  mailer está configurado (`MAIL_PROVIDERS`) + hay secreto de firma + existe la columna
  `person_emails.confirmed` (migración `0012`), el registro crea la identidad de Auth **pre-confirmada**
  (Supabase no envía su propio correo), marca `person_emails.confirmed = false` para clientes y envía
  el enlace de confirmación por el mailer con failover. Si esa combinación no está disponible, cae al
  comportamiento legado (Supabase envía el correo).
- **Respuestas**:
  - `200` → `{ "success": true, "personId", "authUserId", "pendingEmailConfirmation": bool, "confirmationEmailSent": bool | null }`
    (`confirmationEmailSent` es `true/false` cuando validamos nosotros; `null` si no aplica).
  - `400` → campos faltantes / contraseña < 6 chars.
  - `409` → `{ "error": "Este correo ya está registrado." }`
  - `500` → error al crear cuenta o guardar perfil (la identidad auth puede quedar, el cliente reintenta).

---

### `GET /api/auth/confirm-email?token=<token>`
Confirma la casilla del titular a partir del enlace enviado por el mailer (token HMAC stateless).

- **Comportamiento**: verifica firma y expiración del token; pone `person_emails.confirmed = true` +
  `confirmed_at` (solo si la migración `0012` está aplicada) y sincroniza `email_confirm: true` en
  Supabase Auth para usuarios legados. Luego **redirige** (`302`) a la app.
- **Respuesta**: `302` a `APP_PUBLIC_URL`/`APP_URL` (o el origen de la request en dev) con query:
  - `?emailConfirmed=1&email=<correo>` en éxito.
  - `?emailConfirmError=expired|signature|malformed|secret|server` en fallo.

### `POST /api/auth/resend-confirmation`
Reenvía el correo de validación por el mailer con failover. Respuesta **uniforme** (no revela si la
casilla existe).

- **Body**: `{ "email": "<correo>" }`
- **Respuestas**:
  - `200` → `{ "success": true }` (o `{ "success": true, "throttled": true }` si se pidió de nuevo
    antes de 1 minuto).
  - `200` → `{ "success": false, "error": "__MAILER_DISABLED__" }` si la validación propia no está
    activa (el cliente cae al reenvío de Supabase).
  - `400` → correo inválido; `502` → ningún proveedor pudo entregar; `503` → sin service role.

### `GET /api/mail/status`
Diagnóstico de la capa de correo (sin secretos).

- **Respuesta** `200`: `{ "success": true, "mailerConfigured": bool, "ownEmailValidation": bool, "from": { "name", "email" }, "providers": [ { "name", "type" } ] }`

### `POST /api/mail/test`
Envía un correo de prueba por el mailer (failover) para validar la configuración. **Solo admin**.

- **Body**: `{ "to": "<correo>" }`
- **Respuestas**:
  - `200` → `{ "success": true, "provider": "<PROVEEDOR>", "id": "...", "attempts": [...] }`
  - `400` → destinatario inválido; `401` → sin sesión admin; `503` → sin proveedores configurados;
    `502` → `{ "success": false, "error": "Todos los proveedores fallaron.", "attempts": [...] }`

---

### `POST /api/admin/action`
Proxy **server-side** de mutaciones administrativas. Requiere sesión admin válida (cookie); sin
ella → `401`. Body: `{ "action": "<acción>", "payload": {...} }`. Usa la service role key
(nunca la conoce el frontend). Todas responden `{ "success": true }` en OK o `{ "error": "..." }`.

| `action` | `payload` | Efecto |
| --- | --- | --- |
| `approve_doc` | `{ docId }` | Aprueba `person_verification_docs`. Si el documento es `license_or_degree`, marca la credencial asociada como `verified` (`is_visible: true`) sin cambiar `verification_level`. Si es `id_front`/`id_back`, promueve a `verification_level: 2` únicamente cuando ambos lados del DNI (`id_front` e `id_back`) están aprobados. |
| `reject_doc` | `{ docId, reason? }` | Rechaza el documento (con motivo ≤500 chars) y lo marca `reviewed_by`/`reviewed_at`. Si es `license_or_degree`, devuelve la credencial asociada a `unverified`. |
| `approve_place_verification` | `{ verificationId }` | Aprueba `place_verifications` y suma `score_awarded` (default 8) al `verification_score` del lugar. |
| `reject_place_verification` | `{ verificationId, reason? }` | Rechaza la verificación de lugar (`score_awarded: 0`). |
| `update_plan` | `{ personId, plan, planExpiresAt? }` | Cambia plan (`free | pro | premium`) y expiración en `persons`. |
| `approve_profession` | `{ professionId }` | Pasa `ref_professions.status` a `active`. |
| `merge_profession` | `{ pendingId, targetId }` | Fusiona: reasigna `roles` y `declared_professions` a `targetId` y borra `pendingId`. |
| `resolve_dispute` | `{ disputeId, decision }` | `decision` ∈ `approve | reject` (whitelist estricta). Al aprobar, transfiere la titularidad del perfil: setea `auth_user_id`, `profile_status: 'claimed'`, `identity_locked: true` y registra `dispute_audit_logs`. |
| `list_verifications` | — | Devuelve `{ docs, persons, identities, credentials }` (cola de verificación N2 completa). Adjunta `preview_url` firmada (TTL 900s) para documentos almacenados con URI `storage://`. |
| `list_place_verifications` | — | Devuelve `{ placeVerifications, places }` (RLS de owner impide listar cross-user, por eso usa service role). |
| `confirm_level2` | `{ personId }` | Requiere **los 2 documentos de identidad aprobados** (`id_front` e `id_back` del DNI); sube a `verification_level: 2`. |
| `sign_storage_url` | `{ uri }` | Firma una URI privada (`storage://verification-docs/...` o `storage://dispute-documents/...`, TTL 900s). |
| `list_premium_requests` | — | Lista solicitudes de upgrade en `premium_requests` junto al resumen de `persons`. |
| `approve_premium_request` | `{ requestId }` | Marca la solicitud como `approved` y actualiza `persons.plan = 'premium'` vía service role. |
| `reject_premium_request` | `{ requestId }` | Marca la solicitud como `rejected`. |
| `list_disputes` | — | Lista `profile_disputes` y `dispute_audit_logs`, resolviendo `documents_preview` firmadas para adjuntos `storage://`. |
| `list_deletion_requests` | — | Lista solicitudes de privacidad / Derecho al Olvido de `privacy_deletion_requests`. |
| `resolve_deletion_request` | `{ requestId, decision, adminNotes? }` | `decision` ∈ `approve | reject`. Si `approve` y existe `target_person_id`, ejecuta `purgePersonAccount()` y actualiza estado a `approved_deleted` (o `rejected`). |

Errores comunes: `401` sin sesión, `400` payload inválido, `404` recurso no encontrado, `503` sin service role, `429` por rate limit.

---

### `POST /api/places/search`
Proxy de **Google Places Text Search (New)**. Ver [`GOOGLE_PLACES_IMPLEMENTACION.md`](GOOGLE_PLACES_IMPLEMENTACION.md).

- **Body**: `{ "query": "<texto ≤200>" }`
- **Respuesta** `200`: `{ "success": true, "source": "places_v1", "places": [{ place_id, name, address, rating, user_ratings_total, google_maps_uri, business_status }] }`
- Errores: `400` query inválida; `503` sin clave o error de Google.

### `POST /api/places/details`
Proxy de la **ficha detallada** de Google Places.

- **Body**: `{ "placeId": "<id ≤250>" }`
- **Respuesta** `200`: `{ "success": true, "source": "places_v1", "placeData": { google_place_id, place_resource_name, google_maps_url, formatted_address, rating, user_rating_count, business_status, editorial_summary, reviews[], regular_opening_hours, last_synced_at, sync_enabled } }`
- Errores: `400` id inválido; `503` sin clave o error de Google.

---

### `POST /api/endorsements`
Registra una recomendación verificando identidad del votante (`Authorization: Bearer <token>`), anti auto-voto, unicidad `(voter_person_id, person_id, profession_id)`, respaldo real en `appointment_requests` / `evaluation_requests` y recomputa `role_metrics` en el servidor.

- **Body**: `{ "person_id": "p_xxx", "profession_id": "prof_xxx", "scores": { ... }, "visibility"?: "public|connections|private", "comments"?: "...", ... }`
- **Respuestas**:
  - `201` → `{ "success": true, "endorsement": { ... }, "roleMetrics": { ... } }`
  - `400` → parámetros inválidos o auto-recomendación; `401` → sin sesión Supabase válida; `409` → recomendación duplicada; `503` → sin service role (`__SERVER_UNREACHABLE__: true`).

### `POST /api/account/delete`
Ejecuta la purga completa de cuenta (Derecho al Olvido / Art. 16 Ley 25.326): anonimiza avales emitidos y recalcula `role_metrics` afectados, desvincula sedes en `places`, limpia archivos en Storage, borra conexiones/perfil (en cascada) y elimina el usuario en Supabase Auth.

- **Requiere**: `Authorization: Bearer <token>` del titular (`caller.person.id === personId`) o cookie de sesión admin.
- **Body**: `{ "personId"?: "p_xxx" }`
- **Respuestas**:
  - `200` → `{ "success": true, "deletedPersonId": "..." }`
  - `401` / `403` → no autorizado; `404` → perfil no encontrado; `503` → sin service role (`__SERVER_UNREACHABLE__: true`).

### `POST /api/privacy/deletion-request`
Canal público de asistencia legal/privacidad (DPO): hashea el DNI en servidor (`sha256$`) cuando se provee un número de documento (o guarda referencia de URL/slug), intenta resolver `target_person_id` y registra la solicitud en `privacy_deletion_requests`.

- **Body**: `{ "requester_name": "...", "requester_email": "...", "profile_url_or_dni": "...", "reason"?: "..." }`
- **Respuestas**:
  - `201` → `{ "success": true, "ticketRef": "DPO-XXXXXX", "targetPersonFound": bool }`
  - `400` → campos obligatorios faltantes o email inválido; `503` → sin service role (`__SERVER_UNREACHABLE__: true`).

### `POST /api/storage/upload`
Proxy de carga binaria hacia Supabase Storage con validación real por **magic bytes** (`JPEG`, `PNG`, `WebP`, `PDF`), creando idempotentemente los buckets `avatars` (público, máx. 2 MB solo imágenes) y `verification-docs` (privado, máx. 8 MB).

- **Query params**: `?kind=avatar|verification_doc|credential_doc|dispute_doc&personId=<id>&subType=<tag>`
- **Body / Headers**: binario crudo con `Content-Type: image/jpeg | image/png | image/webp | application/pdf` (`express.raw`). Requiere `Authorization: Bearer <token>` del dueño (o sesión admin) salvo `dispute_doc` (verifica existencia del perfil destino).
- **Respuestas**:
  - `200` → `{ "success": true, "url": "<publicUrl | storage://verification-docs/...>", "previewUrl"?: "<signedUrl>", "objectPath": "..." }`
  - `400` → formato o tamaño inválido; `401` → no autorizado; `404` → perfil objetivo inexistente; `503` → sin service role.

### `POST /api/storage/signed-url`
Emite una URL firmada temporal (TTL 300s) para documentos privados (`storage://verification-docs/...` o `storage://dispute-documents/...`).

- **Requiere**: sesión admin o `Authorization: Bearer <token>` del propietario de la carpeta (`<personId>/...`).
- **Body**: `{ "uri": "storage://verification-docs/..." }`
- **Respuestas**:
  - `200` → `{ "success": true, "signedUrl": "..." }`
  - `400` → URI inválida; `401` → no autorizado; `404` → archivo no encontrado; `503` → sin service role.

### `GET *` (fallback SPA)
En dev sirve Vite middleware; en producción, `express.static('dist')` y todo `GET *` vuelve a
`index.html` (client-side routing).

---

## 4. Notas de seguridad

- Los secrets de servidor (`SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`,
  `Google_Maps_Platform_KEY`) **nunca** salen del servidor; el bundle cliente solo ve variables `VITE_*`.
- Los secretos de correo (`EMAIL_TOKEN_SECRET`, `MAIL_*_PASS`, `MAIL_*_API_KEY`) también son
  **server-only**. `GET /api/mail/status` expone nombres de proveedores y remitente, nunca credenciales.
  Los tokens de confirmación son HMAC-SHA256 con comparación en tiempo constante y caducan por tiempo.
- `GET /api/auth/admin/session` se llama al iniciar la app para "promover" el rol `admin` solo
  cuando la cookie es válida.
- El rate limiter vive en memoria (se pierde entre reinicios); suficiente para el alcance actual.