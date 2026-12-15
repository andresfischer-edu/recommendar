# Documentación de Producción, Seguridad y Persistencia (Recommend.ar)

## 1. Resumen Ejecutivo
Este documento detalla las medidas aplicadas para dejar la plataforma **Recommend.ar** lista para su despliegue en entornos de producción, cubriendo:
- La purga total de usuarios y flujos de prueba.
- La consolidación de la autenticación administrativa con un único usuario administrador.
- La migración del modelo de persistencia (eliminación de datos de negocio en `localStorage` y delegación total a Supabase).
- El análisis y remediación de vulnerabilidades de seguridad en frontend y backend.

---

## 2. Limpieza de Usuarios y Datos de Prueba
### 2.1. Purga de Datos Semilla Ficticios
- Se eliminaron todos los perfiles de prueba de `src/data/seedData.ts` (médicos, abogados, psicólogos y clientes ficticios).
- Se conservaron únicamente los catálogos y taxonomías oficiales de referencia:
  - Países (`ref_countries` - ej. Argentina)
  - Provincias (`ref_provinces` - 24 jurisdicciones de Argentina)
  - Ciudades principales (`ref_cities`)
  - Ramas profesionales (`ref_branches`: Salud, Legal, Contable, etc.)
  - Profesiones normalizadas (`ref_professions`)
  - Especialidades oficiales (`ref_specialties`)
  - Tipos de documentos (`ref_id_types`: DNI, CUIT, Pasaporte)

### 2.2. Usuario Administrador Único de Producción
- Se definió un único administrador del sistema:
  - **Identificador**: `admin_master`
  - **Email**: `admin@recommend.ar`
  - **Nombre**: `Super Administrador (Recommend.ar)`
  - **Rol**: `admin`
- La **autenticación administrativa es 100% server-side** (`server.ts`):
  - **Credenciales**: `ADMIN_PASSWORD` (obligatoria) y `ADMIN_SESSION_SECRET` (opcional para firmar sesiones; si no se define, se deriva de `ADMIN_PASSWORD`). Ambas deben tener **16 caracteres o más**; por debajo de ese umbral el inicio de sesión administrativo se desactiva por seguridad.
  - **No hay contraseña por defecto** y **ningún secreto vive en el bundle del cliente** (prohibido cualquier `VITE_*` para contraseñas).
  - **Sesión**: el servidor emite una cookie firmada con HMAC-SHA256 (`recommend_admin_session`, TTL 8h, `HttpOnly; SameSite=Lax; Path=/`; `Secure` en producción). El cliente nunca genera ni valida tokens localmente.
  - **Endpoints**: `POST /api/auth/admin/login`, `GET /api/auth/admin/session`, `POST /api/auth/admin/logout` y `POST /api/admin/action` (proxy de acciones críticas con rol de servicio Supabase).
  - Se eliminó por completo el bypass que permitía ingresar como administrador sin ingresar la contraseña correspondiente (`setCurrentUser('admin')` es un no-op; el rol admin se revalida contra el servidor al iniciar la app).

---

## 3. Eliminación de Flujos de Prueba en la Interfaz (UI)
Se depuraron los componentes que contenían botones o simulaciones de prueba:
1. **`src/components/ui/AuthQuickModal.tsx`**:
   - Se eliminaron los botones de "Acceso Rápido Demo" que permitían iniciar sesión simulando perfiles con un clic.
   - Se mantiene únicamente el flujo de autenticación real: ingreso por correo electrónico verificado o mediante proveedores OAuth oficiales (Google y LinkedIn).
2. **`src/components/views/AdminPanelView.tsx`**:
   - Se eliminó la sección de simulación de roles ("Simulador de Usuarios / Switch de Roles").
   - El panel muestra y audita exclusivamente datos reales almacenados en la base de datos.
3. **`src/App.tsx`**:
   - Se eliminaron los parámetros slug por defecto de prueba (ej. `santiago-albarracin`) en el enrutamiento.

---

## 4. Política de Persistencia: Supabase vs LocalStorage
### 4.1. Regla de Persistencia Estricta
**Ninguna entidad de negocio, perfil, turno, disputa ni dato personal de usuarios se persiste en el almacenamiento local del navegador (`localStorage`).**

