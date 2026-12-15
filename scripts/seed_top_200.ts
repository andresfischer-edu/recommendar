import * as dotenv from 'dotenv';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  assertDevProject,
  loadPrepared,
  normKey,
  SEED_TIMESTAMP,
  type PreparedRow,
  type PreparedSeed,
} from './lib/seedTop200';

dotenv.config();

/**
 * Carga el dataset de 200 profesionales usando PostgREST (REST de Supabase)
 * con service_role. No ejecuta SQL arbitrario: hace upserts por tabla.
 *
 * Uso:
 *   npm run seed:top200:rest -- --dry-run
 *   npm run seed:top200:rest
 *   npm run seed:top200:rest -- --prune   # quita places seed sin dirección exacta
 */

type AnyRow = Record<string, any>;

interface CatalogState {
  countries: Map<string, string>;
  idTypes: Map<string, string>;
  branchesBySlug: Map<string, string>;
  provincesByName: Map<string, string>;
  professionsByName: Map<string, string>;
  citiesByName: Map<string, string>;
}

const CHUNK_SIZE = 50;

function mapBy(rows: AnyRow[], keyFn: (row: AnyRow) => string): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    const key = keyFn(row);
    const id = String(row.id ?? '');
    if (key && id && !map.has(key)) map.set(key, id);
  }
  return map;
}

async function fetchRows(supabase: SupabaseClient, table: string, columns: string): Promise<AnyRow[]> {
  const { data, error } = await supabase.from(table).select(columns).limit(2000);
  if (error) throw new Error(`No se pudo leer ${table}: ${error.message}`);
  return (data ?? []) as AnyRow[];
}

async function columnExists(supabase: SupabaseClient, table: string, column: string): Promise<boolean> {
  const { error } = await supabase.from(table).select(column).limit(1);
  return !error;
}

async function fetchCatalogState(supabase: SupabaseClient): Promise<CatalogState> {
  const [countries, idTypes, branches, provinces, professions, cities] = await Promise.all([
    fetchRows(supabase, 'ref_countries', 'id, code'),
    fetchRows(supabase, 'ref_id_types', 'id, code'),
    fetchRows(supabase, 'ref_branches', 'id, slug'),
    fetchRows(supabase, 'ref_provinces', 'id, name_es'),
    fetchRows(supabase, 'ref_professions', 'id, name_es'),
    fetchRows(supabase, 'ref_cities', 'id, name'),
  ]);

  return {
    countries: mapBy(countries, (r) => String(r.code ?? '').toUpperCase()),
    idTypes: mapBy(idTypes, (r) => String(r.code ?? '').toUpperCase()),
    branchesBySlug: mapBy(branches, (r) => normKey(r.slug)),
    provincesByName: mapBy(provinces, (r) => normKey(r.name_es)),
    professionsByName: mapBy(professions, (r) => normKey(r.name_es)),
    citiesByName: mapBy(cities, (r) => normKey(r.name)),
  };
}

async function insertChunks(supabase: SupabaseClient, table: string, rows: AnyRow[]): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const chunk = rows.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase.from(table).insert(chunk);
    if (error) throw new Error(`Insert en ${table}: ${error.message}`);
  }
}

async function upsertChunks(
  supabase: SupabaseClient,
  table: string,
  rows: AnyRow[],
  onConflict = 'id',
): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const chunk = rows.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict });
    if (error) throw new Error(`Upsert en ${table}: ${error.message}`);
  }
}

/**
 * Elimina places del seed que ya no cumplen el criterio (sin dirección exacta)
 * y desvincula sus roles. No toca lugares demo ni otros registros.
 */
async function pruneStaleSeedPlaces(
  supabase: SupabaseClient,
  desiredIds: Set<string>,
): Promise<{ rolesCleared: number; placesDeleted: number }> {
  const { data, error } = await supabase
    .from('places')
    .select('id')
    .like('id', 'place_seed200_%');
  if (error) throw new Error(`No se pudieron leer places del seed: ${error.message}`);

  const staleIds = (data ?? [])
    .map((row) => String(row.id))
    .filter((id) => !desiredIds.has(id));
  if (!staleIds.length) return { rolesCleared: 0, placesDeleted: 0 };

  const { count: rolesCleared, error: rolesCountError } = await supabase
    .from('roles')
    .select('id', { count: 'exact', head: true })
    .in('place_id', staleIds);
  if (rolesCountError) throw new Error(`No se pudo contar roles: ${rolesCountError.message}`);

  const { error: rolesError } = await supabase
    .from('roles')
    .update({ place_id: null })
    .in('place_id', staleIds);
  if (rolesError) throw new Error(`No se pudo desvincular roles: ${rolesError.message}`);

  const { count: placesDeleted, error: placesCountError } = await supabase
    .from('places')
    .select('id', { count: 'exact', head: true })
    .in('id', staleIds);
  if (placesCountError) throw new Error(`No se pudo contar places: ${placesCountError.message}`);

  const { error: placesError } = await supabase
    .from('places')
    .delete()
    .in('id', staleIds);
  if (placesError) throw new Error(`No se pudieron borrar places: ${placesError.message}`);

  return { rolesCleared: rolesCleared ?? 0, placesDeleted: placesDeleted ?? 0 };
}

