# Documentación de Flujos del Sistema — Recommend.ar

Este documento detalla de manera exhaustiva la arquitectura funcional, los actores involucrados, los modelos de datos y cada uno de los flujos operativos implementados en la plataforma **Recommend.ar**.

---

## 1. Visión General y Arquitectura del Sistema

**Recommend.ar** es una plataforma de reputación profesional verificada y portabilidad de prestigio. Su objetivo central es permitir que profesionales independientes y prestadores de servicios construyan un perfil digital confiable, respaldado por avales de clientes reales, verificaciones de identidad oficial y métricas objetivas distribuidas en 10 dimensiones de calidad de servicio.

### 1.1 Actores del Sistema

| Actor | Descripción | Capacidades Principales |
| :--- | :--- | :--- |
| **Visitante / Paciente Invitado** | Usuario no autenticado que explora el directorio. | Buscar profesionales y establecimientos, ver perfiles públicos, solicitar turnos o revelar teléfonos (dispara modal de acceso). |
| **Cliente / Usuario Autenticado** | Paciente o cliente registrado en el sistema. | Avalar profesionales, solicitar turnos, seguir a sus profesionales favoritos, gestionar sus citas agendadas. |
| **Profesional Registrado** | Prestador titular con cuenta verificada. | Gestionar su Dashboard, consultorios, horarios, credenciales académicas, responder turnos y compartir su perfil. |
| **Administrador del Sistema** | Rol con privilegios de backoffice. | Auditar documentos de identidad (Nivel 2), validar establecimientos, moderar profesiones propuestas y desbloquear cuentas. |

### 1.2 Modelo de Datos Central

```
   ┌─────────────┐         1..N         ┌─────────────┐
   │   Person    ├──────────────────────┤    Role     │
   └──────┬──────┘                      └──────┬──────┘
          │                                    │
          │ 1..N                               │ N..1
          ▼                                    ▼
   ┌─────────────┐                      ┌─────────────┐
   │ Credential  │                      │    Place    │
   └─────────────┘                      └─────────────┘
          │
          │ 1..N
          ▼
   ┌─────────────┐                      ┌───────────────────┐
   │ Endorsement ├──────────────────────┤ EvaluationRequest │
   └──────┬──────┘       (Camino B)     └───────────────────┘
          │
          │ 0..1
          ▼
   ┌────────────────────┐
   │ AppointmentRequest │ (Camino A)
   └────────────────────┘
```

- **Person (`Person`)**: Entidad raíz del individuo (nombre, apellido, slug, avatar, biografía, nivel de verificación, estado del perfil, etc.).
- **Role (`Role`)**: Vinculación de un profesional con un establecimiento (`Place`) y una profesión (`RefProfession`). Contiene modalidades de pago, coberturas médicas, duración de turnos y especialidades.
- **Place (`Place`)**: Establecimiento físico o virtual de atención (clínica, consultorio privado, centro médico). Posee un score de verificación propio.
- **Endorsement (`Endorsement`)**: Recomendación emitida por un evaluador con puntajes de 1 a 100 en 10 dimensiones estandarizadas. Contiene:
  - `verification_source`: `'appointment' | 'confirmed_relationship' | 'none'`.
  - `appointment_id` (Camino A: turno comprobable en plataforma).
  - `evaluation_request_id` (Camino B: vínculo profesional certificado).
  - `counts_toward_trust_score`: Booleano estricto que habilita el cómputo en el Trust Score.
  - `relationship_type`: Rol del evaluador (`patient`, `colleague`, `employer`, etc.).
  - `organization_or_place`, `role_at_time`, `started_at`, `ended_at`.
  - `would_work_again`: Métrica binaria de reelección.
  - `comments`: Testimonio fundamentado de hasta 500 caracteres.
  - `visibility`: `'public' | 'anonymous'`.
