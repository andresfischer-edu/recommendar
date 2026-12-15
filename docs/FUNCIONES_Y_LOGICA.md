# Funciones del Sistema, Fundamentación y Lógica — Recommend.ar

Este documento expone en detalle la fundamentación conceptual, la arquitectura funcional y los fundamentos lógicos y matemáticos que sustentan a la plataforma **Recommend.ar**.

---

## 1. Fundamentación Teórica y Visión del Producto

### 1.1 El Problema de la Asimetría de Información
En el mercado de servicios profesionales independientes (medicina, odontología, abogacía, psicología, arquitectura, contabilidad, etc.), los clientes y pacientes enfrentan una profunda asimetría de información:
- **Reseñas generalistas no verificables**: En plataformas públicas abiertas (Google Maps, foros, redes sociales), cualquiera puede calificar con cuentas falsas, permitiendo campañas de desprestigio, extorsión o compra artificial de opiniones favorables.
- **La falacia del promedio de 5 estrellas**: Una métrica única de 1 a 5 estrellas simplifica erróneamente una experiencia compleja. Un profesional puede ser médicamente impecable pero impuntual, o cobrar honorarios desmedidos sin previo aviso.
- **Falta de portabilidad del prestigio**: Tradicionalmente, la reputación de un profesional queda cautiva de la institución o consultorio donde ejerce. Si el profesional se traslada de clínica, de ciudad o independiza su práctica, pierde el historial comprobable de su trayectoria.
- **Falta de validación de identidad profesional**: Proliferación de ejercicio ilegal o especialidades no avaladas por matrículas oficiales y colegios profesionales reconocidos.

### 1.2 La Propuesta de Valor de Recommend.ar
Recommend.ar redefine la reputación profesional transformándola en un **activo digital verificable, portable y multidimensional**:
1. **Pertenencia personal**: El prestigio está ligado a la persona física (`Person`), no a la entidad física o empleadora (`Place`).
2. **Evaluación en 10 dimensiones estandarizadas**: Desagrega la calidad del servicio en aspectos objetivos (puntualidad, claridad, honestidad, eficacia, calidez, etc.).
3. **Verificación oficial en capas**: Separación entre validación de identidad ciudadana (Nivel 1) y verificada (Nivel 2, DNI anverso+reverso auditado). Matrículas y títulos se auditan como **credenciales** (`credentials`) que suman al expediente profesional.
4. **Protección bidireccional**: Salvaguarda la privacidad del profesional contra scrapers de datos y respeta el Derecho al Olvido (Habeas Data), al tiempo que brinda transparencia total al cliente.

---

## 2. Motor de Reputación y Evaluación Multidimensional

### 2.1 Las 10 Dimensiones de Evaluación
Para evitar el reduccionismo de las calificaciones genéricas, el sistema evalúa la experiencia a través de 10 variables continuas (escala de 1 a 100):

| Dimensión | Clave de Sistema | Fundamentación Operativa |
| :--- | :--- | :--- |
| **1. Puntualidad** | `punctuality` | Respeto por el tiempo ajeno y gestión de la sala de espera. |
| **2. Comunicación** | `communication` | Claridad al explicar diagnósticos, procedimientos o estrategias legales/financieras. |
| **3. Relación Calidad/Precio** | `pricing_fairness` | Correspondencia ética y razonable entre honorarios percibidos y valor recibido. |
| **4. Efectividad** | `effectiveness` | Capacidad de resolución práctica del problema o tratamiento propuesto. |
| **5. Trato y Calidez** | `warmth_empathy` | Empatía, contención humana y escucha activa durante la consulta. |
| **6. Honestidad y Ética** | `honesty_integrity` | No inducción a estudios o gastos innecesarios; transparencia absoluta. |
| **7. Idoneidad y Saber** | `technical_mastery` | Conocimiento técnico actualizado, rigurosidad académica y pericia. |
| **8. Disponibilidad** | `availability` | Accesibilidad ante urgencias, seguimiento o dudas post-atención. |
| **9. Organización** | `organization_space` | Higiene, orden del consultorio, confort y gestión administrativa. |
| **10. Fidelización** | `loyalty_recommend` | Índice neto de recomendación personal ("Volvería a atenderme con él/ella"). |

### 2.2 Lógica Matemática de Ponderación y Trust Score Oficial

