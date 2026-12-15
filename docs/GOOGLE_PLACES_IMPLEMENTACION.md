# Google Places — Integración Implementada

> Estado: **IMPLEMENTADO**. Documenta el estado real del código (endpoints reales de `server.ts`,
> modelo de datos, componentes y flujo de sincronización). Para los requisitos GCP, ToS y el
> diseño de alto nivel, ver [`GOOGLE_PLACES_INTEGRATION_SPEC.md`](GOOGLE_PLACES_INTEGRATION_SPEC.md).

## Resumen

La vinculación de establecimientos con **Google Places (New)** se resuelve con un **proxy server-side**:
el frontend **nunca toca la API de Google** ni conoce la clave. El servidor Express consulta
consulta `places.googleapis.com/v1` y devuelve datos normalizados y persistibles.

- Endpoints del proxy: `POST /api/places/search` y `POST /api/places/details`.
- La clave se resuelve en `getGoogleMapsApiKey()` (`server.ts`): `Google_Places_Key` → `GOOGLE_PLACES_KEY`
  → `Google_Maps_Platform_KEY` → `GOOGLE_MAPS_PLATFORM_KEY` → `GOOGLE_MAPS_API_KEY` → `VITE_GOOGLE_MAPS_API_KEY`.
- El vínculo (datos completos de Google) se guarda en la columna **`places.google_place` (JSONB)**
  (`schema.sql:154`, `migrations/0008_premium_requests.sql:17`), evitando re-consultar la API en cada visita.

---

## 1. Endpoints del proxy (server-side)

### `POST /api/places/search`
Proxy de `places:searchText`. Valida que `query` sea string no vacío (≤ 200 caracteres).

**Request:**
```json
{ "query": "Clínica Odontológica Norte CABA" }
```

**Field mask solicitada (search):**
`places.id`, `places.displayName`, `places.formattedAddress`, `places.location`, `places.googleMapsUri`,
`places.rating`, `places.userRatingCount`, `places.businessStatus`.

Se envía `languageCode: 'es'` y el header `X-Goog-Maps-Solution-ID: gmp_mcp_codeassist_v1_aistudio`.

**Respuesta normalizada (200):**
```json
{
  "success": true,
  "source": "places_v1",
  "places": [
    {
      "place_id": "ChIJN1t_tDeuEmsRUsoyG83frY4",
      "name": "Clínica Odontológica Norte",
      "address": "Av. Santa Fe 3420, CABA",
      "rating": 4.8,
      "user_ratings_total": 142,
      "google_maps_uri": "https://maps.google.com/?cid=...",
      "business_status": "OPERATIONAL"
    }
  ]
}
```

**Errores:**
- `400` si el parámetro es inválido.
- `503` si no hay API key configurada o Google devuelve error (el mensaje siempre es genérico: "Servicio no disponible").

### `POST /api/places/details`
Proxy de la **ficha detallada** `places/{placeId}?languageCode=es`. Valida `placeId` (string ≤ 250).

**Request:**
```json
{ "placeId": "ChIJN1t_tDeuEmsRUsoyG83frY4" }
```

**Field mask:** `id`, `displayName`, `formattedAddress`, `googleMapsUri`, `rating`, `userRatingCount`,
`reviews`, `regularOpeningHours`, `editorialSummary`, `businessStatus`.

**Respuesta normalizada (200)** — payload `placeData` pensado para persistir directo en `places.google_place`:
```json
{
  "success": true,
  "source": "places_v1",
  "placeData": {
    "google_place_id": "ChIJN1t_tDeuEmsRUsoyG83frY4",
    "place_resource_name": "places/ChIJN1t_tDeuEmsRUsoyG83frY4",
    "google_maps_url": "https://www.google.com/maps/place/?q=place_id:...",
    "formatted_address": "Av. Santa Fe 3420, CABA",
    "rating": 4.8,
    "user_rating_count": 142,
    "business_status": "OPERATIONAL",
    "editorial_summary": "Clínica odontológica...",
    "reviews": [
      {
        "id": "rev_0_1711122333444",
        "author_name": "María L.",
        "author_photo_url": "https://lh3.googleusercontent.com/...",
        "author_profile_url": "https://maps.google.com/contrib/...",
        "rating": 5,
        "relative_time_description": "hace 1 mes",
        "text": "Excelente atención...",
        "publish_time": "2026-..."
      }
    ],
    "regular_opening_hours": {
      "open_now": true,
      "weekday_descriptions": ["Lunes: 8:00 - 20:00", "..."]
    },
    "last_synced_at": "2026-09-23T12:00:00.000Z",
    "sync_enabled": true
  }
}
```

