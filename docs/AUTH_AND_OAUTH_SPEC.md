# Especificación de Autenticación: Estado Actual y Guía de Integración OAuth Social (Google & LinkedIn OIDC)

Este documento detalla **cómo funciona hoy el registro y login en Recommend.ar**, sus características y limitaciones, así como los **requisitos paso a paso y la arquitectura técnica** para el inicio de sesión social con **Google** y **LinkedIn** mediante **OpenID Connect (OIDC)**.

---

## 1. ¿Cómo Funciona el Registro y Login Hoy en Día?

> **ESTADO (2026-09):** gran parte de la "Visión Objetivo" de la §2 ya está **implementada**:
> OAuth Google/LinkedIn, email confirmado y verificación de contraseñas server-side. Lo que
> sigue describe el **estado real**, no una propuesta.

El sistema combina **Supabase Auth** (proveedor de identidad y sesión) con un estado de sesión en el cliente. La verificación de contraseñas se hace del lado de Supabase (bcrypt server-side); OAuth (Google y LinkedIn OIDC) está integrado vía `supabase.auth.signInWithOAuth`; y el acceso administrativo se valida con una cookie HttpOnly firmada por el servidor.

```
┌────────────────────────────────────────────────────────────────────────┐
│                     FLUJO ACTUAL (Email + OAuth + Admin)               │
└────────────────────────────────────────────────────────────────────────┘
  [Usuario / Visitante]
          │
          ▼
   [AuthQuickModal / Navbar]
          │
          ├── "Registrarse" (cliente / profesional)
          │        └──► POST /api/auth/register (service role)
          │             · Crea auth user en Supabase + filas persons /
          │               person_emails / person_identities
          │             · Cliente: email sin confirmar → enlace por correo
          │             · Profesional: email ya verificado por OTP → identidad
          │               pre-confirmada (email_confirm: true)
          │
          ├── "Iniciar sesión" ──► loginUser(query, password)
          │        · Admin (admin / admin@recommend.ar)
          │             └──► POST /api/auth/admin/login → cookie HttpOnly
          │        · Persona
          │             └──► supabase.auth.signInWithPassword (bcrypt server-side)
          │                  · email no confirmado → needsEmailConfirmation
          │                  · fallback local sha256pw (offline/demo/seed sin Auth user)
          │
          ├── "Continuar con Google"  ──► signInWithGoogle()  (OAuth / OIDC)
          │        └── callback → syncSupabaseAuthUser: concilia o crea la Person por email
          │
          └── "Continuar con LinkedIn" ──► signInWithLinkedIn() (provider 'linkedin_oidc')
                   └── callback → syncSupabaseAuthUser: concilia o crea la Person por email
```

### 1.1 Sesión y Modelo de Datos del Usuario Actual
La sesión activa se almacena en el estado global (`AppContext.tsx` / `AppState['currentUser']`), con un id de sesión mínima persistido en `localStorage` bajo `recommend_ar_session`:

```typescript
currentUser: {
  id: string;              // ID de la persona (ej: 'p_santiago', 'p_user_172588...')
  auth_user_id: string;    // UUID de auth.users de Supabase
  email: string;           // Correo del usuario
  name: string;            // Nombre visible para cabeceras y autorías
  role: 'guest' | 'person' | 'admin'; // Rol de permisos
  person_id?: string;      // Vinculación opcional al perfil profesional o cliente
}
```

> **Regla de persistencia:** no se guardan entidades de negocio, perfiles ni PII en el
> navegador. El rol `admin` solo es válido si la cookie server-side es verificada al iniciar
> la app (ver [`PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md`](PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md)).

### 1.2 Registro (camino principal — `POST /api/auth/register`)
- **Punto de entrada:** "Registro de cliente" o "Nuevo profesional" (comparten la ruta), o al realizar una acción restringida (solicitar un turno, pedir cotización, emitir un aval o revelar teléfonos).
- El servidor, con la **service role key**, crea la identidad en Supabase Auth (`auth.admin.createUser`) y persiste `persons`, `person_emails` y `person_identities` de forma secuencial e inmediata: `persons`/`person_identities` por upsert, y `person_emails` de forma **idempotente** (busca por `person_id`+email y actualiza si existe, para no duplicar filas en reintentos).
- `email_confirm` (booleano estricto): el registro de cliente lo envía `false` (queda *unconfirmed* hasta confirmar el enlace por correo); el de profesional lo envía `true` porque esa vista ya verificó el correo con OTP.
- **Validación propia (opcional, independiente de Supabase):** con `MAIL_*` + `EMAIL_TOKEN_SECRET` + migración `0012`, el servidor crea la identidad **pre-confirmada** (Supabase no envía correo), marca `person_emails.confirmed = false` y manda el enlace por su propio mailer con failover. Ver [`EMAIL_Y_NOTIFICACIONES.md`](EMAIL_Y_NOTIFICACIONES.md).
- Si el correo ya existe → `409` ("Este correo ya está registrado").
- Sin servidor (`__SERVER_UNREACHABLE__`), se cae al path de cliente (`createAuthIdentity` → `signUp`), con persistencia vía RLS o diferida al primer login confirmado.