El cálculo de reputación en Recommend.ar ha evolucionado a un modelo riguroso y transparente que distingue tajantemente entre **avales formalmente verificados** (que acreditan una experiencia real demostrable y computan en el score algorítmico) y **avales sociales/comunitarios** (testimonios nominales transparentes que enriquecen el perfil pero no alteran el Trust Score).

#### A. Deslizador Continuo de Evaluación
A diferencia de los selectores discretos (1 a 5 estrellas con saltos artificiales del 20%), el sistema utiliza deslizadores numéricos del 1 al 100 (`SliderMetric`), permitiendo al evaluador registrar gradientes precisos de satisfacción en cada una de las 10 dimensiones sin sesgos de anclaje forzado.

#### B. Las Tres Vías de Verificación de Avales

| Vía | Fuente (`verification_source`) | Requisito Operativo | Cómputo en Trust Score |
| :--- | :--- | :--- | :--- |
| **Camino A** | `appointment` | **Turno Verificado**: Requiere una cita formalmente solicitada, aprobada y atendida a través de la plataforma (`appointment_id`). | **SÍ** (`counts_toward_trust_score: true`) |
| **Camino B** | `confirmed_relationship` | **Vínculo Profesional Confirmado**: Para relaciones fuera de la plataforma (colegas de sanatorio, empleadores, clientes directos históricos). Requiere una solicitud de evaluación mutua (`EvaluationRequest`) con rol, institución y fechas, confirmada por el profesional. | **SÍ** (`counts_toward_trust_score: true`) |
| **Camino C** | `none` | **Aval Social / Comunitario**: Testimonio nominal o recomendación de confianza pública sin trazabilidad documental o cita de plataforma. | **NO** (`counts_toward_trust_score: false`). Se exhibe en el perfil pero no altera el algoritmo. |

#### C. Variables Cualitativas y de Decisión Relacional
Además de las 10 dimensiones continuas, cada evaluación registra:
- **Tasa de Reelección (`would_work_again: boolean`)**: Respuesta binaria a la pregunta crucial: *"¿Volverías a atenderte o trabajar con este profesional? [Sí / No]"*.
- **Testimonios Fundamentados (`comments`)**: Observaciones cualitativas con límite de 500 caracteres, permitiendo justificar el criterio técnico o asistencial.
- **Preferencia de Visibilidad (`visibility: 'public' | 'anonymous'`)**: El evaluador elige si su nombre y avatar figuran públicamente en el listado de avalistas o si la evaluación se consolida únicamente en las estadísticas globales.

#### D. Ponderación Temporal por Recencia
Las evaluaciones más recientes reflejan con mayor fidelidad el estándar de práctica actual del profesional. Cada evaluación verificada $i$ tiene un factor de ponderación $w_i$ basado en su antigüedad $\Delta t$ (en días transcurridos):

$$w_i = \exp(-\lambda \cdot \Delta t) \quad \text{con } \lambda = 0.001$$

Una evaluación de hoy tiene peso $w \approx 1.0$, mientras que una de hace 2 años ($\sim 730$ días) tiene peso $w \approx 0.48$.

#### E. Promedios Amortiguados con Contracción Bayesiana (Bayesian Shrinkage)
Para evitar que un profesional con un único aval perfecto de 100 supere a un referente histórico con cientos de calificaciones consistentes de 94, el promedio del desempeño en dimensiones $D_{\text{bayesiano}}$ se calcula incorporando un *prior* empírico del sistema:

$$D_{\text{bayesiano}} = \frac{\sum_{i \in \text{Verificados}} w_i \cdot s_i + C \cdot \mu_0}{\sum_{i \in \text{Verificados}} w_i + C}$$

Donde:
- $s_i$ es el puntaje promedio obtenido en las 10 dimensiones para la evaluación verificada $i$.
- $w_i$ es el factor de recencia de dicha evaluación.
- $\mu_0 = 75$: Media neutral o prior empírico del sistema.
- $C = 3$: Peso de la muestra virtual (*shrinkage factor*).

A medida que el profesional acumula avales verificados reales ($\sum w_i \gg C$), el valor converge matemáticamente a la media exacta ponderada de sus evaluaciones.

#### F. Fórmula Compuesta del Trust Score Oficial
El **Trust Score Global** (escala de 0 a 100) se estructura mediante una combinación lineal de 3 factores determinantes:

