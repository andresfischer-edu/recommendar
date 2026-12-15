import * as fs from 'fs';
import * as path from 'path';
import { normKey, shortHash, slugify } from './seedTop200';

/**
 * Normalizador del catálogo externo de profesiones/especialidades.
 * Fuente por defecto: /home/andres/Projects/recommend.ar/data/catalogo-profesiones.json
 * Se puede override con CATALOGO_PROFESIONES_PATH.
 */

export const CATALOG_TIMESTAMP = '2026-11-24T00:00:00.000Z';
export const DEFAULT_CATALOGO_PATH =
  '/home/andres/Projects/recommend.ar/data/catalogo-profesiones.json';

export interface CatalogoEspecialidad {
  nombre: string;
  frecuencia?: number;
}

export interface CatalogoProfesion {
  id: string;
  nombre: string;
  nombre_genero_alternativo?: string;
  categoria: string;
  aliases?: string[];
  especializaciones?: CatalogoEspecialidad[];
  unidades?: number;
}

export interface CatalogoJSON {
  version: string;
  descripcion: string;
  genero: string;
  categorias: string[];
  profesiones: CatalogoProfesion[];
}

export interface BranchMapping {
  categoria: string;
  branchId: string;
  branchSlug: string;
}

export interface PreparedProfession {
  source: CatalogoProfesion;
  newId: string;
  slug: string;
  branchId: string;
  branchSlug: string;
  candidates: string[];
}

export interface PreparedSpecialty {
  id: string;
  professionNewId: string;
  professionSlug: string;
  professionCandidates: string[];
  name: string;
  slug: string;
  /** Clave completa para deduplicar: conserva calificadores entre paréntesis. */
  dedupeKey: string;
  frequency?: number;
}

export interface PreparedCatalogo {
  sourcePath: string;
  version: string;
  branches: BranchMapping[];
  professions: PreparedProfession[];
  specialties: PreparedSpecialty[];
}

/** Normaliza nombres de profesión: quita variantes de género tipo "o/a". */
export function normProf(value: unknown): string {
  return normKey(String(value ?? '').replace(/([oa])\/[oa]/g, '$1'));
}

/** Normaliza especialidades para el ID base: ignora texto entre paréntesis. */
export function normSpecialty(value: unknown): string {
  return normKey(String(value ?? '').replace(/\([^)]*\)/g, ''));
}

/** Normaliza especialidades para deduplicar: conserva el texto entre paréntesis. */
export function normSpecialtyFull(value: unknown): string {
  return normKey(value);
}

const CATEGORY_BRANCH: Record<string, { id: string; slug: string }> = {
  salud: { id: 'br_salud', slug: 'salud' },
  legal: { id: 'br_legal', slug: 'legal' },
  economia: { id: 'br_fin', slug: 'finanzas' },
  arquitectura: { id: 'br_const', slug: 'construccion' },
  ingenieria: { id: 'br_tec', slug: 'tecnica' },
  informatica: { id: 'br_tec', slug: 'tecnica' },
  inmobiliario: { id: 'br_seed200_inmo', slug: 'seed200-servicios-inmobiliarios' },
  servicios: { id: 'br_seed200_servicios', slug: 'seed200-servicios-profesionales' },
  idiomas: { id: 'br_edu', slug: 'educacion' },
  tecnico: { id: 'br_oficios', slug: 'oficios' },
  construccion: { id: 'br_const', slug: 'construccion' },
  general: { id: 'br_seed200_servicios', slug: 'seed200-servicios-profesionales' },
};

export function branchForCategory(categoria: string): { id: string; slug: string } {
  return CATEGORY_BRANCH[normKey(categoria)] ?? CATEGORY_BRANCH.general;
}

export function loadPreparedCatalogo(): PreparedCatalogo {
  const sourcePath = process.env.CATALOGO_PROFESIONES_PATH || DEFAULT_CATALOGO_PATH;
  const json = JSON.parse(fs.readFileSync(path.resolve(sourcePath), 'utf8')) as CatalogoJSON;

  if (!Array.isArray(json.profesiones) || !Array.isArray(json.categorias)) {
    throw new Error('El catálogo no tiene "profesiones" o "categorias" válidos.');
  }

  const branches: BranchMapping[] = json.categorias.map((categoria) => {
    const branch = branchForCategory(categoria);
    return { categoria, branchId: branch.id, branchSlug: branch.slug };
  });

  const professions: PreparedProfession[] = json.profesiones.map((source) => {
    const branch = branchForCategory(source.categoria);
    const candidates = Array.from(
      new Set(
        [source.nombre, source.nombre_genero_alternativo, ...(source.aliases ?? [])]
          .map(normProf)
          .filter(Boolean),
      ),
    );
    return {
      source,
      newId: `prof_cat_${source.id}`,
      slug: `catalogo-${slugify(source.id)}`,
      branchId: branch.id,
      branchSlug: branch.slug,
      candidates,
    };
  });

  const rawSpecialties: PreparedSpecialty[] = professions.flatMap((profession) =>
    (profession.source.especializaciones ?? []).map((specialty) => {
      const key = normSpecialty(specialty.nombre);
      return {
        id: `spec_cat_${profession.source.id}_${shortHash(key)}`,
        professionNewId: profession.newId,
        professionSlug: profession.slug,
        professionCandidates: profession.candidates,
        name: specialty.nombre,
        slug: `catalogo-${slugify(profession.source.id)}-${slugify(specialty.nombre)}`,
        dedupeKey: normSpecialtyFull(specialty.nombre),
        frequency: specialty.frecuencia,
      };
    }),
  );

  // Algunos nombres solo difieren en un calificador entre paréntesis y colisan
  // en el ID base; se desambiguán con el hash del nombre completo.
  const baseIdCounts = new Map<string, number>();
  for (const specialty of rawSpecialties) {
    baseIdCounts.set(specialty.id, (baseIdCounts.get(specialty.id) ?? 0) + 1);
  }
  const specialties = rawSpecialties.map((specialty) =>
    (baseIdCounts.get(specialty.id) ?? 0) > 1
      ? { ...specialty, id: `${specialty.id}_${shortHash(specialty.dedupeKey)}` }
      : specialty,
  );

  return {
    sourcePath: path.resolve(sourcePath),
    version: json.version,
    branches,
    professions,
    specialties,
  };
}