**Excepción única — credenciales de acceso local (fallback):** las cuentas creadas con correo/contraseña en *este* dispositivo guardan un registro mínimo bajo la clave `recommend_ar_registered_identities` con `{ person_id, email, password_hash }`. Solo se almacena el **hash** pepperizado (`sha256pw$…`), nunca la contraseña en claro ni PII adicional. Este registro es el respaldo del login por contraseña (offline / demo / perfiles seed sin Auth user provisionado). **El camino primario de login por contraseña ya NO depende de él:** con Supabase configurado, `loginUser` verifica las credenciales mediante `supabase.auth.signInWithPassword` (hash bcrypt del lado del servidor de Supabase), por lo que funciona desde cualquier dispositivo.

### 4.2. Función del Almacenamiento Local
- `localStorage` además se utiliza para persistir el token de sesión mínima del usuario autenticado bajo la clave `recommend_ar_session`:
  ```json
  {
    "id": "p_user_123",
    "auth_user_id": "uuid-supabase",
    "email": "usuario@ejemplo.com",
    "name": "Nombre Usuario",
    "role": "person"
  }
  ```
- Al inicializar la aplicación, la función `purgeLegacyStorage()` en `src/lib/storage.ts` borra automáticamente cualquier llave legada del tipo `recommend_ar_state_v*` que pudiera contener datos de pruebas en navegadores de usuarios anteriores.

### 4.3. Login real por correo + contraseña (multidispositivo) y confirmación de email
- **Registro (camino principal — `POST /api/auth/register`)**: tanto "Registro de cliente" como "Nuevo profesional" comparten la misma ruta. El cliente envía `email`, `password`, nombre y campos de perfil; el servidor Node opera con la service-role key y crea la identidad en Supabase Auth + las filas (`persons`, `person_emails`, `person_identities`) **de forma inmediata**. `person_emails` se inserta o actualiza de forma idempotente (busca `person_id`+email antes de insertar) para no acumular duplicados en reintentos.
- **Confirmación de email — distinguir los dos casos:** el servidor acepta un flag `email_confirm` (booleano). El registro de cliente lo envía `false`, de modo que el auth user queda unconfirmed hasta que el usuario confirme el enlace que Supabase envía al correo. El registro de **"Nuevo profesional"** lo envía `true`, porque el flujo de esa vista ya verificó el correo con OTP antes de llegar al servidor; al crear la identidad como confirmada, el profesional puede volver a iniciar sesión con su contraseña de inmediato, sin esperar otro enlace.
  > **Validación propia (independiente de Supabase):** cuando hay mailer configurado + secreto de firma + migración `0012`, el registro crea la identidad de Auth **pre-confirmada** (Supabase no envía correo), marca `person_emails.confirmed = false` para clientes y envía el enlace por el **mailer con failover**. El gate de login pasa a ser `person_emails.confirmed`. Si esa combinación no está disponible, rige el comportamiento de Supabase descrito arriba. Detalle completo en [`EMAIL_Y_NOTIFICACIONES.md`](EMAIL_Y_NOTIFICACIONES.md).
  > **Seguridad / Futura mejora:** como el flag `email_confirm` lo envía el cliente, actualmente el servidor confía en él. Para elevar la garantía, el servidor debería validar el OTP o expedir un token firmado antes de conceder la pre-confirmación. Por ahora el criterio de aceptación fue la consolidación solicitada con la respuesta inmediata de contraseña.
- **Login (`signInWithPassword`)** verifica la contraseña contra Supabase Auth (bcrypt server-side), sin exponer hash ni PII en el cliente y sin depender del dispositivo. Si el correo no está confirmado devuelve `needsEmailConfirmation` y la UI ofrece el reenvío. Ante fallo de credenciales, se conserva como *fallback* la comprobación local `sha256pw` (offline / demo / seed sin Auth user).
- **Fallback off-line / demo (cuando el Node server no está corriendo)**: si la petición a `/api/auth/register` falla con `__SERVER_UNREACHABLE__`, se recurre al path de cliente: `createAuthIdentity` → `signUp`. Con "Confirm email" desactivado, `signUp` devuelve sesión y las filas persisten vía RLS; con "Confirm email" activado, la persistencia queda diferida al primer login confirmado.
- El perfil completo del dueño (incluido `password_hash`) solo se lee del esquema base con sesión activa (`Owner read`); la vista pública `public_persons` sigue ocultando esos campos.