$$\text{Trust Score} = 0.70 \times D_{\text{bayesiano}} + 0.15 \times V_{\text{volumen}} + 0.15 \times N_{\text{verificación}}$$

1. **Componente de Dimensiones ($70\%$)**: Desempeño medio amortiguado $D_{\text{bayesiano}}$ en las 10 variables de servicio evaluadas exclusivamente mediante avales verificados (`counts_toward_trust_score: true`).
2. **Componente de Volumen ($15\%$)**: Factor de madurez estadística de la muestra, con saturación óptima en 10 avales verificados:
   $$V_{\text{volumen}} = \min\left(100, \frac{n_{\text{verificados}}}{10} \times 100\right)$$
3. **Componente de Verificación ($15\%$)**: Razón de integridad que premia la proporción de avales formales verificados frente al total de avales recibidos:
   $$N_{\text{verificación}} = \frac{n_{\text{verificados}}}{n_{\text{total}}} \times 100 \quad (\text{si } n_{\text{total}} > 0, \text{ sino } 100)$$

#### G. Algoritmo de Detección de Fortalezas y Áreas de Oportunidad
El sistema calcula la media global del profesional $\bar{\mu} = \frac{1}{10} \sum_{d=1}^{10} \bar{S}_d$ sobre las evaluaciones verificadas y analiza los desvíos relativos $\delta_d = \bar{S}_d - \bar{\mu}$:
- **Fortaleza destacada**: Aquellas 2 o 3 dimensiones con mayor desvío positivo relativo ($\delta_d > 0$), presentadas como sellos distintivos de valor en el perfil.
- **Área de optimización**: Dimensiones con desvío inferior a la media personal, orientando al profesional en su mejora continua de forma constructiva.

#### H. Visualización en Gráfico de Radar SVG
Las 10 dimensiones se proyectan sobre un polígono regular de 10 vértices en coordenadas polares transformadas a cartesianas:

$$x_k = x_0 + r \cdot \frac{S_k}{100} \cdot \cos\left(\frac{2\pi k}{10} - \frac{\pi}{2}\right)$$
$$y_k = y_0 + r \cdot \frac{S_k}{100} \cdot \sin\left(\frac{2\pi k}{10} - \frac{\pi}{2}\right)$$

Permitiendo una lectura visual instantánea de la "huella de servicio" del especialista.

---

## 3. Motor de Búsqueda Inteligente y Tolerante a Fallos

### 3.1 Fundamentación
Los usuarios buscan en lenguaje natural y cometen errores tipográficos frecuentes, omiten tildes en dispositivos móviles o redactan consultas compuestas que mezclan especialidad, profesión y ciudad (ej: *"medico en posadas"*, *"sicologo obera"*, *"dentista pediatrico"*). Un motor de búsqueda estricto (`SQL LIKE '%q%'`) fallaría sistemáticamente.

### 3.2 Arquitectura y Lógica Algorítmica (`searchUtils.ts`)

```
   Consulta Cruda (ej: "médico en Posadas")
                   │
                   ▼
  1. Normalización NFD & Eliminación de Acentos
     ("medico en posadas")
                   │
                   ▼
  2. Filtrado de Palabras Vacías (Stop Words en Español)
     Elimina: "en", "de", "del", "el", "la", "dr", etc.
     Tokens resultantes: ["medico", "posadas"]
                   │
                   ▼
  3. Matcheo Conjuntivo por Tokens contra el Profesional:
     Para cada token T in Tokens:
       ├── Matcheo de Subcadena y Prefijo Léxico (T.slice(0, 4))
       ├── Expansión de Sinónimos Semánticos (ej: medico -> doctor, cardiología)
       └── Distancia de Levenshtein (Tolerancia tipográfica de 1 a 2 errores)
                   │
                   ▼
  ¿Todos los tokens coinciden con alguna dimensión del profesional?
     (Nombre, Biografía, Especialidad, Ciudad, Consultorio, Obras Sociales)
       ├── SÍ ──► Incluido en Resultados y Ponderado por Trust Score
       └── NO ──► Descartado
```

