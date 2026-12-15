# Diagramas de Árbol de Decisiones del Sistema — Recommend.ar

Este documento contiene la especificación formal y los diagramas de árbol de decisiones para la lógica de negocio de **Recommend.ar**, representados en sintaxis estándar de **Mermaid.js**.

---

## 1. Árbol de Decisión Maestro: Navegación y Rutas de Interacción del Usuario

Este árbol modela las decisiones del visitante o usuario al ingresar a la plataforma, evaluando su estado de autenticación, su rol y la intención operativa.

```mermaid
flowchart TD
    START(["Inicio: Usuario accede a Recommend.ar"]) --> CHECK_AUTH{"¿El usuario tiene una sesión activa?"}

    %% Rama Usuario No Autenticado (Invitado)
    CHECK_AUTH -- "No (Invitado)" --> GUEST_INTENT{"¿Cuál es la intención del visitante?"}

    GUEST_INTENT -- "Explorar profesionales / servicios" --> EXPLORE["Explorador de Profesionales y Mapa (SearchExploreView)"]
    GUEST_INTENT -- "Buscar establecimientos" --> PLACES["Directorio de Establecimientos (PublicPlaceView)"]
    GUEST_INTENT -- "Reclamar perfil precargado" --> CLAIM_FLOW["Flujo de Reclamo de Padrón (ClaimProfileView)"]
    GUEST_INTENT -- "Registrarse como nuevo profesional" --> REG_FLOW["Registro de Nuevo Profesional (RegisterProfessionalView)"]
    GUEST_INTENT -- "Acceder / Iniciar Sesión" --> AUTH_MODAL["Abrir Modal de Acceso Unificado (AuthQuickModal)"]

    EXPLORE --> VIEW_PROFILE["Visualizar Perfil Público del Profesional (/es/p/:slug)"]
    VIEW_PROFILE --> PROFILE_ACTION{"Acción solicitada en el perfil"}

    PROFILE_ACTION -- "Ver información pública / Radar / Avales" --> READ_ONLY["Lectura pública permitida"]
    PROFILE_ACTION -- "Revelar teléfono de contacto" --> AUTH_GATE_1{"¿Autenticado?"}
    PROFILE_ACTION -- "Solicitar Turno" --> AUTH_GATE_2{"¿Autenticado?"}
    PROFILE_ACTION -- "Emitir Aval / Recomendar" --> AUTH_GATE_3{"¿Autenticado?"}
    PROFILE_ACTION -- "Guardar en favoritos" --> AUTH_GATE_4{"¿Autenticado?"}
    PROFILE_ACTION -- "Compartir perfil (QR / Enlace)" --> SHARE_MODAL["Abre Modal de Compartir (ShareProfileModal)"]

    AUTH_GATE_1 -- "No" --> REQ_AUTH_1["Disparar AuthQuickModal (onSuccess: Revelar)"]
    AUTH_GATE_2 -- "No" --> REQ_AUTH_2["Disparar AuthQuickModal (onSuccess: Reservar)"]
    AUTH_GATE_3 -- "No" --> REQ_AUTH_3["Disparar AuthQuickModal (onSuccess: Evaluar)"]
    AUTH_GATE_4 -- "No" --> REQ_AUTH_4["Disparar AuthQuickModal (onSuccess: Guardar)"]

    %% Rama Usuario Autenticado
    CHECK_AUTH -- "Sí" --> CHECK_ROLE{"¿Qué rol posee el usuario?"}

    CHECK_ROLE -- "Super Administrador (admin)" --> ADMIN_PANEL["Panel de Control Backoffice (AdminPanelView)"]
    CHECK_ROLE -- "Profesional (person con roles activos)" --> PRO_DASHBOARD["Dashboard Profesional (DashboardView)"]
    CHECK_ROLE -- "Paciente / Cliente (person sin roles)" --> CLIENT_PANEL["Panel de Cliente (Citas, Presupuestos y Favoritos)"]

    ADMIN_PANEL --> ADMIN_OPS{"Operaciones de Administración"}
    ADMIN_OPS -- "Auditar Documentación" --> AUDIT_DOCS["Revisión de DNI (Frente y Dorso) y Credenciales"]
    ADMIN_OPS -- "Auditar Lugares / Establecimientos" --> AUDIT_PLACES["Verificación institucional de consultorios"]
    ADMIN_OPS -- "Moderar Disputas" --> AUDIT_DISPUTES["Resolución formal de reclamos y disputas"]
    ADMIN_OPS -- "Desbloquear Perfiles" --> AUDIT_UNLOCK["Desbloqueo de cuentas por fuerza bruta"]

    PRO_DASHBOARD --> PRO_OPS{"Módulos del Dashboard"}
    PRO_OPS -- "Reputación y Avales" --> PRO_REPUTATION["Gestión de Trust Score y Solicitudes de Vínculo"]
    PRO_OPS -- "Agenda y Turnos" --> PRO_APPOINTMENTS["Aprobar, reprogramar o rechazar turnos"]
    PRO_OPS -- "Consultorios y Horarios" --> PRO_PLACES["Administrar sedes y detectar solapamientos"]
    PRO_OPS -- "Bloqueos de Disponibilidad" --> PRO_BLOCKS["Configurar vacaciones o ausencias"]
    PRO_OPS -- "Credenciales Académicas" --> PRO_CREDS["Gestionar diplomas y matrículas"]
    PRO_OPS -- "Baja de Cuenta" --> PRO_DELETE["Ejercer Derecho al Olvido (Borrado en Cascada)"]
```