### 4.4. Persistencia en Supabase
Todas las entidades operacionales se leen y persisten de forma segura mediante `src/lib/supabaseService.ts`:
- Perfiles de profesionales y clientes (`persons`) — `persistPerson` construye el payload a
  partir de una **lista blanca** de columnas reales de la tabla. No se esparce el objeto
  `Person` completo: campos solo-cliente sin columna (p. ej. `cv_attachment`) harían que
  PostgREST rechace **todo** el upsert (`PGRST204`) y el guardado se perdería en silencio.
  La foto de perfil se sube al bucket público `avatars` de **Supabase Storage** vía
  `POST /api/storage/upload` (validando magic bytes) y se guarda su URL en `persons.avatar_url`
  (con fallback compatible para URLs heredadas). Ver `docs/PLAYBOOK_TECNICO.md §7`.
- Identidades fiscales/DNI cifrados por hash (`person_identities`)
- Correos electrónicos asociados (`person_emails`) — persistencia idempotente: `persistPersonEmail` (client) y el registro (server) buscan la fila por `person_id`+email y la actualizan en vez de insertar, y la migración `0011_person_emails_dedupe.sql` agrega un índice UNIQUE `(person_id, email)` que bloquea duplicados a nivel de base.
- Roles laborales (`roles`) y horarios de atención (`work_schedules`)
- Títulos y matrículas (`credentials`)
- Avales y Trust Score (`endorsements`, `role_metrics`) — la emisión de avales pasa por
  `POST /api/endorsements` (validación anti auto-aval/duplicado) y el recálculo de
  `role_metrics` es autoritativo en servidor (`src/lib/reputationCalc.ts`) y triggers SQL
  (`0015`), sin upserts directos desde el cliente.
- Solicitudes de turnos y presupuestos (`appointment_requests`, `quote_requests`)
- Conexiones entre usuarios (`user_connections`)
- Documentos probatorios de identidad (`person_verification_docs`) — los archivos subidos se
  almacenan en el bucket privado `verification-docs` de **Supabase Storage** (`POST /api/storage/upload`)
  y se previsualizan mediante URLs firmadas temporales (`POST /api/storage/signed-url` / acción admin
  `sign_storage_url`), persistiendo la referencia con `persistVerificationDoc`.
- Solicitudes de Derecho al Olvido (`privacy_deletion_requests`) — gestionadas exclusivamente
  vía servidor (`POST /api/privacy/deletion-request` y acciones admin `list_deletion_requests` /
  `resolve_deletion_request`), además de la baja directa autenticada (`POST /api/account/delete`).
- Disputas y registros de auditoría (`profile_disputes`, `disputeAuditLogs`)

> **Colas de revisión del admin**: el admin inicia con cookie HttpOnly (sin sesión
> Supabase), por lo que no puede leer filas ajenas desde el cliente. La verificación de
> identidad y la de lugares llegan al panel por **proxy server con service-role**
> (`list_verifications` y `list_place_verifications` en `server.ts` + `adminList*` en
> `adminAuth.ts` + `refreshAdmin*` en `AppContext`). Cualquier operación admin sobre datos
> de terceros va por `POST /api/admin/action`.

### 4.5. Sesión ausente en el dispositivo (email confirmado) y captura de documentos en móvil
- **Email confirmado pero sin sesión Supabase en el dispositivo** (`DashboardView`, pantalla
  "Confirmá tu correo"): además de "Reenviar enlace de confirmación" y "Ya confirmé mi correo
  — Refrescar sesión" (`window.location.reload` cuando ya hay sesión), el usuario puede
  tocar **"Usar otra cuenta"** (logout) o **ingresar su contraseña en el mismo dispositivo**
  (`loginUser(email, password)` → `signInWithPassword`); ante `needsEmailConfirmation` se
  informa y no se revela el dashboard. Todo ocurre sin exponer hash ni PII en el cliente.