- **EvaluationRequest (`EvaluationRequest`)**: Solicitud de validación de vínculo laboral/institucional entre dos usuarios para certificar un aval en Camino B. Estados: `pending`, `confirmed`, `declined`.
- **AppointmentRequest (`AppointmentRequest`)**: Reserva de turno con ciclo de vida (pendiente, confirmada, reprogramada, rechazada).
- **UserConnection (`UserConnection`)**: Relación de seguimiento y libreta personal de profesionales de un cliente.

---

## 2. Flujo 1: Búsqueda, Exploración y Descubrimiento

Este flujo permite a cualquier persona encontrar profesionales calificados según su ubicación, especialidad, cobertura médica y nivel de reputación.

```
[Visitante]
    │
    ├──► Página de Inicio (`HomeLandingView`)
    │        └── Barra de búsqueda rápida / Carrusel de destacados / Filtros por rubro
    │
    └──► Directorio y Búsqueda Avanzada (`SearchExploreView`)
             │
             ├── Parámetros de Filtro:
             │    - Texto libre (nombre, apellido, palabra clave)
             │    - Rama profesional (Salud, Legal, Tecnología, etc.)
             │    - Profesión específica y especialidades
             │    - Provincia y Ciudad
             │    - Cobertura médica / Obra social aceptada
             │    - Umbral mínimo de Trust Score (0 a 100)
             │    - Filtro estricto: Solo Verificados Nivel 2
             │
             ├── Modos de Visualización:
             │    ├── Tarjetas de cuadrícula (Grid cards)
             │    └── Mapa Geográfico Interactivo (`InteractiveDirectoryMap`)
             │         └── Pines georreferenciados con avatar y acceso directo al perfil
             │
             └── Selección de Profesional ──► Redirección a Perfil Público (`/es/p/[slug]`)
```

---

## 3. Flujo 2: Perfil Profesional Público y Conversión

El perfil público (`/es/p/[slug]`) es la carta de presentación oficial del profesional. Está diseñado para inspirar confianza inmediata y facilitar el contacto directo.

### 3.1 Componentes del Perfil Público

1. **Encabezado y Verificación**:
   - Foto de perfil optimizada y nombre completo.
   - Insignia de verificación ciudadana / profesional:
     - **Nivel 1 (Básico)**: Identidad digital confirmada por DNI y correo.
     - **Nivel 2 (Identidad Verificada)**: DNI (frente y dorso) auditado por el admin; las credenciales (títulos/matrículas) se verifican por separado.
   - **Insignia Interactiva de Trust Score (`TrustScoreBadge`)**:
     - Exhibe el puntaje compuesto oficial (0 a 100) y la etiqueta "Verificado".
     - Al hacer clic, despliega un **Modal de Desglose Matemático Transparente**, explicando en tiempo real el valor de los 3 componentes (70% Desempeño Bayesiano en Dimensiones, 15% Madurez de Volumen y 15% Nivel de Verificación), así como el efecto del shrinkage ($C=3, \mu_0=75$) y la tasa neta de reelección.

2. **Reputación y Gráfico Radar (10 Dimensiones)**:
   - Visualización SVG interactiva de radar con las 10 métricas objetivas (Puntualidad, Comunicación, Relación Precio/Calidad, Efectividad, Trato y Calidez, Transparencia y Honestidad, Idoneidad, Disponibilidad, Organización y Fidelización).
   - Destacados de fortalezas superiores y áreas de oportunidad calculadas algorítmicamente.

3. **Métricas de Rendimiento y Decisión (`StatsWidget`)**:
   - Indicadores de total de avales divididos en Verificados vs. Avales Sociales.
   - Porcentaje de Reelección: tasa de evaluadores que respondieron afirmativamente a *"¿Volverías a atenderte o trabajar con él/ella?"*.
   - Barra de progreso de madurez de muestra evaluativa (hasta 10 evaluaciones verificadas).