### 3.3 Reglas Lógicas Específicas del Motor
1. **Normalización NFD**: Descompone caracteres compuestos con diacríticos (`é` $\to$ `e` + `\u0301`) y descarta los códigos de combinación, unificando `"médico"` y `"medico"`, `"Oberá"` y `"obera"`.
2. **Eliminación de conectores gramaticales**: El conjunto `SPANISH_STOP_WORDS` descarta preposiciones y artículos que carecen de valor indexable (`en`, `de`, `por`, `para`, `con`, `y`, `al`, etc.).
3. **Mapeo de Sinónimos de Dominio (`DOMAIN_SYNONYMS`)**:
   - `"medico"` / `"doctor"` $\implies$ mapea a médicos clínicos, cardiólogos, pediatras, traumatólogos y especialidades de salud.
   - `"dentista"` $\implies$ mapea a `"odontologo"`, `"odontologia"`.
   - `"abogado"` $\implies$ mapea a `"abogacia"`, `"legal"`, `"juridico"`, `"derecho"`.
   - `"sicologo"` $\implies$ corrige y mapea a `"psicologo"`, `"psicologia"`.
4. **Distancia de Edición de Levenshtein**:
   - Permite 1 error tipográfico para palabras de 4 a 5 caracteres (ej: `"medco"` $\to$ `"medico"`).
   - Permite hasta 2 errores para términos de 6 o más caracteres (ej: `"posada"` $\to$ `"posadas"`).
5. **Criterio de Evaluación Conjuntivo**:
   Para que un profesional aparezca en el resultado de `"médico en posadas"`, **ambos** conceptos deben verificarse simultáneamente (la especialidad médica y la ubicación geográfica de su consultorio o domicilio profesional).

---

## 4. Sistema de Identidad, Verificación y Seguridad Anti-Fraude

### 4.1 Niveles de Verificación

```
 ┌────────────────────────────────────────────────────────┐
 │                      NIVEL 0                           │
 │ Perfil no reclamado / precargado de padrón público     │
 └──────────────────────────┬─────────────────────────────┘
                            │ Proceso de Reclamo / Validación 2FA
                            ▼
 ┌────────────────────────────────────────────────────────┐
 │                      NIVEL 1                           │
 │ Titularidad confirmada por DNI + Teléfono OTP + Email  │
 └──────────────────────────┬─────────────────────────────┘
                            │ Auditoría Documental de Matrícula
                            ▼
 ┌────────────────────────────────────────────────────────┐
 │                      NIVEL 2                           │
 │ Matrícula y Título oficial auditados por administradores│
 └────────────────────────────────────────────────────────┘
```

- **Nivel 1 (Identidad Ciudadana Digital)**: Otorga al usuario acceso a su panel y control sobre sus datos. Garantiza que existe una persona real detrás del perfil.
- **Nivel 2 (Identidad Verificada / Sello Oficial)**: Requiere la carga del Documento Nacional de Identidad (anverso y reverso); el cliente extrae los datos del DNI (PDF417/OCR, incluido CUIT/CUIL del dorso) y un auditor del sistema en el panel de control (`AdminPanelView`) coteja visualmente las fotos antes de otorgar el sello de Nivel 2.
- **Credenciales (matrículas, títulos, certificaciones)**: se gestionan en la pestaña "Credenciales" (también precargables desde un CV). Cada credencial adjunta su foto/PDF, pasa por la cola de verificación como documento `license_or_degree` y, una vez aprobada, se marca como verificada de forma independiente del Nivel 2.

### 4.2 Lógica Anti-Fraude e Integridad en Avales
- **Inhabilitación de Auto-Recomendación**: La lógica compara el identificador del evaluador autenticado con el profesional receptor (`evaluator.id !== target.id`). Un profesional no puede emitir recomendaciones sobre su propia práctica.
- **Principio de Voto Único por Rol**: Cada evaluador puede emitir un único `Endorsement` por cada especialidad o rol del profesional. Si desea modificar su opinión en el tiempo, se actualiza el registro existente, impidiendo el "bombardeo de votos" (*review stuffing*).
- **Validación Criptográfica de Camino A (Turnos)**: Solo se permite marcar como `appointment` si existe un registro real de `AppointmentRequest` completado o aprobado entre evaluador y profesional, asociando de forma inmutable el `appointment_id`.
- **Validación Bidireccional de Camino B (Vínculos Profesionales)**: La vía de relación laboral/académica exige la creación de un `EvaluationRequest`. El profesional evaluado dispone de potestad en su Dashboard para confirmar (`confirmed`) o desestimar (`declined`) la legitimidad del vínculo institucional antes de que el aval compute en el Trust Score.
- **Transparencia en Avales Sociales (Camino C)**: Cualquier recomendación no respaldada por turno ni vínculo formal confirmado se etiqueta explícitamente como "Aval Social", manteniéndose pública y nominal pero con peso nulo (`counts_toward_trust_score: false`) en el cálculo algorítmico.

