import * as fs from 'fs';
import * as path from 'path';
import {
  loadPrepared,
  SEED_TIMESTAMP,
  type BranchCatalog,
  type CityCatalog,
  type PreparedPlace,
  type PreparedRow,
  type PreparedSeed,
  type ProfessionCatalog,
  type ProvinceCatalog,
} from './lib/seedTop200';

/** Genera un SQL idempotente para cargar el dataset de 200 profesionales. */

function q(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

function j(value: unknown): string {
  return `${q(JSON.stringify(value))}::jsonb`;
}

function findProvince(prepared: PreparedSeed, name: string): ProvinceCatalog {
  const item = prepared.provinces.find((p) => p.name === name);
  if (!item) throw new Error(`Provincia no catalogada: ${name}`);
  return item;
}

function findProfession(prepared: PreparedSeed, name: string): ProfessionCatalog {
  const item = prepared.professions.find((p) => p.name === name);
  if (!item) throw new Error(`Profesión no catalogada: ${name}`);
  return item;
}

function findBranch(prepared: PreparedSeed, id: string): BranchCatalog {
  const item = prepared.branches.find((b) => b.id === id);
  if (!item) throw new Error(`Rama no catalogada: ${id}`);
  return item;
}

function findCity(prepared: PreparedSeed, name: string): CityCatalog | undefined {
  return prepared.cities.find((c) => c.name === name);
}

function provinceRef(prepared: PreparedSeed, name: string): string {
  const item = findProvince(prepared, name);
  return `COALESCE((SELECT id FROM ref_provinces WHERE lower(name_es) = lower(${q(name)}) ORDER BY id LIMIT 1), ${q(item.id)})`;
}

function professionRef(prepared: PreparedSeed, name: string): string {
  const item = findProfession(prepared, name);
  return `COALESCE((SELECT id FROM ref_professions WHERE lower(name_es) = lower(${q(name)}) ORDER BY id LIMIT 1), ${q(item.id)})`;
}

function cityRef(prepared: PreparedSeed, name: string | null): string {
  if (!name) return 'NULL';
  const item = findCity(prepared, name);
  return `COALESCE((SELECT id FROM ref_cities WHERE lower(name) = lower(${q(name)}) ORDER BY id LIMIT 1), ${q(item?.id ?? `city_seed200_${name}`)})`;
}

function branchRef(prepared: PreparedSeed, id: string): string {
  const branch = findBranch(prepared, id);
  return `COALESCE((SELECT id FROM ref_branches WHERE lower(slug) = lower(${q(branch.slug)}) ORDER BY id LIMIT 1), ${q(branch.id)})`;
}

function insertBlock(table: string, columns: string[], rows: string[]): string {
  if (!rows.length) return '';
  return [
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES`,
    rows.map((row) => `  ${row}`).join(',\n') + ';',
    '',
  ].join('\n');
}

function renderCatalogs(prepared: PreparedSeed): string {
  const out: string[] = [];
  out.push('-- ---------------------------------------------------------------------------');
  out.push('-- CATÁLOGOS (solo se insertan los que falten por nombre/slug)');
  out.push('-- ---------------------------------------------------------------------------');
  out.push('');

  out.push(`INSERT INTO ref_countries (id, code, name_es, name_en, name_pt) VALUES`);
  out.push(`  ('c_ar', 'AR', 'Argentina', 'Argentina', 'Argentina')`);
  out.push(`ON CONFLICT (id) DO NOTHING;`);
  out.push('');

  out.push(`INSERT INTO ref_id_types (id, country_id, code, category, name_es, name_en, name_pt, validation_regex, sort_order) VALUES`);
  out.push(`  ('id_dni', 'c_ar', 'DNI', 'national_id', 'Documento Nacional de Identidad', 'National Identity Document', 'Documento Nacional de Identidade', '^[0-9]{7,8}$', 1)`);
  out.push(`ON CONFLICT (id) DO NOTHING;`);
  out.push('');

  // La DB dev puede estar un paso atrás de la migración 0012. Agregar las
  // columnas acá hace que el SQL funcione tanto en dev como en una DB al día.
  out.push('ALTER TABLE person_emails ADD COLUMN IF NOT EXISTS confirmed BOOLEAN DEFAULT true;');
  out.push('ALTER TABLE person_emails ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;');
  out.push('');

  for (const branch of prepared.branches) {
    out.push(
      `INSERT INTO ref_branches (id, name_es, name_en, name_pt, icon_name, slug, sort_order) ` +
        `SELECT ${q(branch.id)}, ${q(branch.name)}, ${q(branch.name_en)}, ${q(branch.name_pt)}, ` +
        `${q(branch.icon_name)}, ${q(branch.slug)}, ${branch.sort_order} ` +
        `WHERE NOT EXISTS (SELECT 1 FROM ref_branches WHERE lower(slug) = lower(${q(branch.slug)}));`,
    );
  }
  out.push('');

  for (const province of prepared.provinces) {
    out.push(
      `INSERT INTO ref_provinces (id, country_id, code, name_es, name_en, name_pt) ` +
        `SELECT ${q(province.id)}, 'c_ar', ${q(province.code)}, ${q(province.name)}, ` +
        `${q(province.name)}, ${q(province.name)} ` +
        `WHERE NOT EXISTS (SELECT 1 FROM ref_provinces WHERE lower(name_es) = lower(${q(province.name)}));`,
    );
  }
  out.push('');

  for (const profession of prepared.professions) {
    out.push(
      `INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at) ` +
        `SELECT ${q(profession.id)}, ${branchRef(prepared, profession.branchId)}, ` +
        `${q(profession.name)}, ${q(profession.name_en)}, ${q(profession.name_pt)}, ` +
        `${q(profession.slug)}, 'active', ${q(SEED_TIMESTAMP)} ` +
        `WHERE NOT EXISTS (SELECT 1 FROM ref_professions WHERE lower(name_es) = lower(${q(profession.name)}));`,
    );
  }
  out.push('');

  for (const city of prepared.cities) {
    out.push(
      `INSERT INTO ref_cities (id, province_id, name, latitude, longitude) ` +
        `SELECT ${q(city.id)}, ${provinceRef(prepared, city.provinceName)}, ${q(city.name)}, NULL, NULL ` +
        `WHERE NOT EXISTS (SELECT 1 FROM ref_cities WHERE lower(name) = lower(${q(city.name)}));`,
    );
  }
  out.push('');

  return out.join('\n');
}

function personValues(prepared: PreparedSeed, row: PreparedRow): string {
  const street = String(row.source.lugar_direccion ?? '').trim() || null;
  const workAddress =
    `jsonb_build_object('street', ${q(street)}, ` +
    `'city_id', ${cityRef(prepared, row.cityName)}, ` +
    `'province_id', ${provinceRef(prepared, row.provinceName)}, ` +
    `'country_id', 'c_ar', 'is_public', TRUE)`;
  const declaredProfessions = `jsonb_build_array(${professionRef(prepared, row.professionName)})`;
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

  return [
    q(row.personId),
    q(row.firstName),
    q(row.lastName),
    'NULL', // avatar_url
    q(row.bio),
    q(row.slug),
    "'professional'",
    'TRUE',
    "'free'",
    'NULL',
    "'seeded'",
    '0',
    'NULL', // auth_user_id
    'NULL', // claimed_at
    j(phones),
    'NULL', // home_address
    workAddress,
    j(row.socialLinks),
    declaredProfessions,
    "'[]'::jsonb",
    "'phone'",
    'TRUE',
    'TRUE',
    "'[]'::jsonb",
    "'seeded'",
    'TRUE', // identity_locked
    'NULL',
    'NULL',
    q(SEED_TIMESTAMP),
    q(SEED_TIMESTAMP),
  ].join(', ');
}

function emailValues(row: PreparedRow, email: string, index: number): string {
  return [
    q(`email_${row.personId}_${index + 1}`),
    q(row.personId),
    q(email),
    index === 0 ? 'TRUE' : 'FALSE',
    'TRUE', // is_public
    'TRUE', // confirmed
    q(SEED_TIMESTAMP),
    'NULL', // confirmed_at
  ].join(', ');
}

function identityValues(row: PreparedRow): string {
  return [
    q(row.personId),
    "'c_ar'",
    "'id_dni'",
    'NULL', // national_id_raw
    q(row.dniHash),
    'NULL',
    'NULL',
    'FALSE',
    'NULL',
    'NULL',
    'FALSE',
    'NULL',
    q(SEED_TIMESTAMP),
    q(SEED_TIMESTAMP),
  ].join(', ');
}

function credentialValues(prepared: PreparedSeed, row: PreparedRow): string {
  const metadata = { seed: true, source: row.fuente, raw: row.matricula };
  return [
    q(`cred_${row.personId}_matricula`),
    q(row.personId),
    "'certification'",
    q(`Matrícula ${row.matricula}`),
    q(row.fuente || 'Registro profesional (fuente no declarada)'),
    'NULL',
    professionRef(prepared, row.professionName),
    'NULL',
    'TRUE',
    '0',
    j(metadata),
    "'unverified'",
    q(SEED_TIMESTAMP),
  ].join(', ');
}

function placeValues(prepared: PreparedSeed, place: PreparedPlace): string {
  const googlePlace = {
    seed: true,
    rubro: place.rubro,
    confianza: place.confianza,
    fuente: place.fuente,
  };
  return [
    q(place.id),
    q(place.name),
    q(place.slug),
    q(place.type),
    "'active'",
    q(place.street),
    cityRef(prepared, place.cityName),
    provinceRef(prepared, place.provinceName),
    "'c_ar'",
    'NULL',
    q(place.website),
    String(place.verificationScore),
    'FALSE',
    "'[]'::jsonb",
    'NULL',
    'NULL',
    'NULL',
    'NULL',
    "'unclaimed'",
    'NULL',
    j(googlePlace),
    q(SEED_TIMESTAMP),
    q(SEED_TIMESTAMP),
  ].join(', ');
}

function roleValues(prepared: PreparedSeed, row: PreparedRow): string {
  return [
    q(`role_${row.personId}`),
    q(row.personId),
    q(row.place?.id ?? null),
    professionRef(prepared, row.professionName),
    'TRUE',
    "'contractor'",
    q(row.originalProfession),
    '30',
    "'America/Argentina/Buenos_Aires'",
    "'[]'::jsonb",
    "'[]'::jsonb",
    "'[]'::jsonb",
    q(SEED_TIMESTAMP),
    q(SEED_TIMESTAMP),
  ].join(', ');
}

function renderData(prepared: PreparedSeed): string {
  const out: string[] = [];
  out.push('-- ---------------------------------------------------------------------------');
  out.push('-- DATOS (idempotente: ON CONFLICT (id) DO NOTHING)');
  out.push('-- ---------------------------------------------------------------------------');
  out.push('');

  out.push(
    insertBlock(
      'persons',
      [
        'id', 'first_name', 'last_name', 'avatar_url', 'bio', 'slug', 'profile_type',
        'is_public', 'plan', 'plan_expires_at', 'profile_status', 'verification_level',
        'auth_user_id', 'claimed_at', 'phones', 'home_address', 'work_address',
        'social_links', 'declared_professions', 'declared_specialties', 'cta_preference',
        'allow_appointments', 'allow_quote_requests', 'widget_layout', 'origin',
        'identity_locked', 'identity_verified_method', 'identity_verified_at',
        'created_at', 'updated_at',
      ],
      prepared.rows.map((row) => `(${personValues(prepared, row)})`),
    ),
  );

  const emailRows = prepared.rows.flatMap((row) =>
    row.emails.map((email, index) => `(${emailValues(row, email, index)})`),
  );
  out.push(
    insertBlock(
      'person_emails',
      ['id', 'person_id', 'email', 'is_primary', 'is_public', 'confirmed', 'confirmed_at', 'created_at'],
      emailRows,
    ),
  );

  const identityRows = prepared.rows
    .filter((row) => Boolean(row.dniHash))
    .map((row) => `(${identityValues(row)})`);
  out.push(
    insertBlock(
      'person_identities',
      [
        'person_id', 'country_id', 'national_id_type_id', 'national_id_raw',
        'national_id_hash', 'tax_id_type_id', 'tax_id_raw', 'tax_id_is_public',
        'license_number_raw', 'license_number_hash', 'license_number_is_public',
        'birthday', 'created_at', 'updated_at',
      ],
      identityRows,
    ),
  );

  const credentialRows = prepared.rows
    .filter((row) => Boolean(row.matricula))
    .map((row) => `(${credentialValues(prepared, row)})`);
  out.push(
    insertBlock(
      'credentials',
      [
        'id', 'person_id', 'type', 'title', 'institution', 'year', 'profession_id',
        'file_url', 'is_visible', 'display_order', 'extracted_metadata',
        'verification_status', 'created_at',
      ],
      credentialRows,
    ),
  );

  const places = Array.from(
    new Map(prepared.rows.filter((r) => r.place).map((r) => [r.place!.id, r.place!])).values(),
  );
  out.push(
    insertBlock(
      'places',
      [
        'id', 'name', 'slug', 'type', 'status', 'street', 'city_id', 'province_id',
        'country_id', 'phone', 'website', 'verification_score', 'needs_review',
        'health_coverages', 'created_by_person_id', 'owner_person_id',
        'claimed_by_person_id', 'claimed_at', 'claim_status', 'claim_details',
        'google_place', 'created_at', 'updated_at',
      ],
      places.map((place) => `(${placeValues(prepared, place)})`),
    ),
  );

  out.push(
    insertBlock(
      'roles',
      [
        'id', 'person_id', 'place_id', 'profession_id', 'is_active', 'charge_type',
        'custom_title', 'slot_duration_minutes', 'timezone', 'payment_methods',
        'health_coverages', 'specialties', 'created_at', 'updated_at',
      ],
      prepared.rows.map((row) => `(${roleValues(prepared, row)})`),
    ),
  );

  out.push('COMMIT;');
  out.push('');
  return out.join('\n');
}

function main() {
  const prepared = loadPrepared();
  const counts = {
    persons: prepared.rows.length,
    emails: prepared.rows.reduce((sum, row) => sum + row.emails.length, 0),
    identities: prepared.rows.filter((row) => row.dniHash).length,
    credentials: prepared.rows.filter((row) => row.matricula).length,
    places: new Set(prepared.rows.filter((r) => r.place).map((r) => r.place!.id)).size,
    roles: prepared.rows.length,
  };

  const sql = [
    '-- =============================================================================',
    '-- RECOMMEND.AR — SEED DE 200 PROFESIONALES (dataset curado)',
    '-- =============================================================================',
    '-- Generado por: npm run seed:top200:sql',
    '-- Fuente: data/seed-top-200-profesionales.json',
    '-- Idempotente: sí (ON CONFLICT DO NOTHING / WHERE NOT EXISTS).',
    '-- CONTENIDO CON DATOS PERSONALES REALES: ejecutar solo en el proyecto dev.',
    `-- Registros: persons=${counts.persons}, emails=${counts.emails}, ` +
      `identities=${counts.identities}, credentials=${counts.credentials}, ` +
      `places=${counts.places}, roles=${counts.roles}`,
    '-- El DNI se persiste SOLO como hash sha256$ (national_id_raw = NULL).',
    '-- =============================================================================',
    '',
    'BEGIN;',
    '',
    renderCatalogs(prepared),
    renderData(prepared),
  ].join('\n');

  const outputPath = path.join(process.cwd(), 'supabase', 'seed_top_200.sql');
  fs.writeFileSync(outputPath, sql, 'utf8');
  console.log(`SQL generado: ${outputPath}`);
  console.log(
    `Persons=${counts.persons} Emails=${counts.emails} Identities=${counts.identities} ` +
      `Credentials=${counts.credentials} Places=${counts.places} Roles=${counts.roles}`,
  );
}

main();