4. **Listado Segmentado de Avalistas (`EndorsersWidget`)**:
   - **Pestañas de Filtrado**:
     - *Todas*: Muestra la totalidad de avales recibidos.
     - *Verificadas*: Filtra únicamente avales formalmente comprobados (Camino A y B) que inciden en el Trust Score.
     - *Avales Sociales*: Muestra testimonios nominales y comunitarios.
   - **Píldoras de Fuente de Verificación**:
     - Badge verde `Turno Verificado` (Camino A).
     - Badge azul `Vínculo Profesional Confirmado` (Camino B), exhibiendo la organización y cargo desempeñado.
     - Badge gris `Aval Social` (Camino C).
   - **Métricas por Reseña**: Indicador visual de reelección ("Recomienda volver a trabajar / atenderse"), sliders dimensionales y comentarios testimoniales fundamentados (hasta 500 caracteres).

5. **Consultorios y Lugares de Atención**:
   - Tarjetas por cada rol activo mostrando dirección, teléfono verificado, horarios semanales, medios de pago aceptados y coberturas médicas.
   - Acceso al mapa del consultorio (`PlaceMapModal`).

6. **Credenciales y Títulos Verificados**:
   - Listado ordenado de títulos universitarios, postgrados, residencias médicas, certificaciones y premios.

### 3.2 Acciones Clave del Perfil

```
[Usuario en Perfil Público]
    │
    ├──► [Revelar Teléfono]:
    │       ├── Si está autenticado: Muestra el número completo y botón directo a WhatsApp.
    │       └── Si es invitado: Abre el modal de inicio de sesión (`AuthQuickModal`).
    │
    ├──► [Solicitar Turno]:
    │       ├── Abre el modal de reserva (`AppointmentBookingModal`).
    │       └── Permite seleccionar consultorio, fecha, horario y notas.
    │
    ├──► [Guardar Profesional]:
    │       └── Agrega al profesional a la lista de "Mis Profesionales" con notas privadas.
    │
    ├──► [Recomendar]:
    │       └── Redirige al flujo de evaluación (`EndorseFlowView`).
    │
    └──► [Compartir Perfil]:
            └── Abre el modal de compartir (`ShareProfileModal`):
                 ├── Copiar enlace directo
                 ├── Compartir en WhatsApp, Telegram, LinkedIn, X, Correo
                 └── Descargar Código QR en alta resolución (PNG)
```

---

## 4. Flujo 3: Agendamiento y Gestión de Turnos

Este flujo coordina la solicitud de citas entre pacientes y profesionales con retroalimentación en tiempo real.

```
       PACIENTE                                            PROFESIONAL
          │                                                     │
1. En Perfil Público hace clic en                               │
   "Solicitar Turno"                                            │
          │                                                     │
2. Completa formulario:                                         │
   - Consultorio / Lugar                                        │
   - Fecha deseada                                              │
   - Hora estimada                                              │
   - Motivo / Notas breves                                      │
          │                                                     │
3. Envía solicitud ────────────────────────────────────────────►│
   (Estado: 'pending')                                          │ 4. Recibe notificación en su
          │                                                        Dashboard -> Pestaña "Turnos"
          │                                                     │
          │                                                     ├── [Aprobar Turno] ────────┐
          │                                                     │   (Estado: 'approved')    │
          │                                                     │                           │
          │                                                     ├── [Rechazar Turno] ───────┤
          │                                                     │   (Estado: 'rejected')    │
          │                                                     │                           │
          │                                                     └── [Reprogramar Turno] ────┤
          │                                                         - Propone nueva fecha   │
          │                                                         - Propone nueva hora    │
          │                                                         (Estado: 'rescheduled') │
          │                                                                                 │
5. Visualiza el estado actualizado en su sección de citas ◄─────────────────────────────────┘
```

---

## 5. Flujo 4: Evaluación y Portabilidad de Prestigio (Endorsement Flow)

