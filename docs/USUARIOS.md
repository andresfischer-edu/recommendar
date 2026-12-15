# Usuarios y Cuentas de Acceso — Recommend.ar

Este documento lista todos los usuarios de prueba precargados en el sistema con los cuales puedes iniciar sesión de forma inmediata para probar cada uno de los roles y flujos de la plataforma.

---

## ⚡ Acceso Rápido: Tabla de Credenciales

El inicio de sesión se realiza por **correo electrónico + contraseña** (no existe login por DNI ni
por nombre: el **DNI no es un identificador de login**, solo un dato de identidad para Nivel 2).
Todas las cuentas demo comparten la contraseña **`demo2026`** (`DEMO_PASSWORD` en
`src/data/seedData.ts`). También se puede ingresar con **Google** o **LinkedIn** (botones OAuth del
login) o **registrando una cuenta nueva** con un correo real.

> Las cuentas de catálogo operan con Auth users provisionados en Supabase (`scripts/provision_auth_users.ts`)
> o, si no están sincronizados, con un *fallback* local hash `sha256pw` (pepperizado). El **Super Administrador**
> se valida siempre server-side con `ADMIN_PASSWORD` (cookie HttpOnly `recommend_admin_session`).

| Usuario | Rol / Tipo de Perfil | Login (email + contraseña) | Nivel / Plan | Qué puedes probar |
| :--- | :--- | :--- | :--- | :--- |
| **Super Administrador** | Administrador de Plataforma | `admin@recommend.ar` (o `admin`) + `ADMIN_PASSWORD` del `.env` | Admin Master | Auditoría de documentación (identidad N2 y credenciales), habilitaciones de lugares, aprobación de nuevas profesiones. |
| **Dr. Santiago Albarracín** | Profesional Médico Cardiólogo | `santiago.albarracin@recommend.ar` + `demo2026` | Nivel 2 • Plan Pro | Gestión completa de agenda y turnos, consultorios, credenciales, widgets de perfil. |
| **Dra. Luciana Varela** | Profesional Odontóloga | `luciana.varela@dentalnorte.com.ar` + `demo2026` | Nivel 2 • Plan Pro | Consultorio propio (Clínica Odontológica Norte, CABA), turnos y medios de pago. |
| **Lic. Florencia Morales** | Profesional Psicóloga Clínica | `lic.moralesflorencia@gmail.com` + `demo2026` | Nivel 1 • Plan Free | Agenda de turnos, solicitud de ascenso a Nivel 2 subiendo título universitario. |
| **Arq. Joaquín Rossi** | Profesional Arquitecto | `joaquin-rossi@recommend.ar` + `demo2026` | Nivel 1 • Plan Free | Configuración de servicios de arquitectura, vinculación a nuevos estudios y proyectos. |
| **Carlos Gómez** | Cliente / Evaluador de Comunidad | `carlos-gomez@recommend.ar` + `demo2026` | Cliente Activo | Emitir avales (10 dimensiones), reservar citas médicas y seguir profesionales favoritos. |
| **Dr. Martín Benítez** | Perfil Precargado de Padrón | *Sin login directo* — reclamo con DNI `28990123` y Matrícula `MP 03890` | Seeded (Padrón) | Probar el flujo **"Reclamar Perfil"** desde el botón de la barra de navegación. |
| **Modo Invitado / Visitante** | Sin Sesión | Cerrar sesión en el menú de usuario | Guest | Exploración pública, filtros de búsqueda y restricción de contacto con modal de registro. |

---

## 📋 Detalle de Cada Cuenta y Capacidades

### 1. Super Administrador (Recommend.ar)
- **Login (email + contraseña)**: `admin@recommend.ar` (o `admin`) + valor de `ADMIN_PASSWORD` en `.env` (no `demo2026`)
- **Rol**: Super Administrador con acceso al panel de backoffice (`/admin` o botón **"Admin"** en la barra de navegación).
- **Acciones que puedes probar**:
  - **Auditoría de Documentación Nivel 2**: Revisar y aprobar/rechazar los DNI (frente y dorso) que otorgan el sello de verificación, y los documentos de títulos/certificaciones que validan credenciales.
  - **Habilitaciones de Establecimientos**: Auditar registros sanitarios y habilitaciones municipales de clínicas y consultorios.
  - **Moderación de Profesiones**: Aprobar o fusionar ramas y profesiones nuevas propuestas por la comunidad.
  - **Gestión de Cuentas**: Concesión manual de planes Pro y desbloqueo de perfiles bloqueados por sospecha de suplantación.

