import type express from 'express';

export class PlacesTtlCache<T> {
  private readonly store = new Map<string, { value: T; expiresAt: number }>();

  constructor(
    private readonly ttlMs: number,
    private readonly maxEntries = 300
  ) {}

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    }
    while (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (!oldestKey) break;
      this.store.delete(oldestKey);
    }
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}

const SEARCH_TTL_MS = 15 * 60 * 1000;
const DETAILS_TTL_MS = 60 * 60 * 1000;

export const placesSearchCache = new PlacesTtlCache<any[]>(SEARCH_TTL_MS, 300);
export const placesDetailsCache = new PlacesTtlCache<Record<string, any>>(DETAILS_TTL_MS, 300);

export function registerGooglePlacesRoutes(app: express.Express, getApiKey: () => string): void {
  // Google Places Search (Places API New)
  app.post('/api/places/search', async (req, res) => {
    try {
      const { query } = req.body;
      if (!query || typeof query !== 'string' || !query.trim() || query.length > 200) {
        return res.status(400).json({ error: 'Parámetro de búsqueda inválido' });
      }

      const normalizedQuery = query.trim().toLowerCase().replace(/\s+/g, ' ');
      const cachedPlaces = placesSearchCache.get(normalizedQuery);
      if (cachedPlaces) {
        return res.json({ success: true, places: cachedPlaces, source: 'places_v1', cached: true });
      }

      const apiKey = getApiKey();
      if (!apiKey) {
        console.error('[Google Places Search Error] API Key not configured');
        return res.status(503).json({
          error: 'Servicio no disponible',
        });
      }

      const fieldMask = [
        'places.id',
        'places.displayName',
        'places.formattedAddress',
        'places.location',
        'places.googleMapsUri',
        'places.rating',
        'places.userRatingCount',
        'places.businessStatus',
      ].join(',');

      const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': fieldMask,
          'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
        },
        body: JSON.stringify({
          textQuery: query.trim(),
          languageCode: 'es',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const places = (data.places || []).map((p: any) => ({
          place_id: p.id,
          name: p.displayName?.text || '',
          address: p.formattedAddress || '',
          rating: typeof p.rating === 'number' ? p.rating : 0,
          user_ratings_total: typeof p.userRatingCount === 'number' ? p.userRatingCount : 0,
          google_maps_uri: p.googleMapsUri || '',
          business_status: p.businessStatus || 'OPERATIONAL',
        }));
        placesSearchCache.set(normalizedQuery, places);
        return res.json({ success: true, places, source: 'places_v1', cached: false });
      }

      const errJson: any = await response.json().catch(() => null);
      console.error('[Google Places Search API Error]', response.status, JSON.stringify(errJson || response.statusText));

      return res.status(503).json({
        error: 'Servicio no disponible',
      });
    } catch (err: any) {
      console.error('[Google Places Search Exception]', err);
      return res.status(503).json({ error: 'Servicio no disponible' });
    }
  });

  // Google Places Details (Places API New)
  app.post('/api/places/details', async (req, res) => {
    try {
      const { placeId } = req.body;
      if (!placeId || typeof placeId !== 'string' || !placeId.trim() || placeId.length > 250) {
        return res.status(400).json({ error: 'Identificador de lugar inválido' });
      }

      const trimmedId = placeId.trim();
      const cachedPlaceData = placesDetailsCache.get(trimmedId);
      if (cachedPlaceData) {
        return res.json({ success: true, placeData: cachedPlaceData, source: 'places_v1', cached: true });
      }

      const apiKey = getApiKey();
      if (!apiKey) {
        console.error('[Google Places Details Error] API Key not configured');
        return res.status(503).json({
          error: 'Servicio no disponible',
        });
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

      const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(trimmedId)}?languageCode=es`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': fieldMask,
          'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
        },
      });

      if (response.ok) {
        const data = await response.json();

        const reviews = (data.reviews || []).map((r: any, idx: number) => ({
          id: `rev_${idx}_${Date.now()}`,
          author_name: r.authorAttribution?.displayName || 'Usuario de Google',
          author_photo_url: r.authorAttribution?.photoUri || '',
          author_profile_url: r.authorAttribution?.uri || '',
          rating: r.rating || 5,
          relative_time_description: r.relativePublishTimeDescription || '',
          text: r.text?.text || '',
          publish_time: r.publishTime || '',
        }));

        const placeData = {
          google_place_id: data.id || trimmedId,
          place_resource_name: `places/${data.id || trimmedId}`,
          google_maps_url: data.googleMapsUri || `https://www.google.com/maps/place/?q=place_id:${trimmedId}`,
          formatted_address: data.formattedAddress || '',
          rating: typeof data.rating === 'number' ? data.rating : 0,
          user_rating_count: typeof data.userRatingCount === 'number' ? data.userRatingCount : 0,
          business_status: data.businessStatus || 'OPERATIONAL',
          editorial_summary: data.editorialSummary?.text || '',
          reviews,
          regular_opening_hours: {
            open_now: data.regularOpeningHours?.openNow ?? undefined,
            weekday_descriptions: data.regularOpeningHours?.weekdayDescriptions || [],
          },
          last_synced_at: new Date().toISOString(),
          sync_enabled: true,
        };

        placesDetailsCache.set(trimmedId, placeData);
        return res.json({ success: true, placeData, source: 'places_v1', cached: false });
      }

      const errJson: any = await response.json().catch(() => null);
      console.error('[Google Places Details API Error]', response.status, JSON.stringify(errJson || response.statusText));

      return res.status(503).json({
        error: 'Servicio no disponible',
      });
    } catch (err: any) {
      console.error('[Google Places Details Exception]', err);
      return res.status(503).json({ error: 'Servicio no disponible' });
    }
  });
}