El motor de evaluación de Recommend.ar garantiza transparencia total al estructurar las recomendaciones a través de 3 caminos de verificación diferenciados, impidiendo la autoevaluación y distinguiendo el peso estadístico de cada aval.

```
[Usuario Evaluador] Accede a `/recommend/[slug]` (vía enlace directo o QR en consultorio)
   │
   ▼
¿El usuario ha iniciado sesión?
   ├── NO ──► Se abre `AuthQuickModal` para identificarse con DNI/email en un clic.
   └── SÍ ──► Continúa al flujo.
   │
   ▼
Validaciones Previas de Integridad:
   ├── ¿El evaluador es el mismo profesional? ──► DENEGADO (Bloqueo de auto-recomendación).
   └── ¿Ya evaluó a este profesional en esta especialidad? ──► DENEGADO (Un único aval por rol).
   │
   ▼
1. Análisis Automático de Elegibilidad (`getEvaluationEligibility`):
   ├── ¿Tiene turno atendido en la plataforma? ──► Camino A preseleccionado con badge verde.
   ├── ¿Tiene solicitud de vínculo confirmada o pendiente? ──► Camino B sugerido.
   └── Sin antecedentes en plataforma ──► Camino B o Camino C disponible a elección.
   │
   ▼
2. Selección y Configuración de la Vía de Verificación:
   ├── CAMINO A: Turno Verificado (cita en plataforma)
   │    └── Vincula `appointment_id` real. Impacto: SÍ computa en el Trust Score.
   ├── CAMINO B: Vínculo Profesional o Laboral Confirmado
   │    ├── Selecciona Tipo de Vínculo: Colega, Paciente/Cliente, Empleador, etc.
   │    ├── Indica Organización / Institución (ej: Sanatorio Central, Estudio Jurídico).
   │    ├── Cargo o rol desempeñado en ese período.
   │    ├── Fechas de inicio y fin (o tilde "Actualmente").
   │    └── Si ya estaba confirmado: Aplica inmediatamente al Trust Score.
   │        Si es nueva relación: Crea `EvaluationRequest` (queda pendiente de confirmación).
   └── CAMINO C: Aval Social / Comunitario
        └── Testimonio nominal. Se indica con transparencia que NO altera el Trust Score.
   │
   ▼
3. Evaluación en las 10 Dimensiones:
   - Sliders continuos de 1 a 100 organizados por categorías (Atención, Pericia, Ética, etc.).
   │
   ▼
4. Decisión de Reelección y Testimonio:
   - Pregunta clave: "¿Volverías a atenderte o trabajar con este profesional? [Sí / No]".
   - Comentarios testimoniales fundamentados (hasta 500 caracteres).
   - Selector de Visibilidad: Aval Público (con nombre y avatar) o Aval Estadístico (anónimo).
   │
   ▼
5. Confirmación, Persistencia y Recálculo:
   - Persistencia inmutable del registro `Endorsement`.
   - Ejecución del recálculo matemático de `RoleMetrics`:
     * Ponderación por recencia ($w_i$).
     * Contracción bayesiana sobre las 10 dimensiones ($D_{\text{bayesiano}}$, $C=3, \mu_0=75$).
     * Componente de volumen ($V_{\text{volumen}}$, saturación en 10).
     * Componente de ratio de verificación ($N_{\text{verificación}}$).
     * Fórmula compuesta: $\text{Trust Score} = 0.70 \times D + 0.15 \times V + 0.15 \times N$.
   - Modal de Recibo con desglose transparente del impacto y redirección al perfil.
```

---

## 6. Flujo 5: Onboarding — Camino A: Reclamar Perfil de Padrón

Para profesionales cuyos datos básicos fueron precargados a partir de registros públicos o padrones profesionales oficiales (perfiles en estado `seeded`).

