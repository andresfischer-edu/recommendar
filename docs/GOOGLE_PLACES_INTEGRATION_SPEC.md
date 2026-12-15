# Especificación Técnica: Vinculación de Establecimientos con Google Places e Integración de Widget

> **ESTADO (2026-09): IMPLEMENTADO.** El backend ahora expone `POST /api/places/search` y
> `POST /api/places/details` (proxy server-side que oculta la plana Google Maps key), el modelo
> `google_place` persiste el vínculo en PostgreSQL, y las vistas de lugar tienen el widget
> `GooglePlaceWidget` + modal `GooglePlacesSyncModal`. **Para los endpoints reales, campos
> efecto real de la API y el modelo persistido, ver [`GOOGLE_PLACES_IMPLEMENTACION.md`](GOOGLE_PLACES_IMPLEMENTACION.md).
> Este spec mantiene el diseño y los requisitos GCP/ToS; se acompaña como referencia de alto nivel.

Este documento detalla todos los requisitos técnicos, legales, de infraestructura y de experiencia de usuario para vincular establecimientos (consultorios, clínicas, centros de salud y espacios profesionales) con la plataforma **Google Places (New)**, importar su calificación oficial, reseñas reales de pacientes/clientes, horarios e información clave, y presentarlos dentro de un **Widget de Google Places** en la página pública del establecimiento en **Recommend.ar**.

---

## 1. Objetivos y Casos de Uso

1. **Validación y Prueba Social Inmediata**: Mostrar el prestigio consolidado del establecimiento mediante su calificación promedio en Google (ej. `⭐ 4.8 / 5.0`) y el volumen total de reseñas verificadas.
2. **Importación Automatizada de Reseñas Reales**: Exhibir testimonios y opiniones recientes con el nombre del autor, foto, puntuación y fecha relativa.
3. **Consistencia Operativa**: Sincronizar dirección formateada, ubicación geográfica exacta, horarios de atención regulares y estado operativo (`OPERATIONAL`).
4. **Tráfico Cruzado Transparente**: Permitir a los pacientes abrir la ficha oficial en Google Maps para obtener indicaciones de cómo llegar ("Cómo llegar") o dejar una nueva reseña.

---

## 2. Requisitos Previos en Google Cloud Platform (GCP)

Para interactuar con la API oficial de Google Places se requieren los siguientes activos en la consola de Google Cloud:

### 2.1. Proyecto y Facturación
1. Crear o seleccionar un proyecto en [Google Cloud Console](https://console.cloud.google.com/).
2. Vincular una **Cuenta de Facturación (Cloud Billing Account)** activa. Google otorga un crédito mensual gratuito recurrente (equivalente a $200 USD/mes) que cubre miles de solicitudes a la API de Places.

### 2.2. Habilitación de APIs
En la sección **APIs y Servicios > Biblioteca**, habilitar:
* **Places API (New)**: La versión moderna de la API de Lugares (`places.googleapis.com/v1/`).
* **Maps JavaScript API**: Si se utiliza el componente de autocompletado en el navegador (`PlaceAutocompleteElement`).

### 2.3. Claves de API y Políticas de Seguridad
Se recomienda una estrategia de **doble credencial o proxy backend**:
1. **Clave de Backend (Recomendada para sincronización)**:
   * Restringida por dirección IP del servidor (o función Cloud/Supabase Edge Function).
   * Restricción de API: Únicamente **Places API (New)**.
   * Ventaja: No expone la clave con acceso a reseñas/atmósfera en el código cliente.
2. **Clave de Frontend (Opcional si se usa Place Autocomplete en el cliente)**:
   * Restringida por **HTTP Referrers** (solo permitiendo `https://recommend.ar/*` y dominios de desarrollo autorizados).
   * Restricción de API: Solo `Maps JavaScript API` y `Places API (New)`.

---

## 3. Modelo de Datos: Extensión de la Entidad `Place`

Para persistir el vínculo y evitar consultar la API de Google en cada visita de usuario (lo cual generaría costos elevados de facturación y lentitud), el esquema del establecimiento (`Place` en `types.ts` y tabla de base de datos) debe incorporar los siguientes campos:

```typescript
export interface GoogleReviewItem {
  id?: string;
  author_name: string;
  author_photo_url?: string;
  author_profile_url?: string;
  rating: number; // 1 a 5
  relative_time_description: string; // ej. "hace 2 semanas"
  text: string;
  publish_time?: string;
}

export interface GooglePlaceSyncData {
  google_place_id: string; // ej. "ChIJN1t_tDeuEmsRUsoyG83frY4"
  place_resource_name?: string; // ej. "places/ChIJN1t_tDeuEmsRUsoyG83frY4"
  google_maps_url: string; // Enlace canónico a Google Maps
  rating: number; // Promedio, ej. 4.8
  user_rating_count: number; // Cantidad total de opiniones, ej. 142
  price_level?: string;
  business_status?: 'OPERATIONAL' | 'CLOSED_TEMPORARILY' | 'CLOSED_PERMANENTLY';
  editorial_summary?: string; // Resumen descriptivo redactado por Google
  reviews: GoogleReviewItem[]; // Últimas 3 a 5 reseñas
  regular_opening_hours?: {
    open_now?: boolean;
    weekday_descriptions: string[]; // ["Lunes: 8:00 - 20:00", ...]
  };
  photos?: Array<{
    photo_reference: string;
    attribution: string;
    url?: string;
  }>;
  last_synced_at: string; // Timestamp ISO 8601
  sync_enabled: boolean;
}

// Extensión de la interfaz Place existente
export interface Place {
  id: string;
  name: string;
  address_street: string;
  // ... campos existentes ...
  
  // Nuevo campo de integración Google Places
  google_place?: GooglePlaceSyncData | null;
}
```

---

## 4. Flujo de Vinculación en el Panel de Gestión del Establecimiento

El administrador del lugar o profesional propietario realiza la vinculación en 3 sencillos pasos:

```
[Administrador del Establecimiento]
           │
           ▼
[1. Búsqueda con Autocompletado] ─── (Escribe: "Clínica Dental San Martín...")
           │
           ▼
[2. Selección del Google Place ID] ── (Identificador único ChIJ...)
           │
           ▼
[3. Confirmación y Sincronización Inicial] ──> [API Backend -> Places API Details]
                                                        │
                                                        ▼
                                         [Guarda datos en base de datos]
```

### 4.1. Búsqueda del Establecimiento (Search / Autocomplete)
* En la pantalla de edición del establecimiento, se dispone de un campo de búsqueda: *"Buscar este establecimiento en Google Maps"*.
* Se ejecuta una consulta a `places:autocomplete` o `places:searchText` (o mediante el elemento oficial web `<gmp-place-autocomplete>`).
* El usuario visualiza los resultados candidatos con nombre, dirección exacta y foto miniatura, y pulsa *"Vincular este lugar"*.

### 4.2. Obtención de Detalles mediante `Place Details (New)`
Una vez seleccionado el `place_id`, el backend invoca el endpoint oficial de Google:

* **Endpoint**: `GET https://places.googleapis.com/v1/places/{PLACE_ID}`
* **Cabeceras obligatorias**:
  * `X-Goog-Api-Key`: Tu clave de API de Google Maps Platform.
  * `X-Goog-Maps-Solution-ID`: `gmp_git_agentskills_v1` (requerido para rastreo y políticas).
  * `X-Goog-FieldMask`: **Imprescindible para optimizar costos de facturación**.

#### Máscara de Campos recomendada (`X-Goog-FieldMask`):
```text
id,displayName,formattedAddress,googleMapsUri,rating,userRatingCount,reviews,regularOpeningHours,editorialSummary,businessStatus
```

> **Importante sobre los SKUs de Google Cloud**:
> * `rating` y `userRatingCount` activan el **Place Details Enterprise SKU**.
> * `reviews` y `editorialSummary` activan el **Place Details Enterprise + Atmosphere SKU**.
> * No incluir campos innecesarios como `photos`, `evChargeOptions`, o `routingSummaries` para evitar sobrecostos.

---

## 5. Términos de Servicio y Cumplimiento Normativo (ToS de Google)

Google Maps Platform tiene políticas estrictas de uso que deben cumplirse para evitar suspensiones:

| Requisito de Google | Implementación en Recommend.ar |
| :--- | :--- |
| **Atribución de Marca Obligatoria** | Cualquier widget o sección que muestre datos originados en Google debe exhibir el logotipo oficial *"Powered by Google"* o la insignia de Google Maps con enlace visible. |
| **Políticas de Almacenamiento en Caché (Caching)** | Google prohíbe almacenar en caché contenido de lugares de forma permanente, **a excepción del `place_id`** (que puede guardarse indefinidamente). Los datos derivados (calificaciones, reseñas, horarios) pueden almacenarse temporalmente para rendimiento y optimización de costos hasta por **30 días**, requiriendo actualización periódica. |
| **Integridad de las Reseñas** | No se permite editar, filtrar selectivamente (ocultar solo las negativas si falsea la realidad) ni alterar el texto de las reseñas de Google. Deben atribuirse al nombre del autor original y enlazar a su perfil o a la reseña en Google Maps. |
| **Enlace de Origen** | El widget debe incluir un botón o enlace con el `googleMapsUri` que permita al usuario abrir la ficha completa en Google Maps. |

---

## 6. Diseño del Widget en la Página Pública del Establecimiento

El componente frontend del Widget (`GooglePlaceWidget.tsx`) se inserta en la ficha pública del establecimiento (pestaña de Reseñas o en el panel lateral de Información):

### 6.1. Componentes Visuales del Widget

1. **Tarjeta de Cabecera (Header de Calificación)**:
   * Logotipo de Google Maps en color oficial.
   * Puntuación destacada en tipografía grande (ej: `4.9` con 5 estrellas doradas).
   * Texto de soporte: *"Basado en 142 reseñas verificadas en Google"*.
   * Estado de atención en tiempo real (Píldora verde `Abierto ahora` o `Cerrado`).
   * Botón de acción: *"Ver en Google Maps"* (con icono de enlace externo).

2. **Carrusel o Lista de Reseñas Destacadas**:
   * Avatar del usuario o inicial con fondo circular.
   * Nombre del revisor y fecha relativa (*"Hace 3 semanas"*).
   * 5 estrellas visuales correspondientes a la nota individual.
   * Extracto del comentario con opción de expandir (*"Ver más"*).

3. **Horarios de Atención de Google**:
   * Acordeón desplegable que lista los horarios oficiales por día de la semana (`Lunes a Viernes 08:00 - 20:00`, etc.).

4. **Pie de Atribución Legal**:
   * Leyenda obligatoria: *"Información y reseñas provistas por Google Maps"*.

---

## 7. Arquitectura de Implementación Propuesta en la App

> **Nota de estado:** la implementación real usa `POST /api/places/search` y `POST
> /api/places/details` (`server.ts`), no el endpoint `/api/places/google-sync` propuesto aquí.
> El resto del diseño (proxy backend, JSONB `google_place`, widget) se respeta.

### Backend (`/api/places/google-sync`):
```typescript
// Ejemplo de controlador backend en server.ts o Supabase Edge Function
app.post('/api/places/google-sync', async (req, res) => {
  const { placeId, googlePlaceId } = req.body;
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!googlePlaceId || !apiKey) {
    return res.status(400).json({ error: 'Faltan parámetros requeridos o API Key.' });
  }

  const fieldMask = [
    'id',
    'displayName',
    'formattedAddress',
    'googleMapsUri',
    'rating',
    'userRatingCount',
    'reviews',
    'regularOpeningHours',
    'editorialSummary',
    'businessStatus',
  ].join(',');

  const response = await fetch(`https://places.googleapis.com/v1/places/${googlePlaceId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': fieldMask,
      'X-Goog-Maps-Solution-ID': 'gmp_git_agentskills_v1',
    },
  });

  const data = await response.json();

  // Mapeo limpio y seguro hacia el modelo GooglePlaceSyncData
  const syncPayload = {
    google_place_id: googlePlaceId,
    google_maps_url: data.googleMapsUri,
    rating: data.rating || 0,
    user_rating_count: data.userRatingCount || 0,
    business_status: data.businessStatus,
    editorial_summary: data.editorialSummary?.text,
    reviews: (data.reviews || []).map((r: any) => ({
      author_name: r.authorAttribution?.displayName || 'Usuario de Google',
      author_photo_url: r.authorAttribution?.photoUri,
      author_profile_url: r.authorAttribution?.uri,
      rating: r.rating,
      relative_time_description: r.relativePublishTimeDescription,
      text: r.text?.text || '',
      publish_time: r.publishTime,
    })),
    regular_opening_hours: {
      open_now: data.regularOpeningHours?.openNow,
      weekday_descriptions: data.regularOpeningHours?.weekdayDescriptions || [],
    },
    last_synced_at: new Date().toISOString(),
    sync_enabled: true,
  };

  // Guardar en base de datos para el establecimiento correspondiente
  return res.json({ success: true, placeData: syncPayload });
});
```

---

## 8. Estrategia de Caché y Tareas Programadas (Cron)

Para garantizar costos mínimos y máxima velocidad de carga para los usuarios:
1. **Sincronización a Demanda**: Un botón *"Sincronizar ahora con Google"* dentro del panel de administración del establecimiento para actualizar cambios de horario o nuevas reseñas al instante.
2. **Caché Inteligente de 7 a 15 días**: Si la última fecha de sincronización (`last_synced_at`) es menor a 7 días, el widget lee directamente de la base de datos sin consumir cuota de Google.
3. **Job Nocturno Automático (Opcional)**: Tarea programada que refresca semanalmente los establecimientos vinculados que tengan visitas activas.

---

## 9. Resumen de Pasos para la Puesta en Producción

1. **Configurar Google Cloud**: Obtener la API Key con **Places API (New)** habilitada y cuotas protegidas.
2. **Actualizar el Modelo**: Agregar `google_place?: GooglePlaceSyncData` en la entidad `Place` en `types.ts` y la base de datos.
3. **Crear Endpoint de Sincronización**: Endpoint seguro `/api/places/google-sync` que consulta Google con el `X-Goog-FieldMask` estricto.
4. **Selector en el Dashboard**: Modal de búsqueda y vinculación por nombre o dirección en la sección de edición del establecimiento.
5. **Componente Widget**: Diseñar e insertar el componente `GooglePlaceWidget` con estrellas, reseñas destacadas, horarios y atribución legal de Google.
