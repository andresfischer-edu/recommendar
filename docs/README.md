# Documentación — Recommend.ar

Índice unificado de la documentación del proyecto. **Todo vive en un único directorio, `docs/`**,
con dos tipos de documentos:

| Tipo | Rol | Cómo son |
| --- | --- | --- |
| **Specs de diseño** | Specs técnicas/arquitectura: contexto del "por qué", requisitos externos (GCP, LinkedIn, OAuth) y decisiones de diseño. | En general planifican el sistema; si la implementación se desvió, llevan un **banner de estado** en la cabecera y referencian la doc operativa. |
| **Operativa (estado actual)** | Lo que existe hoy: cómo funciona, API, integraciones implementadas, playbook, design system. | Es la fuente de verdad del estado real y se actualiza junto al código. |

> Regla de oro: ante una duda sobre el **estado actual**, la fuente de verdad son los documentos
> operativos de `docs/` y el código. Los specs marcan con `ESTADO` cuándo están implementados.

---

## Empezar por acá

| Documento | Por qué |
| --- | --- |
| [README.md](../README.md) (raíz) | Setup, instalación, variables de entorno y comandos. |
| [PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md](PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md) | Producción, seguridad (auditoría y remediaciones) y persistencia Supabase vs localStorage. |
| [API_REFERENCIA.md](API_REFERENCIA.md) | Inventario completo de endpoints del servidor Express (`/api/*`). |
| [PLAYBOOK_TECNICO.md](PLAYBOOK_TECNICO.md) | Bugs conocidos, alignment de la DB desplegada, flujos corregidos y recordatorio de comandos. |

## Operativa (estado actual)

| Documento | Contenido |
| --- | --- |
| [PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md](PRODUCCION_SEGURIDAD_Y_PERSISTENCIA.md) | Producción, seguridad, persistencia Supabase, variables de entorno y despliegue. |
| [CI_CD_Y_SEGURIDAD.md](CI_CD_Y_SEGURIDAD.md) | Pipeline GitHub Actions (`ci.yml`, `deploy.yml`), GHCR inmutable por digest, Cloudflare Access y checklists de seguridad. |
| [DESPLIEGUE_DEV_CLOUDFLARE_TUNNEL.md](DESPLIEGUE_DEV_CLOUDFLARE_TUNNEL.md) | Despliegue real de dev/staging en Oracle + Docker + Cloudflare Tunnel, con comandos de operación y verificación. |
| [PLAYBOOK_TECNICO.md](PLAYBOOK_TECNICO.md) | Bugs conocidos, alignment de la DB desplegada, flujos de negocio corregidos y comandos. |
| [PLANES_PREMIUM_Y_RECLAMO_DE_LUGARES.md](PLANES_PREMIUM_Y_RECLAMO_DE_LUGARES.md) | Modelo de suscripciones (free/pro/premium), solicitud Premium, reclamo de lugares y persistencia SQL. |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Identidad visual Purple & Cyan: tokens de color y mapeo viejo → nuevo. |
| [API_REFERENCIA.md](API_REFERENCIA.md) | Inventario completo de endpoints del servidor Express (`/api/*`). |
| [GOOGLE_PLACES_IMPLEMENTACION.md](GOOGLE_PLACES_IMPLEMENTACION.md) | Integración Google Places **implementada**: endpoints reales, modelo `google_place`, widget y sincronización. |
| [EXTRACCION_DOCUMENTAL_Y_VCARD.md](EXTRACCION_DOCUMENTAL_Y_VCARD.md) | Pipeline de extracción de documentos (OCR/PDF), parser de CV de LinkedIn y exportación vCard. |
| [EMAIL_Y_NOTIFICACIONES.md](EMAIL_Y_NOTIFICACIONES.md) | Correo saliente propio (independiente de Supabase) con **failover** de proveedores SMTP/API y **validación de cuentas** por token. Incluye el registro de implementación y la **guía de activación paso a paso** (§9–§10). |
| [SEED_TOP_200.md](SEED_TOP_200.md) | Carga idempotente del dataset curado de 200 profesionales en Supabase (SQL + REST), mapeo de campos y conteos verificados. |
| [CATALOGO_PROFESIONES.md](CATALOGO_PROFESIONES.md) | Carga del catálogo externo de profesiones/especialidades en los catálogos de Supabase dev, mapeo de categorías y verificación de idempotencia. |
| [diagramasflujos.md](diagramasflujos.md) | Árboles de decisión del sistema en Mermaid.js. |

## Specs de diseño

| Documento | Contenido | Estado |
| --- | --- | --- |
| [FLUJOS_DEL_SISTEMA.md](FLUJOS_DEL_SISTEMA.md) | Arquitectura funcional y flujos operativos (búsqueda, perfil, turnos, avales, onboarding, dashboard, admin). | Vigente como diseño; persistencia corregida (Supabase, no `localStorage`). |
| [FUNCIONES_Y_LOGICA.md](FUNCIONES_Y_LOGICA.md) | Fundamentación matemática del Trust Score, motor de búsqueda, verificación y lógica anti-fraude. | Vigente; ver §11 persistencia corregida. |
| [AUTH_AND_OAUTH_SPEC.md](AUTH_AND_OAUTH_SPEC.md) | Autenticación y OAuth (Google + LinkedIn OIDC) vía Supabase Auth. | **Implementado** — ver §1 actualizado. |
| [DATA_IMPORT_OAUTH_SPEC.md](DATA_IMPORT_OAUTH_SPEC.md) | Importación de datos de perfil desde LinkedIn/Google y matriz de disponibilidad. | Parcialmente implementado (OAuth + PDF LinkedIn). |
| [GOOGLE_PLACES_INTEGRATION_SPEC.md](GOOGLE_PLACES_INTEGRATION_SPEC.md) | Spec de vinculación con Google Places (requisitos GCP, ToS, modelo, widget). | **Implementado** — ver [GOOGLE_PLACES_IMPLEMENTACION.md](GOOGLE_PLACES_IMPLEMENTACION.md). |
| [ARQUITECTURA_DESACOPLADA_Y_DESPLIEGUE.md](ARQUITECTURA_DESACOPLADA_Y_DESPLIEGUE.md) | Propuesta de servicios desacoplados: caché en el borde (Cloudflare), reparto de cómputo en capas gratuitas, almacenamiento de objetos y comparativa de hosting free. | **Propuesta** — Fase 0 contenedores implementada; ver §12 y [DESPLIEGUE_DEV_CLOUDFLARE_TUNNEL.md](DESPLIEGUE_DEV_CLOUDFLARE_TUNNEL.md). |
| [USUARIOS.md](USUARIOS.md) | Cuentas de prueba y credenciales de login. | Actualizado al esquema por contraseña/OAuth actual. |

---

## Convenciones

- Idioma de la documentación: **español**.
- La operativa describe el estado real y se actualiza junto al código.
- Los specs describen diseño; si la implementación se desvió, se marca el estado en la cabecera del spec (banner `ESTADO`) y se referencia el documento operativo vigente.
- Los comandos y rutas citados deben verificarse contra `package.json` y el código antes de confiar en ellos.