### 1.3 Inicio de Sesión (`loginUser`)
- **Mecanismo:** correo + **contraseña** (mín. 6 caracteres). No existe login por DNI, nombre/​​apellido ni contraseña vacía.
- Verificación primaria `supabase.auth.signInWithPassword` (bcrypt server-side). Si el correo no está confirmado devuelve `needsEmailConfirmation` y la UI ofrece reenvío. Con validación propia, el gate es `person_emails.confirmed === false` (`undefined`/legado no bloquea).
- *Fallback* local `sha256pw` (hash pepperizado) solo para cuentas offline / demo / seed sin Supabase Auth provisionado.
- Atajo maestro `admin` / `admin@recommend.ar` → `POST /api/auth/admin/login` (validación completa server-side con comparación en tiempo constante) y cookie `recommend_admin_session` (HttpOnly, SameSite=Lax, TTL 8h).

### 1.4 Login Social (OAuth / OIDC) — Implementado
- `signInWithGoogle()` / `signInWithLinkedIn()` en `src/lib/authService.ts`, invocados desde los botones "Continuar con Google" y "Continuar con LinkedIn" de `AuthQuickModal.tsx`.
- El listener `supabase.auth.onAuthStateChange` en `AppContext` (`syncSupabaseAuthUser`) concilia con `Person`:
  - Si existe una Person con ese email → inicia sesión y actualiza avatar/nombre si no tenía foto propia.
  - Si no existe → registra automáticamente un cliente (`profile_type: 'client'`, `verification_level: 1`, plan free) con nombre, apellido, foto y email verificados por el IdP.
- **Importante:** la verificación del IdP acredita el **email**, no la identidad ciudadana: el Nivel 2 solo se alcanza con DNI validado + auditoría documental (OCR/admin).

### 1.5 Reclamo de Perfil Precargado (*Claim Profile*)
- Para los perfiles `seeded` del padrón (ej: Dr. Martín Benítez): el titular ingresa DNI + matrícula, el sistema valida los hashes, envía un **OTP por correo real** (`supabase.auth.signInWithOtp`, `shouldCreateUser: false`) y, al verificarse, asocia el `auth_user_id` del solicitante y cambia el estado de `seeded` a `claimed`. La simulación local del OTP solo queda para el demo/offline.

### 1.6 Limitaciones y Deuda de Seguridad
1. **`email_confirm` lo envía el cliente:** el servidor confía en ese flag para la pre-confirmación rápida del profesional. Mejora futura: validar el OTP o expedir un token firmado antes de conceder la pre-confirmación.
2. **Fallback `sha256pw` local:** mantiene un registro mínimo en `recommend_ar_registered_identities` (solo hash pepperizado de la contraseña, nunca PII ni contraseña en claro); existe para offline/demo y perfiles seed aún sin Auth user provisionado.
3. **Verificación Nivel 2 manual:** depende de la extracción OCR de documentos y del dictamen humano del admin en `AdminPanelView`.

---

## 2. Visión Objetivo: Arquitectura OAuth 2.0 / OpenID Connect (OIDC)

> **ESTADO:** la visión de esta sección está **implementada** vía Supabase Auth (ver §1 y §5
> guía). Las secciones 2–4 describen la arquitectura y los requisitos de consola (GCP/LinkedIn)
> que siguen siendo vigentes para mantener la configuración de los providers.