---

## 2. Árbol de Decisión: Flujo de Avales, Verificación y Motor de Confianza (Trust Score)

Este árbol detalla el algoritmo de validación de recomendaciones, el control anti-fraude y la selección de la vía de cómputo en el Trust Score.

```mermaid
flowchart TD
    START_EVAL(["Inicio: Usuario accede a /recommend/:slug"]) --> CHECK_LOGIN{"¿Usuario autenticado?"}
    CHECK_LOGIN -- "No" --> OPEN_AUTH["Abrir AuthQuickModal"]
    OPEN_AUTH --> AUTH_SUCCESS{"¿Autenticación exitosa?"}
    AUTH_SUCCESS -- "No" --> ABORT_EVAL["Operación cancelada"]
    AUTH_SUCCESS -- "Sí" --> CHECK_SELF{"¿El evaluador es el mismo profesional? (evaluator.id === target.id)"}

    CHECK_LOGIN -- "Sí" --> CHECK_SELF

    CHECK_SELF -- "Sí" --> BLOCK_SELF["BLOQUEO ESTRICTO: No se permite la auto-recomendación"]
    CHECK_SELF -- "No" --> CHECK_DUPLICATE{"¿Ya evaluó a este profesional en este rol?"}

    CHECK_DUPLICATE -- "Sí" --> WARN_DUPLICATE["Modo Actualización: Sobrescribe el aval previo (impide review stuffing)"]
    CHECK_DUPLICATE -- "No" --> CHECK_ELIGIBILITY["Evaluar Antecedentes (getEvaluationEligibility)"]

    WARN_DUPLICATE --> CHECK_ELIGIBILITY

    CHECK_ELIGIBILITY --> DETECT_SOURCE{"Comprobación de antecedentes en plataforma"}

    DETECT_SOURCE -- "Existe turno atendido/aprobado" --> PATH_A["CAMINO A: Turno Verificado (appointment)"]
    DETECT_SOURCE -- "Existe relación profesional confirmada" --> PATH_B_CONFIRMED["CAMINO B: Vínculo Confirmado (confirmed_relationship)"]
    DETECT_SOURCE -- "Sin relación previa registrada" --> CHOOSE_PATH{"Evaluador selecciona la naturaleza del vínculo"}

    CHOOSE_PATH -- "Declara relación profesional o institucional" --> PATH_B_PENDING["CAMINO B: Solicitud de Vínculo Profesional"]
    CHOOSE_PATH -- "Declara recomendación social / de confianza" --> PATH_C["CAMINO C: Aval Social / Comunitario (none)"]

    %% Configuración de Caminos
    PATH_A --> SET_A["Asigna appointment_id inmutable<br/>counts_toward_trust_score = TRUE"]
    PATH_B_CONFIRMED --> SET_B_CONF["Asigna evaluation_request_id confirmado<br/>counts_toward_trust_score = TRUE"]
    PATH_B_PENDING --> SET_B_PEND["Genera EvaluationRequest (estado: pending)<br/>counts_toward_trust_score = FALSE (hasta confirmación del titular)"]
    PATH_C --> SET_C["counts_toward_trust_score = FALSE<br/>Se exhibe como testimonio comunitario transparente"]

    SET_A --> EVAL_DIMENSIONS["Evaluación en 10 Dimensiones (Sliders 1 a 100)"]
    SET_B_CONF --> EVAL_DIMENSIONS
    SET_B_PEND --> EVAL_DIMENSIONS
    SET_C --> EVAL_DIMENSIONS

    EVAL_DIMENSIONS --> INPUT_QUALITATIVE["Registro de Variables Cualitativas:
    1. Tasa de Reelección: ¿Volverías a atenderte? (Sí / No)
    2. Comentario fundamentado (hasta 500 caracteres)
    3. Visibilidad: Público o Estadístico Anónimo"]

    INPUT_QUALITATIVE --> PERSIST_ENDORSEMENT["Persistir registro Endorsement inmutable"]
    PERSIST_ENDORSEMENT --> RECALC_METRICS{"¿counts_toward_trust_score === TRUE?"}

    RECALC_METRICS -- "No" --> KEEP_SCORE["Trust Score se mantiene inalterado<br/>Se incrementa contador de Avales Sociales"]
    RECALC_METRICS -- "Sí" --> ALGO_RECALC["Recálculo Matemático de RoleMetrics:
    1. Ponderación por Recencia: w_i = exp(-0.001 * delta_dias)
    2. Bayesian Shrinkage en 10 Dimensiones:
       D_bayes = (sum(w_i * s_i) + 3 * 75) / (sum(w_i) + 3)
    3. Componente de Volumen: V = min(100, (n_verificados / 10) * 100)
    4. Razón de Verificación: N = (n_verificados / n_totales) * 100
    5. Trust Score Final = 0.70 * D_bayes + 0.15 * V + 0.15 * N"]

    ALGO_RECALC --> PERSIST_METRICS["Actualizar y persistir RoleMetrics"]
    KEEP_SCORE --> SHOW_RECEIPT["Emitir Recibo de Evaluación y Notificar al Profesional"]
    PERSIST_METRICS --> SHOW_RECEIPT
```