async function ensureCatalogs(
  supabase: SupabaseClient,
  prepared: PreparedSeed,
  state: CatalogState,
): Promise<CatalogState> {
  const missingCountries = state.countries.has('AR')
    ? []
    : [{ id: 'c_ar', code: 'AR', name_es: 'Argentina', name_en: 'Argentina', name_pt: 'Argentina' }];
  const missingIdTypes = state.idTypes.has('DNI')
    ? []
    : [
        {
          id: 'id_dni',
          country_id: 'c_ar',
          code: 'DNI',
          category: 'national_id',
          name_es: 'Documento Nacional de Identidad',
          name_en: 'National Identity Document',
          name_pt: 'Documento Nacional de Identidade',
          validation_regex: '^[0-9]{7,8}$',
          sort_order: 1,
        },
      ];

  if (missingCountries.length) await insertChunks(supabase, 'ref_countries', missingCountries);
  if (missingIdTypes.length) await insertChunks(supabase, 'ref_id_types', missingIdTypes);

  const missingBranches = prepared.branches
    .filter((branch) => !state.branchesBySlug.has(normKey(branch.slug)))
    .map((branch) => ({
      id: branch.id,
      name_es: branch.name,
      name_en: branch.name_en,
      name_pt: branch.name_pt,
      icon_name: branch.icon_name,
      slug: branch.slug,
      sort_order: branch.sort_order,
    }));
  if (missingBranches.length) await insertChunks(supabase, 'ref_branches', missingBranches);

  const missingProvinces = prepared.provinces
    .filter((province) => !state.provincesByName.has(normKey(province.name)))
    .map((province) => ({
      id: province.id,
      country_id: 'c_ar',
      code: province.code,
      name_es: province.name,
      name_en: province.name,
      name_pt: province.name,
    }));
  if (missingProvinces.length) await insertChunks(supabase, 'ref_provinces', missingProvinces);

  const freshBranches = await fetchRows(supabase, 'ref_branches', 'id, slug');
  const branchIds = mapBy(freshBranches, (r) => normKey(r.slug));
  const missingProfessions = prepared.professions
    .filter((profession) => !state.professionsByName.has(normKey(profession.name)))
    .map((profession) => {
      const branch = prepared.branches.find((b) => b.id === profession.branchId)!;
      return {
        id: profession.id,
        branch_id: branchIds.get(normKey(branch.slug)) ?? branch.id,
        name_es: profession.name,
        name_en: profession.name_en,
        name_pt: profession.name_pt,
        slug: profession.slug,
        status: 'active',
        created_at: SEED_TIMESTAMP,
      };
    });
  if (missingProfessions.length) await insertChunks(supabase, 'ref_professions', missingProfessions);

  const freshProvinces = await fetchRows(supabase, 'ref_provinces', 'id, name_es');
  const provinceIds = mapBy(freshProvinces, (r) => normKey(r.name_es));
  const missingCities = prepared.cities
    .filter((city) => !state.citiesByName.has(normKey(city.name)))
    .map((city) => ({
      id: city.id,
      province_id: provinceIds.get(normKey(city.provinceName)) ?? null,
      name: city.name,
      latitude: null,
      longitude: null,
    }));
  if (missingCities.length) await insertChunks(supabase, 'ref_cities', missingCities);

  return fetchCatalogState(supabase);
}

