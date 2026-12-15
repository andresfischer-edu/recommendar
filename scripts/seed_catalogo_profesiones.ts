import * as dotenv from 'dotenv';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  CATALOG_TIMESTAMP,
  loadPreparedCatalogo,
  normProf,
  normSpecialtyFull,
  type PreparedCatalogo,
  type PreparedSpecialty,
} from './lib/catalogoProfesiones';
import { assertDevProject, normKey } from './lib/seedTop200';

dotenv.config();

/**
 * Carga el catálogo externo de profesiones/especialidades en ref_branches,
 * ref_professions y ref_specialties del proyecto dev. Idempotente por nombre.
 *
 * Uso:
 *   npm run seed:catalogo:rest -- --dry-run
 *   npm run seed:catalogo:rest
 */

type AnyRow = Record<string, any>;

const CHUNK_SIZE = 50;

async function fetchRows(supabase: SupabaseClient, table: string, columns: string): Promise<AnyRow[]> {
  const { data, error } = await supabase.from(table).select(columns).limit(4000);
  if (error) throw new Error(`No se pudo leer ${table}: ${error.message}`);
  return (data ?? []) as AnyRow[];
}

async function insertChunks(supabase: SupabaseClient, table: string, rows: AnyRow[]): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const { error } = await supabase.from(table).insert(rows.slice(i, i + CHUNK_SIZE));
    if (error) throw new Error(`Insert en ${table}: ${error.message}`);
  }
}

function professionLookup(rows: AnyRow[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    const key = normProf(row.name_es);
    if (key && row.id && !map.has(key)) map.set(key, String(row.id));
  }
  return map;
}

function resolveSpecialtyProfessionId(
  specialty: PreparedSpecialty,
  lookup: Map<string, string>,
): string {
  return specialty.professionCandidates.map((key) => lookup.get(key)).find(Boolean) ??
    specialty.professionNewId;
}

function specialtyKey(specialty: PreparedSpecialty, lookup: Map<string, string>): string {
  return `${resolveSpecialtyProfessionId(specialty, lookup)}|${specialty.dedupeKey}`;
}

function existingSpecialtySet(rows: AnyRow[]): Set<string> {
  return new Set(
    rows.map((row) => `${row.profession_id}|${normSpecialtyFull(row.name_es)}`),
  );
}

function planFor(
  prepared: PreparedCatalogo,
  lookup: Map<string, string>,
  existingSpecialties: Set<string>,
) {
  const newProfessions = prepared.professions.filter(
    (profession) => !profession.candidates.some((key) => lookup.has(key)),
  );
  const newSpecialties = prepared.specialties.filter(
    (specialty) => !existingSpecialties.has(specialtyKey(specialty, lookup)),
  );
  return { newProfessions, newSpecialties };
}

async function main() {
  const force = process.argv.includes('--force');
  const dryRun = process.argv.includes('--dry-run');
  const url = process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error('Faltan VITE_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env');
    process.exit(1);
  }

  assertDevProject(url, force);
  const prepared = loadPreparedCatalogo();
  console.log(`Catálogo: ${prepared.sourcePath} (v${prepared.version})`);
  console.log(`Proyecto destino: ${new URL(url).hostname}`);
  console.log(`Modo: ${dryRun ? 'DRY RUN (sin escrituras)' : 'ESCRITURA'}`);

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const [branchRows, professionRows, specialtyRows] = await Promise.all([
    fetchRows(supabase, 'ref_branches', 'id, slug, name_es'),
    fetchRows(supabase, 'ref_professions', 'id, name_es'),
    fetchRows(supabase, 'ref_specialties', 'id, profession_id, name_es'),
  ]);

  const branchIds = new Map(branchRows.map((row) => [normKey(row.slug), String(row.id)]));
  let professionLookupMap = professionLookup(professionRows);
  const existingSpecialties = existingSpecialtySet(specialtyRows);
  const plan = planFor(prepared, professionLookupMap, existingSpecialties);

  console.log('\nPlan:');
  console.log(`  profesiones ya presentes : ${prepared.professions.length - plan.newProfessions.length}`);
  console.log(`  profesiones a insertar   : ${plan.newProfessions.length}`);
  console.log(`  especialidades a insertar: ${plan.newSpecialties.length}`);
  console.log(`  categorías mapeadas      : ${prepared.branches.length}`);

  if (dryRun) {
    console.log('\nDry run completado. No se escribió nada.');
    return;
  }

  if (plan.newProfessions.length) {
    console.log('\nInsertando profesiones...');
    const rows = plan.newProfessions.map((profession) => ({
      id: profession.newId,
      branch_id: branchIds.get(normKey(profession.branchSlug)) ?? profession.branchId,
      name_es: profession.source.nombre,
      name_en: profession.source.nombre,
      name_pt: profession.source.nombre,
      slug: profession.slug,
      status: 'active',
      created_at: CATALOG_TIMESTAMP,
    }));
    await insertChunks(supabase, 'ref_professions', rows);
  }

  // Recalcular con los IDs recién creados para que las especialidades apunten
  // a la profesión correcta tanto si era nueva como si ya existía.
  professionLookupMap = professionLookup(await fetchRows(supabase, 'ref_professions', 'id, name_es'));
  const finalSpecialties = planFor(prepared, professionLookupMap, existingSpecialties).newSpecialties;

  if (finalSpecialties.length) {
    console.log('Insertando especialidades...');
    const rows = finalSpecialties.map((specialty) => ({
      id: specialty.id,
      profession_id: resolveSpecialtyProfessionId(specialty, professionLookupMap),
      name_es: specialty.name,
      name_en: specialty.name,
      name_pt: specialty.name,
      slug: specialty.slug,
      status: 'active',
      created_at: CATALOG_TIMESTAMP,
    }));
    await insertChunks(supabase, 'ref_specialties', rows);
  }

  const { count: professionCount, error: professionError } = await supabase
    .from('ref_professions')
    .select('id', { count: 'exact', head: true })
    .like('id', 'prof_cat_%');
  if (professionError) throw new Error(`No se pudo verificar profesiones: ${professionError.message}`);

  const { count: specialtyCount, error: specialtyError } = await supabase
    .from('ref_specialties')
    .select('id', { count: 'exact', head: true })
    .like('id', 'spec_cat_%');
  if (specialtyError) throw new Error(`No se pudo verificar especialidades: ${specialtyError.message}`);

  console.log('\nVerificación:');
  console.log(`  profesiones nuevas (prof_cat_%) : ${professionCount ?? 0}`);
  console.log(`  especialidades nuevas (spec_cat_%): ${specialtyCount ?? 0}`);
  console.log('Catálogo cargado.');
}

main().catch((error) => {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