---

### 2. Dr. Santiago Albarracín (Cardiólogo — Nivel 2 Pro)
- **Login (email + contraseña)**: `santiago.albarracin@recommend.ar` + `demo2026` (DNI `32456789` solo para identidad/N2)
- **Especialidad**: Ecocardiografía Doppler y Electrocardiografía / Arritmias.
- **Establecimiento**: *Instituto Cardiovascular San Lucas* (Posadas, Misiones).
- **Acciones que puedes probar**:
  - **Mi Dashboard — Reputación y Avales**:
    * Explorar el **panel de desglose del Trust Score** con la fórmula compuesta oficial (70% dimensiones con contracción bayesiana $C=3, \mu_0=75$, 15% madurez de volumen y 15% verificación).
    * **Gestión de Camino B**: Confirmar o rechazar solicitudes de validación de vínculo institucional pendientes enviadas por colegas o pacientes (`EvaluationRequest`), observando el recálculo instantáneo del score.
    * **Invitar a Validar Vínculos**: Enviar invitaciones directas a colegas o pacientes para certificar relaciones de trabajo o atención previas.
    * **Bandeja de Avales**: Filtrar entre *Todas*, *Verificadas* y *Avales Sociales*, revisando la tasa de reelección y los testimonios de 500 caracteres.
  - **Agenda de Turnos**: Confirmar, reprogramar o rechazar solicitudes de citas enviadas por pacientes.
  - **Lugares de Atención**: Crear nuevos roles, editar consultorios, configurar métodos de pago y obras sociales (OSDE, Swiss Medical, Galeno).
  - **Horarios de Atención**: Agregar o eliminar franjas horarias semanales con validación anti-solapamiento.
  - **Credenciales Académicas**: Añadir títulos de posgrado, residencias médicas y certificaciones.
  - **Personalización de Perfil**: Reordenar widgets de presentación, enlaces de WhatsApp Business, Instagram y LinkedIn.

---

### 3. Dra. Luciana Varela (Odontóloga — Nivel 2 Pro)
- **Login (email + contraseña)**: `luciana.varela@dentalnorte.com.ar` + `demo2026` (DNI `35123999` solo para identidad/N2)
- **Especialidad**: Implantología, Prótesis Fijas y Ortodoncia Invisible.
- **Establecimiento**: *Clínica Odontológica Norte* (Av. Santa Fe 3420, CABA).
- **Acciones que puedes probar**:
  - Gestión de su clínica propia como titular y prestadora directa.
  - Visualización del perfil público con **TrustScoreBadge interactivo** (abrir modal con desglose de la fórmula 70/15/15) y listado segmentado de avales con filtro Verificadas / Avales Sociales.
  - Configuración de cobros en cuotas sin interés y recepción de transferencias bancarias.

---

### 4. Lic. Florencia Morales (Psicóloga Clínica — Nivel 1 Free)
- **Login (email + contraseña)**: `lic.moralesflorencia@gmail.com` + `demo2026` (DNI `36789123` solo para identidad/N2)
- **Especialidad**: Terapia Cognitivo Conductual (TCC) para jóvenes y adultos.
- **Establecimiento**: *Espacio Psicológico Integral* (Posadas).
- **Acciones que puedes probar**:
  - Probar la experiencia de un profesional en **Nivel 1** (plan básico gratuito).
  - Enviar solicitud de verificación a **Nivel 2** cargando frente y dorso del DNI, y adjuntar títulos/credenciales para su auditoría por separado.
  - Gestión de sus sesiones agendadas de psicología y recepción de avales de pacientes.

---