---

## 3. Árbol de Decisión: Onboarding, Reclamo de Padrón y Seguridad Anti-Fuerza Bruta

Este árbol representa el flujo de activación de identidad profesional, diferenciando perfiles precargados de altas nuevas, con mecanismos de defensa ante ataques de fuerza bruta.

```mermaid
flowchart TD
    START_ONBOARD(["Inicio: Profesional desea incorporarse"]) --> QUERY_DB{"¿El profesional figura en los registros precargados (estado: seeded)?"}

    %% Camino A: Reclamo de Ficha
    QUERY_DB -- "Sí (Perfil Existente)" --> CLAIM_START["Acceso a Reclamar Perfil (ClaimProfileView)"]
    CLAIM_START --> CHECK_LOCKED{"¿El perfil está bloqueado por intentos fallidos? (status === locked_due_to_failed_claims)"}

    CHECK_LOCKED -- "Sí" --> SHOW_LOCKOUT["BLOQUEADO: Superó 3 intentos fallidos.<br/>Requiere desbloqueo por Administrador (AdminPanelView)"]
    CHECK_LOCKED -- "No" --> STEP_1_DNI["Paso 1: Validación de Identidad Fiscal/DNI"]

    STEP_1_DNI --> VALIDATE_DNI{"¿El hash del DNI coincide con el registro precargado?"}

    VALIDATE_DNI -- "No coincide" --> INC_ATTEMPTS["Incrementar contador de intentos fallidos (+1)"]
    INC_ATTEMPTS --> CHECK_MAX_ATTEMPTS{"¿Intentos fallidos >= 3?"}

    CHECK_MAX_ATTEMPTS -- "Sí" --> LOCK_PROFILE["Transición de estado a 'locked_due_to_failed_claims'<br/>Registrar timestamp e IP"]
    LOCK_PROFILE --> SHOW_LOCKOUT

    CHECK_MAX_ATTEMPTS -- "No" --> SHOW_RETRY["Notificar error de validación.<br/>Informar intentos restantes (3 - fallidos)"]
    SHOW_RETRY --> STEP_1_DNI

    VALIDATE_DNI -- "Sí coincide" --> RESET_ATTEMPTS["Restablecer contador de intentos fallidos a 0"]
    RESET_ATTEMPTS --> STEP_2_OTP["Paso 2: Despacho de 2FA OTP a teléfono enmascarado"]

    STEP_2_OTP --> VERIFY_OTP{"¿Código OTP de 6 dígitos correcto y dentro del tiempo de expiración?"}
    VERIFY_OTP -- "No" --> OTP_RETRY["Notificar código incorrecto / permitir reenvío"]
    OTP_RETRY --> STEP_2_OTP

    VERIFY_OTP -- "Sí" --> STEP_3_CREDS["Paso 3: Definición de Correo y Contraseña Definitivos"]
    STEP_3_CREDS --> ACTIVATE_PROFILE["Transición de estado a 'claimed' y 'active'<br/>Verificación Nivel 1 Ciudadana Concedida"]
    ACTIVATE_PROFILE --> PRO_LOGIN["Inicio de sesión automático y redirección al Dashboard"]

    %% Camino B: Registro de Nuevo Profesional
    QUERY_DB -- "No (No existe en padrón)" --> REG_START["Acceso a Registro de Nuevo Profesional (RegisterProfessionalView)"]
    REG_START --> REG_STEP1["Paso 1: Datos Personales (Nombre, Apellido, Email, Contraseña)"]
    REG_STEP1 --> REG_STEP2["Paso 2: Selección de Rama y Profesión"]
    REG_STEP2 --> CHECK_PROF{"¿La profesión existe en el catálogo oficial?"}

    CHECK_PROF -- "Existe en catálogo" --> ASSIGN_PROF["Asignar ID de profesión oficial"]
    CHECK_PROF -- "No existe (Personalizada)" --> CREATE_PENDING_PROF["Crear profesión en estado 'pending' para moderación administrativa"]

    ASSIGN_PROF --> REG_STEP3["Paso 3: Matrícula Profesional y DNI"]
    CREATE_PENDING_PROF --> REG_STEP3

    REG_STEP3 --> REG_STEP4["Paso 4: Primer Consultorio o Sede de Atención"]
    REG_STEP4 --> CREATE_NEW_ACCOUNT["Generar slug único de perfil<br/>Crear registro Person (status: registered, verification: 1)<br/>Crear registro Role asociado al Consultorio"]
    CREATE_NEW_ACCOUNT --> PRO_LOGIN
```