function buildDataRows(prepared: PreparedSeed, state: CatalogState) {
  const provinceId = (name: string) =>
    state.provincesByName.get(normKey(name)) ??
    prepared.provinces.find((p) => p.name === name)!.id;
  const professionId = (name: string) =>
    state.professionsByName.get(normKey(name)) ??
    prepared.professions.find((p) => p.name === name)!.id;
  const cityId = (name: string | null) =>
    name ? state.citiesByName.get(normKey(name)) ?? prepared.cities.find((c) => c.name === name)!.id : null;

  const persons = prepared.rows.map((row) => {
    const street = String(row.source.lugar_direccion ?? '').trim() || null;
    const phones = row.phone
      ? [
          {
            id: `ph_${row.personId}`,
            phone: row.phone,
            number: row.phone,
            type: 'professional',
            is_public: true,
          },
        ]
      : [];

    return {
      id: row.personId,
      first_name: row.firstName,
      last_name: row.lastName,
      avatar_url: null,
      bio: row.bio,
      slug: row.slug,
      profile_type: 'professional',
      is_public: true,
      plan: 'free',
      plan_expires_at: null,
      profile_status: 'seeded',
      verification_level: 0,
      auth_user_id: null,
      claimed_at: null,
      phones,
      home_address: null,
      work_address: {
        street,
        city_id: cityId(row.cityName),
        province_id: provinceId(row.provinceName),
        country_id: 'c_ar',
        is_public: true,
      },
      social_links: row.socialLinks,
      declared_professions: [professionId(row.professionName)],
      declared_specialties: [],
      cta_preference: 'phone',
      allow_appointments: true,
      allow_quote_requests: true,
      widget_layout: [],
      origin: 'seeded',
      identity_locked: true,
      identity_verified_method: null,
      identity_verified_at: null,
      created_at: SEED_TIMESTAMP,
      updated_at: SEED_TIMESTAMP,
    };
  });

  const emails = prepared.rows.flatMap((row) =>
    row.emails.map((email, index) => ({
      id: `email_${row.personId}_${index + 1}`,
      person_id: row.personId,
      email,
      is_primary: index === 0,
      is_public: true,
      confirmed: true,
      confirmed_at: null,
      created_at: SEED_TIMESTAMP,
    })),
  );

  const identities = prepared.rows
    .filter((row) => Boolean(row.dniHash))
    .map((row) => ({
      person_id: row.personId,
      country_id: 'c_ar',
      national_id_type_id: 'id_dni',
      national_id_raw: null,
      national_id_hash: row.dniHash,
      tax_id_type_id: null,
      tax_id_raw: null,
      tax_id_is_public: false,
      license_number_raw: null,
      license_number_hash: null,
      license_number_is_public: false,
      birthday: null,
      created_at: SEED_TIMESTAMP,
      updated_at: SEED_TIMESTAMP,
    }));

  const credentials = prepared.rows
    .filter((row) => Boolean(row.matricula))
    .map((row) => ({
      id: `cred_${row.personId}_matricula`,
      person_id: row.personId,
      type: 'certification',
      title: `Matrícula ${row.matricula}`,
      institution: row.fuente || 'Registro profesional (fuente no declarada)',
      year: null,
      profession_id: professionId(row.professionName),
      file_url: null,
      is_visible: true,
      display_order: 0,
      extracted_metadata: { seed: true, source: row.fuente, raw: row.matricula },
      verification_status: 'unverified',
      created_at: SEED_TIMESTAMP,
    }));

  const places = Array.from(
    new Map(prepared.rows.filter((r) => r.place).map((r) => [r.place!.id, r.place!])).values(),
  ).map((place) => ({
    id: place.id,
    name: place.name,
    slug: place.slug,
    type: place.type,
    status: 'active',
    street: place.street,
    city_id: cityId(place.cityName),
    province_id: provinceId(place.provinceName),
    country_id: 'c_ar',
    phone: null,
    website: place.website,
    verification_score: place.verificationScore,
    needs_review: false,
    health_coverages: [],
    created_by_person_id: null,
    owner_person_id: null,
    claimed_by_person_id: null,
    claimed_at: null,
    claim_status: 'unclaimed',
    claim_details: null,
    google_place: {
      seed: true,
      rubro: place.rubro,
      confianza: place.confianza,
      fuente: place.fuente,
    },
    created_at: SEED_TIMESTAMP,
    updated_at: SEED_TIMESTAMP,
  }));

  const roles = prepared.rows.map((row) => ({
    id: `role_${row.personId}`,
    person_id: row.personId,
    place_id: row.place?.id ?? null,
    profession_id: professionId(row.professionName),
    is_active: true,
    charge_type: 'contractor',
    custom_title: row.originalProfession,
    slot_duration_minutes: 30,
    timezone: 'America/Argentina/Buenos_Aires',
    payment_methods: [],
    health_coverages: [],
    specialties: [],
    created_at: SEED_TIMESTAMP,
    updated_at: SEED_TIMESTAMP,
  }));

  return { persons, emails, identities, credentials, places, roles };
}