- **Captura de DNI/licencia en Android Chrome**: el navegador suele ocultar/suspender la
  página durante la toma de foto y `getUserMedia` no re-adquiere el stream. El modal
  `CameraCaptureModal` combina botones **"Sacar foto"** y **"Galería"** (input de archivo)
  en la misma vista y muestra un error accionable si la cámara no está disponible, en vez
  de quedar en blanco. Se instrumentó un trail de diagnóstico (`src/lib/debugLog.ts`) que
  registra `pagehide`/`page_hidden` y se inspecciona con `?dbg=1` en la URL (overlay con el
  breadcrumb que sobrevive a recargas).

---

## 5. Auditoría de Seguridad y Remediaciones
Durante la revisión de seguridad para puesta en producción se identificaron y solucionaron los siguientes puntos:

| Vulnerabilidad / Hallazgo | Nivel | Remediación Implementada |
| :--- | :---: | :--- |
| **Bypass de credenciales en `loginUser`** | Crítico | Se eliminó el inicio de sesión por coincidencia parcial de texto y se exigió verificación estricta de contraseña para cuentas administrativas. |
| **Ausencia de Rate Limiting en API de backend** | Alto | Se implementó un middleware de limitación de tasa (sliding window rate limiter) en `server.ts` con un tope de 60 peticiones/minuto por IP en rutas `/api/*`. |
| **Cabeceras HTTP ausentes en servidor Express** | Medio | Se configuraron cabeceras defensivas estándar: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin` y `X-XSS-Protection`. |
| **Ataques de tamaño de carga (Payload Inflation)** | Medio | Se restringió el parser JSON en `server.ts` a un máximo de `100kb` por petición. |
| **Validación de longitud de parámetros** | Bajo | Se agregaron validaciones de longitud máxima para consultas de texto (máx 200 caracteres) y Place IDs (máx 250 caracteres). |
| **Persistencia de PII en navegador** | Alto | Se eliminó el volcado completo de estado en `localStorage`, garantizando cumplimiento con la Ley 25.326 de Protección de Datos Personales. |
| **Bypass administrativo en cliente** | Crítico | Sesión de administrador con cookie HMAC-SHA256 emitida por el servidor (`HttpOnly`, `SameSite=Lax`, TTL 8h); el cliente ya no puede elevarse a `admin` sin una cookie servidor válida. |
| **Contraseña / secreto admin en bundle del cliente** | Crítico | Toda credencial administrativa vive únicamente en `server.ts` vía `ADMIN_PASSWORD` / `ADMIN_SESSION_SECRET`; prohibido el prefijo `VITE_` para secretos; sin contraseña por defecto (mínimo 16 caracteres). |
| **OTP débil / código "fábrica" (`123456`, `481920`)** | Alto | `generateSecureOtp()` usa `crypto.getRandomValues` con *rejection sampling* (sin sesgo de módulo); `verifyClaimOtp` exige un desafío activo y consume el desafío en cada verificación exitosa (impide la reutilización). |
| **Almacenamiento de DNI/licencia en texto plano** | Alto | Las identidades nuevas se guardan **solo como hash SHA-256 con separación de dominio** (`sha256$…`, prefijo `recommend.ar:identity:`); el hash es unidireccional, no deriva del algoritmo anterior (`hmac_…_sec`). |
| **RLS (Row Level Security) permisiva** | Alto | Se aplicó RLS estricto: lectura pública solo para datos de catálogo/perfil; tablas PII (`person_identities`, `person_emails`, `person_verification_docs`, `admin_users`, etc.) con lectura únicamente por propietario mediante los helpers `is_person_owner` / `is_place_owner` y escrituras que exigen `auth.uid()` autenticado + verificación de propiedad. |
| **Token de servicio Supabase expuesto** | Alto | El rol de servicio (`SUPABASE_SERVICE_ROLE_KEY`) se consume solo en `server.ts`; el cliente usa exclusivamente `VITE_SUPABASE_ANON_KEY`. |
| **Lectura pública de filas completas de `persons`/`places`** | Alto | Se eliminó el `Public read` sobre las tablas base y se expuso únicamente las vistas de redacción `public_persons` / `public_places` (sin `auth_user_id`, `phones`, direcciones, flags de identidad ni `created_by_person_id`). El dueño autenticado accede a su fila completa vía `Owner read on persons/places`. |
| **Hash de contraseñas sin pepper (diccionario precomputable)** | Medio | `hashPassword` usa un dominio `recommend.ar:password:<PEPPER>:<contraseña>`; el pepper se inyecta en build (`VITE_PASSWORD_PEPPER`, default `recommend.ar.pepper.v1`). Los hashes legados `hmac_` de matrículas fueron migrados a `sha256$` y `hashIdentity` quedó deprecated. |
| **OTP no entregado fuera de banda (solo simulado en cliente)** | Alto | Cuando Supabase está configurado, el OTP se envía por **correo real** mediante `supabase.auth.signInWithOtp` (`shouldCreateUser:false`) y se valida con `verifyOtp`; el código nunca se expone en el DOM. Sin Supabase, se conserva la simulación local para el demo/offline. |
| **Perfiles semilla sin cuentas de Auth reales** | Medio | Nuevo script `scripts/provision_auth_users.ts` (service-role + `DATABASE_URL`) crea las cuentas `auth.users` de las personas precargadas con `demo2026` y realimenta `persons.auth_user_id`, dejando el vínculo consistente con Supabase Auth. |
| **Auto-aprobación de turnos/presupuestos por el solicitante** | Medio | Las políticas UPDATE de `appointment_requests`/`quote_requests` se separaron: el profesional actualiza libremente; el solicitante **solo cancela** (`WITH CHECK status = 'cancelled'`). |
| **`is_place_owner` basado solo en `created_by`** | Medio | La función también reconoce los roles activos `charge_type = 'owner'` y los campos `owner_person_id` / `claimed_by_person_id`. |
| **Escritura de `tax_id_raw`/`national_id_raw`** | Medio | `national_id_raw` nunca se escribe en crudo (solo hashes `sha256$`). `tax_id_raw` (CUIT/CUIL) se persiste únicamente cuando el propio usuario lo confirma desde la extracción de su DNI (frente/dorso) y su visibilidad pública queda atada a `tax_id_is_public`; el seed de DB sigue sembrando `NULL`. |
| **`claimant_dni` sin hash en disputas** | Medio | `submitProfileDispute` persiste `claimant_dni` como hash SHA-256 (el admin la verifica contra documentos); el INSERT de `profile_disputes` exige `auth.uid()`. |
| **IDs/slugs con `Math.random()`** | Bajo | `secureId()` (crypto) reemplaza todos los sufijos de slug e identificadores generados en cliente; el ticket DPO usa `crypto.getRandomValues`. |
| **Degradación de admin por error transitorio de red** | Bajo | La validación de sesión de admin reintenta con *backoff* (hasta 3 intentos) antes de bajar a invitado. |

---

## 6. Variables de Entorno Requeridas para Producción

En el archivo de variables de entorno (`.env`):
```env
# Secreto de sesión de administrador (opcional; si se omite se deriva de ADMIN_PASSWORD)
ADMIN_SESSION_SECRET=UnaCadenaAleatoriaLargaParaFirmarSesiones