---

## 4. Árbol de Decisión: Agendamiento de Turnos y Detección de Conflictos

Este árbol describe la máquina de estados de las citas, los bloqueos de agenda y el ciclo de confirmación bidireccional.

```mermaid
flowchart TD
    START_BOOKING(["Inicio: Paciente solicita turno en perfil"]) --> CHECK_AUTH_BOOK{"¿Paciente autenticado?"}
    CHECK_AUTH_BOOK -- "No" --> AUTH_POPUP["Abrir AuthQuickModal"]
    AUTH_POPUP --> CHECK_AUTH_AGAIN{"¿Se autenticó?"}
    CHECK_AUTH_AGAIN -- "No" --> CANCEL_BOOK["Reserva cancelada"]

    CHECK_AUTH_BOOK -- "Sí" --> CHECK_ACTIVE_APP{"¿Ya tiene una cita pendiente activa con este profesional? (hasActiveAppointmentWithProfessional)"}
    CHECK_AUTH_AGAIN -- "Sí" --> CHECK_ACTIVE_APP

    CHECK_ACTIVE_APP -- "Sí" --> DUPLICATE_WARNING["Advertencia Anti-Spam: Ya posee una solicitud en trámite.<br/>Opción: Ver o Cancelar Solicitud Previa"]

    CHECK_ACTIVE_APP -- "No" --> SELECT_DATE["Paciente selecciona Consultorio, Fecha y Horario"]
    SELECT_DATE --> CHECK_AVAILABILITY{"Comprobación de Ausencias (checkDateAvailability)"}

    CHECK_AVAILABILITY -- "Coincide con regla de bloqueo (fecha, rango, día o mes)" --> SHOW_BLOCKED["FECHA NO DISPONIBLE:<br/>Informa motivo configurado por el profesional (ej. Vacaciones/Congreso)<br/>Inhabilita botón de reserva"]
    SHOW_BLOCKED --> SELECT_DATE

    CHECK_AVAILABILITY -- "Disponible" --> SUBMIT_APP["Crear registro AppointmentRequest (status: 'pending')"]
    SUBMIT_APP --> PRO_NOTIFIED["Profesional recibe notificación en su Dashboard -> Pestaña Turnos"]

    PRO_NOTIFIED --> PRO_DECISION{"Resolución del Profesional"}

    PRO_DECISION -- "Aprobar Turno" --> APP_APPROVED["Estado: 'approved'<br/>Notifica al paciente<br/>Habilita acceso directo a WhatsApp<br/>Habilita elegibilidad de Camino A para aval"]
    PRO_DECISION -- "Rechazar Turno" --> APP_REJECTED["Estado: 'rejected'<br/>Registra motivo del rechazo<br/>Notifica al paciente"]
    PRO_DECISION -- "Reprogramar (Contraoferta)" --> APP_RESCHEDULED["Estado: 'rescheduled'<br/>Propone nueva fecha y hora con nota explicativa"]

    APP_RESCHEDULED --> PATIENT_COUNTER{"Respuesta del Paciente a la reprogramación"}
    PATIENT_COUNTER -- "Acepta nueva fecha" --> APP_APPROVED
    PATIENT_COUNTER -- "Declina nueva fecha" --> APP_CANCELLED["Estado: 'cancelled'"]

    %% Opción de Cancelación por cualquiera de las partes
    APP_APPROVED --> CANCEL_OPT{"¿Alguna parte solicita cancelar?"}
    CANCEL_OPT -- "Sí" --> APP_CANCELLED
    CANCEL_OPT -- "No" --> APPOINTMENT_ATTENDED["Cita completada"]
```