function printPlan(label: string, rows: AnyRow[]): void {
  console.log(`  ${label.padEnd(16)} ${rows.length}`);
}

async function main() {
  const force = process.argv.includes('--force');
  const dryRun = process.argv.includes('--dry-run');
  const prune = process.argv.includes('--prune');
  const url = process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error('Faltan VITE_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env');
    process.exit(1);
  }

  assertDevProject(url, force);
  const host = new URL(url).hostname;
  console.log(`Proyecto destino: ${host}`);
  console.log(`Modo: ${dryRun ? 'DRY RUN (sin escrituras)' : 'ESCRITURA'}`);

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Verificación mínima de schema antes de planificar escrituras.
  const { error: schemaError } = await supabase.from('persons').select('id').limit(1);
  if (schemaError) {
    console.error(`El proyecto no parece tener el schema aplicado: ${schemaError.message}`);
    process.exit(1);
  }

  const prepared = loadPrepared();
  let state = await fetchCatalogState(supabase);

  const plan = {
    countries: state.countries.has('AR') ? 0 : 1,
    idTypes: state.idTypes.has('DNI') ? 0 : 1,
    branches: prepared.branches.filter((b) => !state.branchesBySlug.has(normKey(b.slug))).length,
    provinces: prepared.provinces.filter((p) => !state.provincesByName.has(normKey(p.name))).length,
    professions: prepared.professions.filter((p) => !state.professionsByName.has(normKey(p.name))).length,
    cities: prepared.cities.filter((c) => !state.citiesByName.has(normKey(c.name))).length,
  };

  console.log('\nCatalogos a crear:');
  for (const [key, value] of Object.entries(plan)) printPlan(key, new Array(value));

  const data = buildDataRows(prepared, state);
  console.log('\nFilas de datos:');
  for (const [key, value] of Object.entries(data)) printPlan(key, value);

  if (dryRun) {
    console.log('\nDry run completado. No se escribió nada.');
    return;
  }

  console.log(`\nModo prune: ${prune ? 'activado' : 'desactivado (places huérfanos se conservan)'}`);
  console.log('Aplicando catalogos...');
  state = await ensureCatalogs(supabase, prepared, state);

  const finalData = buildDataRows(prepared, state);

  // La migración 0012 (person_emails.confirmed) todavía no está aplicada en
  // todas las DBs. Si faltan las columnas, el seed igual debe funcionar.
  const hasConfirmed = await columnExists(supabase, 'person_emails', 'confirmed');
  const hasConfirmedAt = await columnExists(supabase, 'person_emails', 'confirmed_at');
  if (!hasConfirmed || !hasConfirmedAt) {
    console.log('Aviso: person_emails.confirmed/confirmed_at no existe; se omiten esos campos.');
    for (const email of finalData.emails) {
      if (!hasConfirmed) delete email.confirmed;
      if (!hasConfirmedAt) delete email.confirmed_at;
    }
  }

  console.log('Insertando/actualizando datos...');
  await upsertChunks(supabase, 'persons', finalData.persons);
  await upsertChunks(supabase, 'person_emails', finalData.emails);
  await upsertChunks(supabase, 'person_identities', finalData.identities, 'person_id');
  await upsertChunks(supabase, 'credentials', finalData.credentials);
  await upsertChunks(supabase, 'places', finalData.places);
  await upsertChunks(supabase, 'roles', finalData.roles);

  if (prune) {
    const desiredPlaceIds = new Set(finalData.places.map((place) => place.id));
    const result = await pruneStaleSeedPlaces(supabase, desiredPlaceIds);
    console.log(
      `Prune: ${result.placesDeleted} places sin dirección eliminados, ` +
        `${result.rolesCleared} roles desvinculados.`,
    );
  }

  const personIds = finalData.persons.map((row) => row.id);
  const { count, error: countError } = await supabase
    .from('persons')
    .select('id', { count: 'exact', head: true })
    .in('id', personIds);
  if (countError) throw new Error(`No se pudo verificar persons: ${countError.message}`);
  console.log(`\nVerificación: ${count ?? 0}/${personIds.length} persons presentes.`);
  console.log('Seed REST completado.');
}

main().catch((error) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