### 4.3 Mecanismo Anti-Fuerza Bruta en Reclamo de Padrón
Para evitar ataques automatizados sobre padrones profesionales precargados (`seeded`):
1. El usuario debe ingresar su DNI y Matrícula.
2. El sistema valida criptográficamente contra el registro precargado.
3. Se implementa un **contador de intentos fallidos**:
   - Cada intento erróneo incrementa un contador persistido en el perfil.
   - Al alcanzar el **3er intento fallido consecutivo**, el perfil pasa automáticamente al estado `locked_due_to_failed_claims`.
   - Queda bloqueado todo nuevo intento de reclamo desde la interfaz pública hasta que un administrador del sistema verifique manualmente la identidad y desbloquee la ficha en el backoffice.

---

## 5. Portabilidad del Prestigio y Difusión Digital

### 5.1 Fundamentación
El prestigio profesional tradicionalmente es estático e intransferible. Recommend.ar habilita la **portabilidad física y digital** para que el profesional pueda exhibir su reputación en cualquier canal o entorno.

### 5.2 Lógica de Códigos QR Dinámicos
- **Generación Vectorial y Rasterizada**: El sistema utiliza la biblioteca `qrcode` para computar la matriz matemática de módulos bidimensionales (código Reed-Solomon con corrección de errores nivel 'M' o 'H').
- **Dos Modalidades de Acceso QR**:
  1. **QR de Perfil Público**: Dirige a la URL canónica `/es/p/[slug]` para consulta integral de antecedentes.
  2. **QR de Recomendación In Situ (Sala de Espera)**: Dirige a `/recommend/[slug]`. El profesional puede imprimir un cartel o flyer físico para su consultorio; el paciente escanea el código en la sala de espera o al concluir la consulta y accede directamente al formulario de evaluación.
- **Exportación en Alta Definición**: El modal de compartir (`ShareProfileModal`) permite descargar el QR renderizado en un archivo PNG nítido listo para impresión profesional en papelería médica o corporativa.

---

## 6. Motor de Optimización y Compresión de Imágenes en Cliente

### 6.1 Fundamentación
La carga de fotografías de alta resolución (8 a 15 Megapíxeles) desde teléfonos móviles puede degradar la velocidad de carga, consumir ancho de banda innecesario y causar deformaciones visuales si no se preserva la relación de aspecto.

### 6.2 Lógica de Recorte y Compresión Canvas (`imageUtils.ts`)
1. **Lectura Asíncrona**: El archivo de imagen seleccionado por el usuario se carga en memoria mediante `FileReader` como Data URL.
2. **Center-Crop Cuadrangular (1:1)**:
   Se obtienen el ancho $W$ y alto $H$ naturales de la imagen. Se calcula la dimensión mínima $S = \min(W, H)$ y los desplazamientos centrales:
   $$\text{offsetX} = \frac{W - S}{2}, \quad \text{offsetY} = \frac{H - S}{2}$$
3. **Escalado a Resolución Óptima**:
   Se instancia un Canvas de $360 \times 360$ píxeles y se dibuja el recorte central exacto, eliminando cualquier deformación geométrica.
4. **Compresión JPEG**:
   Se exporta como `image/jpeg` con calidad $0.85$. Un archivo original de 8 MB se comprime a aproximadamente $30\text{ KB}$ sin pérdida apreciable de nitidez para el tamaño de avatar, permitiendo persistencia local ultraligera e instantánea.

---

## 7. Modelado Espacial y Detección de Conflictos de Horarios

### 7.1 Arquitectura Desacoplada: `Person` vs. `Role` vs. `Place`
- Una persona física (`Person`) puede desempeñar múltiples roles profesionales (`Role`).
- Cada `Role` vincula al profesional con una especialidad (`RefProfession`) y un establecimiento de atención física o virtual (`Place`).
- Esto permite que un cardiólogo atienda en el "Sanatorio Central" los martes (con prepagas) y en su "Consultorio Privado" los jueves (solo particular), con horarios, honorarios y teléfonos diferenciados.