---

## 5. Árbol de Decisión: Solicitud de Presupuestos (Quote Requests)

Este árbol describe la interacción comercial para cotizaciones de tratamientos, peritajes o proyectos profesionales.

```mermaid
flowchart TD
    START_QUOTE(["Inicio: Cliente solicita cotización"]) --> CHECK_AUTH_QUOTE{"¿Cliente autenticado?"}
    CHECK_AUTH_QUOTE -- "No" --> AUTH_QUOTE["Abrir AuthQuickModal"]
    AUTH_QUOTE --> AUTH_Q_CHECK{"¿Autenticado con éxito?"}
    AUTH_Q_CHECK -- "No" --> ABORT_QUOTE["Solicitud abortada"]

    CHECK_AUTH_QUOTE -- "Sí" --> FORM_QUOTE["Completar datos de cotización:<br/>1. Título y descripción de la necesidad<br/>2. Rango presupuestario estimado<br/>3. Consultorio o modalidad preferida"]
    AUTH_Q_CHECK -- "Sí" --> FORM_QUOTE

    FORM_QUOTE --> SUBMIT_QUOTE["Crear QuoteRequest (status: 'pending')"]
    SUBMIT_QUOTE --> PRO_INBOX["Profesional recibe solicitud en Dashboard"]

    PRO_INBOX --> PRO_QUOTE_DECISION{"Decisión del Profesional"}

    PRO_QUOTE_DECISION -- "Cotizar propuesta" --> INPUT_QUOTE["Ingresa honorarios, alcance y validez temporal de la oferta"]
    INPUT_QUOTE --> SET_QUOTED["Estado: 'quoted'<br/>Notificación enviada al cliente con propuesta detallada"]

    PRO_QUOTE_DECISION -- "Desestimar / Fuera de alcance" --> REJECT_QUOTE["Estado: 'rejected'<br/>Notifica al cliente con motivo de incompatibilidad"]

    SET_QUOTED --> CLIENT_DECISION{"Decisión del Cliente"}
    CLIENT_DECISION -- "Aceptar propuesta" --> CONVERT_APPOINTMENT["Conversión a Turno Formal o Contacto Directo"]
    CLIENT_DECISION -- "Declinar propuesta" --> ARCHIVE_QUOTE["Presupuesto archivado"]
```

---

## 6. Árbol de Decisión: Gestión de Disputas de Perfil y Auditoría de Seguridad Nivel 2

Este árbol detalla el procedimiento de arbitraje administrativo, resolución de disputas de identidad y auditoría documental oficial.