### 5. Arq. Joaquín Rossi (Arquitecto Proyectista — Nivel 1 Free)
- **Login (email + contraseña)**: `joaquin-rossi@recommend.ar` + `demo2026` (DNI `31445678` solo para identidad/N2)
- **Especialidad**: Arquitectura Bioclimática y Viviendas Unifamiliares Sostenibles.
- **Acciones que puedes probar**:
  - Edición de biografía profesional e información de contacto técnico.
  - Creación de un nuevo estudio de arquitectura como lugar de atención.
  - Invitar a contratistas, colegas o clientes a validar vínculos profesionales en Camino B.

---

### 6. Carlos Gómez (Cliente / Evaluador de la Comunidad)
- **Login (email + contraseña)**: `carlos-gomez@recommend.ar` + `demo2026`
- **Rol**: Paciente / Cliente registrado.
- **Acciones que puedes probar**:
  - **Emitir Avales Multicamino (`EndorseFlowView`)**:
    * Abrir el perfil del Dr. Santiago Albarracín o de cualquier otro profesional y hacer clic en **"Recomendar Profesional"**.
    * **Probar Camino A (Turno Verificado)**: Si tiene turno completado en la plataforma, el sistema lo detecta automáticamente y vincula el aval al turno, computando para el Trust Score.
    * **Probar Camino B (Vínculo Profesional)**: Definir tipo de vínculo (Colega, Paciente histórico, etc.), institución (ej: Sanatorio Central), cargo y fechas para generar una solicitud de validación.
    * **Probar Camino C (Aval Social)**: Emitir un testimonio nominal público y transparente sin afectar la fórmula algorítmica.
    * **Responder Reelección**: Marcar "¿Volverías a atenderte o trabajar con él/ella? [Sí / No]".
    * **Redactar Testimonio**: Cargar observaciones de hasta 500 caracteres.
    * **Configurar Visibilidad**: Alternar entre aval público y aval estadístico anónimo.
  - **Solicitud de Turnos**: Solicitar una cita médica desde el perfil público de un prestador eligiendo consultorio, fecha y horario.
  - **Libreta Personal de Conexiones**: Seguir a profesionales favoritos y agregar notas privadas sobre ellos.

---

### 7. Dr. Martín Benítez (Caso Especial: Reclamo de Perfil del Padrón Oficial)
- **Estado**: Perfil precargado de padrón médico oficial (*Seeded*), **sin titular asignado todavía**.
- **Datos para probar el Reclamo**:
  - **DNI**: `28990123`
  - **Matrícula Profesional**: `MP 03890`
- **Cómo probarlo**:
  1. Dirígete a la barra superior y haz clic en **"Reclamar Perfil"**.
  2. Busca *"Martín Benítez"* o ingresa su DNI/matrícula.
   3. El sistema verificará los datos contra el padrón público y enviará un código OTP real por correo vía `supabase.auth.signInWithOtp` (en el demo/offline puede quedar simulado, ej. `849201`).
  4. Confirma el código para reclamar la titularidad inmediata de la cuenta.

---

## 🚀 Cómo Iniciar Sesión en la Aplicación

1. Haz clic en el botón **"Iniciar Sesión"** ubicado en la esquina superior derecha de la barra de navegación (o en el menú si estás en un dispositivo móvil).
2. Selecciona la pestaña **"Ya tengo Cuenta"**.
3. Escribe el **correo** y la **contraseña** de la cuenta (las demo usan `demo2026`; el admin usa `ADMIN_PASSWORD`). El DNI y el nombre **no** son identificadores de login.
4. Haz clic en **"Iniciar Sesión"**. También puedes usar los botones **"Continuar con Google"** o **"Continuar con LinkedIn"**.
5. ¡Listo! La barra superior se actualizará con tu nombre, avatar y rol, permitiéndote navegar a **"Mi Dashboard"**, ver tus citas o acceder al panel de **"Admin"**.

Ver más en [`README.md`](README.md) y [`AUTH_AND_OAUTH_SPEC.md`](AUTH_AND_OAUTH_SPEC.md).