```
[Profesional Titular]
   │
1. Accede a "Reclamar Perfil" (`ClaimProfileView`)
   │
2. Búsqueda y Localización:
   - Ingresa nombre, apellido o selecciona su ficha precargada.
   │
3. Validación de Identidad (Paso 1):
   - Ingresa su su email número de DNI 
   - El sistema valida el hash criptográfico contra los datos precargados.
   - Mecanismo Anti-Fuerza Bruta:
     * Máximo 3 intentos fallidos permitidos.
     * Si supera los 3 intentos: El perfil se bloquea por seguridad y se registra la IP.
   │
4. Verificación Telefónica 2FA (Paso 2):
   - El sistema muestra el teléfono asociado enmascarado (ej: +54 9 11 •••• 4321).
   - Se genera y despacha un código OTP numérico de 6 dígitos con tiempo de expiración.
   - El profesional introduce el código recibido.
   │
5. Creación de Credenciales de Acceso (Paso 3):
   - El profesional define su correo electrónico y contraseña definitivos.
   - El perfil cambia de estado a `claimed` y `active`.
   - Se inicia sesión automáticamente y se redirige al **Dashboard Profesional**.
```

---

## 7. Flujo 6: Onboarding — Camino B: Registro de Nuevo Profesional

Para aquellos profesionales que no figuran en ningún padrón precargado y desean crear su presencia desde cero.

```
[Nuevo Profesional]
   │
1. Accede a "Nuevo Profesional" (`RegisterProfessionalView`)
   │
2. Paso 1 — Datos Personales:
   - Nombre, Apellido, Correo electrónico y Contraseña.
   │
3. Paso 2 — Rama y Profesión:
   - Selección de Rama (Salud, Leyes, Arquitectura, etc.).
   - Selección de Profesión existente o solicitud de nueva profesión personalizada
     (queda en estado `pending` para moderación del administrador).
   │
4. Paso 3 — Identificación Profesional:
   - Número de documento (DNI) y Matrícula o Licencia.
   │
5. Paso 4 — Primer Consultorio o Lugar de Trabajo:
   - Nombre del consultorio, dirección, teléfono y coberturas aceptadas.
   │
6. Alta Inmediata:
   - Se genera el `slug` URL único (ej: `/es/p/mariana-lopez`).
   - Se inicializa el perfil en estado `registered` con Verificación Nivel 1.
   - Se crea el primer `Role` y se abre el Dashboard para completar biografía y foto.
```

---

## 8. Flujo 7: Autenticación y Control de Sesión

### 8.1 Modal de Autenticación Centralizado (Patrón Singleton)
Toda la autenticación de la plataforma se gestiona a través de una única instancia de `AuthQuickModal` montada en la raíz (`App.tsx`).

- **Garantía Anti-Superposición**: Ninguna vista secundaria monta ventanas modales de autenticación propias. Si una acción requiere estar autenticado (ej: agendar un turno o emitir un voto), invoca `openAuthModal({ onSuccess })`.
- **Secuencia de Cierre Limpia**: Al autenticarse con éxito, el modal de acceso se cierra primero y de inmediato se ejecuta el callback correspondiente sin colisión visual.

### 8.2 Comportamiento de la Barra de Navegación (`Navbar`)
- **Usuario No Autenticado (Invitado)**:
  - Muestra accesos directos destacados: **"Reclamar Perfil"** y **"Registrar Profesional"**.
  - Botón "Ingresar" que abre el modal de acceso rápido.
- **Usuario Autenticado**:
  - Oculta automáticamente los botones de "Reclamar Perfil" y "Registrar Profesional".
  - Muestra avatar del usuario, indicador de rol, acceso directo al Dashboard y opción de Cerrar Sesión.

---

## 9. Flujo 8: Dashboard Integral del Profesional

El panel de control permite al profesional gestionar íntegramente su práctica y su reputación.

### 9.1 Pestañas del Dashboard