```mermaid
flowchart TD
    START_ADMIN(["Inicio: Proceso de Auditoría y Moderación"]) --> DISPATCH_QUEUE{"Tipo de requerimiento en cola"}

    %% Rama A: Auditoría Documental Nivel 2
    DISPATCH_QUEUE -- "Verificación (Documentación)" --> AUDIT_DOCS_INSPECTION["Cola de verificación agrupada por persona:<br/>Identidad Nivel 2 = DNI (Frente y Dorso) auditado<br/>Credenciales = títulos/matrículas auditados por separado"]
    AUDIT_DOCS_INSPECTION --> VERIFY_DOCS_MATCH{"¿Documentos auténticos y coincidentes con el titular?"}

    VERIFY_DOCS_MATCH -- "Aprobado" --> GRANT_LEVEL_2["Actualizar Person: verification_level = 2<br/>Otorga Sello Dorado Oficial<br/>Incrementa componente N de verificación en Trust Score"]
    VERIFY_DOCS_MATCH -- "Rechazado" --> REJECT_DOCS["Registrar causa de rechazo (documento ilegible, vencido o inconsistente)<br/>Notificar al profesional para reenvío"]

    %% Rama B: Disputas de Perfil (ProfileDispute)
    DISPATCH_QUEUE -- "Disputa de Perfil / Reclamo de Titularidad" --> AUDIT_DISPUTE_REVIEW["Auditor revisa caso (status: 'open' -> 'under_review'):<br/>- Identidad del reclamante<br/>- Motivo (suplantación, datos erróneos, padrón indebido)<br/>- Pruebas documentales"]
    AUDIT_DISPUTE_REVIEW --> DISPUTE_JUDGMENT{"Dictamen del Auditor"}

    DISPUTE_JUDGMENT -- "Disputa Fundada (A favor del reclamante)" --> RESOLVE_DISPUTE["Estado: 'resolved'<br/>Acción correctiva: Transferir titularidad, corregir datos o dar de baja<br/>Generar DisputeAuditLog con resolución"]
    DISPUTE_JUDGMENT -- "Disputa Infundada (Desestimada)" --> REJECT_DISPUTE["Estado: 'rejected'<br/>Notificar al reclamante con fundamentos de desestimación<br/>Generar DisputeAuditLog con justificación"]

    %% Rama C: Detección de Conflictos de Horarios (Frontend Engine)
    DISPATCH_QUEUE -- "Validación de Horarios en Consultorios" --> CHECK_OVERLAP["Motor overlap checking:<br/>Dia_A === Dia_B AND t_start_A < t_end_B AND t_end_A > t_start_B"]
    CHECK_OVERLAP --> DETECT_CONFLICT{"¿Existe solapamiento temporal?"}
    DETECT_CONFLICT -- "Sí" --> WARN_CONFLICT["Resaltar tarjetas en color ámbar en Dashboard<br/>Informar consultorios y franjas horarias en colisión"]
    DETECT_CONFLICT -- "No" --> CONFIRM_SCHEDULE["Horarios guardados y validados"]
```

---

## 7. Resumen de Estados Clave de la Plataforma

| Entidad | Campo de Estado | Valores Posibles | Transición y Significado |
| :--- | :--- | :--- | :--- |
| **`Person`** | `status` | `seeded`, `claimed`, `active`, `suspended`, `locked_due_to_failed_claims`, `opted_out` | Ciclo de vida de identidad y seguridad de la cuenta. |
| **`Person`** | `verification_level` | `0` (Padrón sin validar), `1` (Ciudadano validado por DNI/SMS), `2` (Identidad verificada: DNI anverso+reverso auditado por el admin) | Privilegios de confianza y factor $N$ del Trust Score. |
| **`AppointmentRequest`** | `status` | `pending`, `approved`, `rescheduled`, `rejected`, `cancelled` | Ciclo de vida de la reserva de turno. |
| **`EvaluationRequest`** | `status` | `pending`, `confirmed`, `declined` | Certificación de vínculos laborales/académicos (Camino B). |
| **`QuoteRequest`** | `status` | `pending`, `quoted`, `rejected` | Flujo de cotizaciones profesionales. |
| **`ProfileDispute`** | `status` | `open`, `under_review`, `resolved`, `rejected` | Arbitraje formal en el panel de administración. |
| **`Endorsement`** | `verification_source` | `appointment`, `confirmed_relationship`, `none` | Determina si computa (`counts_toward_trust_score: true/false`) en el Trust Score. |
