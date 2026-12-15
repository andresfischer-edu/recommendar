# Correo saliente, validación de cuentas y notificaciones

**Estado: implementado.** Documento operativo de la capa de correo de Recommend.ar. Describe el
estado real del código (`src/server/mailer.ts`, `src/server/emailValidation.ts`, `server.ts`).

> Motivación: el correo de validación de cuentas no debe depender de Supabase Auth ni de su SMTP
> (límites bajos: 2/hora por defecto, sólo a correos del equipo del proyecto). Por eso la app
> envía **su propio** correo por una capa agnóstica del proveedor, con **failover** entre varios
> proveedores, y persiste el estado de confirmación en su propia base (`person_emails.confirmed`).

---

## 1. Piezas

| Pieza | Archivo | Rol |
| --- | --- | --- |
| Mailer con failover | `src/server/mailer.ts` | Recibe un mensaje y lo entrega por el primer proveedor disponible (SMTP o API HTTP). No conoce Supabase ni el negocio. |
| Validación por token | `src/server/emailValidation.ts` | Tokens **HMAC-SHA256 sin estado** (no requieren DB) + plantilla del correo. |
| Endpoints | `server.ts` | `POST /api/auth/register`, `GET /api/auth/confirm-email`, `POST /api/auth/resend-confirmation`, `GET /api/mail/status`, `POST /api/mail/test`. |
| Estado de confirmación | `person_emails.confirmed` | `false` = pendiente; `true` = confirmada (o legado). Migración `supabase/migrations/0012_person_emails_confirmation.sql`. |
| Gate de login | `src/context/AppContext.tsx` | Bloquea el login cross-device sólo cuando `confirmed === false` (lo demás no bloquea). |
| Aviso de resultado | `src/App.tsx` (`EmailConfirmationBanner`) | Lee `?emailConfirmed=1` / `?emailConfirmError=...` al volver del enlace. |
| Reenvío | `src/lib/supabaseService.ts` (`resendOwnEmailConfirmation`) | Intenta el servicio propio y cae al reenvío de Supabase si no está activo. |

---

## 2. Arquitectura del mailer (failover)

El envío intenta los proveedores **en el orden configurado**: si el primario falla (error de red,
timeout, `4xx/5xx`, credenciales), se pasa al secundario, y así sucesivamente. Sólo si **todos**
fallan se lanza `MailDeliveryError` (con el detalle de cada intento).

- **Timeout por intento**: `MAIL_TIMEOUT_MS` (por defecto `8000`). Se aplica con `AbortController`
  en los proveedores HTTP y con `connectionTimeout`/`greetingTimeout`/`socketTimeout` en SMTP.
- **Circuit breaker en memoria**: tras 3 fallos consecutivos, un proveedor se saltea durante 60 s
  (evita pagar el timeout completo en cada envío mientras está caído). Si **todos** están en
  cooldown, se intenta igual (nunca se bloquea el envío por completo).
- **Proveedores soportados** por `TYPE`:

| `TYPE` | Campos requeridos | Notas |
| --- | --- | --- |
| `smtp` | `HOST`, `PORT`, opcional `SECURE`, `USER`, `PASS` | Vía [nodemailer](https://nodemailer.com/). `SECURE` por defecto `true` en puerto 465. |
| `brevo` | `API_KEY` | API transaccional v3 (`POST https://api.brevo.com/v3/smtp/email`). |
| `resend` | `API_KEY` | `POST https://api.resend.com/emails`. |
| `sendgrid` | `API_KEY` | `POST https://api.sendgrid.com/v3/mail/send`. |
| `console` | — | Sólo imprime en el log del servidor. Útil en desarrollo. |

> Para un failover **real**, los proveedores deben ser de **infraestructuras distintas** (p. ej.
> Brevo + Mailjet + SendGrid). Dos cuentas del mismo proveedor comparten su caída.
>
> **Mailjet** se integra vía `TYPE=smtp` (host `in-v3.mailjet.com`, puerto `587`; `USER` = API Key,
> `PASS` = Secret Key). No requiere un transporte propio.

---

## 3. Configuración (variables de entorno, server-only)

| Variable | Descripción |
| --- | --- |
| `MAIL_PROVIDERS` | Orden de intentos, separados por coma: `brevo,gmail,sendgrid`. |
| `MAIL_FROM` | Remitente `"Nombre <mail@dominio>"`. El dominio debe estar verificado (SPF/DKIM). |
| `MAIL_FROM_NAME` | Nombre del remitente si `MAIL_FROM` es sólo una dirección. |
| `MAIL_TIMEOUT_MS` | Timeout por intento (por defecto `8000`). |
| `APP_PUBLIC_URL` | URL pública para armar los enlaces (en local, `http://localhost:3000`). |
| `EMAIL_TOKEN_SECRET` | Secreto ≥16 chars para firmar los enlaces. Si falta, usa `ADMIN_SESSION_SECRET` y luego `ADMIN_PASSWORD`. |
| `EMAIL_CONFIRM_TTL_HOURS` | Validez del enlace (por defecto `24`, máximo 14 días). |
| `MAIL_<NOMBRE>_TYPE` | Tipo del proveedor (`smtp`\|`brevo`\|`resend`\|`sendgrid`\|`console`). |
| `MAIL_<NOMBRE>_HOST/PORT/SECURE/USER/PASS` | Campos SMTP. |
| `MAIL_<NOMBRE>_API_KEY` | Campos de proveedores HTTP. |

`<NOMBRE>` se normaliza a mayúsculas y `[^A-Z0-9]` → `_` (p. ej. `mi-smtp` → `MAIL_MI_SMTP_*`).

### Ejemplo (Brevo primario, Mailjet secundario, SendGrid terciario)

```dotenv
MAIL_PROVIDERS="brevo,mailjet,sendgrid"
MAIL_FROM="Recommend.ar <no-reply@tu-dominio.com>"
APP_PUBLIC_URL="https://tu-app"
EMAIL_TOKEN_SECRET="una-cadena-larga-y-aleatoria"

MAIL_BREVO_TYPE="smtp"
MAIL_BREVO_HOST="smtp-relay.brevo.com"
MAIL_BREVO_PORT="587"
MAIL_BREVO_USER="tu-login-smtp"
MAIL_BREVO_PASS="tu-smtp-key"          # clave SMTP (xsmtpsib-...), no la API key

MAIL_MAILJET_TYPE="smtp"
MAIL_MAILJET_HOST="in-v3.mailjet.com"
MAIL_MAILJET_PORT="587"
MAIL_MAILJET_USER="tu-api-key"         # API Key de Mailjet
MAIL_MAILJET_PASS="tu-secret-key"      # Secret Key de Mailjet

MAIL_SENDGRID_TYPE="api"
MAIL_SENDGRID_API_KEY="SG.xxxx"
```

`MAIL_PROVIDERS="console"` permite probar el flujo completo **sin SMTP real** (los correos se
imprimen en la consola del servidor).

---

## 4. Flujo de validación de cuenta

1. **Registro** (`POST /api/auth/register`). Si la validación propia está activa:
   - crea la identidad en Supabase Auth **pre-confirmada** (`email_confirm: true`) → Supabase **no**
     envía su propio correo;
   - guarda `person_emails.confirmed = false`;
   - genera un token firmado y envía el correo por el mailer (failover).
   - La respuesta agrega `pendingEmailConfirmation: true` y `confirmationEmailSent` (`false` si
     ningún proveedor pudo entregar; el usuario puede reenviar).
2. **Enlace**. El correo apunta a `GET /api/auth/confirm-email?token=...`. El servidor verifica la
   firma y la expiración, marca `person_emails.confirmed = true` (+ `confirmed_at`) y sincroniza
   `email_confirm: true` en Supabase Auth (para usuarios legados). Luego **redirige** a la app con
   `?emailConfirmed=1` (o `?emailConfirmError=<motivo>`).
3. **Gate de login**. Al iniciar sesión con contraseña, si la casilla primaria tiene
   `confirmed === false` el login cross-device se bloquea con el aviso "tu correo aún no fue
   confirmado" (y se ofrece reenviar). `undefined` (filas legadas) **no** bloquea.
4. **Reenvío** (`POST /api/auth/resend-confirmation`): genera un token nuevo y reenvía. Respuesta
   uniforme (no revela si la casilla existe) y como máximo **un correo por minuto** por casilla.

> **Degradación segura**: si no hay mailer configurado, o falta el secreto, o la migración `0012`
> no está aplicada, la validación propia queda **desactivada** y el registro usa el correo nativo de
> Supabase (comportamiento anterior). Nada se rompe.

### ¿Hay que tocar Supabase?

Para el flujo propio, **no** es imprescindible: las cuentas nuevas se crean pre-confirmadas en Auth
y el envío lo hace el mailer propio. Recomendado, además, en el dashboard de Supabase:

- **Authentication → Providers → Email → Confirm email = OFF**. Evita que Supabase intente enviar su
  propio correo por caminos legados (registro desde el cliente/OAuth) y tratar a las cuentas como
  auto-confirmadas. Con esto, el gate pasa a ser 100 % nuestro (`person_emails.confirmed`).
- **Authentication → URL Configuration**: definir `Site URL` y `Redirect URLs`.
- El SMTP propio de Supabase deja de ser necesario (podés quitarlo).

---

## 5. Migración de base de datos (`0012`)

`supabase/migrations/0012_person_emails_confirmation.sql` es aditiva e idempotente:

- agrega `person_emails.confirmed` (default `true`) y `confirmed_at`;
- **backfill**: marca `confirmed = true` todas las filas históricas (no bloquea a usuarios ya
  registrados);
- índice por `lower(email)` para confirmar/reenviar.

Aplicación:

```bash
# Opción A: con DATABASE_URL real
npm run db:migrate

# Opción B: pegar el contenido en el SQL Editor de Supabase
```

Sin la migración, el flujo propio no se activa (degradación segura, ver §4).

---

## 6. Diagnóstico y pruebas

| Herramienta | Uso |
| --- | --- |
| `GET /api/mail/status` | Devuelve `mailerConfigured`, `ownEmailValidation`, remitente y nombres/tipos de proveedores (sin secretos). |
| `POST /api/mail/test` | **Solo admin**: `{ "to": "..." }` envía un correo de prueba por el failover y devuelve `provider` + `attempts`. |
| `MAIL_PROVIDERS="console"` | Prueba local sin SMTP: imprime los correos en la consola del server. |
| `npm test` | Incluye regresiones del mailer (parseo, failover, circuit breaker), de los tokens (firma/expiración/manipulación) y del cableado en `server.ts`/`AppContext.tsx`. |

---

## 7. Seguridad y límites

- **Secretos server-only**: `EMAIL_TOKEN_SECRET`, `MAIL_*_PASS`, `MAIL_*_API_KEY` nunca salen del
  servidor ni se exponen por la API. Sólo `VITE_*` llega al bundle del cliente.
- **Tokens**: HMAC-SHA256 con comparación en **tiempo constante**; incluyen `pid`, correo
  normalizado, `purpose`, `iat` y `exp`. Se rechazan si la firma no coincide o si expiraron.
- **Anti-enumeración**: el reenvío responde siempre `success` y tiene cooldown de 1 minuto.
- **Rate limit**: el límite global de `/api` (60 req/min por IP) sigue aplicando.
- **Límites**: SMTP/API responden "aceptado", no "entregado". Los rebotes asíncronos requieren
  webhooks del proveedor (fuera del alcance actual). Gmail SMTP ≈ 500/día; SES exige dominio
  verificado; Brevo free ≈ 300/día.
- **`.env` git-ignorado**: no se commitea; la plantilla pública es `.env.example`. El archivo
  *untracked* `"githubpath ghp … .txt"` contiene un token y **no debe commitearse**.

---

## 8. Referencias

- Endpoints: [`API_REFERENCIA.md`](API_REFERENCIA.md) §3.
- Autenticación/OAuth: [`AUTH_AND_OAUTH_SPEC.md`](AUTH_AND_OAUTH_SPEC.md).
- Persistencia y variables de entorno: [`PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md`](PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md).

---

## 9. Registro de lo implementado (estado al 2026-10-12)

> Esta sección es un **registro de trabajo**: qué se construyó, dónde vive cada pieza y cómo se
> verificó. El estado de configuración queda **a medio activar** a propósito (ver §10).

### 9.1 Correo propio con failover y validación de cuentas — commit `2905730`

Implementación completa de la capa de correo **independiente de Supabase** y la validación de
cuentas por token propio.

| Área | Archivo | Cambio |
| --- | --- | --- |
| Mailer con failover | `src/server/mailer.ts` | **Nuevo.** Parseo de proveedores, transportes SMTP (nodemailer) y API HTTP, timeout por intento y circuit breaker en memoria. |
| Tokens y plantilla | `src/server/emailValidation.ts` | **Nuevo.** Tokens HMAC-SHA256 sin estado, `resolveEmailSecret` y plantilla del correo de confirmación. |
| Migración | `supabase/migrations/0012_person_emails_confirmation.sql` | **Nueva.** `confirmed` / `confirmed_at`, backfill e índice `lower(email)` (ver §5). |
| Endpoints | `server.ts` | Registro consciente de la validación propia; `GET /api/auth/confirm-email`, `POST /api/auth/resend-confirmation`, `GET /api/mail/status`, `POST /api/mail/test`. Helpers `ownEmailValidationActive`, `checkConfirmedColumn`, `issueConfirmationEmail`. |
| Gate de login | `src/context/AppContext.tsx` | Bloquea el login cross-device sólo si `confirmed === false`; ofrece reenviar. |
| Servicio cliente | `src/lib/supabaseService.ts` | `resendOwnEmailConfirmation`, campo `confirmationEmailSent` en el resultado del registro, `fetchOwnPersonWithSession`. |
| UI | `src/components/ui/AuthQuickModal.tsx`, `src/App.tsx` | Mensaje de registro pendiente y banner `EmailConfirmationBanner` (`?emailConfirmed` / `?emailConfirmError`). |
| Tipos | `src/types.ts` | `PersonEmail.confirmed?` / `confirmed_at?`. |
| SQL generado | `scripts/generate_supabase_sql.ts`, `supabase/schema.sql`, `supabase/complete_setup.sql` | Se regenera desde el generador (no editar el SQL a mano). |
| Deps | `package.json` | `nodemailer` (prod) y `@types/nodemailer` (dev). |
| Docs | `docs/EMAIL_Y_NOTIFICACIONES.md` (**nuevo**), `docs/API_REFERENCIA.md`, `docs/PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md`, `docs/AUTH_AND_OAUTH_SPEC.md`, `docs/README.md`, `README.md`, `AGENTS.md`, `.env.example`. |

**Comportamiento clave:** la función **se autodetecta**. Sólo se activa si se cumplen las **tres**
condiciones (mailer configurado + secreto disponible + columna `confirmed` presente). Si falta
cualquiera, cae al comportamiento anterior (correo nativo de Supabase) sin romper nada.

### 9.2 Estandarización de proveedores: Brevo + Mailjet — commit `2bd782e`

Se reescribió la sección de correo del `.env` **local** (que está git-ignorado, no se commitea) para
usar el esquema `MAIL_*`:

- `MAIL_PROVIDERS="brevo,mailjet"` (failover entre dos infraestructuras distintas).
- **Primario — Brevo (SMTP)**: `smtp-relay.brevo.com:587`, con el login SMTP y la **clave SMTP**
  (`xsmtpsib-…`), no la API key.
- **Secundario — Mailjet (SMTP)**: `in-v3.mailjet.com:587` (se integra vía `TYPE=smtp`, sin código
  nuevo), con **credenciales pendientes** de completar (§10, paso 3).
- `EMAIL_TOKEN_SECRET` generado (cadena aleatoria de 64 chars) y `APP_PUBLIC_URL="http://localhost:3000"`.
- Se conservó `brevo_mcp_api_key`, marcada como **sólo MCP** (el mailer no la usa).

También se actualizaron `.env.example` y §2/§3 de este documento con el ejemplo de Mailjet.

### 9.3 Verificación ejecutada

| Prueba | Comando / método | Resultado |
| --- | --- | --- |
| Tipos | `npm run lint` | Sin errores. |
| Pruebas | `npm test` | **2053 passed, 0 failed** (incluye regresiones del mailer, tokens y cableado). |
| Build | `npm run build` | OK (vite + esbuild). |
| Smoke test en vivo | `npm run dev` + `curl` a los endpoints | Boot OK; token inválido → `302 ?emailConfirmError=malformed`; token válido → `302 ?emailConfirmed=1`; reenvío sin mailer → `__MAILER_DISABLED__`; `/api/mail/test` sin sesión → `401`. |
| Config parseada | `GET /api/mail/status` | `mailerConfigured: true`, `ownEmailValidation: false`, proveedores `[BREVO, MAILJET]` (ambos `smtp`). |

### 9.4 Estado actual (por qué aún no envía)

- ✅ Mailer configurado y reconociendo **Brevo + Mailjet**.
- ⛔ `ownEmailValidation: false` porque la columna `person_emails.confirmed` **todavía no existe** en
  la base desplegada (falta aplicar la migración `0012`, §10 paso 1). Mientras tanto el registro
  sigue usando el correo nativo de Supabase.
- ⛔ `MAIL_FROM` apunta a un **remitente placeholder** sin verificar → los envíos reales fallarían.
- ⛔ Las credenciales de **Mailjet** siguen como placeholder.

### 9.5 Trabajo relacionado (fuera del correo)

- **Fix de persistencia de perfil** — commit `028b4e6`: la foto y el teléfono del panel profesional
  ahora se guardan en Supabase y sobreviven a las recargas. Causas: (1) `persistPerson` enviaba
  campos sólo-cliente y PostgREST devolvía `PGRST204`; (2) una carrera con el auth-sync pisaba la
  fila real. Fix: lista blanca de columnas reales de `persons` + lectura de la fila real con
  `fetchOwnPersonWithSession()` antes de materializar. **Pendiente de verificar en el navegador**
  (§10, paso 8).

---

## 10. Pasos pendientes (acción del usuario)

> Todo lo del lado del **servidor y el cliente ya está implementado y commiteado** en `main`. Lo que
> queda son pasos de **infraestructura/credenciales** que sólo puede hacer el usuario.

### Paso 1 — Aplicar la migración `0012` (obligatorio)

Sin esto, la validación propia nunca se activa. Opciones:

- **A. SQL Editor de Supabase** (recomendado si no tenés `DATABASE_URL` real). Abrí el proyecto
  → *SQL Editor* → *New query* → pegá y ejecutá:

  ```sql
  ALTER TABLE person_emails
    ADD COLUMN IF NOT EXISTS confirmed BOOLEAN DEFAULT true;

  ALTER TABLE person_emails
    ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;

  UPDATE person_emails
  SET confirmed = true
  WHERE confirmed IS NULL;

  CREATE INDEX IF NOT EXISTS idx_person_emails_lower_email
    ON person_emails (lower(email));
  ```

- **B. CLI**: con un `DATABASE_URL` real en `.env`, ejecutar `npm run db:migrate`.

Verificación: `GET /api/mail/status` debe pasar a `"ownEmailValidation": true` (una vez hechos los
pasos 2 y 3).

### Paso 2 — Definir un remitente verificado (obligatorio para enviar)

1. En **Brevo**: *Senders & Domains* → verificá el dominio (SPF/DKIM) o al menos el remitente.
2. En **Mailjet**: *Sender domains / Addresses* → verificá el dominio o el remitente.
3. En `.env`, reemplazá el placeholder:

   ```dotenv
   MAIL_FROM="Recommend.ar <no-reply@TU-DOMINIO-VERIFICADO.com>"
   ```

   El **mismo remitente debe estar verificado en los dos proveedores** para que el failover funcione.

### Paso 3 — Completar las credenciales de Mailjet

En `.env`, reemplazá los placeholders (API Key y Secret Key de
https://app.mailjet.com/account/apikeys):

```dotenv
MAIL_MAILJET_USER="TU_API_KEY_DE_MAILJET"
MAIL_MAILJET_PASS="TU_SECRET_KEY_DE_MAILJET"
```

> Alternativa: si por ahora sólo querés Brevo, quitá `mailjet` de `MAIL_PROVIDERS`
> (`MAIL_PROVIDERS="brevo"`) mientras completás las credenciales.

### Paso 4 — (Opcional, recomendado) Ajustes en Supabase Auth

En el dashboard de Supabase:

1. **Authentication → Providers → Email → Confirm email = OFF**. Así Supabase no envía su propio
   correo y el gate queda 100 % propio (`person_emails.confirmed`).
2. **Authentication → URL Configuration**: definí `Site URL` y `Redirect URLs` con la URL real.
3. El **SMTP propio de Supabase** deja de ser necesario (podés quitarlo).

### Paso 5 — Verificar el mailer con el servidor levantado

```bash
npm run dev
```

- `GET /api/mail/status` → esperá `mailerConfigured: true` y `ownEmailValidation: true`.
- `POST /api/mail/test` con sesión de admin y `{ "to": "tu-correo@real" }` → debe devolver
  `{ provider, attempts }` y llegarte el correo. Si Brevo falla y Mailjet responde, `provider` será
  `MAILJET` (failover funcionando).

> Para probar **sin SMTP real**: poné `MAIL_PROVIDERS="console"` y mirá la consola del servidor.

### Paso 6 — Probar el flujo completo de registro

1. Registrá una cuenta nueva con un correo real.
2. Debe llegarte el correo de confirmación **desde tu remitente** (no desde Supabase).
3. Abrí el enlace → la app vuelve con `?emailConfirmed=1` y el banner de éxito.
4. Intentá iniciar sesión **antes** de confirmar → debe bloquear con el aviso de reenvío.
5. Probá **reenviar** (con cooldown de 1 minuto).

### Paso 7 — Subir los cambios

```bash
git push origin main   # los commits 2905730 y 2bd782e aún no están pusheados
```

### Paso 8 — (Relacionado) Verificar el fix de persistencia de perfil

- En el panel profesional, guardá **foto y teléfono**, recargá la página y confirmá que persisten.
- La fila del perfil profesional `p_user_1789491297096` fue pisada por el bug anterior: hay que
  **volver a cargar** foto/teléfono una vez.

### Checklist rápido

- [ ] Migración `0012` aplicada (§10 paso 1)
- [ ] `MAIL_FROM` con remitente/dominio verificado en Brevo **y** Mailjet (§10 paso 2)
- [ ] Credenciales de Mailjet completas, o `mailjet` fuera de `MAIL_PROVIDERS` (§10 paso 3)
- [ ] (Opcional) `Confirm email = OFF` + URLs en Supabase (§10 paso 4)
- [ ] `GET /api/mail/status` con `mailerConfigured` y `ownEmailValidation` en `true` (§10 paso 5)
- [ ] Correo de prueba recibido (§10 paso 5)
- [ ] Registro + confirmación + gate + reenvío probados (§10 paso 6)
- [ ] `git push origin main` (§10 paso 7)
- [ ] Fix de perfil verificado en el navegador (§10 paso 8)