| Pestaña | Funcionalidad Detallada |
| :--- | :--- |
| **Resumen (`overview`)** | Métricas clave, evolución del Trust Score, checklist interactivo de perfil completo, gráfico radar y accesos rápidos. |
| **Perfil (`profile`)** | Edición de datos biográficos, **carga optimizada de fotos** (redimensionamiento inteligente con Center-Crop en Canvas), selección de avatares, administración de teléfonos de contacto, identidad fiscal (CUIT/CUIL, con autocompletado desde la extracción del DNI), preferencias de contacto (CTA) y visibilidad pública/privada. |
| **Compartir Perfil** | Botón accesible que abre `ShareProfileModal` para difundir el perfil por WhatsApp, redes, enlace o QR descargable en PNG. |
| **Consultorios (`places`)** | Alta de nuevos consultorios o clínicas, tipo de cargo (titular, empleado), duración de turnos, medios de pago y obras sociales admitidas. |
| **Horarios (`schedules`)** | Configuración de días y franjas horarias de atención por consultorio, con detección automática y advertencia visual de superposiciones (*overlaps*). |
| **Credenciales (`credentials`)** | Carga de títulos universitarios, postgrados y diplomas. Control de orden de aparición y visibilidad pública. |
| **Reputación y Avales (`endorsements`)** | **Centro integral de confianza**: <br>1. *Panel de Fórmula Oficial*: Desglose en tiempo real de los 3 pilares del Trust Score (70% Desempeño Bayesiano con $C=3$ y $\mu_0=75$, 15% Madurez de Volumen y 15% Nivel de Verificación). <br>2. *Gestión de Vínculos (Camino B)*: Bandeja de entrada para confirmar o declinar solicitudes de evaluación de colegas y pacientes (`EvaluationRequest`), además de modal para invitar a certificar relaciones profesionales. <br>3. *Bandeja de Avales*: Filtros dinámicos (Todos / Verificados / Avales Sociales), distintivos de fuente (Turno, Vínculo, Social), indicador de reelección y testimonios fundamentados. |
| **Turnos (`appointments`)** | Gestión integral de agenda en tres vistas: <br>1. *Solicitudes Recibidas*: Aprobación, reprogramación con contraoferta horaria y rechazo de citas entrantes. <br>2. *Bloqueo de Disponibilidad*: Configuración de ausencias temporales o periódicas (fechas puntuales, recesos vacacionales, días fijos o meses completos) con motivo visible para pacientes. <br>3. *Mis Turnos Solicitados*: Seguimiento y cancelación directa de turnos solicitados como paciente a otros profesionales. |
| **Conexiones (`connections`)** | Libreta de profesionales seguidos con notas de contacto personalizadas. |
| **Planes (`plan`)** | Consulta de características del plan actual (Free, Pro, Premium) y beneficios de visibilidad. |
| **Baja de Cuenta** | Opción protegida para solicitar el borrado permanente de todos los datos en conformidad con el Derecho al Olvido. |

### 9.2 Motor de Carga y Optimización de Fotos (`compressAvatarImage`)
Para garantizar un almacenamiento ligero y una carga instantánea:
1. El usuario selecciona cualquier archivo de imagen (JPEG, PNG, WebP) de hasta 12 MB.
2. Un proceso en cliente mediante el API Canvas recorta la imagen al centro en relación de aspecto 1:1.
3. Se escala a una resolución óptima de 360x360 píxeles con compresión JPEG al 85%.
4. Se genera un Data URL de ~30 KB que se persiste inmediatamente en el perfil del usuario y se refleja en toda la aplicación en tiempo real.

---

## 10. Flujo 9: Directorio y Ficha de Establecimientos (Places)

Permite visualizar clínicas, hospitales, sanatorios o centros de consultorios compartidos (`/places` y `/place/[slug]`).