Las reseñas se numeran localmente (`id: rev_{i}_{Date.now()}`); el contenido, autor, foto, perfil,
rating, fecha relativa y texto son los que devuelve Google.

---

## 2. Modelo de datos

En `src/types.ts`:
- `GoogleReviewItem` — una reseña importada.
- `GooglePlaceSyncData` — el bloque que se persiste; coincide con `placeData` del detalle.
- `Place.google_place?: GooglePlaceSyncData | null` — campo opcional de la entidad `Place`.

En la DB: `places.google_place JSONB` (`supabase/schema.sql`). El flag `sync_enabled` (siempre
`true` cuando se sincroniza) controla si el widget muestra datos; `null` = no vinculado.

## 3. Flujo en el cliente

### `GooglePlacesSyncModal.tsx`
Modal de vinculación, abierto desde el widget, los lugares del Dashboard o `PublicPlaceView`
("Vincular con Google Places"). La autorización la decide `canManagePlaceGoogleSync(place)`
(Solo el Super Admin y el propietario del lugar).

1. Pre-carga el query con `"{place.name} {ciudad}"`.
2. `handleSearch` → `searchGooglePlaces(query)` → renderiza resultados (nombre, dirección, estrellas).
3. El usuario selecciona un resultado → `handleSync(googlePlaceId)` → `syncGooglePlace(place.id, googlePlaceId)`.
4. Muestra el estado actual si ya había uno vinculado (calificación, reseñas, botón para **desvincular**
   vía `unlinkGooglePlace`).

### `GooglePlaceWidget.tsx`
Widget público que se renderiza en el perfil/lugar si `place.google_place?.sync_enabled`:
- Cabecera con marca **Google Maps** + etiqueta "Ficha Verificada", rating (estrella grande + 5 estrellas),
  contador de opiniones, estado **Abierto/Cerrado ahora** y botón **"Ver en Google Maps"**.
- Botón "Actualizar datos" en borde de edición (`canManage`).
- `editorial_summary` de Google (si existe).
- Acordeón de **horarios oficiales** (`weekday_descriptions`).
- Grid de **reseñas** (3 visibles, "Ver todas" expande), con foto de perfil, nombre, estrellas,
  texto (clamp a 4 líneas) y vínculo al perfil en Google.
- Línea de atribución ("Información y opiniones provistas por Google Maps") + fecha de última sincronización,
  requerida por las políticas de Google.

### `AppContext.tsx`
- `searchGooglePlaces(query)` (línea ~3330) — `fetch('/api/places/search')`.
- `syncGooglePlace(placeId, googlePlaceId)` (línea ~3350) — `fetch('/api/places/details')` y actualiza
  la `Place` en el estado + `persistPlace(updated)` (upsert en Supabase).
- `unlinkGooglePlace(placeId)` (línea ~3392) — pone `google_place: null`.

`DashboardView.tsx` (líneas ~3085–3257) muestra el estado de sincronización por lugar y rol.

---

## 4. Configuración necesaria

Ver [`GOOGLE_PLACES_INTEGRATION_SPEC.md`](GOOGLE_PLACES_INTEGRATION_SPEC.md) (secciones 2 y 4):
- Proyecto GCP + billing activo, **Places API (New)** habilitada.
- Clave backend restringida por IP de servidor y limitada a Places API (New); en `.env` como
  `Google_Maps_Platform_KEY` (o cualquiera de las variantes que lee `getGoogleMapsApiKey`).
- Cumplir **ToS**: mantener la atribución visible, no modificar reseñas y no ocultar la procedencia.

---

## 5. Errores y observaciones

- Sin clave configurada → `503 "Servicio no disponible"` (se loguea en consola).
- La API de reseñas devuelve **solo hasta ~5 reseñas** por ficha según región/permisos; el widget
  es tolerante a listas vacías.
- La ubicación (`location`) se pide en `search` pero **no se mapea** a `Place.lat/lng` hoy; si se
  quiere geo-codificar el lugar al vincular, es una mejora pendiente.