# Clave del Administrador de Recommend.ar (server-only, obligatoria, mín. 16 caracteres)
ADMIN_PASSWORD=TuContrasenaSeguraEnProduccion!

# Google Places API (Backend Proxy seguro)
GOOGLE_PLACES_KEY=AIzaSy...

# Supabase (Base de datos y Auth)
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1...

# Supabase Service Role (server-only, NUNCA VITE_*)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1...

# Conexión directa a Postgres (solo scripts de migración/aprovisionamiento)
DATABASE_URL=postgresql://postgres.xxxx:password@aws-0-xx.pooler.supabase.com:5432/postgres

# Pepper de hashing de contraseñas (build-time del frontend; NUNCA el default en prod)
VITE_PASSWORD_PEPPER=recomienda-cambiar-este-valor-en-produccion

# ------------------------------------------------------------------------------
# Correo saliente propio (server-only) — validación de cuentas con failover.
# Ver docs/EMAIL_Y_NOTIFICACIONES.md. Opcional: sin esto, se usa el correo de Supabase.
# ------------------------------------------------------------------------------
MAIL_PROVIDERS=brevo,gmail,sendgrid
MAIL_FROM=Recommend.ar <no-reply@tu-dominio.com>
APP_PUBLIC_URL=https://tu-app.example.com
EMAIL_TOKEN_SECRET=UnaCadenaAleatoriaLargaParaFirmarEnlaces

