-- =============================================================================
-- RECOMMEND.AR — CATÁLOGO DE PROFESIONES Y ESPECIALIDADES
-- =============================================================================
-- Fuente: /home/andres/Projects/recommend.ar/data/catalogo-profesiones.json
-- Versión: 1.0
-- Profesiones: 47 | Especialidades: 412
-- Idempotente: solo inserta lo que no exista por nombre/alias normalizado.
-- Las categorías se mapean a ramas ya existentes (no se crean ramas nuevas).
-- =============================================================================

BEGIN;

-- Funciones temporales de normalización (equivalentes a normProf/normSpecialtyFull).
CREATE OR REPLACE FUNCTION pg_temp.norm_catalogo(value TEXT) RETURNS TEXT AS $$
  SELECT regexp_replace(
           regexp_replace(
             regexp_replace(translate(lower(value), 'áéíóúüñ', 'aeiouun'), '([oa])/[oa]', '\1', 'g'),
             '[^a-z0-9]+', ' ', 'g'),
           '^\s+|\s+$', '', 'g');
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION pg_temp.norm_especialidad(value TEXT) RETURNS TEXT AS $$
  SELECT pg_temp.norm_catalogo(value);
$$ LANGUAGE sql IMMUTABLE;

-- -----------------------------------------------------------------------------
-- PROFESIONES
-- -----------------------------------------------------------------------------

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_med', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Medico', 'Medico', 'Medico', 'catalogo-med', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_psi', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Psicologo', 'Psicologo', 'Psicologo', 'catalogo-psi', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_odo', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Odontologo', 'Odontologo', 'Odontologo', 'catalogo-odo', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_kin', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Kinesiologo', 'Kinesiologo', 'Kinesiologo', 'catalogo-kin', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_psp', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Psicopedagogo', 'Psicopedagogo', 'Psicopedagogo', 'catalogo-psp', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_fon', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Fonoaudiologo', 'Fonoaudiologo', 'Fonoaudiologo', 'catalogo-fon', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_bio', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Bioquimico', 'Bioquimico', 'Bioquimico', 'catalogo-bio', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_nut', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Nutricionista', 'Nutricionista', 'Nutricionista', 'catalogo-nut', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_to', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Terapista Ocupacional', 'Terapista Ocupacional', 'Terapista Ocupacional', 'catalogo-to', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_psm', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Lic en Psicomotricidad', 'Lic en Psicomotricidad', 'Lic en Psicomotricidad', 'catalogo-psm', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en psicomotricidad'), pg_temp.norm_catalogo('psicomotricista'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_mus', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Lic en Musicoterapia', 'Lic en Musicoterapia', 'Lic en Musicoterapia', 'catalogo-mus', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en musicoterapia'), pg_temp.norm_catalogo('musicoterapeuta'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_obs', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Lic en Obstetricia', 'Lic en Obstetricia', 'Lic en Obstetricia', 'catalogo-obs', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_enf', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Lic en Enfermeria', 'Lic en Enfermeria', 'Lic en Enfermeria', 'catalogo-enf', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_lq', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Lic en Quimica', 'Lic en Quimica', 'Lic en Quimica', 'catalogo-lq', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_lac', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Lic en Analisis Clinicos', 'Lic en Analisis Clinicos', 'Lic en Analisis Clinicos', 'catalogo-lac', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en analisis clinicos'), pg_temp.norm_catalogo('bioquimico clinico'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ltf', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Lic en Terapia Fisica', 'Lic en Terapia Fisica', 'Lic en Terapia Fisica', 'catalogo-ltf', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en terapia fisica'), pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('terapia fisica'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_bac', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Bacteriologo', 'Bacteriologo', 'Bacteriologo', 'catalogo-bac', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bacteriologo'), pg_temp.norm_catalogo('bacteriologa'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_psal', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Profesional de la Salud', 'Profesional de la Salud', 'Profesional de la Salud', 'catalogo-psal', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de la salud'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ter', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Terapeuta', 'Terapeuta', 'Terapeuta', 'catalogo-ter', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapeuta'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_far', COALESCE((SELECT id FROM ref_branches WHERE slug = 'salud' LIMIT 1), 'br_salud'), 'Farmaceutico', 'Farmaceutico', 'Farmaceutico', 'catalogo-far', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_abo', COALESCE((SELECT id FROM ref_branches WHERE slug = 'legal' LIMIT 1), 'br_legal'), 'Abogado', 'Abogado', 'Abogado', 'catalogo-abo', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_esc', COALESCE((SELECT id FROM ref_branches WHERE slug = 'legal' LIMIT 1), 'br_legal'), 'Escribano', 'Escribano', 'Escribano', 'catalogo-esc', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_mda', COALESCE((SELECT id FROM ref_branches WHERE slug = 'legal' LIMIT 1), 'br_legal'), 'Mandatario del Automotor', 'Mandatario del Automotor', 'Mandatario del Automotor', 'catalogo-mda', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('mandatario del automotor'), pg_temp.norm_catalogo('mandataria del automotor'), pg_temp.norm_catalogo('mandataria'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_con', COALESCE((SELECT id FROM ref_branches WHERE slug = 'finanzas' LIMIT 1), 'br_fin'), 'Contador', 'Contador', 'Contador', 'catalogo-con', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_adm', COALESCE((SELECT id FROM ref_branches WHERE slug = 'finanzas' LIMIT 1), 'br_fin'), 'Administrador de Empresas', 'Administrador de Empresas', 'Administrador de Empresas', 'catalogo-adm', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_cns', COALESCE((SELECT id FROM ref_branches WHERE slug = 'finanzas' LIMIT 1), 'br_fin'), 'Consultor', 'Consultor', 'Consultor', 'catalogo-cns', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_arq', COALESCE((SELECT id FROM ref_branches WHERE slug = 'construccion' LIMIT 1), 'br_const'), 'Arquitecto', 'Arquitecto', 'Arquitecto', 'catalogo-arq', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_agr', COALESCE((SELECT id FROM ref_branches WHERE slug = 'construccion' LIMIT 1), 'br_const'), 'Agrimensor', 'Agrimensor', 'Agrimensor', 'catalogo-agr', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ing', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Ingeniero', 'Ingeniero', 'Ingeniero', 'catalogo-ing', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ing_sega', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Ing en Seguridad Ambiental', 'Ing en Seguridad Ambiental', 'Ing en Seguridad Ambiental', 'catalogo-ing-sega', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ing_civ', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Ingeniero Civil', 'Ingeniero Civil', 'Ingeniero Civil', 'catalogo-ing-civ', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ing_ind', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Ingeniero Industrial', 'Ingeniero Industrial', 'Ingeniero Industrial', 'catalogo-ing-ind', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ing_mec', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Ingeniero Mecanico', 'Ingeniero Mecanico', 'Ingeniero Mecanico', 'catalogo-ing-mec', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ing_qui', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Ingeniero Quimico', 'Ingeniero Quimico', 'Ingeniero Quimico', 'catalogo-ing-qui', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ing_amb', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Ingeniero Ambiental', 'Ingeniero Ambiental', 'Ingeniero Ambiental', 'catalogo-ing-amb', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ing_eme', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Ingeniero Electromecanico', 'Ingeniero Electromecanico', 'Ingeniero Electromecanico', 'catalogo-ing-eme', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero electromecanico'), pg_temp.norm_catalogo('ingeniera electromecanica'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ing_con', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Ingeniero en Construcciones', 'Ingeniero en Construcciones', 'Ingeniero en Construcciones', 'catalogo-ing-con', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ing_hid', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Ing en Recursos Hidricos', 'Ing en Recursos Hidricos', 'Ing en Recursos Hidricos', 'catalogo-ing-hid', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en recursos hidricos'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ele', COALESCE((SELECT id FROM ref_branches WHERE slug = 'seed200-servicios-profesionales' LIMIT 1), 'br_seed200_servicios'), 'Electricista Matriculado', 'Electricista Matriculado', 'Electricista Matriculado', 'catalogo-ele', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_gas', COALESCE((SELECT id FROM ref_branches WHERE slug = 'seed200-servicios-profesionales' LIMIT 1), 'br_seed200_servicios'), 'Gasista Matriculado', 'Gasista Matriculado', 'Gasista Matriculado', 'catalogo-gas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('gasista matriculado'), pg_temp.norm_catalogo('gasista matriculada'), pg_temp.norm_catalogo('gasista'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_pid', COALESCE((SELECT id FROM ref_branches WHERE slug = 'seed200-servicios-profesionales' LIMIT 1), 'br_seed200_servicios'), 'Personal Idoneo', 'Personal Idoneo', 'Personal Idoneo', 'catalogo-pid', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('personal idoneo'), pg_temp.norm_catalogo('idoneo'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_cor', COALESCE((SELECT id FROM ref_branches WHERE slug = 'seed200-servicios-inmobiliarios' LIMIT 1), 'br_seed200_inmo'), 'Corredor Inmobiliario', 'Corredor Inmobiliario', 'Corredor Inmobiliario', 'catalogo-cor', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_ti', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Profesional de Informatica', 'Profesional de Informatica', 'Profesional de Informatica', 'catalogo-ti', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_qa', COALESCE((SELECT id FROM ref_branches WHERE slug = 'tecnica' LIMIT 1), 'br_tec'), 'Calidad de Software (QA)', 'Calidad de Software (QA)', 'Calidad de Software (QA)', 'catalogo-qa', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_tra', COALESCE((SELECT id FROM ref_branches WHERE slug = 'educacion' LIMIT 1), 'br_edu'), 'Traductor', 'Traductor', 'Traductor', 'catalogo-tra', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_tec', COALESCE((SELECT id FROM ref_branches WHERE slug = 'oficios' LIMIT 1), 'br_oficios'), 'Tecnico', 'Tecnico', 'Tecnico', 'catalogo-tec', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica'))
);

INSERT INTO ref_professions (id, branch_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'prof_cat_pro', COALESCE((SELECT id FROM ref_branches WHERE slug = 'seed200-servicios-profesionales' LIMIT 1), 'br_seed200_servicios'), 'Profesional', 'Profesional', 'Profesional', 'catalogo-pro', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional'))
);

-- -----------------------------------------------------------------------------
-- ESPECIALIDADES
-- -----------------------------------------------------------------------------

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_de9a00e95868', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Pediatria', 'Pediatria', 'Pediatria', 'catalogo-med-pediatria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Pediatria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_ffc78e536c67', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Ortopedia Y Traumatologia', 'Ortopedia Y Traumatologia', 'Ortopedia Y Traumatologia', 'catalogo-med-ortopedia-y-traumatologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ortopedia Y Traumatologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_cd32396488fb', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Clinica Medica', 'Clinica Medica', 'Clinica Medica', 'catalogo-med-clinica-medica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Clinica Medica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_00aab4987fe3', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Cirugia General', 'Cirugia General', 'Cirugia General', 'catalogo-med-cirugia-general', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Cirugia General')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_9ad13b5f69e0', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Tocoginecologia', 'Tocoginecologia', 'Tocoginecologia', 'catalogo-med-tocoginecologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tocoginecologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_f1775fcc2e8f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Cardiologia', 'Cardiologia', 'Cardiologia', 'catalogo-med-cardiologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Cardiologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_4addc4ed222f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Medicina Del Trabajo', 'Medicina Del Trabajo', 'Medicina Del Trabajo', 'catalogo-med-medicina-del-trabajo', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Medicina Del Trabajo')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_60bbdebddaf9', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Medicina Legal', 'Medicina Legal', 'Medicina Legal', 'catalogo-med-medicina-legal', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Medicina Legal')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_1eb613e30b0c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Obstetricia', 'Obstetricia', 'Obstetricia', 'catalogo-med-obstetricia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Obstetricia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_574a9d622343', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Anestesiologia', 'Anestesiologia', 'Anestesiologia', 'catalogo-med-anestesiologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Anestesiologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_8ed3acb88c6e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Ginecologia', 'Ginecologia', 'Ginecologia', 'catalogo-med-ginecologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ginecologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_6261cac084b9', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Oftalmologia', 'Oftalmologia', 'Oftalmologia', 'catalogo-med-oftalmologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Oftalmologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_8822b6b65781', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Ecografia', 'Ecografia', 'Ecografia', 'catalogo-med-ecografia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ecografia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_e147ee013d72', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Diagnostico Por Imagenes', 'Diagnostico Por Imagenes', 'Diagnostico Por Imagenes', 'catalogo-med-diagnostico-por-imagenes', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Diagnostico Por Imagenes')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_31f51eb53a18', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Medicina General Y/o Familiar', 'Medicina General Y/o Familiar', 'Medicina General Y/o Familiar', 'catalogo-med-medicina-general-y-o-familiar', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Medicina General Y/o Familiar')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_966fb9e3beae', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Psiquiatria', 'Psiquiatria', 'Psiquiatria', 'catalogo-med-psiquiatria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psiquiatria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_b08e9f69f3b9', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Terapia Intensiva', 'Terapia Intensiva', 'Terapia Intensiva', 'catalogo-med-terapia-intensiva', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Terapia Intensiva')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_c626cfe863c0', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Cirugia Plastica Y Reparadora', 'Cirugia Plastica Y Reparadora', 'Cirugia Plastica Y Reparadora', 'catalogo-med-cirugia-plastica-y-reparadora', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Cirugia Plastica Y Reparadora')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_ec1e8158ebf6', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Neonatologia', 'Neonatologia', 'Neonatologia', 'catalogo-med-neonatologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Neonatologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_d28e16700849', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Dermatologia', 'Dermatologia', 'Dermatologia', 'catalogo-med-dermatologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Dermatologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_0fdc0014f22e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Nefrologia', 'Nefrologia', 'Nefrologia', 'catalogo-med-nefrologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Nefrologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_9ff457833ebc', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Infectologia', 'Infectologia', 'Infectologia', 'catalogo-med-infectologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Infectologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_04dc4e57ea6c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Otorrinolaringologia', 'Otorrinolaringologia', 'Otorrinolaringologia', 'catalogo-med-otorrinolaringologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Otorrinolaringologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_7eb27e963105', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Hematologia', 'Hematologia', 'Hematologia', 'catalogo-med-hematologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Hematologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_96db55a84d59', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Gastroenterologia', 'Gastroenterologia', 'Gastroenterologia', 'catalogo-med-gastroenterologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gastroenterologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_34058e0cd2eb', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Urologia', 'Urologia', 'Urologia', 'catalogo-med-urologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Urologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_b1da2830b118', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Geriatria', 'Geriatria', 'Geriatria', 'catalogo-med-geriatria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Geriatria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_ebbcd809dd72', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Anatomia Patologica', 'Anatomia Patologica', 'Anatomia Patologica', 'catalogo-med-anatomia-patologica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Anatomia Patologica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_405cf7b2da65', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Cirugia Infantil', 'Cirugia Infantil', 'Cirugia Infantil', 'catalogo-med-cirugia-infantil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Cirugia Infantil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_1affe279df72', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Neurologia', 'Neurologia', 'Neurologia', 'catalogo-med-neurologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Neurologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_1ddca99560bc', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Flebologia Y Linfologia', 'Flebologia Y Linfologia', 'Flebologia Y Linfologia', 'catalogo-med-flebologia-y-linfologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Flebologia Y Linfologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_29181a0b6afb', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Oncologia', 'Oncologia', 'Oncologia', 'catalogo-med-oncologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Oncologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_f3082cdf9f93', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Medicina Del Deporte', 'Medicina Del Deporte', 'Medicina Del Deporte', 'catalogo-med-medicina-del-deporte', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Medicina Del Deporte')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_c8d337e3ae9a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calificacion Agregada Ecografia Tocoginecologica', 'Calificacion Agregada Ecografia Tocoginecologica', 'Calificacion Agregada Ecografia Tocoginecologica', 'catalogo-med-calificacion-agregada-ecografia-tocoginecologica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calificacion Agregada Ecografia Tocoginecologica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_7c364d7f3130', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Neumonologia', 'Neumonologia', 'Neumonologia', 'catalogo-med-neumonologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Neumonologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_b81d9b8d8647', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Neurocirugia', 'Neurocirugia', 'Neurocirugia', 'catalogo-med-neurocirugia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Neurocirugia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_50b8031e0ace', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Hemoterapia', 'Hemoterapia', 'Hemoterapia', 'catalogo-med-hemoterapia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Hemoterapia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_5628fa7c343e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calificacion Agregada En Diabetes', 'Calificacion Agregada En Diabetes', 'Calificacion Agregada En Diabetes', 'catalogo-med-calificacion-agregada-en-diabetes', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calificacion Agregada En Diabetes')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_34b805fc2af4', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Nutricion', 'Nutricion', 'Nutricion', 'catalogo-med-nutricion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Nutricion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_b5ad13d8ee62', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Endocrinologia', 'Endocrinologia', 'Endocrinologia', 'catalogo-med-endocrinologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Endocrinologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_f50b0d4edf8a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Emergentologia', 'Emergentologia', 'Emergentologia', 'catalogo-med-emergentologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Emergentologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_dc18e97a2e87', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Cirugia De Cabeza Y Cuello', 'Cirugia De Cabeza Y Cuello', 'Cirugia De Cabeza Y Cuello', 'catalogo-med-cirugia-de-cabeza-y-cuello', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Cirugia De Cabeza Y Cuello')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_087ea0f0b7c7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Neurologia Infantil', 'Neurologia Infantil', 'Neurologia Infantil', 'catalogo-med-neurologia-infantil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Neurologia Infantil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_ce299b179705', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Reumatologia', 'Reumatologia', 'Reumatologia', 'catalogo-med-reumatologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Reumatologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_8390463068ba', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Terapia Intensiva Infantil', 'Terapia Intensiva Infantil', 'Terapia Intensiva Infantil', 'catalogo-med-terapia-intensiva-infantil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Terapia Intensiva Infantil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_5cc3bb80c5dd', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Auditoria Medica', 'Auditoria Medica', 'Auditoria Medica', 'catalogo-med-auditoria-medica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Auditoria Medica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_08c93eadd1a0', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Cirugia Toracica', 'Cirugia Toracica', 'Cirugia Toracica', 'catalogo-med-cirugia-toracica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Cirugia Toracica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_caea3aad2fd7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Cirugia Cardiovascular', 'Cirugia Cardiovascular', 'Cirugia Cardiovascular', 'catalogo-med-cirugia-cardiovascular', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Cirugia Cardiovascular')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_b60b66565611', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Ortopedia Y Traumatologia Infantil', 'Ortopedia Y Traumatologia Infantil', 'Ortopedia Y Traumatologia Infantil', 'catalogo-med-ortopedia-y-traumatologia-infantil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ortopedia Y Traumatologia Infantil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_024ccd399a16', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Alergia E Inmunologia', 'Alergia E Inmunologia', 'Alergia E Inmunologia', 'catalogo-med-alergia-e-inmunologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Alergia E Inmunologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_e54014882dbc', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calific.agreg. En Trat Dolor Y Cuidados Paliativos', 'Calific.agreg. En Trat Dolor Y Cuidados Paliativos', 'Calific.agreg. En Trat Dolor Y Cuidados Paliativos', 'catalogo-med-calific-agreg-en-trat-dolor-y-cuidados-paliativos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calific.agreg. En Trat Dolor Y Cuidados Paliativos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_070f39a79132', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calificacion Agregada En Mastologia', 'Calificacion Agregada En Mastologia', 'Calificacion Agregada En Mastologia', 'catalogo-med-calificacion-agregada-en-mastologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calificacion Agregada En Mastologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_aa9653e58347', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Cardiologia Infantil', 'Cardiologia Infantil', 'Cardiologia Infantil', 'catalogo-med-cardiologia-infantil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Cardiologia Infantil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_32aa1cb9d457', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Hepatologia', 'Hepatologia', 'Hepatologia', 'catalogo-med-hepatologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Hepatologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_b39de1a3ed1c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Diag. Por Imagen Pediatrico', 'Diag. Por Imagen Pediatrico', 'Diag. Por Imagen Pediatrico', 'catalogo-med-diag-por-imagen-pediatrico', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Diag. Por Imagen Pediatrico')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_cb746601f95a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Nefrologia Pediatrica', 'Nefrologia Pediatrica', 'Nefrologia Pediatrica', 'catalogo-med-nefrologia-pediatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Nefrologia Pediatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_fab2ad2d0787', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Medicina Fisica Y Rehabilitacion', 'Medicina Fisica Y Rehabilitacion', 'Medicina Fisica Y Rehabilitacion', 'catalogo-med-medicina-fisica-y-rehabilitacion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Medicina Fisica Y Rehabilitacion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_e9c6cfee184e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Endocrinologia Infantil', 'Endocrinologia Infantil', 'Endocrinologia Infantil', 'catalogo-med-endocrinologia-infantil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Endocrinologia Infantil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_f30bb5475188', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Genetica Medica', 'Genetica Medica', 'Genetica Medica', 'catalogo-med-genetica-medica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Genetica Medica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_29129a1ed0db', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Infectologia Infantil', 'Infectologia Infantil', 'Infectologia Infantil', 'catalogo-med-infectologia-infantil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Infectologia Infantil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_2507c44caf24', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calificacion Agregada Ecografia En Medicina Fetal', 'Calificacion Agregada Ecografia En Medicina Fetal', 'Calificacion Agregada Ecografia En Medicina Fetal', 'catalogo-med-calificacion-agregada-ecografia-en-medicina-fetal', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calificacion Agregada Ecografia En Medicina Fetal')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_ba77541b898f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Radiologia', 'Radiologia', 'Radiologia', 'catalogo-med-radiologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Radiologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_8c205b08c70e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calificacion Agregada En Fertilidad', 'Calificacion Agregada En Fertilidad', 'Calificacion Agregada En Fertilidad', 'catalogo-med-calificacion-agregada-en-fertilidad', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calificacion Agregada En Fertilidad')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_f15cc48c477f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Neumonologia Pediatrica', 'Neumonologia Pediatrica', 'Neumonologia Pediatrica', 'catalogo-med-neumonologia-pediatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Neumonologia Pediatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_f6a57d4b2e8b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Fisiatria', 'Fisiatria', 'Fisiatria', 'catalogo-med-fisiatria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Fisiatria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_2d4d691865b7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Psiquiatria Infanto Juvenil', 'Psiquiatria Infanto Juvenil', 'Psiquiatria Infanto Juvenil', 'catalogo-med-psiquiatria-infanto-juvenil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psiquiatria Infanto Juvenil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_50262b7beaab', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calif Agreg Cirugia Esofagogastrica', 'Calif Agreg Cirugia Esofagogastrica', 'Calif Agreg Cirugia Esofagogastrica', 'catalogo-med-calif-agreg-cirugia-esofagogastrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calif Agreg Cirugia Esofagogastrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_b85358348666', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calificacion Agregada Ecografia Urologica', 'Calificacion Agregada Ecografia Urologica', 'Calificacion Agregada Ecografia Urologica', 'catalogo-med-calificacion-agregada-ecografia-urologica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calificacion Agregada Ecografia Urologica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_d0317f4b2e50', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Alergologia', 'Alergologia', 'Alergologia', 'catalogo-med-alergologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Alergologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_5d3cb0189991', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Epidemiologia', 'Epidemiologia', 'Epidemiologia', 'catalogo-med-epidemiologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Epidemiologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_0f563a754fe6', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Angiologia General Y Hemodinamia', 'Angiologia General Y Hemodinamia', 'Angiologia General Y Hemodinamia', 'catalogo-med-angiologia-general-y-hemodinamia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Angiologia General Y Hemodinamia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_ad4ef75df240', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calificacion Agregada Ecodoppler Vascular', 'Calificacion Agregada Ecodoppler Vascular', 'Calificacion Agregada Ecodoppler Vascular', 'catalogo-med-calificacion-agregada-ecodoppler-vascular', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calificacion Agregada Ecodoppler Vascular')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_4ea94f67c7c4', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calificacion Agregada En Ecografia Abdominal', 'Calificacion Agregada En Ecografia Abdominal', 'Calificacion Agregada En Ecografia Abdominal', 'catalogo-med-calificacion-agregada-en-ecografia-abdominal', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calificacion Agregada En Ecografia Abdominal')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_97855eb94f77', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calific. Agreg. En Ginecologia Infanto Juvenil', 'Calific. Agreg. En Ginecologia Infanto Juvenil', 'Calific. Agreg. En Ginecologia Infanto Juvenil', 'catalogo-med-calific-agreg-en-ginecologia-infanto-juvenil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calific. Agreg. En Ginecologia Infanto Juvenil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_b4accca4dd93', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Medicina Nuclear', 'Medicina Nuclear', 'Medicina Nuclear', 'catalogo-med-medicina-nuclear', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Medicina Nuclear')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_458fb0bcfd68', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'T.radiante-radioterapia-med.nuclear', 'T.radiante-radioterapia-med.nuclear', 'T.radiante-radioterapia-med.nuclear', 'catalogo-med-t-radiante-radioterapia-med-nuclear', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('T.radiante-radioterapia-med.nuclear')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_0b12fee32daf', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Neurocirugia Infantil', 'Neurocirugia Infantil', 'Neurocirugia Infantil', 'catalogo-med-neurocirugia-infantil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Neurocirugia Infantil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_f7009822ebf3', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calif Agreg En Climaterio Y Menospausia', 'Calif Agreg En Climaterio Y Menospausia', 'Calif Agreg En Climaterio Y Menospausia', 'catalogo-med-calif-agreg-en-climaterio-y-menospausia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calif Agreg En Climaterio Y Menospausia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_c3ef675d8cb6', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calific.agreg. Hemodinamia Angiografia Cardi Inter', 'Calific.agreg. Hemodinamia Angiografia Cardi Inter', 'Calific.agreg. Hemodinamia Angiografia Cardi Inter', 'catalogo-med-calific-agreg-hemodinamia-angiografia-cardi-inter', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calific.agreg. Hemodinamia Angiografia Cardi Inter')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_c902f7efbe24', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Hemato-oncologia Pediatrica', 'Hemato-oncologia Pediatrica', 'Hemato-oncologia Pediatrica', 'catalogo-med-hemato-oncologia-pediatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Hemato-oncologia Pediatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_2a61e860f840', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Calificacion Agregada Video Laparoscopia', 'Calificacion Agregada Video Laparoscopia', 'Calificacion Agregada Video Laparoscopia', 'catalogo-med-calificacion-agregada-video-laparoscopia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calificacion Agregada Video Laparoscopia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_1cba026aff77', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Dermatologia Pediatrica', 'Dermatologia Pediatrica', 'Dermatologia Pediatrica', 'catalogo-med-dermatologia-pediatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Dermatologia Pediatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_359cd70e13af', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Coloproctologia', 'Coloproctologia', 'Coloproctologia', 'catalogo-med-coloproctologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Coloproctologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_4dc9f26db0bc', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Medicina Interna', 'Medicina Interna', 'Medicina Interna', 'catalogo-med-medicina-interna', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Medicina Interna')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_8ee35a73a2d1', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Ginecologia y Obstetricia', 'Ginecologia y Obstetricia', 'Ginecologia y Obstetricia', 'catalogo-med-ginecologia-y-obstetricia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ginecologia y Obstetricia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_452438ed2e7f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Medicina General y Familiar', 'Medicina General y Familiar', 'Medicina General y Familiar', 'catalogo-med-medicina-general-y-familiar', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Medicina General y Familiar')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_med_60c9a50b65c7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med'), 'Pediatria Infantil', 'Pediatria Infantil', 'Pediatria Infantil', 'catalogo-med-pediatria-infantil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('medico'), pg_temp.norm_catalogo('medica'), pg_temp.norm_catalogo('medicoa')) ORDER BY id LIMIT 1), 'prof_cat_med')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Pediatria Infantil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psi_64679abbda46', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi'), 'Psicologia Clinica', 'Psicologia Clinica', 'Psicologia Clinica', 'catalogo-psi-psicologia-clinica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicologia Clinica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psi_822f3b48c656', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi'), 'Psicologia de la Salud', 'Psicologia de la Salud', 'Psicologia de la Salud', 'catalogo-psi-psicologia-de-la-salud', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicologia de la Salud')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psi_a5dd4ac681fa', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi'), 'Neuropsicologia', 'Neuropsicologia', 'Neuropsicologia', 'catalogo-psi-neuropsicologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Neuropsicologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psi_ae588775abbf', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi'), 'Psicologia Laboral', 'Psicologia Laboral', 'Psicologia Laboral', 'catalogo-psi-psicologia-laboral', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicologia Laboral')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psi_82bc7684e2e9', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi'), 'Psicologia Educacional', 'Psicologia Educacional', 'Psicologia Educacional', 'catalogo-psi-psicologia-educacional', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicologia Educacional')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psi_0d0ae2c5c161', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi'), 'Terapia Cognitivo-Conductual', 'Terapia Cognitivo-Conductual', 'Terapia Cognitivo-Conductual', 'catalogo-psi-terapia-cognitivo-conductual', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Terapia Cognitivo-Conductual')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psi_a3624984a44a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi'), 'Psicoanalisis', 'Psicoanalisis', 'Psicoanalisis', 'catalogo-psi-psicoanalisis', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicoanalisis')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psi_4f39baf64154', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi'), 'Psicologia Infanto-Juvenil', 'Psicologia Infanto-Juvenil', 'Psicologia Infanto-Juvenil', 'catalogo-psi-psicologia-infanto-juvenil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicologia Infanto-Juvenil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psi_c037091d2b1f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi'), 'Psicologia Organizacional', 'Psicologia Organizacional', 'Psicologia Organizacional', 'catalogo-psi-psicologia-organizacional', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicologia Organizacional')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psi_d945c3a64ffa', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi'), 'Psicologia Forense', 'Psicologia Forense', 'Psicologia Forense', 'catalogo-psi-psicologia-forense', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicologo'), pg_temp.norm_catalogo('psicologa'), pg_temp.norm_catalogo('lic en psicologia')) ORDER BY id LIMIT 1), 'prof_cat_psi')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicologia Forense')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_odo_172836224f3e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo'), 'Odontologia General', 'Odontologia General', 'Odontologia General', 'catalogo-odo-odontologia-general', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Odontologia General')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_odo_0820dbc45a5f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo'), 'Ortodoncia', 'Ortodoncia', 'Ortodoncia', 'catalogo-odo-ortodoncia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ortodoncia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_odo_91eb5ba1bb7b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo'), 'Endodoncia', 'Endodoncia', 'Endodoncia', 'catalogo-odo-endodoncia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Endodoncia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_odo_bd0f3190bcec', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo'), 'Implantes Dentales', 'Implantes Dentales', 'Implantes Dentales', 'catalogo-odo-implantes-dentales', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Implantes Dentales')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_odo_587dbedfc36f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo'), 'Periodoncia', 'Periodoncia', 'Periodoncia', 'catalogo-odo-periodoncia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Periodoncia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_odo_6c4d69417221', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo'), 'Odontopediatria', 'Odontopediatria', 'Odontopediatria', 'catalogo-odo-odontopediatria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Odontopediatria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_odo_bf5afbc0a84d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo'), 'Cirugia Maxilofacial', 'Cirugia Maxilofacial', 'Cirugia Maxilofacial', 'catalogo-odo-cirugia-maxilofacial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Cirugia Maxilofacial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_odo_7538f0d1abef', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo'), 'Protesis Dental', 'Protesis Dental', 'Protesis Dental', 'catalogo-odo-protesis-dental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Protesis Dental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_odo_1e5e6650a26a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo'), 'Rehabilitacion Oral', 'Rehabilitacion Oral', 'Rehabilitacion Oral', 'catalogo-odo-rehabilitacion-oral', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Rehabilitacion Oral')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_odo_2d8032e75e10', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo'), 'Odontologia Estetica', 'Odontologia Estetica', 'Odontologia Estetica', 'catalogo-odo-odontologia-estetica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('odontologo'), pg_temp.norm_catalogo('odontologa')) ORDER BY id LIMIT 1), 'prof_cat_odo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Odontologia Estetica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_kin_376eaaefdc52', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin'), 'Kinesiologia Traumatologica', 'Kinesiologia Traumatologica', 'Kinesiologia Traumatologica', 'catalogo-kin-kinesiologia-traumatologica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Kinesiologia Traumatologica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_kin_bbdebff831b1', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin'), 'Kinesiologia Respiratoria', 'Kinesiologia Respiratoria', 'Kinesiologia Respiratoria', 'catalogo-kin-kinesiologia-respiratoria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Kinesiologia Respiratoria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_kin_40ef04f13af4', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin'), 'Kinesiologia Cardiorrespiratoria', 'Kinesiologia Cardiorrespiratoria', 'Kinesiologia Cardiorrespiratoria', 'catalogo-kin-kinesiologia-cardiorrespiratoria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Kinesiologia Cardiorrespiratoria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_kin_3dad7f661717', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin'), 'Kinesiologia Neurologica', 'Kinesiologia Neurologica', 'Kinesiologia Neurologica', 'catalogo-kin-kinesiologia-neurologica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Kinesiologia Neurologica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_kin_19f9be14ecb4', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin'), 'Kinesiologia Deportiva', 'Kinesiologia Deportiva', 'Kinesiologia Deportiva', 'catalogo-kin-kinesiologia-deportiva', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Kinesiologia Deportiva')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_kin_aa5af1ee5875', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin'), 'Rehabilitacion Post-Quirurgica', 'Rehabilitacion Post-Quirurgica', 'Rehabilitacion Post-Quirurgica', 'catalogo-kin-rehabilitacion-post-quirurgica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Rehabilitacion Post-Quirurgica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_kin_db27c15ec99e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin'), 'Rehabilitacion de Suelo Pelvico', 'Rehabilitacion de Suelo Pelvico', 'Rehabilitacion de Suelo Pelvico', 'catalogo-kin-rehabilitacion-de-suelo-pelvico', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Rehabilitacion de Suelo Pelvico')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_kin_eb5cd9516b92', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin'), 'Kinesiologia Pediatrica', 'Kinesiologia Pediatrica', 'Kinesiologia Pediatrica', 'catalogo-kin-kinesiologia-pediatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Kinesiologia Pediatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_kin_8492d574ab53', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin'), 'Osteopatia', 'Osteopatia', 'Osteopatia', 'catalogo-kin-osteopatia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Osteopatia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_kin_7b7961caebbc', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin'), 'RPG (Reeducacion Postural Global)', 'RPG (Reeducacion Postural Global)', 'RPG (Reeducacion Postural Global)', 'catalogo-kin-rpg-reeducacion-postural-global', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('kinesiologa'), pg_temp.norm_catalogo('lic en kinesiologia')) ORDER BY id LIMIT 1), 'prof_cat_kin')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('RPG (Reeducacion Postural Global)')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psp_b829a8beac8a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp'), 'Psicopedagogia Clinica', 'Psicopedagogia Clinica', 'Psicopedagogia Clinica', 'catalogo-psp-psicopedagogia-clinica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicopedagogia Clinica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psp_c54ba4ba4feb', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp'), 'Psicopedagogia Educacional', 'Psicopedagogia Educacional', 'Psicopedagogia Educacional', 'catalogo-psp-psicopedagogia-educacional', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicopedagogia Educacional')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psp_e66ffd17db89', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp'), 'Dificultades de Aprendizaje', 'Dificultades de Aprendizaje', 'Dificultades de Aprendizaje', 'catalogo-psp-dificultades-de-aprendizaje', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Dificultades de Aprendizaje')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psp_9f27340be1e2', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp'), 'Psicopedagogia Laboral', 'Psicopedagogia Laboral', 'Psicopedagogia Laboral', 'catalogo-psp-psicopedagogia-laboral', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicopedagogia Laboral')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psp_2de53ac12fd1', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp'), 'Estimulacion Temprana', 'Estimulacion Temprana', 'Estimulacion Temprana', 'catalogo-psp-estimulacion-temprana', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Estimulacion Temprana')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psp_2df3a74ddd01', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp'), 'Neuropsicopedagogia', 'Neuropsicopedagogia', 'Neuropsicopedagogia', 'catalogo-psp-neuropsicopedagogia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('psicopedagogo'), pg_temp.norm_catalogo('psicopedagoga'), pg_temp.norm_catalogo('lic en psicopedagogia')) ORDER BY id LIMIT 1), 'prof_cat_psp')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Neuropsicopedagogia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_fon_dc05a3c68028', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon'), 'Fonoaudiologia Clinica', 'Fonoaudiologia Clinica', 'Fonoaudiologia Clinica', 'catalogo-fon-fonoaudiologia-clinica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Fonoaudiologia Clinica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_fon_98757a43d833', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon'), 'Fonoaudiologia Pediatrica', 'Fonoaudiologia Pediatrica', 'Fonoaudiologia Pediatrica', 'catalogo-fon-fonoaudiologia-pediatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Fonoaudiologia Pediatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_fon_cf8769c92749', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon'), 'Rehabilitacion del Lenguaje', 'Rehabilitacion del Lenguaje', 'Rehabilitacion del Lenguaje', 'catalogo-fon-rehabilitacion-del-lenguaje', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Rehabilitacion del Lenguaje')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_fon_c4d4366e2b9b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon'), 'Trastornos de la Voz', 'Trastornos de la Voz', 'Trastornos de la Voz', 'catalogo-fon-trastornos-de-la-voz', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Trastornos de la Voz')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_fon_d1629874a46c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon'), 'Trastornos de la Deglucion', 'Trastornos de la Deglucion', 'Trastornos de la Deglucion', 'catalogo-fon-trastornos-de-la-deglucion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Trastornos de la Deglucion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_fon_55dabd40b893', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon'), 'Audiologia', 'Audiologia', 'Audiologia', 'catalogo-fon-audiologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Audiologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_fon_892a2cb26254', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon'), 'Foniatria', 'Foniatria', 'Foniatria', 'catalogo-fon-foniatria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('fonoaudiologo'), pg_temp.norm_catalogo('fonoaudiologa'), pg_temp.norm_catalogo('lic en fonoaudiologia')) ORDER BY id LIMIT 1), 'prof_cat_fon')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Foniatria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bio_a8c18ec46e8e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio'), 'Bioquimica Clinica', 'Bioquimica Clinica', 'Bioquimica Clinica', 'catalogo-bio-bioquimica-clinica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Bioquimica Clinica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bio_5dd9ba265d46', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio'), 'Analisis Clinicos', 'Analisis Clinicos', 'Analisis Clinicos', 'catalogo-bio-analisis-clinicos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Analisis Clinicos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bio_e4c59dc62ad7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio'), 'Toxicologia', 'Toxicologia', 'Toxicologia', 'catalogo-bio-toxicologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Toxicologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bio_6d77b7716727', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio'), 'Quimica Industrial', 'Quimica Industrial', 'Quimica Industrial', 'catalogo-bio-quimica-industrial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Quimica Industrial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bio_d8cc2dda9f9a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio'), 'Bromatologia', 'Bromatologia', 'Bromatologia', 'catalogo-bio-bromatologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Bromatologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bio_a91066a0b1f8', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio'), 'Microbiologia', 'Microbiologia', 'Microbiologia', 'catalogo-bio-microbiologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Microbiologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bio_9598932ebcbb', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio'), 'Genetica', 'Genetica', 'Genetica', 'catalogo-bio-genetica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Genetica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bio_a4ce9be7eee3', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio'), 'Investigacion en Salud', 'Investigacion en Salud', 'Investigacion en Salud', 'catalogo-bio-investigacion-en-salud', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bioquimico'), pg_temp.norm_catalogo('bioquimica'), pg_temp.norm_catalogo('lic en bioquimica')) ORDER BY id LIMIT 1), 'prof_cat_bio')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Investigacion en Salud')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_nut_1216f8ab05e2', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut'), 'Nutricion Clinica', 'Nutricion Clinica', 'Nutricion Clinica', 'catalogo-nut-nutricion-clinica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Nutricion Clinica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_nut_32e131eadc71', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut'), 'Nutricion Deportiva', 'Nutricion Deportiva', 'Nutricion Deportiva', 'catalogo-nut-nutricion-deportiva', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Nutricion Deportiva')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_nut_958ef3a2a90a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut'), 'Nutricion Pediatrica', 'Nutricion Pediatrica', 'Nutricion Pediatrica', 'catalogo-nut-nutricion-pediatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Nutricion Pediatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_nut_2bdc4466e3e7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut'), 'Trastornos Alimentarios', 'Trastornos Alimentarios', 'Trastornos Alimentarios', 'catalogo-nut-trastornos-alimentarios', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Trastornos Alimentarios')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_nut_b171d58ca943', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut'), 'Nutricion en Enfermedad Cronicas', 'Nutricion en Enfermedad Cronicas', 'Nutricion en Enfermedad Cronicas', 'catalogo-nut-nutricion-en-enfermedad-cronicas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Nutricion en Enfermedad Cronicas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_nut_f4749634f31b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut'), 'Nutricion Parenteral', 'Nutricion Parenteral', 'Nutricion Parenteral', 'catalogo-nut-nutricion-parenteral', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Nutricion Parenteral')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_nut_7b0239325c3e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut'), 'Asesoramiento Nutricional Corporativo', 'Asesoramiento Nutricional Corporativo', 'Asesoramiento Nutricional Corporativo', 'catalogo-nut-asesoramiento-nutricional-corporativo', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('nutricionista'), pg_temp.norm_catalogo('lic en nutricion')) ORDER BY id LIMIT 1), 'prof_cat_nut')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Asesoramiento Nutricional Corporativo')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_to_4a7509dfc357', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to'), 'Rehabilitacion Motora', 'Rehabilitacion Motora', 'Rehabilitacion Motora', 'catalogo-to-rehabilitacion-motora', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Rehabilitacion Motora')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_to_c60658a5c1aa', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to'), 'Terapia Ocupacional Pediatrica', 'Terapia Ocupacional Pediatrica', 'Terapia Ocupacional Pediatrica', 'catalogo-to-terapia-ocupacional-pediatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Terapia Ocupacional Pediatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_to_1f28e25af2cc', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to'), 'Salud Mental', 'Salud Mental', 'Salud Mental', 'catalogo-to-salud-mental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Salud Mental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_to_68d9a5e6e7d9', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to'), 'Ergonomia Laboral', 'Ergonomia Laboral', 'Ergonomia Laboral', 'catalogo-to-ergonomia-laboral', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ergonomia Laboral')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_to_2e6934dc18bc', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to'), 'Rehabilitacion Neurologica', 'Rehabilitacion Neurologica', 'Rehabilitacion Neurologica', 'catalogo-to-rehabilitacion-neurologica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Rehabilitacion Neurologica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_to_c207461ae5e6', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to'), 'Estimulacion Cognitiva', 'Estimulacion Cognitiva', 'Estimulacion Cognitiva', 'catalogo-to-estimulacion-cognitiva', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('terapista ocupacional'), pg_temp.norm_catalogo('terapista'), pg_temp.norm_catalogo('terapeuta ocupacional')) ORDER BY id LIMIT 1), 'prof_cat_to')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Estimulacion Cognitiva')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psm_119e8ad2821c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en psicomotricidad'), pg_temp.norm_catalogo('psicomotricista')) ORDER BY id LIMIT 1), 'prof_cat_psm'), 'Psicomotricidad Infantil', 'Psicomotricidad Infantil', 'Psicomotricidad Infantil', 'catalogo-psm-psicomotricidad-infantil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en psicomotricidad'), pg_temp.norm_catalogo('psicomotricista')) ORDER BY id LIMIT 1), 'prof_cat_psm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicomotricidad Infantil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psm_2de53ac12fd1', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en psicomotricidad'), pg_temp.norm_catalogo('psicomotricista')) ORDER BY id LIMIT 1), 'prof_cat_psm'), 'Estimulacion Temprana', 'Estimulacion Temprana', 'Estimulacion Temprana', 'catalogo-psm-estimulacion-temprana', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en psicomotricidad'), pg_temp.norm_catalogo('psicomotricista')) ORDER BY id LIMIT 1), 'prof_cat_psm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Estimulacion Temprana')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psm_d5e8f57eb93f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en psicomotricidad'), pg_temp.norm_catalogo('psicomotricista')) ORDER BY id LIMIT 1), 'prof_cat_psm'), 'Psicomotricidad Gerontologica', 'Psicomotricidad Gerontologica', 'Psicomotricidad Gerontologica', 'catalogo-psm-psicomotricidad-gerontologica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en psicomotricidad'), pg_temp.norm_catalogo('psicomotricista')) ORDER BY id LIMIT 1), 'prof_cat_psm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Psicomotricidad Gerontologica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_psm_1055262e5150', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en psicomotricidad'), pg_temp.norm_catalogo('psicomotricista')) ORDER BY id LIMIT 1), 'prof_cat_psm'), 'Educacion', 'Educacion', 'Educacion', 'catalogo-psm-educacion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en psicomotricidad'), pg_temp.norm_catalogo('psicomotricista')) ORDER BY id LIMIT 1), 'prof_cat_psm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Educacion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_mus_2ff205e37726', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en musicoterapia'), pg_temp.norm_catalogo('musicoterapeuta')) ORDER BY id LIMIT 1), 'prof_cat_mus'), 'Musicoterapia Clinica', 'Musicoterapia Clinica', 'Musicoterapia Clinica', 'catalogo-mus-musicoterapia-clinica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en musicoterapia'), pg_temp.norm_catalogo('musicoterapeuta')) ORDER BY id LIMIT 1), 'prof_cat_mus')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Musicoterapia Clinica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_mus_a4a9f3c3e8ef', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en musicoterapia'), pg_temp.norm_catalogo('musicoterapeuta')) ORDER BY id LIMIT 1), 'prof_cat_mus'), 'Musicoterapia Geriatrica', 'Musicoterapia Geriatrica', 'Musicoterapia Geriatrica', 'catalogo-mus-musicoterapia-geriatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en musicoterapia'), pg_temp.norm_catalogo('musicoterapeuta')) ORDER BY id LIMIT 1), 'prof_cat_mus')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Musicoterapia Geriatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_mus_2da23c519dcc', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en musicoterapia'), pg_temp.norm_catalogo('musicoterapeuta')) ORDER BY id LIMIT 1), 'prof_cat_mus'), 'Musicoterapia Pediatrica', 'Musicoterapia Pediatrica', 'Musicoterapia Pediatrica', 'catalogo-mus-musicoterapia-pediatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en musicoterapia'), pg_temp.norm_catalogo('musicoterapeuta')) ORDER BY id LIMIT 1), 'prof_cat_mus')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Musicoterapia Pediatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_mus_d5fe0e70185b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en musicoterapia'), pg_temp.norm_catalogo('musicoterapeuta')) ORDER BY id LIMIT 1), 'prof_cat_mus'), 'Neurorehabilitacion', 'Neurorehabilitacion', 'Neurorehabilitacion', 'catalogo-mus-neurorehabilitacion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en musicoterapia'), pg_temp.norm_catalogo('musicoterapeuta')) ORDER BY id LIMIT 1), 'prof_cat_mus')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Neurorehabilitacion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_obs_1eb613e30b0c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs'), 'Obstetricia', 'Obstetricia', 'Obstetricia', 'catalogo-obs-obstetricia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Obstetricia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_obs_55f1bb65f6bb', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs'), 'Parto Humanizado', 'Parto Humanizado', 'Parto Humanizado', 'catalogo-obs-parto-humanizado', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Parto Humanizado')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_obs_410c68945552', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs'), 'Puerperio', 'Puerperio', 'Puerperio', 'catalogo-obs-puerperio', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Puerperio')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_obs_53481e7b71fb', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs'), 'Lactancia Materna', 'Lactancia Materna', 'Lactancia Materna', 'catalogo-obs-lactancia-materna', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Lactancia Materna')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_obs_811e18f531ec', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs'), 'Salud Reproductiva', 'Salud Reproductiva', 'Salud Reproductiva', 'catalogo-obs-salud-reproductiva', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Salud Reproductiva')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_obs_1c17198bf329', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs'), 'Ecografia Obstetrica', 'Ecografia Obstetrica', 'Ecografia Obstetrica', 'catalogo-obs-ecografia-obstetrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en obstetricia'), pg_temp.norm_catalogo('obstetra'), pg_temp.norm_catalogo('obstetricia')) ORDER BY id LIMIT 1), 'prof_cat_obs')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ecografia Obstetrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_enf_008e92ea80e3', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf'), 'Enfermeria General', 'Enfermeria General', 'Enfermeria General', 'catalogo-enf-enfermeria-general', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Enfermeria General')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_enf_de64a77232f9', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf'), 'Enfermeria de Terapia Intensiva', 'Enfermeria de Terapia Intensiva', 'Enfermeria de Terapia Intensiva', 'catalogo-enf-enfermeria-de-terapia-intensiva', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Enfermeria de Terapia Intensiva')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_enf_b3de60b74e1b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf'), 'Enfermeria Pediatrica', 'Enfermeria Pediatrica', 'Enfermeria Pediatrica', 'catalogo-enf-enfermeria-pediatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Enfermeria Pediatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_enf_963a3173c5d7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf'), 'Enfermeria Geriatrica', 'Enfermeria Geriatrica', 'Enfermeria Geriatrica', 'catalogo-enf-enfermeria-geriatrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Enfermeria Geriatrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_enf_aff7a1ed7fca', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf'), 'Enfermeria Comunitaria', 'Enfermeria Comunitaria', 'Enfermeria Comunitaria', 'catalogo-enf-enfermeria-comunitaria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Enfermeria Comunitaria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_enf_4686a80286be', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf'), 'Instrumentacion Quirurgica', 'Instrumentacion Quirurgica', 'Instrumentacion Quirurgica', 'catalogo-enf-instrumentacion-quirurgica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Instrumentacion Quirurgica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_enf_55f36ce9ddc8', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf'), 'Enfermeria en Salud Mental', 'Enfermeria en Salud Mental', 'Enfermeria en Salud Mental', 'catalogo-enf-enfermeria-en-salud-mental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Enfermeria en Salud Mental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_enf_87608811ea17', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf'), 'Atencion Primaria', 'Atencion Primaria', 'Atencion Primaria', 'catalogo-enf-atencion-primaria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en enfermeria'), pg_temp.norm_catalogo('enfermero'), pg_temp.norm_catalogo('enfermeria')) ORDER BY id LIMIT 1), 'prof_cat_enf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Atencion Primaria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_lq_938ad565272d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq'), 'Quimica Analitica', 'Quimica Analitica', 'Quimica Analitica', 'catalogo-lq-quimica-analitica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Quimica Analitica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_lq_6d77b7716727', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq'), 'Quimica Industrial', 'Quimica Industrial', 'Quimica Industrial', 'catalogo-lq-quimica-industrial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Quimica Industrial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_lq_5ee0439fa287', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq'), 'Quimica Farmaceutica', 'Quimica Farmaceutica', 'Quimica Farmaceutica', 'catalogo-lq-quimica-farmaceutica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Quimica Farmaceutica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_lq_c8c78d1e36f2', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq'), 'Quimica Ambiental', 'Quimica Ambiental', 'Quimica Ambiental', 'catalogo-lq-quimica-ambiental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Quimica Ambiental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_lq_24db09b6b9ec', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq'), 'Anlisis Clinicos', 'Anlisis Clinicos', 'Anlisis Clinicos', 'catalogo-lq-anlisis-clinicos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Anlisis Clinicos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_lq_2388826e8e08', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq'), 'Investigacion y Desarrollo', 'Investigacion y Desarrollo', 'Investigacion y Desarrollo', 'catalogo-lq-investigacion-y-desarrollo', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en quimica'), pg_temp.norm_catalogo('lic en ciencias quimicas'), pg_temp.norm_catalogo('quimico')) ORDER BY id LIMIT 1), 'prof_cat_lq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Investigacion y Desarrollo')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_lac_5dd9ba265d46', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en analisis clinicos'), pg_temp.norm_catalogo('bioquimico clinico')) ORDER BY id LIMIT 1), 'prof_cat_lac'), 'Analisis Clinicos', 'Analisis Clinicos', 'Analisis Clinicos', 'catalogo-lac-analisis-clinicos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en analisis clinicos'), pg_temp.norm_catalogo('bioquimico clinico')) ORDER BY id LIMIT 1), 'prof_cat_lac')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Analisis Clinicos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_lac_3605747f463b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en analisis clinicos'), pg_temp.norm_catalogo('bioquimico clinico')) ORDER BY id LIMIT 1), 'prof_cat_lac'), 'Microbiologia Clinica', 'Microbiologia Clinica', 'Microbiologia Clinica', 'catalogo-lac-microbiologia-clinica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en analisis clinicos'), pg_temp.norm_catalogo('bioquimico clinico')) ORDER BY id LIMIT 1), 'prof_cat_lac')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Microbiologia Clinica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_lac_7eb27e963105', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en analisis clinicos'), pg_temp.norm_catalogo('bioquimico clinico')) ORDER BY id LIMIT 1), 'prof_cat_lac'), 'Hematologia', 'Hematologia', 'Hematologia', 'catalogo-lac-hematologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en analisis clinicos'), pg_temp.norm_catalogo('bioquimico clinico')) ORDER BY id LIMIT 1), 'prof_cat_lac')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Hematologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_lac_4d1540d47eb1', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en analisis clinicos'), pg_temp.norm_catalogo('bioquimico clinico')) ORDER BY id LIMIT 1), 'prof_cat_lac'), 'Inmunologia', 'Inmunologia', 'Inmunologia', 'catalogo-lac-inmunologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en analisis clinicos'), pg_temp.norm_catalogo('bioquimico clinico')) ORDER BY id LIMIT 1), 'prof_cat_lac')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Inmunologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_lac_c65bc20ff45e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en analisis clinicos'), pg_temp.norm_catalogo('bioquimico clinico')) ORDER BY id LIMIT 1), 'prof_cat_lac'), 'Toxicologia Clinica', 'Toxicologia Clinica', 'Toxicologia Clinica', 'catalogo-lac-toxicologia-clinica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en analisis clinicos'), pg_temp.norm_catalogo('bioquimico clinico')) ORDER BY id LIMIT 1), 'prof_cat_lac')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Toxicologia Clinica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ltf_c5b676c94433', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en terapia fisica'), pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('terapia fisica')) ORDER BY id LIMIT 1), 'prof_cat_ltf'), 'Fisioterapia', 'Fisioterapia', 'Fisioterapia', 'catalogo-ltf-fisioterapia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en terapia fisica'), pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('terapia fisica')) ORDER BY id LIMIT 1), 'prof_cat_ltf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Fisioterapia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ltf_4a7509dfc357', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en terapia fisica'), pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('terapia fisica')) ORDER BY id LIMIT 1), 'prof_cat_ltf'), 'Rehabilitacion Motora', 'Rehabilitacion Motora', 'Rehabilitacion Motora', 'catalogo-ltf-rehabilitacion-motora', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en terapia fisica'), pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('terapia fisica')) ORDER BY id LIMIT 1), 'prof_cat_ltf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Rehabilitacion Motora')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ltf_562189cd95a4', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en terapia fisica'), pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('terapia fisica')) ORDER BY id LIMIT 1), 'prof_cat_ltf'), 'Terapia Manual', 'Terapia Manual', 'Terapia Manual', 'catalogo-ltf-terapia-manual', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en terapia fisica'), pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('terapia fisica')) ORDER BY id LIMIT 1), 'prof_cat_ltf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Terapia Manual')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ltf_ce6dbc6133f2', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en terapia fisica'), pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('terapia fisica')) ORDER BY id LIMIT 1), 'prof_cat_ltf'), 'Fisioterapia Deportiva', 'Fisioterapia Deportiva', 'Fisioterapia Deportiva', 'catalogo-ltf-fisioterapia-deportiva', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en terapia fisica'), pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('terapia fisica')) ORDER BY id LIMIT 1), 'prof_cat_ltf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Fisioterapia Deportiva')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ltf_c717670a919b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en terapia fisica'), pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('terapia fisica')) ORDER BY id LIMIT 1), 'prof_cat_ltf'), 'Electroterapia', 'Electroterapia', 'Electroterapia', 'catalogo-ltf-electroterapia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('lic en terapia fisica'), pg_temp.norm_catalogo('kinesiologo'), pg_temp.norm_catalogo('terapia fisica')) ORDER BY id LIMIT 1), 'prof_cat_ltf')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Electroterapia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bac_c4d5d88a86b2', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bacteriologo'), pg_temp.norm_catalogo('bacteriologa')) ORDER BY id LIMIT 1), 'prof_cat_bac'), 'Bacteriologia Clinica', 'Bacteriologia Clinica', 'Bacteriologia Clinica', 'catalogo-bac-bacteriologia-clinica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bacteriologo'), pg_temp.norm_catalogo('bacteriologa')) ORDER BY id LIMIT 1), 'prof_cat_bac')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Bacteriologia Clinica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bac_a91066a0b1f8', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bacteriologo'), pg_temp.norm_catalogo('bacteriologa')) ORDER BY id LIMIT 1), 'prof_cat_bac'), 'Microbiologia', 'Microbiologia', 'Microbiologia', 'catalogo-bac-microbiologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bacteriologo'), pg_temp.norm_catalogo('bacteriologa')) ORDER BY id LIMIT 1), 'prof_cat_bac')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Microbiologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bac_c1716c1ead87', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bacteriologo'), pg_temp.norm_catalogo('bacteriologa')) ORDER BY id LIMIT 1), 'prof_cat_bac'), 'Analisis de Alimentos', 'Analisis de Alimentos', 'Analisis de Alimentos', 'catalogo-bac-analisis-de-alimentos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bacteriologo'), pg_temp.norm_catalogo('bacteriologa')) ORDER BY id LIMIT 1), 'prof_cat_bac')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Analisis de Alimentos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bac_beb23c08a67f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bacteriologo'), pg_temp.norm_catalogo('bacteriologa')) ORDER BY id LIMIT 1), 'prof_cat_bac'), 'Control de Calidad', 'Control de Calidad', 'Control de Calidad', 'catalogo-bac-control-de-calidad', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bacteriologo'), pg_temp.norm_catalogo('bacteriologa')) ORDER BY id LIMIT 1), 'prof_cat_bac')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Control de Calidad')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_bac_e4c59dc62ad7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bacteriologo'), pg_temp.norm_catalogo('bacteriologa')) ORDER BY id LIMIT 1), 'prof_cat_bac'), 'Toxicologia', 'Toxicologia', 'Toxicologia', 'catalogo-bac-toxicologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('bacteriologo'), pg_temp.norm_catalogo('bacteriologa')) ORDER BY id LIMIT 1), 'prof_cat_bac')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Toxicologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_far_fa6507f50ae7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far'), 'Farmacia Hospitalaria', 'Farmacia Hospitalaria', 'Farmacia Hospitalaria', 'catalogo-far-farmacia-hospitalaria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Farmacia Hospitalaria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_far_76b593e84c56', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far'), 'Farmacia Comunitaria', 'Farmacia Comunitaria', 'Farmacia Comunitaria', 'catalogo-far-farmacia-comunitaria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Farmacia Comunitaria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_far_0dd2fad7255f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far'), 'Farmacologia', 'Farmacologia', 'Farmacologia', 'catalogo-far-farmacologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Farmacologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_far_7b9326a47e0c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far'), 'Farmacovigilancia', 'Farmacovigilancia', 'Farmacovigilancia', 'catalogo-far-farmacovigilancia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Farmacovigilancia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_far_ef0a4650ba0e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far'), 'Industria Farmacéutica', 'Industria Farmacéutica', 'Industria Farmacéutica', 'catalogo-far-industria-farmaceutica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Industria Farmacéutica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_far_94428991270b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far'), 'Farmacia Magistral', 'Farmacia Magistral', 'Farmacia Magistral', 'catalogo-far-farmacia-magistral', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('farmaceutico'), pg_temp.norm_catalogo('farmaceutica'), pg_temp.norm_catalogo('farmacia'), pg_temp.norm_catalogo('afiliados camara farmacias cordoba')) ORDER BY id LIMIT 1), 'prof_cat_far')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Farmacia Magistral')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_9ad13b5f69e0', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Tocoginecologia', 'Tocoginecologia', 'Tocoginecologia', 'catalogo-abo-tocoginecologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tocoginecologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_87f16fbbd07b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho Civil', 'Derecho Civil', 'Derecho Civil', 'catalogo-abo-derecho-civil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho Civil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_8e2d3c37377f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho Penal', 'Derecho Penal', 'Derecho Penal', 'catalogo-abo-derecho-penal', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho Penal')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_7357df8d4d6e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho Laboral', 'Derecho Laboral', 'Derecho Laboral', 'catalogo-abo-derecho-laboral', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho Laboral')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_98ddbf3274f1', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho Comercial', 'Derecho Comercial', 'Derecho Comercial', 'catalogo-abo-derecho-comercial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho Comercial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_b89e65c938e2', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho de Familia', 'Derecho de Familia', 'Derecho de Familia', 'catalogo-abo-derecho-de-familia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho de Familia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_7c62f804041e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho Administrativo', 'Derecho Administrativo', 'Derecho Administrativo', 'catalogo-abo-derecho-administrativo', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho Administrativo')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_e299958016df', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho Tributario', 'Derecho Tributario', 'Derecho Tributario', 'catalogo-abo-derecho-tributario', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho Tributario')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_75ec689b56f0', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho Inmobiliario', 'Derecho Inmobiliario', 'Derecho Inmobiliario', 'catalogo-abo-derecho-inmobiliario', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho Inmobiliario')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_2a9be3d915b4', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho Ambiental', 'Derecho Ambiental', 'Derecho Ambiental', 'catalogo-abo-derecho-ambiental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho Ambiental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_f5898958e5f0', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho de la Salud', 'Derecho de la Salud', 'Derecho de la Salud', 'catalogo-abo-derecho-de-la-salud', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho de la Salud')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_cb11b8993700', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho de la Propiedad Intelectual', 'Derecho de la Propiedad Intelectual', 'Derecho de la Propiedad Intelectual', 'catalogo-abo-derecho-de-la-propiedad-intelectual', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho de la Propiedad Intelectual')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_abo_ef872b172e66', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo'), 'Derecho Internacional', 'Derecho Internacional', 'Derecho Internacional', 'catalogo-abo-derecho-internacional', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('abogado'), pg_temp.norm_catalogo('abogada'), pg_temp.norm_catalogo('procuradora')) ORDER BY id LIMIT 1), 'prof_cat_abo')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Derecho Internacional')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_esc_9b3d0e0aef1d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc'), 'Escribania Publica', 'Escribania Publica', 'Escribania Publica', 'catalogo-esc-escribania-publica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Escribania Publica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_esc_3fb557568b42', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc'), 'Compraventa de Inmuebles', 'Compraventa de Inmuebles', 'Compraventa de Inmuebles', 'catalogo-esc-compraventa-de-inmuebles', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Compraventa de Inmuebles')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_esc_f24b4a6e7f47', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc'), 'Sucesiones', 'Sucesiones', 'Sucesiones', 'catalogo-esc-sucesiones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Sucesiones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_esc_dfccb8d42913', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc'), 'Titulos de Propiedad', 'Titulos de Propiedad', 'Titulos de Propiedad', 'catalogo-esc-titulos-de-propiedad', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Titulos de Propiedad')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_esc_4d2a686b0c56', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc'), 'Hipotecas', 'Hipotecas', 'Hipotecas', 'catalogo-esc-hipotecas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Hipotecas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_esc_b0db34e99b8b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc'), 'Constitucion de Sociedades', 'Constitucion de Sociedades', 'Constitucion de Sociedades', 'catalogo-esc-constitucion-de-sociedades', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('escribano'), pg_temp.norm_catalogo('escribana')) ORDER BY id LIMIT 1), 'prof_cat_esc')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Constitucion de Sociedades')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_mda_f14ed87d8088', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('mandatario del automotor'), pg_temp.norm_catalogo('mandataria del automotor'), pg_temp.norm_catalogo('mandataria')) ORDER BY id LIMIT 1), 'prof_cat_mda'), 'Automoviles y Motos', 'Automoviles y Motos', 'Automoviles y Motos', 'catalogo-mda-automoviles-y-motos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('mandatario del automotor'), pg_temp.norm_catalogo('mandataria del automotor'), pg_temp.norm_catalogo('mandataria')) ORDER BY id LIMIT 1), 'prof_cat_mda')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Automoviles y Motos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_mda_7e1c4a5e89dc', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('mandatario del automotor'), pg_temp.norm_catalogo('mandataria del automotor'), pg_temp.norm_catalogo('mandataria')) ORDER BY id LIMIT 1), 'prof_cat_mda'), 'Vehiculos Pesados', 'Vehiculos Pesados', 'Vehiculos Pesados', 'catalogo-mda-vehiculos-pesados', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('mandatario del automotor'), pg_temp.norm_catalogo('mandataria del automotor'), pg_temp.norm_catalogo('mandataria')) ORDER BY id LIMIT 1), 'prof_cat_mda')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Vehiculos Pesados')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_mda_e07b11841746', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('mandatario del automotor'), pg_temp.norm_catalogo('mandataria del automotor'), pg_temp.norm_catalogo('mandataria')) ORDER BY id LIMIT 1), 'prof_cat_mda'), 'Titulos y Traslados', 'Titulos y Traslados', 'Titulos y Traslados', 'catalogo-mda-titulos-y-traslados', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('mandatario del automotor'), pg_temp.norm_catalogo('mandataria del automotor'), pg_temp.norm_catalogo('mandataria')) ORDER BY id LIMIT 1), 'prof_cat_mda')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Titulos y Traslados')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_mda_b9d85df6e0dc', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('mandatario del automotor'), pg_temp.norm_catalogo('mandataria del automotor'), pg_temp.norm_catalogo('mandataria')) ORDER BY id LIMIT 1), 'prof_cat_mda'), 'Comercializacion de Automotores', 'Comercializacion de Automotores', 'Comercializacion de Automotores', 'catalogo-mda-comercializacion-de-automotores', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('mandatario del automotor'), pg_temp.norm_catalogo('mandataria del automotor'), pg_temp.norm_catalogo('mandataria')) ORDER BY id LIMIT 1), 'prof_cat_mda')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Comercializacion de Automotores')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_con_1645a130998f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con'), 'Auditoria', 'Auditoria', 'Auditoria', 'catalogo-con-auditoria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Auditoria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_con_aa59f4b88429', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con'), 'Impuestos', 'Impuestos', 'Impuestos', 'catalogo-con-impuestos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Impuestos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_con_5c067a7e594f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con'), 'Liquidacion de Sueldos', 'Liquidacion de Sueldos', 'Liquidacion de Sueldos', 'catalogo-con-liquidacion-de-sueldos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Liquidacion de Sueldos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_con_73562dc0b209', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con'), 'Costos', 'Costos', 'Costos', 'catalogo-con-costos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Costos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_con_c8384d93555f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con'), 'Finanzas', 'Finanzas', 'Finanzas', 'catalogo-con-finanzas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Finanzas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_con_3e97c3dc9165', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con'), 'Sociedades', 'Sociedades', 'Sociedades', 'catalogo-con-sociedades', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Sociedades')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_con_c745ad9a3382', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con'), 'Consultoria Contable', 'Consultoria Contable', 'Consultoria Contable', 'catalogo-con-consultoria-contable', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Consultoria Contable')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_con_babe8073373d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con'), 'Jurisdiccion Concursal', 'Jurisdiccion Concursal', 'Jurisdiccion Concursal', 'catalogo-con-jurisdiccion-concursal', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('contador'), pg_temp.norm_catalogo('contadora'), pg_temp.norm_catalogo('cpn'), pg_temp.norm_catalogo('contador publico')) ORDER BY id LIMIT 1), 'prof_cat_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Jurisdiccion Concursal')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_adm_e1a126b1fb63', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm'), 'Administracion General', 'Administracion General', 'Administracion General', 'catalogo-adm-administracion-general', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Administracion General')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_adm_d4007228d3a9', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm'), 'Recursos Humanos', 'Recursos Humanos', 'Recursos Humanos', 'catalogo-adm-recursos-humanos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Recursos Humanos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_adm_c8384d93555f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm'), 'Finanzas', 'Finanzas', 'Finanzas', 'catalogo-adm-finanzas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Finanzas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_adm_9a289399decd', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm'), 'Gestion de Proyectos', 'Gestion de Proyectos', 'Gestion de Proyectos', 'catalogo-adm-gestion-de-proyectos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gestion de Proyectos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_adm_e2a530e251d3', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm'), 'Marketing', 'Marketing', 'Marketing', 'catalogo-adm-marketing', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Marketing')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_adm_d237b59928f8', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm'), 'Logistica y Operaciones', 'Logistica y Operaciones', 'Logistica y Operaciones', 'catalogo-adm-logistica-y-operaciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Logistica y Operaciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_adm_d3a069aef49c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm'), 'Gestion de Calidad', 'Gestion de Calidad', 'Gestion de Calidad', 'catalogo-adm-gestion-de-calidad', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gestion de Calidad')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_adm_17d091717001', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm'), 'Administracion de Empresas Familiares', 'Administracion de Empresas Familiares', 'Administracion de Empresas Familiares', 'catalogo-adm-administracion-de-empresas-familiares', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('administrador de empresas'), pg_temp.norm_catalogo('administradora de empresas'), pg_temp.norm_catalogo('administradora'), pg_temp.norm_catalogo('lic en administracion')) ORDER BY id LIMIT 1), 'prof_cat_adm')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Administracion de Empresas Familiares')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cns_0eb24468c64d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns'), 'Consultoria de Gestion', 'Consultoria de Gestion', 'Consultoria de Gestion', 'catalogo-cns-consultoria-de-gestion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Consultoria de Gestion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cns_9571c95c663a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns'), 'Consultoria Estrategica', 'Consultoria Estrategica', 'Consultoria Estrategica', 'catalogo-cns-consultoria-estrategica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Consultoria Estrategica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cns_d3a069aef49c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns'), 'Gestion de Calidad (ISO)', 'Gestion de Calidad (ISO)', 'Gestion de Calidad (ISO)', 'catalogo-cns-gestion-de-calidad-iso', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gestion de Calidad (ISO)')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cns_cd86028b9e0c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns'), 'Consultoria Ambiental', 'Consultoria Ambiental', 'Consultoria Ambiental', 'catalogo-cns-consultoria-ambiental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Consultoria Ambiental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cns_83095344039c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns'), 'Seguridad e Higiene Laboral', 'Seguridad e Higiene Laboral', 'Seguridad e Higiene Laboral', 'catalogo-cns-seguridad-e-higiene-laboral', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Seguridad e Higiene Laboral')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cns_02850e661a7a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns'), 'Gestion de RRHH', 'Gestion de RRHH', 'Gestion de RRHH', 'catalogo-cns-gestion-de-rrhh', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gestion de RRHH')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cns_62732035734f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns'), 'Consultoria Financiera', 'Consultoria Financiera', 'Consultoria Financiera', 'catalogo-cns-consultoria-financiera', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Consultoria Financiera')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cns_64584af34e14', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns'), 'Consultoria de Marketing', 'Consultoria de Marketing', 'Consultoria de Marketing', 'catalogo-cns-consultoria-de-marketing', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Consultoria de Marketing')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cns_4623ba74b3c0', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns'), 'Consultoria de Procesos', 'Consultoria de Procesos', 'Consultoria de Procesos', 'catalogo-cns-consultoria-de-procesos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Consultoria de Procesos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cns_9dec58397768', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns'), 'Consultoria de Innovacion', 'Consultoria de Innovacion', 'Consultoria de Innovacion', 'catalogo-cns-consultoria-de-innovacion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Consultoria de Innovacion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cns_9a289399decd', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns'), 'Gestion de Proyectos', 'Gestion de Proyectos', 'Gestion de Proyectos', 'catalogo-cns-gestion-de-proyectos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('consultor'), pg_temp.norm_catalogo('consultora')) ORDER BY id LIMIT 1), 'prof_cat_cns')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gestion de Proyectos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_d43911ea54c5', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Arquitectura Residencial', 'Arquitectura Residencial', 'Arquitectura Residencial', 'catalogo-arq-arquitectura-residencial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Arquitectura Residencial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_d84151600594', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Arquitectura Comercial', 'Arquitectura Comercial', 'Arquitectura Comercial', 'catalogo-arq-arquitectura-comercial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Arquitectura Comercial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_4a46522f0789', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Arquitectura Corporativa', 'Arquitectura Corporativa', 'Arquitectura Corporativa', 'catalogo-arq-arquitectura-corporativa', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Arquitectura Corporativa')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_cf2caf38beb1', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Urbanismo', 'Urbanismo', 'Urbanismo', 'catalogo-arq-urbanismo', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Urbanismo')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_fe6d62dc55b0', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Arquitectura de Interiores', 'Arquitectura de Interiores', 'Arquitectura de Interiores', 'catalogo-arq-arquitectura-de-interiores', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Arquitectura de Interiores')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_959fb817e120', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Landscape / Paisajismo', 'Landscape / Paisajismo', 'Landscape / Paisajismo', 'catalogo-arq-landscape-paisajismo', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Landscape / Paisajismo')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_97609ac3b57c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Arquitectura Sustentable', 'Arquitectura Sustentable', 'Arquitectura Sustentable', 'catalogo-arq-arquitectura-sustentable', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Arquitectura Sustentable')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_16a1e13c2d37', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Diseño de Interiores', 'Diseño de Interiores', 'Diseño de Interiores', 'catalogo-arq-diseno-de-interiores', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Diseño de Interiores')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_b76e0f00d999', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Restauracion y Patrimonio', 'Restauracion y Patrimonio', 'Restauracion y Patrimonio', 'catalogo-arq-restauracion-y-patrimonio', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Restauracion y Patrimonio')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_e6c711fd6723', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Arquitectura Industrial', 'Arquitectura Industrial', 'Arquitectura Industrial', 'catalogo-arq-arquitectura-industrial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Arquitectura Industrial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_05f97ed9007d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Habilitaciones y Tramites', 'Habilitaciones y Tramites', 'Habilitaciones y Tramites', 'catalogo-arq-habilitaciones-y-tramites', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Habilitaciones y Tramites')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_arq_2c82303c4df0', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq'), 'Renderizacion 3D', 'Renderizacion 3D', 'Renderizacion 3D', 'catalogo-arq-renderizacion-3d', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('arquitecto'), pg_temp.norm_catalogo('arquitecta')) ORDER BY id LIMIT 1), 'prof_cat_arq')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Renderizacion 3D')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_agr_ef24d4948dcf', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr'), 'Ingeniera Agrimensora', 'Ingeniera Agrimensora', 'Ingeniera Agrimensora', 'catalogo-agr-ingeniera-agrimensora', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingeniera Agrimensora')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_agr_36ae2cd407a5', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr'), 'Mensuras', 'Mensuras', 'Mensuras', 'catalogo-agr-mensuras', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Mensuras')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_agr_78ddfa4694ca', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr'), 'Loteos', 'Loteos', 'Loteos', 'catalogo-agr-loteos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Loteos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_agr_ab0b8a5b0fe7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr'), 'Tasaciones', 'Tasaciones', 'Tasaciones', 'catalogo-agr-tasaciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tasaciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_agr_16845720ca53', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr'), 'Nivelaciones', 'Nivelaciones', 'Nivelaciones', 'catalogo-agr-nivelaciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Nivelaciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_agr_165720caf467', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr'), 'Demarcaciones', 'Demarcaciones', 'Demarcaciones', 'catalogo-agr-demarcaciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Demarcaciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_agr_3e9e85c00ebf', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr'), 'Pacificacion de Títulos', 'Pacificacion de Títulos', 'Pacificacion de Títulos', 'catalogo-agr-pacificacion-de-titulos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Pacificacion de Títulos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_agr_6f0ccdd685ab', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr'), 'Topografia', 'Topografia', 'Topografia', 'catalogo-agr-topografia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Topografia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_agr_24421215ea34', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr'), 'Catastro', 'Catastro', 'Catastro', 'catalogo-agr-catastro', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Catastro')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_agr_d7a8b0969f2e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr'), 'Sig/Cartografia', 'Sig/Cartografia', 'Sig/Cartografia', 'catalogo-agr-sig-cartografia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('agrimensor'), pg_temp.norm_catalogo('agrimensora'), pg_temp.norm_catalogo('ing agrimensor')) ORDER BY id LIMIT 1), 'prof_cat_agr')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Sig/Cartografia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_2b398b8adbbb', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingeniero En Construcciones', 'Ingeniero En Construcciones', 'Ingeniero En Construcciones', 'catalogo-ing-ingeniero-en-construcciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingeniero En Construcciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_134b7440a06a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingeniera En Construcciones', 'Ingeniera En Construcciones', 'Ingeniera En Construcciones', 'catalogo-ing-ingeniera-en-construcciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingeniera En Construcciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_7ce1ea11bc60', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria Civil', 'Ingenieria Civil', 'Ingenieria Civil', 'catalogo-ing-ingenieria-civil', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria Civil')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_8e412ded7b2a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria Industrial', 'Ingenieria Industrial', 'Ingenieria Industrial', 'catalogo-ing-ingenieria-industrial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria Industrial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_f7ca22300e88', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria Mecanica', 'Ingenieria Mecanica', 'Ingenieria Mecanica', 'catalogo-ing-ingenieria-mecanica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria Mecanica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_8802fe9bdd68', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria Electrica', 'Ingenieria Electrica', 'Ingenieria Electrica', 'catalogo-ing-ingenieria-electrica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria Electrica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_8b1bf41fbe32', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria Quimica', 'Ingenieria Quimica', 'Ingenieria Quimica', 'catalogo-ing-ingenieria-quimica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria Quimica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_6b6356ca7941', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria Ambiental', 'Ingenieria Ambiental', 'Ingenieria Ambiental', 'catalogo-ing-ingenieria-ambiental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria Ambiental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_fe7aa937d845', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria de Sistemas', 'Ingenieria de Sistemas', 'Ingenieria de Sistemas', 'catalogo-ing-ingenieria-de-sistemas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria de Sistemas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_b65e871a6af7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria en Alimentos', 'Ingenieria en Alimentos', 'Ingenieria en Alimentos', 'catalogo-ing-ingenieria-en-alimentos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria en Alimentos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_2a4666664f76', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria Aeronautica', 'Ingenieria Aeronautica', 'Ingenieria Aeronautica', 'catalogo-ing-ingenieria-aeronautica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria Aeronautica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_6ab5d9a6e9cf', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria Nuclear', 'Ingenieria Nuclear', 'Ingenieria Nuclear', 'catalogo-ing-ingenieria-nuclear', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria Nuclear')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_6f6f34e75167', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria de Datos', 'Ingenieria de Datos', 'Ingenieria de Datos', 'catalogo-ing-ingenieria-de-datos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria de Datos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_778349bc8ed0', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing'), 'Ingenieria de Produccion', 'Ingenieria de Produccion', 'Ingenieria de Produccion', 'catalogo-ing-ingenieria-de-produccion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero'), pg_temp.norm_catalogo('ingeniera')) ORDER BY id LIMIT 1), 'prof_cat_ing')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria de Produccion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_sega_83095344039c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega'), 'Seguridad e Higiene Laboral', 'Seguridad e Higiene Laboral', 'Seguridad e Higiene Laboral', 'catalogo-ing-sega-seguridad-e-higiene-laboral', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Seguridad e Higiene Laboral')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_sega_20d53ff860a1', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega'), 'Seguridad de Procesos', 'Seguridad de Procesos', 'Seguridad de Procesos', 'catalogo-ing-sega-seguridad-de-procesos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Seguridad de Procesos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_sega_4c43d0c7a230', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega'), 'Proteccion contra Incendios', 'Proteccion contra Incendios', 'Proteccion contra Incendios', 'catalogo-ing-sega-proteccion-contra-incendios', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Proteccion contra Incendios')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_sega_51619c240c05', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega'), 'Ergonomia', 'Ergonomia', 'Ergonomia', 'catalogo-ing-sega-ergonomia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ergonomia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_sega_037ab763da0c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega'), 'Gestion de Emergencias', 'Gestion de Emergencias', 'Gestion de Emergencias', 'catalogo-ing-sega-gestion-de-emergencias', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gestion de Emergencias')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_sega_21c7877d0c86', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega'), 'Higiene Ambiental', 'Higiene Ambiental', 'Higiene Ambiental', 'catalogo-ing-sega-higiene-ambiental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Higiene Ambiental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_sega_48c5811bad15', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega'), 'Seguridad Vial', 'Seguridad Vial', 'Seguridad Vial', 'catalogo-ing-sega-seguridad-vial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en seguridad ambiental'), pg_temp.norm_catalogo('ing en higiene y seguridad')) ORDER BY id LIMIT 1), 'prof_cat_ing_sega')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Seguridad Vial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_civ_6eeb6cd15e4f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ'), 'Estructuras', 'Estructuras', 'Estructuras', 'catalogo-ing-civ-estructuras', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Estructuras')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_civ_6e2907d03c0b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ'), 'Vialidad y Puentes', 'Vialidad y Puentes', 'Vialidad y Puentes', 'catalogo-ing-civ-vialidad-y-puentes', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Vialidad y Puentes')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_civ_a02a6cdb6c48', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ'), 'Obras Hidraulicas', 'Obras Hidraulicas', 'Obras Hidraulicas', 'catalogo-ing-civ-obras-hidraulicas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Obras Hidraulicas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_civ_3360fb56fe0b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ'), 'Geotecnia', 'Geotecnia', 'Geotecnia', 'catalogo-ing-civ-geotecnia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Geotecnia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_civ_57379cfd8e30', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ'), 'Fundaciones', 'Fundaciones', 'Fundaciones', 'catalogo-ing-civ-fundaciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Fundaciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_civ_9baed7baae1d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ'), 'Hormigon Armado', 'Hormigon Armado', 'Hormigon Armado', 'catalogo-ing-civ-hormigon-armado', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Hormigon Armado')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_civ_6d2bdc1f5a4e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ'), 'Gestion de Obra', 'Gestion de Obra', 'Gestion de Obra', 'catalogo-ing-civ-gestion-de-obra', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gestion de Obra')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_civ_6b467854d54a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ'), 'Evaluacion de Proyectos', 'Evaluacion de Proyectos', 'Evaluacion de Proyectos', 'catalogo-ing-civ-evaluacion-de-proyectos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Evaluacion de Proyectos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_civ_34b533b36485', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ'), 'Patrimonio Historico', 'Patrimonio Historico', 'Patrimonio Historico', 'catalogo-ing-civ-patrimonio-historico', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero civil'), pg_temp.norm_catalogo('ingeniera civil')) ORDER BY id LIMIT 1), 'prof_cat_ing_civ')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Patrimonio Historico')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_ind_4e3192d7e425', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind'), 'Produccion', 'Produccion', 'Produccion', 'catalogo-ing-ind-produccion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Produccion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_ind_563c47f8414c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind'), 'Logistica y Cadena de Suministro', 'Logistica y Cadena de Suministro', 'Logistica y Cadena de Suministro', 'catalogo-ing-ind-logistica-y-cadena-de-suministro', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Logistica y Cadena de Suministro')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_ind_c02cc43e10ef', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind'), 'Calidad y Procesos', 'Calidad y Procesos', 'Calidad y Procesos', 'catalogo-ing-ind-calidad-y-procesos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calidad y Procesos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_ind_564411820bab', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind'), 'Optimizacion de Operaciones', 'Optimizacion de Operaciones', 'Optimizacion de Operaciones', 'catalogo-ing-ind-optimizacion-de-operaciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Optimizacion de Operaciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_ind_a1102de7d0ff', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind'), 'Seguridad Industrial', 'Seguridad Industrial', 'Seguridad Industrial', 'catalogo-ing-ind-seguridad-industrial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Seguridad Industrial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_ind_9f2f3a1f0c17', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind'), 'Investigacion de Operaciones', 'Investigacion de Operaciones', 'Investigacion de Operaciones', 'catalogo-ing-ind-investigacion-de-operaciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Investigacion de Operaciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_ind_f9160c0e97dd', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind'), 'Planificacion de Planta', 'Planificacion de Planta', 'Planificacion de Planta', 'catalogo-ing-ind-planificacion-de-planta', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero industrial'), pg_temp.norm_catalogo('ingeniera industrial')) ORDER BY id LIMIT 1), 'prof_cat_ing_ind')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Planificacion de Planta')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_mec_7f4226e30e32', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec'), 'Diseño Mecanico', 'Diseño Mecanico', 'Diseño Mecanico', 'catalogo-ing-mec-diseno-mecanico', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Diseño Mecanico')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_mec_45bffed6bfe9', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec'), 'Termomecanica', 'Termomecanica', 'Termomecanica', 'catalogo-ing-mec-termomecanica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Termomecanica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_mec_5c009c506040', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec'), 'Mantenimiento Industrial', 'Mantenimiento Industrial', 'Mantenimiento Industrial', 'catalogo-ing-mec-mantenimiento-industrial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Mantenimiento Industrial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_mec_e78513b3ab0d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec'), 'Fluidos y Maquinas', 'Fluidos y Maquinas', 'Fluidos y Maquinas', 'catalogo-ing-mec-fluidos-y-maquinas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Fluidos y Maquinas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_mec_af612fea6e82', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec'), 'Automatizacion', 'Automatizacion', 'Automatizacion', 'catalogo-ing-mec-automatizacion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Automatizacion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_mec_f46e70599a92', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec'), 'Calderas y Recipientes a Presion', 'Calderas y Recipientes a Presion', 'Calderas y Recipientes a Presion', 'catalogo-ing-mec-calderas-y-recipientes-a-presion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calderas y Recipientes a Presion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_mec_6f85ffa490b6', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec'), 'Mecatronica', 'Mecatronica', 'Mecatronica', 'catalogo-ing-mec-mecatronica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero mecanico'), pg_temp.norm_catalogo('ingeniera mecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_mec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Mecatronica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_qui_1b9ba168c438', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui'), 'Procesos Quimicos', 'Procesos Quimicos', 'Procesos Quimicos', 'catalogo-ing-qui-procesos-quimicos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Procesos Quimicos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_qui_13b0084c5267', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui'), 'Farmacéuticos', 'Farmacéuticos', 'Farmacéuticos', 'catalogo-ing-qui-farmaceuticos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Farmacéuticos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_qui_66d5224eabea', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui'), 'Petroquimica', 'Petroquimica', 'Petroquimica', 'catalogo-ing-qui-petroquimica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Petroquimica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_qui_2aecbc20ed61', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui'), 'Alimentos y Bebidas', 'Alimentos y Bebidas', 'Alimentos y Bebidas', 'catalogo-ing-qui-alimentos-y-bebidas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Alimentos y Bebidas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_qui_55ff10035903', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui'), 'Control Ambiental', 'Control Ambiental', 'Control Ambiental', 'catalogo-ing-qui-control-ambiental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Control Ambiental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_qui_ca92fcfb856d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui'), 'Ingenieria de Reacciones', 'Ingenieria de Reacciones', 'Ingenieria de Reacciones', 'catalogo-ing-qui-ingenieria-de-reacciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ingenieria de Reacciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_qui_0580a91aa03e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui'), 'Tratamiento de Aguas', 'Tratamiento de Aguas', 'Tratamiento de Aguas', 'catalogo-ing-qui-tratamiento-de-aguas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero quimico'), pg_temp.norm_catalogo('ingeniera quimica')) ORDER BY id LIMIT 1), 'prof_cat_ing_qui')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tratamiento de Aguas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_amb_96b02f0eba4f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb'), 'Evaluacion de Impacto Ambiental', 'Evaluacion de Impacto Ambiental', 'Evaluacion de Impacto Ambiental', 'catalogo-ing-amb-evaluacion-de-impacto-ambiental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Evaluacion de Impacto Ambiental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_amb_c086be68a18f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb'), 'Gestion de Residuos', 'Gestion de Residuos', 'Gestion de Residuos', 'catalogo-ing-amb-gestion-de-residuos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gestion de Residuos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_amb_33331716db25', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb'), 'Tratamiento de Efluentes', 'Tratamiento de Efluentes', 'Tratamiento de Efluentes', 'catalogo-ing-amb-tratamiento-de-efluentes', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tratamiento de Efluentes')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_amb_88cf46f2ead8', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb'), 'Auditoria Ambiental', 'Auditoria Ambiental', 'Auditoria Ambiental', 'catalogo-ing-amb-auditoria-ambiental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Auditoria Ambiental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_amb_f73a597c100d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb'), 'Remediacion de Suelos', 'Remediacion de Suelos', 'Remediacion de Suelos', 'catalogo-ing-amb-remediacion-de-suelos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Remediacion de Suelos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_amb_dcc60376c4c5', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb'), 'Gestion Ambiental Corporativa', 'Gestion Ambiental Corporativa', 'Gestion Ambiental Corporativa', 'catalogo-ing-amb-gestion-ambiental-corporativa', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gestion Ambiental Corporativa')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_amb_4651af8756e7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb'), 'Hidrologia Ambiental', 'Hidrologia Ambiental', 'Hidrologia Ambiental', 'catalogo-ing-amb-hidrologia-ambiental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero ambiental'), pg_temp.norm_catalogo('ingeniera ambiental')) ORDER BY id LIMIT 1), 'prof_cat_ing_amb')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Hidrologia Ambiental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_eme_05d7bab3410a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero electromecanico'), pg_temp.norm_catalogo('ingeniera electromecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_eme'), 'Instalaciones Electricas', 'Instalaciones Electricas', 'Instalaciones Electricas', 'catalogo-ing-eme-instalaciones-electricas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero electromecanico'), pg_temp.norm_catalogo('ingeniera electromecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_eme')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Instalaciones Electricas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_eme_0c131ff5e0c5', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero electromecanico'), pg_temp.norm_catalogo('ingeniera electromecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_eme'), 'Instalaciones Mecanicas', 'Instalaciones Mecanicas', 'Instalaciones Mecanicas', 'catalogo-ing-eme-instalaciones-mecanicas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero electromecanico'), pg_temp.norm_catalogo('ingeniera electromecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_eme')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Instalaciones Mecanicas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_eme_5e6655e3d50c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero electromecanico'), pg_temp.norm_catalogo('ingeniera electromecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_eme'), 'Automatizacion Industrial', 'Automatizacion Industrial', 'Automatizacion Industrial', 'catalogo-ing-eme-automatizacion-industrial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero electromecanico'), pg_temp.norm_catalogo('ingeniera electromecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_eme')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Automatizacion Industrial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_eme_41070ee24154', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero electromecanico'), pg_temp.norm_catalogo('ingeniera electromecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_eme'), 'Montajes', 'Montajes', 'Montajes', 'catalogo-ing-eme-montajes', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero electromecanico'), pg_temp.norm_catalogo('ingeniera electromecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_eme')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Montajes')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_eme_233503b76053', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero electromecanico'), pg_temp.norm_catalogo('ingeniera electromecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_eme'), 'Mantenimiento Integral', 'Mantenimiento Integral', 'Mantenimiento Integral', 'catalogo-ing-eme-mantenimiento-integral', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero electromecanico'), pg_temp.norm_catalogo('ingeniera electromecanica')) ORDER BY id LIMIT 1), 'prof_cat_ing_eme')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Mantenimiento Integral')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_con_6d2bdc1f5a4e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con'), 'Gestion de Obra', 'Gestion de Obra', 'Gestion de Obra', 'catalogo-ing-con-gestion-de-obra', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gestion de Obra')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_con_e1bb2d87b455', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con'), 'Habilitaciones', 'Habilitaciones', 'Habilitaciones', 'catalogo-ing-con-habilitaciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Habilitaciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_con_f9e4cfabf653', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con'), 'Direccion de Proyectos', 'Direccion de Proyectos', 'Direccion de Proyectos', 'catalogo-ing-con-direccion-de-proyectos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Direccion de Proyectos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_con_aa97e6008e6f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con'), 'Construccion en Seco', 'Construccion en Seco', 'Construccion en Seco', 'catalogo-ing-con-construccion-en-seco', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Construccion en Seco')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_con_c15d39c4bb0d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con'), 'Patologia de la Construccion', 'Patologia de la Construccion', 'Patologia de la Construccion', 'catalogo-ing-con-patologia-de-la-construccion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Patologia de la Construccion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_con_502588070295', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con'), 'Certificaciones de Obra', 'Certificaciones de Obra', 'Certificaciones de Obra', 'catalogo-ing-con-certificaciones-de-obra', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ingeniero en construcciones'), pg_temp.norm_catalogo('ingeniera en construcciones')) ORDER BY id LIMIT 1), 'prof_cat_ing_con')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Certificaciones de Obra')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_hid_fbcaa0ec408d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en recursos hidricos')) ORDER BY id LIMIT 1), 'prof_cat_ing_hid'), 'Hidrologia', 'Hidrologia', 'Hidrologia', 'catalogo-ing-hid-hidrologia', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en recursos hidricos')) ORDER BY id LIMIT 1), 'prof_cat_ing_hid')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Hidrologia')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_hid_a02a6cdb6c48', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en recursos hidricos')) ORDER BY id LIMIT 1), 'prof_cat_ing_hid'), 'Obras Hidraulicas', 'Obras Hidraulicas', 'Obras Hidraulicas', 'catalogo-ing-hid-obras-hidraulicas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en recursos hidricos')) ORDER BY id LIMIT 1), 'prof_cat_ing_hid')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Obras Hidraulicas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_hid_6192c61f085c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en recursos hidricos')) ORDER BY id LIMIT 1), 'prof_cat_ing_hid'), 'Riego y Drenaje', 'Riego y Drenaje', 'Riego y Drenaje', 'catalogo-ing-hid-riego-y-drenaje', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en recursos hidricos')) ORDER BY id LIMIT 1), 'prof_cat_ing_hid')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Riego y Drenaje')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_hid_012dd013eb57', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en recursos hidricos')) ORDER BY id LIMIT 1), 'prof_cat_ing_hid'), 'Aprovechamiento Energetico del Agua', 'Aprovechamiento Energetico del Agua', 'Aprovechamiento Energetico del Agua', 'catalogo-ing-hid-aprovechamiento-energetico-del-agua', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en recursos hidricos')) ORDER BY id LIMIT 1), 'prof_cat_ing_hid')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Aprovechamiento Energetico del Agua')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ing_hid_6efef269b63f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en recursos hidricos')) ORDER BY id LIMIT 1), 'prof_cat_ing_hid'), 'Modelacion Hidraulica', 'Modelacion Hidraulica', 'Modelacion Hidraulica', 'catalogo-ing-hid-modelacion-hidraulica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('ing en recursos hidricos')) ORDER BY id LIMIT 1), 'prof_cat_ing_hid')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Modelacion Hidraulica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ele_fefe8039671a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele'), 'Instalaciones Electricas Domiciliarias', 'Instalaciones Electricas Domiciliarias', 'Instalaciones Electricas Domiciliarias', 'catalogo-ele-instalaciones-electricas-domiciliarias', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Instalaciones Electricas Domiciliarias')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ele_fe453687bdb6', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele'), 'Instalaciones Industriales', 'Instalaciones Industriales', 'Instalaciones Industriales', 'catalogo-ele-instalaciones-industriales', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Instalaciones Industriales')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ele_b31c2fffab41', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele'), 'Instalaciones Comerciales', 'Instalaciones Comerciales', 'Instalaciones Comerciales', 'catalogo-ele-instalaciones-comerciales', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Instalaciones Comerciales')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ele_1168f07a62ba', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele'), 'Sistemas de Puesta a Tierra', 'Sistemas de Puesta a Tierra', 'Sistemas de Puesta a Tierra', 'catalogo-ele-sistemas-de-puesta-a-tierra', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Sistemas de Puesta a Tierra')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ele_df161ddbd1ec', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele'), 'Tableros Electricos', 'Tableros Electricos', 'Tableros Electricos', 'catalogo-ele-tableros-electricos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tableros Electricos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ele_dac6fcd93dff', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele'), 'Iluminacion', 'Iluminacion', 'Iluminacion', 'catalogo-ele-iluminacion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Iluminacion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ele_22443c2a9e6f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele'), 'Telecomunicaciones', 'Telecomunicaciones', 'Telecomunicaciones', 'catalogo-ele-telecomunicaciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Telecomunicaciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ele_6327e7e62d83', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele'), 'Mantenimiento Electrico', 'Mantenimiento Electrico', 'Mantenimiento Electrico', 'catalogo-ele-mantenimiento-electrico', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Mantenimiento Electrico')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ele_785a6061b95a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele'), 'Energias Renovables', 'Energias Renovables', 'Energias Renovables', 'catalogo-ele-energias-renovables', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('electricista matriculado'), pg_temp.norm_catalogo('electricista matriculada'), pg_temp.norm_catalogo('electricista')) ORDER BY id LIMIT 1), 'prof_cat_ele')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Energias Renovables')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_gas_78a7d2dc086b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('gasista matriculado'), pg_temp.norm_catalogo('gasista matriculada'), pg_temp.norm_catalogo('gasista')) ORDER BY id LIMIT 1), 'prof_cat_gas'), 'Instalaciones de Gas Domiciliarias', 'Instalaciones de Gas Domiciliarias', 'Instalaciones de Gas Domiciliarias', 'catalogo-gas-instalaciones-de-gas-domiciliarias', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('gasista matriculado'), pg_temp.norm_catalogo('gasista matriculada'), pg_temp.norm_catalogo('gasista')) ORDER BY id LIMIT 1), 'prof_cat_gas')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Instalaciones de Gas Domiciliarias')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_gas_f9ab6b3ed8e3', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('gasista matriculado'), pg_temp.norm_catalogo('gasista matriculada'), pg_temp.norm_catalogo('gasista')) ORDER BY id LIMIT 1), 'prof_cat_gas'), 'Gas Industrial', 'Gas Industrial', 'Gas Industrial', 'catalogo-gas-gas-industrial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('gasista matriculado'), pg_temp.norm_catalogo('gasista matriculada'), pg_temp.norm_catalogo('gasista')) ORDER BY id LIMIT 1), 'prof_cat_gas')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Gas Industrial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_gas_2f312bdc8f08', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('gasista matriculado'), pg_temp.norm_catalogo('gasista matriculada'), pg_temp.norm_catalogo('gasista')) ORDER BY id LIMIT 1), 'prof_cat_gas'), 'Calefaccion Central', 'Calefaccion Central', 'Calefaccion Central', 'catalogo-gas-calefaccion-central', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('gasista matriculado'), pg_temp.norm_catalogo('gasista matriculada'), pg_temp.norm_catalogo('gasista')) ORDER BY id LIMIT 1), 'prof_cat_gas')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calefaccion Central')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_gas_cf320d92bcd6', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('gasista matriculado'), pg_temp.norm_catalogo('gasista matriculada'), pg_temp.norm_catalogo('gasista')) ORDER BY id LIMIT 1), 'prof_cat_gas'), 'Redes de Gas', 'Redes de Gas', 'Redes de Gas', 'catalogo-gas-redes-de-gas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('gasista matriculado'), pg_temp.norm_catalogo('gasista matriculada'), pg_temp.norm_catalogo('gasista')) ORDER BY id LIMIT 1), 'prof_cat_gas')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Redes de Gas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_gas_6b50ad2a829d', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('gasista matriculado'), pg_temp.norm_catalogo('gasista matriculada'), pg_temp.norm_catalogo('gasista')) ORDER BY id LIMIT 1), 'prof_cat_gas'), 'Seguridad en Instalaciones', 'Seguridad en Instalaciones', 'Seguridad en Instalaciones', 'catalogo-gas-seguridad-en-instalaciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('gasista matriculado'), pg_temp.norm_catalogo('gasista matriculada'), pg_temp.norm_catalogo('gasista')) ORDER BY id LIMIT 1), 'prof_cat_gas')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Seguridad en Instalaciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_pid_bcfd64ca2345', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('personal idoneo'), pg_temp.norm_catalogo('idoneo')) ORDER BY id LIMIT 1), 'prof_cat_pid'), 'Servicios Generales', 'Servicios Generales', 'Servicios Generales', 'catalogo-pid-servicios-generales', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('personal idoneo'), pg_temp.norm_catalogo('idoneo')) ORDER BY id LIMIT 1), 'prof_cat_pid')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Servicios Generales')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_pid_ea770453cb18', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('personal idoneo'), pg_temp.norm_catalogo('idoneo')) ORDER BY id LIMIT 1), 'prof_cat_pid'), 'Ayudante de Profesional', 'Ayudante de Profesional', 'Ayudante de Profesional', 'catalogo-pid-ayudante-de-profesional', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('personal idoneo'), pg_temp.norm_catalogo('idoneo')) ORDER BY id LIMIT 1), 'prof_cat_pid')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ayudante de Profesional')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_pid_83b0ae556fe3', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('personal idoneo'), pg_temp.norm_catalogo('idoneo')) ORDER BY id LIMIT 1), 'prof_cat_pid'), 'Asistente Tecnico', 'Asistente Tecnico', 'Asistente Tecnico', 'catalogo-pid-asistente-tecnico', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('personal idoneo'), pg_temp.norm_catalogo('idoneo')) ORDER BY id LIMIT 1), 'prof_cat_pid')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Asistente Tecnico')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cor_21e3a4e25a41', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor'), 'Inmobiliaria Residencial', 'Inmobiliaria Residencial', 'Inmobiliaria Residencial', 'catalogo-cor-inmobiliaria-residencial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Inmobiliaria Residencial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cor_7429f511f198', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor'), 'Inmobiliaria Comercial', 'Inmobiliaria Comercial', 'Inmobiliaria Comercial', 'catalogo-cor-inmobiliaria-comercial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Inmobiliaria Comercial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cor_38bea54917ef', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor'), 'Inmobiliaria Rural/Campos', 'Inmobiliaria Rural/Campos', 'Inmobiliaria Rural/Campos', 'catalogo-cor-inmobiliaria-rural-campos', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Inmobiliaria Rural/Campos')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cor_ab0b8a5b0fe7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor'), 'Tasaciones', 'Tasaciones', 'Tasaciones', 'catalogo-cor-tasaciones', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tasaciones')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cor_c0b382e83669', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor'), 'Alquileres', 'Alquileres', 'Alquileres', 'catalogo-cor-alquileres', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Alquileres')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cor_fb6016721c49', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor'), 'Desarrollos Inmobiliarios', 'Desarrollos Inmobiliarios', 'Desarrollos Inmobiliarios', 'catalogo-cor-desarrollos-inmobiliarios', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Desarrollos Inmobiliarios')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cor_1e58f1df8c50', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor'), 'Administracion de Propiedades', 'Administracion de Propiedades', 'Administracion de Propiedades', 'catalogo-cor-administracion-de-propiedades', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Administracion de Propiedades')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_cor_7f5ee90f840b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor'), 'Subastas/Martillero', 'Subastas/Martillero', 'Subastas/Martillero', 'catalogo-cor-subastas-martillero', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('corredor inmobiliario'), pg_temp.norm_catalogo('corredora inmobiliaria'), pg_temp.norm_catalogo('martillero')) ORDER BY id LIMIT 1), 'prof_cat_cor')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Subastas/Martillero')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_5e75a1fd1a4a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'Conferencista Ti', 'Conferencista Ti', 'Conferencista Ti', 'catalogo-ti-conferencista-ti', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Conferencista Ti')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_63b9b0b2fe07', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'Desarrollo de Software', 'Desarrollo de Software', 'Desarrollo de Software', 'catalogo-ti-desarrollo-de-software', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Desarrollo de Software')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_aae62b5f0497', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'DevOps', 'DevOps', 'DevOps', 'catalogo-ti-devops', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('DevOps')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_f9bf94dfed0c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'Datos / Data Science', 'Datos / Data Science', 'Datos / Data Science', 'catalogo-ti-datos-data-science', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Datos / Data Science')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_fb79a0a30e79', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'Inteligencia Artificial', 'Inteligencia Artificial', 'Inteligencia Artificial', 'catalogo-ti-inteligencia-artificial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Inteligencia Artificial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_98d511b0a4a4', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'Seguridad Informatica', 'Seguridad Informatica', 'Seguridad Informatica', 'catalogo-ti-seguridad-informatica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Seguridad Informatica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_8119d423b8e4', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'Infraestructura / Cloud', 'Infraestructura / Cloud', 'Infraestructura / Cloud', 'catalogo-ti-infraestructura-cloud', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Infraestructura / Cloud')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_7c342c745935', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'Arquitectura de Software', 'Arquitectura de Software', 'Arquitectura de Software', 'catalogo-ti-arquitectura-de-software', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Arquitectura de Software')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_99c823f77391', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'Ciberseguridad', 'Ciberseguridad', 'Ciberseguridad', 'catalogo-ti-ciberseguridad', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Ciberseguridad')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_275a72fc7efe', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'QA / Testing', 'QA / Testing', 'QA / Testing', 'catalogo-ti-qa-testing', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('QA / Testing')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_12276fe65c36', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'Soporte Tecnico', 'Soporte Tecnico', 'Soporte Tecnico', 'catalogo-ti-soporte-tecnico', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Soporte Tecnico')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_7b175f2a4617', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'Redes', 'Redes', 'Redes', 'catalogo-ti-redes', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Redes')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_ti_3fbe0f5eddbf', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti'), 'Business Intelligence', 'Business Intelligence', 'Business Intelligence', 'catalogo-ti-business-intelligence', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('profesional de informatica'), pg_temp.norm_catalogo('informatico'), pg_temp.norm_catalogo('it'), pg_temp.norm_catalogo('ing en sistemas')) ORDER BY id LIMIT 1), 'prof_cat_ti')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Business Intelligence')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_qa_d2a68a9642ad', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa'), 'Conferencista Qa', 'Conferencista Qa', 'Conferencista Qa', 'catalogo-qa-conferencista-qa', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Conferencista Qa')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_qa_5e75a1fd1a4a', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa'), 'Conferencista Ti', 'Conferencista Ti', 'Conferencista Ti', 'catalogo-qa-conferencista-ti', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Conferencista Ti')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_qa_9a7416b0c96b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa'), 'Testing Funcional', 'Testing Funcional', 'Testing Funcional', 'catalogo-qa-testing-funcional', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Testing Funcional')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_qa_a31114b7a286', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa'), 'Testing Manual', 'Testing Manual', 'Testing Manual', 'catalogo-qa-testing-manual', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Testing Manual')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_qa_430f85fe7b5b', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa'), 'Automatizacion de Pruebas', 'Automatizacion de Pruebas', 'Automatizacion de Pruebas', 'catalogo-qa-automatizacion-de-pruebas', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Automatizacion de Pruebas')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_qa_45dcaef4a410', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa'), 'Performance Testing', 'Performance Testing', 'Performance Testing', 'catalogo-qa-performance-testing', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Performance Testing')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_qa_6ade7c3ba611', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa'), 'Seguridad de Software', 'Seguridad de Software', 'Seguridad de Software', 'catalogo-qa-seguridad-de-software', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Seguridad de Software')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_qa_4c528a58fc92', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa'), 'QA de Aplicaciones Moviles', 'QA de Aplicaciones Moviles', 'QA de Aplicaciones Moviles', 'catalogo-qa-qa-de-aplicaciones-moviles', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('QA de Aplicaciones Moviles')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_qa_87f4de524dc4', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa'), 'Calidad de Procesos (CMMI/ISTQB)', 'Calidad de Procesos (CMMI/ISTQB)', 'Calidad de Procesos (CMMI/ISTQB)', 'catalogo-qa-calidad-de-procesos-cmmi-istqb', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('calidad de software qa'), pg_temp.norm_catalogo('qa'), pg_temp.norm_catalogo('tester')) ORDER BY id LIMIT 1), 'prof_cat_qa')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Calidad de Procesos (CMMI/ISTQB)')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tra_1610be2913c2_6cd0e3dfff26', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra'), 'Traduccion Publica (Ingles)', 'Traduccion Publica (Ingles)', 'Traduccion Publica (Ingles)', 'catalogo-tra-traduccion-publica-ingles', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Traduccion Publica (Ingles)')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tra_1610be2913c2_09ab78495b1c', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra'), 'Traduccion Publica (Portugues)', 'Traduccion Publica (Portugues)', 'Traduccion Publica (Portugues)', 'catalogo-tra-traduccion-publica-portugues', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Traduccion Publica (Portugues)')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tra_1610be2913c2_f12b31120ebe', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra'), 'Traduccion Publica (Frances)', 'Traduccion Publica (Frances)', 'Traduccion Publica (Frances)', 'catalogo-tra-traduccion-publica-frances', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Traduccion Publica (Frances)')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tra_1610be2913c2_8cd9cdc8c7d6', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra'), 'Traduccion Publica (Aleman)', 'Traduccion Publica (Aleman)', 'Traduccion Publica (Aleman)', 'catalogo-tra-traduccion-publica-aleman', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Traduccion Publica (Aleman)')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tra_7969602fba99', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra'), 'Traduccion Tecnica', 'Traduccion Tecnica', 'Traduccion Tecnica', 'catalogo-tra-traduccion-tecnica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Traduccion Tecnica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tra_e10a294b01a2', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra'), 'Traduccion Juridica', 'Traduccion Juridica', 'Traduccion Juridica', 'catalogo-tra-traduccion-juridica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Traduccion Juridica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tra_f73bfd8f180f', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra'), 'Traduccion Medica', 'Traduccion Medica', 'Traduccion Medica', 'catalogo-tra-traduccion-medica', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Traduccion Medica')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tra_e95449becfe7', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra'), 'Interpretacion Simultanea', 'Interpretacion Simultanea', 'Interpretacion Simultanea', 'catalogo-tra-interpretacion-simultanea', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Interpretacion Simultanea')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tra_3a462b8b0b5e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra'), 'Subtitulado', 'Subtitulado', 'Subtitulado', 'catalogo-tra-subtitulado', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Subtitulado')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tra_6f457e892d58', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra'), 'Traduccion Literaria', 'Traduccion Literaria', 'Traduccion Literaria', 'catalogo-tra-traduccion-literaria', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Traduccion Literaria')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tra_ff39ed093512', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra'), 'Traduccion Comercial', 'Traduccion Comercial', 'Traduccion Comercial', 'catalogo-tra-traduccion-comercial', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('traductor'), pg_temp.norm_catalogo('traductora'), pg_temp.norm_catalogo('interprete')) ORDER BY id LIMIT 1), 'prof_cat_tra')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Traduccion Comercial')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tec_5bc7c6f2fb64', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec'), 'Tecnico Electromecanico', 'Tecnico Electromecanico', 'Tecnico Electromecanico', 'catalogo-tec-tecnico-electromecanico', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tecnico Electromecanico')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tec_fbf47da5a048', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec'), 'Tecnico Electronico', 'Tecnico Electronico', 'Tecnico Electronico', 'catalogo-tec-tecnico-electronico', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tecnico Electronico')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tec_79480eb01638', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec'), 'Tecnico en Computacion', 'Tecnico en Computacion', 'Tecnico en Computacion', 'catalogo-tec-tecnico-en-computacion', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tecnico en Computacion')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tec_988f1d8d3426', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec'), 'Tecnico en Seguridad e Higiene', 'Tecnico en Seguridad e Higiene', 'Tecnico en Seguridad e Higiene', 'catalogo-tec-tecnico-en-seguridad-e-higiene', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tecnico en Seguridad e Higiene')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tec_8e58bd5643f6', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec'), 'Maestro Mayor de Obras', 'Maestro Mayor de Obras', 'Maestro Mayor de Obras', 'catalogo-tec-maestro-mayor-de-obras', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Maestro Mayor de Obras')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tec_dfa44c0b38af', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec'), 'Tecnico en Gestion Ambiental', 'Tecnico en Gestion Ambiental', 'Tecnico en Gestion Ambiental', 'catalogo-tec-tecnico-en-gestion-ambiental', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tecnico en Gestion Ambiental')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tec_0bf94f9fb42e', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec'), 'Tecnico Agropecuario', 'Tecnico Agropecuario', 'Tecnico Agropecuario', 'catalogo-tec-tecnico-agropecuario', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tecnico Agropecuario')
);

INSERT INTO ref_specialties (id, profession_id, name_es, name_en, name_pt, slug, status, created_at)
SELECT 'spec_cat_tec_5c9cd723f635', COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec'), 'Tecnico Quimico', 'Tecnico Quimico', 'Tecnico Quimico', 'catalogo-tec-tecnico-quimico', 'active', '2026-11-24T00:00:00.000Z'
WHERE NOT EXISTS (
  SELECT 1 FROM ref_specialties s
  WHERE s.profession_id = COALESCE((SELECT id FROM ref_professions WHERE pg_temp.norm_catalogo(name_es) IN (pg_temp.norm_catalogo('tecnico'), pg_temp.norm_catalogo('tecnica')) ORDER BY id LIMIT 1), 'prof_cat_tec')
    AND pg_temp.norm_especialidad(s.name_es) = pg_temp.norm_especialidad('Tecnico Quimico')
);

DROP FUNCTION IF EXISTS pg_temp.norm_especialidad(TEXT);
DROP FUNCTION IF EXISTS pg_temp.norm_catalogo(TEXT);
COMMIT;