### 7.2 Lógica de Detección de Conflictos de Horarios (Overlap Checking)
Para evitar que un profesional configure inadvertidamente horarios simultáneos en dos consultorios distintos, el motor de horarios valida la condición de solapamiento temporal:

Dos franjas de atención $A = [t_{\text{start}}^A, t_{\text{end}}^A]$ y $B = [t_{\text{start}}^B, t_{\text{end}}^B]$ están en conflicto si y solo si:
$$\text{Día}_A = \text{Día}_B \quad \land \quad t_{\text{start}}^A < t_{\text{end}}^B \quad \land \quad t_{\text{end}}^A > t_{\text{start}}^B$$

Al detectarse la condición:
- La interfaz del Dashboard resalta visualmente las tarjetas en conflicto con bordes de advertencia ámbar.
- Se indica con precisión qué consultorios y qué franjas horarias colisionan, garantizando una agenda congruente para los pacientes.

---

## 8. Ciclo de Vida del Agendamiento de Turnos

### 8.1 Fundamentación
El sistema de turnos busca cerrar el ciclo entre el descubrimiento del profesional y la interacción presencial o virtual, con mínima fricción para ambas partes.

### 8.2 Máquina de Estados del Turno (`AppointmentRequest`)

```
               [Solicitud creada por el paciente]
                               │
                               ▼
                           'pending'
                               │
            ┌──────────────────┼──────────────────┬──────────────────┐
            │                  │                  │                  │
            ▼                  ▼                  ▼                  ▼
       'approved'        'rescheduled'        'rejected'        'cancelled'
     (Confirmado)        (Contraoferta)       (Rechazado)       (Cancelado por
                               │                                paciente/prestador)
                               ▼
                   [Paciente acepta o declina]
```

- **Transición 'rescheduled'**: El profesional puede proponer una fecha u hora alternativa junto con un mensaje aclaratorio. Esto evita el rechazo tajante y preserva la conversión de la consulta.
- **Cancelación Directa ('cancelled')**: Tanto el paciente desde su panel o desde el modal de reserva como el profesional pueden cancelar solicitudes pendientes o turnos acordados con registro del motivo.
- **Acceso Directo a WhatsApp**: Una vez confirmado el turno, el paciente puede iniciar comunicación directa mediante la API de WhatsApp preformateando el mensaje con la fecha, hora y consultorio acordados.

### 8.3 Regla de Unicidad de Solicitudes Activas (Anti-Spam de Citas)
Para evitar la saturación de agendas y el acaparamiento indebido de franjas horarias:
- Un paciente no puede emitir múltiples solicitudes de turno simultáneas y pendientes al mismo profesional.
- Al abrir `AppointmentBookingModal`, el sistema comprueba la existencia de solicitudes activas (`hasActiveAppointmentWithProfessional`).
- Si existe una solicitud en curso, se despliega una advertencia informativa con los datos del turno pendiente y se habilita un botón directo para **"Cancelar Solicitud Actual"** si el paciente precisa cambiar la fecha o sede elegida.

### 8.4 Motor de Bloqueo de Disponibilidad y Ausencias (`BlockedAvailability`)
Permite a los prestadores bloquear días, períodos vacacionales o franjas no laborables sin alterar sus esquemas semanales habituales:
- **Cuatro Modalidades de Bloqueo**:
  1. **Fecha Puntual (`date`)**: Inhabilita un día específico del calendario (ej. feriado, trámite personal).
  2. **Rango de Fechas (`date_range`)**: Período continuo entre fecha de inicio y fin (ej. vacaciones anuales, congresos médicos).
  3. **Día Recurrente de la Semana (`day_of_week`)**: Bloqueo permanente de un día de la semana específico (ej. todos los domingos o sábados).
  4. **Mes Completo (`month`)**: Bloqueo de todo un mes calendario (opcionalmente restringido a un año determinado o recurrente).
- **Validación Instantánea en Tiempo Real**:
  - Al seleccionar una fecha en el modal de reserva, se invoca `checkDateAvailability(professionalId, selectedDate)`.
  - Si coincide con una regla de bloqueo activa, el sistema marca el campo en advertencia, informa la causa configurada por el profesional (ej. *"Vacaciones / Receso anual"*) e inhabilita el botón de envío.
  - El modal lista además todas las reglas de no disponibilidad activas del profesional para orientar al paciente antes de agendar.