```
[Usuario]
   │
   ├──► Directorio de Lugares (`PublicPlaceView`)
   │       └── Búsqueda por nombre, ciudad, provincia y coberturas médicas aceptadas
   │
   └──► Ficha del Establecimiento (`/place/[slug]`)
           ├── Nombre, dirección física, teléfono y mapa de localización
           ├── Indicador de Verificación Institucional (Verification Score)
           ├── Obras sociales y prepagas con convenio en la sede
           └── Plantel Profesional:
                └── Listado de todos los profesionales con roles activos en la sede,
                    sus especialidades y horarios de atención en ese consultorio.
```

---

## 11. Flujo 10: Panel de Administración y Backoffice

Herramienta interna (`AdminPanelView`) para moderadores y auditores del sistema.

### 11.1 Módulos Administrativos
1. **Auditoría Documental (Verificación Nivel 2)**:
   - Revisión visual de fotos de DNI (frente y dorso) subidas por los usuarios. Al aprobar ambos lados se otorga el badge oficial de Verificación Nivel 2; al rechazar se especifica el motivo formal.
   - Las **credenciales** (matrículas, títulos, certificaciones) se auditan individualmente: aprobar su documento (`license_or_degree`) marca la credencial como verificada, de forma independiente del Nivel 2.
2. **Auditoría de Establecimientos**:
   - Inspección de habilitaciones comerciales o sanitarias para otorgar puntaje de verificación institucional a clínicas y consultorios.
3. **Moderación de Profesiones y Especialidades**:
   - Evaluación de profesiones creadas por nuevos profesionales.
   - Opciones: Aprobar como profesión estándar del catálogo oficial o fusionar con una existente.
4. **Gestión de Planes**:
   - Asignación manual de planes Pro o Premium a profesionales destacados.
5. **Seguridad y Desbloqueo de Intentos de Reclamo**:
   - Desbloqueo manual de perfiles que hayan agotado sus 3 intentos de reclamo de padrón.

---

## 12. Flujo 11: Cumplimiento Normativo y Derecho al Olvido

Implementado en estricto cumplimiento de la normativa de protección de datos personales (Ley 25.326 y Habeas Data).

```
[Profesional]
   │
   ├── Si el perfil aún NO fue reclamado (estado `seeded`):
   │      └── Debe verificar su titularidad mediante el flujo de reclamo para evitar
   │          que terceros no autorizados eliminen información pública legítima.
   │
   └── Si el perfil ya fue reclamado o registrado:
          └── En su Dashboard -> Configuración -> "Eliminar Perfil y Cuenta":
               * Confirmación de seguridad en doble paso.
               * Borrado en cascada: se eliminan credenciales, roles, horarios,
                 registros de turnos y datos identificatorios.
               * El perfil pasa a estado `opted_out` o se purga de la base activa.
```

---

## 13. Resumen de Tecnologías y Persistencia

- **Framework**: React 18+ con TypeScript y empaquetador Vite.
- **Estilos**: Tailwind CSS con diseño "Frosted Glass" (tonos oscuros de alto contraste, efectos luminosos sutiles y bordes translúcidos).
- **Iconografía**: `lucide-react`.
- **Gráficos y Visualización**: Gráfico de radar SVG nativo y mapas OpenStreetMap / Leaflet.
- **Códigos QR**: Biblioteca `qrcode` para renderizado dinámico en Canvas HTML5 y exportación directa en formato PNG.
- **Persistencia de Datos**: Motor reactivo centralizado en `AppContext` con **Supabase (PostgreSQL + RLS)** como fuente de verdad (`supabaseService.ts`). En `localStorage` solo se guarda un id de sesión mínima (`recommend_ar_session`, vía `storage.ts`); no se persisten entidades de negocio ni PII en el navegador (ver [`PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md`](PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md)).
- **Procesamiento de Imágenes**: Utilidad en cliente `imageUtils.ts` basada en Canvas 2D para compresión y recorte automático sin dependencias externas pesadas.