Integrar **Google** y **LinkedIn** mediante **OpenID Connect (OIDC)** permite:
- **Verificación instantánea de email:** Garantiza que el correo pertenece efectivamente a la persona autenticada (`email_verified: true`).
- **Registro en 1 solo clic:** Importación automática de Nombre, Apellido, Email y Foto de Perfil (`picture`).
- **Autenticación profesional (LinkedIn):** Fundamental para Recommend.ar, ya que otorga credibilidad inmediata a perfiles profesionales y colegas que emiten avales.
- **Seguridad robusta:** Emisión de tokens de sesión JWT con refresco automático y validación contra Identity Providers (IdP) de clase mundial.

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                    ARQUITECTURA DE INTEGRACIÓN SOCIAL OIDC                      │
└─────────────────────────────────────────────────────────────────────────────────┘

     [Cliente Web / Recommend.ar]
               │
               ├───────────────────┬───────────────────┐
               ▼                   ▼                   ▼
      [Email tradicional]    [Login con Google]   [Login con LinkedIn]
                                  (OIDC)              (OIDC v2)
                                   │                   │
                                   ▼                   ▼
                     ┌───────────────────────────────────────┐
                     │         IdP: Google / LinkedIn        │
                     │  - Pantalla de Consentimiento         │
                     │  - Devuelve Authorization Code / IDT  │
                     └───────────────────────────────────────┘
                                   │
                                   ▼
              ┌──────────────────────────────────────────────────┐
              │           CAPA DE AUTENTICACIÓN & SESIÓN         │
              │                                                  │
              │  Opción A (Nativa): Supabase Auth (OAuth/OIDC)   │
              │  Opción B: Servidor Node Express (/api/auth)     │
              └──────────────────────────────────────────────────┘
                                   │
                                   ▼
        ┌──────────────────────────────────────────────────────────────┐
        │                 CONCILIACIÓN DE CUENTAS                      │
        │                                                              │
        │ 1. ¿Existe 'Person' con ese email?                           │
        │    ├── SÍ ──► Vincula oauth_id y loguea sesión               │
        │    └── NO ──► Crea nuevo 'Person' (nombre, apellido, foto)   │
        │                                                              │
        │ 2. ¿Es un profesional precargado (Seeded)?                   │
        │    └── SÍ ──► Certifica titularidad de casilla y agiliza     │
        │               el reclamo del perfil (Claim Nivel 1/2)        │
        └──────────────────────────────────────────────────────────────┘
```

---

## 3. Requisitos para Integrar Login con Google (OAuth 2.0 / OIDC)

Google utiliza el protocolo estándar **OpenID Connect Core 1.0** sobre OAuth 2.0.

### 3.1 Requisitos en Google Cloud Console
1. **Crear / Seleccionar un Proyecto** en [Google Cloud Console](https://console.cloud.google.com/).
2. **Configurar la Pantalla de Consentimiento OAuth (*OAuth Consent Screen*)**:
   - Tipo de usuario: **Externo** (*External*).
   - Nombre de la aplicación: `Recommend.ar`.
   - Correo electrónico de asistencia del usuario y de contacto del desarrollador.
   - Logotipo oficial de la aplicación.
   - Dominios autorizados: el dominio donde correrá la app (ej: `recommend.ar`, el subdominio de Cloud Run o `localhost`).
3. **Definir los Scopes OIDC requeridos**:
   - `openid`: Para recibir el token de identidad JWT (`id_token`).
   - `https://www.googleapis.com/auth/userinfo.email`: Para acceder al correo del usuario y si está verificado.
   - `https://www.googleapis.com/auth/userinfo.profile`: Para obtener nombre, apellido y foto de avatar.
4. **Crear Credenciales OAuth 2.0 (Tipo Aplicación Web)**:
   - **Orígenes de JavaScript autorizados**:
     - `http://localhost:3000` (desarrollo local)
     - `https://ais-dev-qjfulnuxng2353gh7uobrf-325978556639.us-west2.run.app` (preview / dev container)
     - Dominio de producción.
   - **URIs de redireccionamiento autorizadas (*Redirect URIs*)**:
     - Si se utiliza **Supabase Auth**: `https://<ID-PROYECTO-SUPABASE>.supabase.co/auth/v1/callback`
     - Si se utiliza **Backend Propio (Express)**: `https://<DOMINIO>/api/auth/callback/google` o ruta SPA `/auth/callback`.
5. **Datos obtenidos que se deben resguardar**:
   - `GOOGLE_CLIENT_ID`: Identificador público del cliente.
   - `GOOGLE_CLIENT_SECRET`: Clave secreta (debe mantenerse **exclusivamente en servidor o en el panel de Supabase**, nunca exponerse en el bundle cliente con prefijo `VITE_`).

### 3.2 Payload del Token OIDC devuelto por Google
Al autenticarse, Google entrega un `id_token` firmado por sus certificados JWKS con los siguientes datos esenciales:
```json
{
  "iss": "https://accounts.google.com",
  "sub": "109823487192837492817",
  "email": "usuario@gmail.com",
  "email_verified": true,
  "name": "Mariana Rodríguez",
  "given_name": "Mariana",
  "family_name": "Rodríguez",
  "picture": "https://lh3.googleusercontent.com/a/..."
}
```

