import * as fs from 'fs';
import * as path from 'path';
import {
  CATALOG_TIMESTAMP,
  loadPreparedCatalogo,
  type PreparedProfession,
  type PreparedSpecialty,
} from './lib/catalogoProfesiones';

/** Genera SQL idempotente para el catálogo externo de profesiones/especialidades. */

function q(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  return `'${String(value).replace(/'/g, "''")}'`;
}

function candidateSql(candidates: string[]): string {
  return candidates.map((value) => `pg_temp.norm_catalogo(${q(value)})`).join(', ');
}

function branchResolveSql(profession: PreparedProfession): string {
  return `COALESCE((SELECT id FROM ref_branches WHERE slug = ${q(profession.branchSlug)} LIMIT 1), ${q(
    profession.branchId,
  )})`;
}

function professionInsert(profession: PreparedProfession): string {
  const source = profession.source;
  return [
    `INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)`,
    `SELECT ${q(profession.newId)}, ${branchResolveSql(profession)}, ${q(source.nombre)}, ` +
      `${q(source.nombre)}, ${q(source.nombre)}, ${q(profession.slug)}, 'active', ${q(CATALOG_TIMESTAMP)}`,
    `WHERE NOT EXISTS (`,
    `  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (${candidateSql(
      profession.candidates,
    )})`,
    `);`,
  ].join('\n');
}

function specialtyInsert(specialty: PreparedSpecialty): string {
  const resolve = `COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (${candidateSql(
    specialty.professionCandidates,
  )}) ORDER BY id LIMIT 1), ${q(specialty.professionNewId)})`;
  return [
    `INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)`,
    `SELECT ${q(specialty.id)}, ${resolve}, ${q(specialty.name)}, ${q(specialty.name)}, ` +
      `${q(specialty.name)}, ${q(specialty.slug)}, 'active', ${q(CATALOG_TIMESTAMP)}`,
    `WHERE NOT EXISTS (`,
    `  SELECT 1 FROM ref_specialties s`,
    `  WHERE s.profession_id = ${resolve}`,
    `    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad(${q(specialty.name)})`,
    `);`,
  ].join('\n');
}

function main() {
  const prepared = loadPreparedCatalogo();
  const sql = [
    '-- =============================================================================',
    '-- RECOMMEND.AR — CATÁLOGO DE PROFESIONES Y ESPECIALIDADES',
    '-- =============================================================================',
    `-- Fuente: ${prepared.sourcePath}`,
    `-- Versión: ${prepared.version}`,
    `-- Profesiones: ${prepared.professions.length} | Especialidades: ${prepared.specialties.length}`,
    '-- Idempotente: solo inserta lo que no exista por nombre/alias normalizado.',
    '-- Las categorías se mapean a ramas ya existentes (no se crean ramas nuevas).',
    '-- =============================================================================',
    '',
    'BEGIN;',
    '',
    '-- Funciones temporales de normalización (equivalentes a normProf/normSpecialtyFull).',
    'CREATE OR REPLACE FUNCTION pg_temp.norm_catalogo(value TEXT) RETURNS TEXT AS $$',
    '  SELECT regexp_replace(',
    '           regexp_replace(',
    "             regexp_replace(translate(lower(value), 'áéíóúüñ', 'aeiouun'), '([oa])/[oa]', '\\1', 'g'),",
    "             '[^a-z0-9]+', ' ', 'g'),",
    "           '^\\s+|\\s+$', '', 'g');",
    '$$ LANGUAGE sql IMMUTABLE;',
    '',
    'CREATE OR REPLACE FUNCTION pg_temp.norm_especialidad(value TEXT) RETURNS TEXT AS $$',
    '  SELECT pg_temp.norm_catalogo(value);',
    '$$ LANGUAGE sql IMMUTABLE;',
    '',
    '-- -----------------------------------------------------------------------------',
    '-- PROFESIONES',
    '-- -----------------------------------------------------------------------------',
    '',
    prepared.professions.map(professionInsert).join('\n\n'),
    '',
    '-- -----------------------------------------------------------------------------',
    '-- ESPECIALIDADES',
    '-- -----------------------------------------------------------------------------',
    '',
    prepared.specialties.map(specialtyInsert).join('\n\n'),
    '',
    'DROP FUNCTION IF EXISTS pg_temp.norm_especialidad(TEXT);',
    'DROP FUNCTION IF EXISTS pg_temp.norm_catalogo(TEXT);',
    'COMMIT;',
    '',
  ].join('\n');

  const outputPath = path.join(process.cwd(), 'supabase', 'seed_catalogo_profesiones.sql');
  fs.writeFileSync(outputPath, sql, 'utf8');
  console.log(`SQL generado: ${outputPath}`);
  console.log(
    `Profesiones=${prepared.professions.length} Especialidades=${prepared.specialties.length}`,
  );
}

main();