---

## 9. Privacidad, Habeas Data y Derecho al Olvido

### 9.1 Revelado Seguro de Teléfonos de Contacto
Para evitar que rastreadores automáticos (*crawlers*) recolecten masivamente números de teléfono para campañas de spam o telemarketing:
- Los números telefónicos de los perfiles se muestran parcialmente enmascarados al público general.
- Para "Revelar Teléfono", el visitante debe contar con una sesión activa en la plataforma. Si no ha iniciado sesión, se abre el modal rápido de acceso (`AuthQuickModal`).

### 9.2 Derecho al Olvido (Ley 25.326 y RGPD)
Todo profesional registrado cuenta en su Dashboard con la potestad indelegable de ejercer su derecho a la supresión de datos personales:
- **Flujo de Baja Asistida**: Requiere doble confirmación deliberada.
- **Efecto Cascada**: Se purgan las credenciales de acceso, registros de disponibilidad, horarios semanales y vinculaciones a establecimientos.
- **Anonimización**: En caso de perfiles con historial de reseñas, se anonimizan los datos de filiación y el estado pasa a `opted_out`, asegurando que la plataforma nunca retenga información contra la voluntad de su titular.

---

## 10. Presentación Visual, Modos de Visualización y Ordenamiento

### 10.1 Vistas Múltiples de Exploración
El explorador de profesionales (`SearchExploreView`) provee tres modos de visualización simultáneos y conmutables sin perder el estado de búsqueda ni los filtros:
1. **Modo Cuadrícula (`grid`)**: Tarjetas visuales en disposición de tres columnas con avatares destacados, insignias de verificación, resumen de consultorios y previsualización de biografía.
2. **Modo Lista (`list`)**: Disposición horizontal densa y scannable que prioriza la lectura rápida de nombres, especialidades, ciudades y métricas cuantitativas directas (número exacto de recomendaciones y Trust Score).
3. **Modo Mapa (`map`)**: Georreferenciación interactiva sobre Leaflet / OpenStreetMap con marcadores agrupados por ciudad y tarjetas flotantes de acceso al perfil.

### 10.2 Algoritmos de Ordenamiento
Los resultados filtrados pueden ordenarse dinámicamente mediante:
- **Por Recomendaciones**: Orden descendente por cantidad total de recomendaciones únicas de pacientes y colegas ($n_{\text{unique}}$), con desempate por Trust Score.
- **Por Trust Score**: Orden descendente por puntaje global de confianza ($S_{\text{global}}$ de 0 a 100), con desempate por cantidad de avales.
- **Alfabético (A - Z y Z - A)**: Ordenación léxica sobre apellido y nombre con normalización de caracteres en español (`localeCompare`).
- **Relevancia / Destacados**: Ponderación bayesiana combinada con factores de verificación oficial (Nivel 2) y planes institucionales.

### 10.3 Sistema de Temas (Dark & Light Mode)
- **Interruptor Dinámico**: Botón accesible en la barra superior con persistencia de preferencia de usuario en `localStorage` (`theme: 'dark' | 'light'`).
- **Legibilidad y Contraste WCAG**: Adaptación de paletas neutrales con fondos `#f8fafc` / `#ffffff` en modo claro y `#0e0e11` / `#1e1f20` en modo oscuro, garantizando legibilidad nítida de nombres, tipografías y bordes sin degradados invisibles.

---

## 11. Resumen de la Pila Tecnológica

- **Front-end**: React 18+ estructurado en TypeScript estricto con Vite.
- **Estética Visual**: Tailwind CSS con diseño de alto contraste "Frosted Glass" optimizado para ergonomía visual en entornos de escritorio y móviles con soporte completo Dark / Light.
- **Persistencia**: Arquitectura de estado reactiva cuyo **origen de verdad es Supabase (PostgreSQL + RLS)** (`supabaseService.ts`); el `localStorage` queda reservado solo a preferencias (tema) y al id de sesión mínima. La disponibilidad offline del estado de negocio **ya no existe** (ver [`PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md`](PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md)).
- **Gráficos & Mapas**: Visualización matemática SVG pura para gráficos de radar y mapas geográficos con Leaflet / OpenStreetMap.
- **Iconografía**: `lucide-react` con asignación semántica consistente.