---

## 4. Requisitos para Integrar Login con LinkedIn mediante OpenID Connect

> ⚠️ **Nota Crítica sobre LinkedIn:**  
> LinkedIn depreció sus antiguos endpoints de perfil v2 (`r_liteprofile` y `r_emailaddress`). La única forma actual y oficial de integrar inicio de sesión es mediante **"Sign In with LinkedIn using OpenID Connect"**.

### 4.1 Requisitos en LinkedIn Developer Portal
1. **Crear una Cuenta de Desarrollador** e ingresar en [LinkedIn Developer Portal](https://www.linkedin.com/developers/).
2. **Crear una App**:
   - Nombre de la aplicación: `Recommend.ar`.
   - **Página de Empresa de LinkedIn (Requisito Obligatorio de LinkedIn):** LinkedIn exige asociar la app a una *LinkedIn Company Page* oficial de la cual se tenga rol de administrador.
   - Logo cuadrado de la aplicación (100x100 px).
   - URL de políticas de privacidad y términos y condiciones.
3. **Solicitar el Producto OIDC**:
   - Ir a la pestaña **"Products"**.
   - Buscar **"Sign In with LinkedIn using OpenID Connect"** y hacer clic en **"Request access"** (la aprobación suele ser inmediata una vez verificada la página de empresa).
4. **Configurar Parámetros de Autenticación (Pestaña "Auth")**:
   - **Authorized Redirect URLs for your app**:
     - Para **Supabase Auth**: `https://<ID-PROYECTO-SUPABASE>.supabase.co/auth/v1/callback`
     - Para **Backend Propio**: `https://<DOMINIO>/api/auth/callback/linkedin`
5. **Scopes OIDC que habilita este producto**:
   - `openid`: Identificador persistente del miembro (`sub`).
   - `profile`: Acceso a nombre, apellido, idioma y foto de perfil.
   - `email`: Correo electrónico principal verificado del usuario.
6. **Datos obtenidos que se deben resguardar**:
   - `LINKEDIN_CLIENT_ID`: Identificador público del cliente.
   - `LINKEDIN_CLIENT_SECRET`: Secreto primario del cliente (Primary Client Secret).

### 4.2 Payload del Token OIDC devuelto por LinkedIn
Endpoint de UserInfo OIDC (`https://api.linkedin.com/v2/userinfo`):
```json
{
  "sub": "782bbb2e-a628-45a2-97cf-8982347101",
  "name": "Dr. Fernando Morales",
  "given_name": "Fernando",
  "family_name": "Morales",
  "picture": "https://media.licdn.com/dms/image/v2/...",
  "email": "fernando.morales@hospitalaleman.org.ar",
  "email_verified": true
}
```

---

## 5. Estrategia Técnica Recomendada: Vía Supabase Auth

Dado que la aplicación **ya utiliza `@supabase/supabase-js`** y posee conexión con base de datos PostgreSQL, la vía más limpia, estándar y segura es habilitar ambos proveedores en **Supabase Auth**:

### ¿Por qué Supabase Auth?
1. **Cero mantenimiento de refresh tokens:** Supabase gestiona automáticamente el ciclo de vida de tokens JWT, rotación de claves y cookies de sesión seguras.
2. **Soporte nativo para Google y LinkedIn (OIDC):** Solo se ingresan el `Client ID` y `Client Secret` en el panel de Supabase (`Authentication -> Providers`).
3. **Unificación de usuarios:** Supabase provee la tabla `auth.users` y maneja automáticamente la vinculación de identidades múltiples (ej. si el usuario entra un día con Google y otro con LinkedIn usando el mismo email).

### 5.1 Flujo en el Código Frontend (React)

```typescript
// En src/lib/authService.ts
import { supabase } from './supabase';

export async function signInWithGoogle() {
  if (!supabase) throw new Error('Supabase no está configurado');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function signInWithLinkedIn() {
  if (!supabase) throw new Error('Supabase no está configurado');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'linkedin_oidc', // Proveedor nativo OpenID Connect de LinkedIn
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      scopes: 'openid profile email',
    },
  });
  if (error) throw error;
  return data;
}
```

### 5.2 Conciliación con el Modelo de Datos de Recommend.ar

Cuando el callback de OAuth regresa a la aplicación:
```typescript
// Listener en AppContext.tsx
supabase.auth.onAuthStateChange(async (event, session) => {
  if (event === 'SIGNED_IN' && session?.user) {
    const user = session.user;
    const email = user.email!;
    const fullName = user.user_metadata.full_name || `${user.user_metadata.given_name || ''} ${user.user_metadata.family_name || ''}`.trim();
    const avatarUrl = user.user_metadata.avatar_url || user.user_metadata.picture;
    const provider = user.app_metadata.provider; // 'google' | 'linkedin_oidc'

    // 1. Buscar si ya existe una Person con este email
    let person = state.persons.find((p) => 
      state.personEmails.some((pe) => pe.person_id === p.id && pe.email.toLowerCase() === email.toLowerCase())
    );

    if (!person) {
      // 2. Si no existe, registrar automáticamente como cliente
      const firstName = user.user_metadata.given_name || fullName.split(' ')[0] || 'Usuario';
      const lastName = user.user_metadata.family_name || fullName.split(' ').slice(1).join(' ') || 'Registrado';
      
      const res = registerUser({
        first_name: firstName,
        last_name: lastName,
        email: email,
      });

      if (res.personId) {
        // Actualizar avatar con la foto provista por Google/LinkedIn
        if (avatarUrl) {
          updateBasicInfo(res.personId, { avatar_url: avatarUrl });
        }
      }
    } else {
      // 3. Si ya existía, iniciar sesión inmediatamente
      setCurrentUser(person.id);
      
      // Actualizar avatar si no tenía foto personalizada
      if (avatarUrl && (!person.avatar_url || person.avatar_url.includes('unsplash'))) {
        updateBasicInfo(person.id, { avatar_url: avatarUrl });
      }
    }
  }
});
```

---

## 6. Impacto en los Flujos Específicos de Recommend.ar

| Flujo | Beneficio con Google OAuth | Beneficio con LinkedIn OIDC |
| :--- | :--- | :--- |
| **Reserva de Turnos Médicos / Citas** | Registro instantáneo del paciente sin fricción; el profesional recibe un email verificado para enviar confirmación. | Validación de pacientes corporativos o profesionales. |
| **Emisión de Avales de Reputación (Endorsements)** | Previene creación de bots y avales falsos ya que Google valida la cuenta. | **Máximo impacto:** Acredita que quien avala es un colega real con trayectoria laboral comprobable en LinkedIn. |
| **Reclamo de Perfiles Precargados (Camino A)** | Si el email del padrón coincide con el de la cuenta de Google, se certifica la titularidad inmediata. | Permite validar la especialidad o lugar de trabajo actual cotejándolo con el puesto en LinkedIn. |
| **Conexiones y Seguimiento de Profesionales** | Persistencia multidispositivo automática ligada al identificador único social. | Sincronización natural de redes de networking profesional. |

---

## 7. Resumen de Credenciales y Variables Requeridas

> La funcionalidad OAuth ya está activa en la implementación. Los steps configuran Supabase en
> **Authentication → Providers**. La UI (botones de Google/LinkedIn en `AuthQuickModal`) y la
> reconciliación con `Person` ya existen (ver §1.4).

Para activar la funcionalidad en el entorno, se deben declarar las siguientes variables de configuración:

```env
# Configuración Supabase (Base actual)
VITE_SUPABASE_URL=https://<tu-proyecto>.supabase.co
VITE_SUPABASE_ANON_KEY=<tu-anon-key>

# Credenciales OAuth Google
# (Se configuran en el panel de Supabase Auth o en variables del servidor)
GOOGLE_CLIENT_ID=XXXXX-XXXXXXXXXXXXXXXX.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-XXXXXXXXXXXXXXXXXXXXXXXX

# Credenciales OIDC LinkedIn
# (Se configuran en el panel de Supabase Auth o en variables del servidor)
LINKEDIN_CLIENT_ID=XXXXXXXXXXXXXX
LINKEDIN_CLIENT_SECRET=XXXXXXXXXXXXXXXX
```

### Componentes de UI a Actualizar
1. **`AuthQuickModal.tsx`**:
   - Agregar divisor `"O continúa con"` y dos botones prominentes:
     - Botón **"Continuar con Google"** (con logo oficial de Google).
     - Botón **"Continuar con LinkedIn"** (con logo oficial de LinkedIn y color corporativo `#0a66c2`).
2. **`Header.tsx`**:
   - Botón directo de Login Social en la barra superior para visitantes no identificados.
3. **`ClaimProfileModal.tsx`**:
   - Opción: *"Verificar titularidad al instante con tu cuenta de LinkedIn o Google institucional"*.