# Proveedor primario (Brevo SMTP)
MAIL_BREVO_TYPE=smtp
MAIL_BREVO_HOST=smtp-relay.brevo.com
MAIL_BREVO_PORT=587
MAIL_BREVO_USER=tu-login-smtp
MAIL_BREVO_PASS=tu-smtp-key

# Proveedor secundario (Gmail SMTP)
MAIL_GMAIL_TYPE=smtp
MAIL_GMAIL_HOST=smtp.gmail.com
MAIL_GMAIL_PORT=587
MAIL_GMAIL_USER=tu-cuenta@gmail.com
MAIL_GMAIL_PASS=app-password

# Proveedor terciario (SendGrid API)
MAIL_SENDGRID_TYPE=api
MAIL_SENDGRID_API_KEY=SG.xxxx
```

---

## 7. Instrucciones para Despliegue
1. Ejecutar `npm run build` para generar el artefacto compilado del frontend en `dist/` y el bundle del servidor en `dist/server.cjs`.
2. Asegurar que las variables de entorno estén configuradas en el proveedor de hosting o contenedor (Cloud Run / Docker / VPS).
3. Iniciar el servicio con `node dist/server.cjs` (puerto predeterminado: 3000).
4. Migraciones de esquema (desde un entorno con `DATABASE_URL` real apuntando a la base):
   - **Setup inicial**: `npx tsx scripts/run_migrations.ts` — aplica `supabase/complete_setup.sql` (esquema + vistas de redacción + RLS + datos).
   - **Actualización de una base ya desplegada**: `npm run db:migrate` — `scripts/apply_migrations.ts` aplica solo las migraciones de `supabase/migrations/` pendientes (tracking en `schema_migrations`), de forma **incremental y sin resetear datos**. Omite la legada `0007_identity_disputes.sql`. Usar la cadena del **Session pooler** (IPv4); la conexión directa (`db.<ref>.supabase.co`) es solo IPv6 y da `timeout expired` desde redes sin ruta IPv6. Las migraciones son idempotentes (políticas RLS con guard en `pg_policies` — PostgreSQL no admite `CREATE POLICY IF NOT EXISTS`).
   - La migración **`0012_person_emails_confirmation.sql`** habilita la validación de cuentas propia (columna `person_emails.confirmed`). Sin ella, el registro cae al correo nativo de Supabase (ver [`EMAIL_Y_NOTIFICACIONES.md`](EMAIL_Y_NOTIFICACIONES.md)).
5. (Recomendado, una vez por proyecto) Aprovisionar las cuentas de Auth reales de los perfiles pre-cargados:
   `npx tsx scripts/provision_auth_users.ts` — requiere `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y `DATABASE_URL`.
   Crea las cuentas `auth.users` (contraseña `demo2026`, correo confirmado) para los perfiles con email primario y
   actualiza `persons.auth_user_id` con el UUID real, dejando operativo el OTP por correo y el vínculo OAuth/email.

> **Nota sobre el pepper:** el hash de demo (`sha256pw$5cfa2f6a0c5016f86f8583d0ebaaf4a3be394fa80c1711288177f57c936399a2`)
> corresponde al default `recommend.ar.pepper.v1`. Si se define `VITE_PASSWORD_PEPPER` en producción, el hash demo
> deja de coincidir (efecto buscado: el acceso por `demo2026` queda invalidado), pero los hashes de contraseñas ya
> derivados con el pepper anterior no serán verificables — planificar la migración de contraseñas antes de rotarlo.
