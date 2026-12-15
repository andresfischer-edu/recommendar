import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Normalización compartida entre el generador de SQL y el script REST.
 * El archivo de origen contiene datos personales reales: acá solo se
 * transforman; ninguna función imprime valores sensibles.
 */

export const SEED_TIMESTAMP = '2026-11-24T00:00:00.000Z';
export const EXPECTED_DEV_REF = 'tlqsuskyxwwgqfcoupio';

export interface RawSeedRow {
  [key: string]: any;
}

export interface CatalogItem {
  id: string;
  name: string;
  [key: string]: unknown;
}

export interface ProvinceCatalog extends CatalogItem {
  code: string;
}

export interface BranchCatalog extends CatalogItem {
  name_en: string;
  name_pt: string;
  slug: string;
  icon_name: string;
  sort_order: number;
}

export interface ProfessionCatalog extends CatalogItem {
  slug: string;
  branchId: string;
  name_en: string;
  name_pt: string;
}

export interface CityCatalog extends CatalogItem {
  provinceName: string;
}

export interface PreparedPlace {
  id: string;
  slug: string;
  name: string;
  type: string;
  street: string | null;
  cityName: string | null;
  provinceName: string;
  website: string | null;
  verificationScore: number;
  rubro: string | null;
  fuente: string | null;
  confianza: string | null;
}

export interface PreparedRow {
  source: RawSeedRow;
  personId: string;
  slug: string;
  firstName: string;
  lastName: string;
  bio: string | null;
  phone: string | null;
  socialLinks: Record<string, string>;
  provinceName: string;
  professionName: string;
  originalProfession: string;
  cityName: string | null;
  dniHash: string | null;
  matricula: string | null;
  fuente: string | null;
  emails: string[];
  place: PreparedPlace | null;
}

export interface PreparedSeed {
  rows: PreparedRow[];
  provinces: ProvinceCatalog[];
  professions: ProfessionCatalog[];
  branches: BranchCatalog[];
  cities: CityCatalog[];
}

const PROVINCE_ALIASES: Record<string, string> = {
  'buenos aires pcia': 'Buenos Aires',
  'lanus buenos aires pcia': 'Buenos Aires',
  'c a b a': 'Ciudad Autónoma de Buenos Aires',
  'capital federal': 'Ciudad Autónoma de Buenos Aires',
  'ciudad de buenos aires': 'Ciudad Autónoma de Buenos Aires',
  'buenos aires': 'Buenos Aires',
};

const PROFESSION_ALIASES: Record<string, string> = {
  arquitecta: 'Arquitecto/a',
  arquitecto: 'Arquitecto/a',
  'ingeniera civil': 'Ingeniero/a Civil',
  'ingeniero civil': 'Ingeniero/a Civil',
  'ingeniera industrial': 'Ingeniero/a Industrial',
  'ingeniero industrial': 'Ingeniero/a Industrial',
  'ingeniera ambiental': 'Ingeniero/a Ambiental',
  'ingeniero ambiental': 'Ingeniero/a Ambiental',
  'ingeniero quimico': 'Ingeniero/a Químico/a',
  'lic en ciencias quimicas': 'Lic. en Ciencias Químicas',
  'ingeniero mecanico': 'Ingeniero Mecánico',
};

const BRANCH_INMO: BranchCatalog = {
  id: 'br_seed200_inmo',
  name: 'Servicios Inmobiliarios',
  name_en: 'Real Estate Services',
  name_pt: 'Serviços Imobiliários',
  slug: 'seed200-servicios-inmobiliarios',
  icon_name: 'Building2',
  sort_order: 100,
};

const BRANCH_SERVICIOS: BranchCatalog = {
  id: 'br_seed200_servicios',
  name: 'Servicios Profesionales',
  name_en: 'Professional Services',
  name_pt: 'Serviços Profissionais',
  slug: 'seed200-servicios-profesionales',
  icon_name: 'Briefcase',
  sort_order: 101,
};

export function normKey(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function shortHash(value: string, length = 12): string {
  return crypto.createHash('sha256').update(value).digest('hex').slice(0, length);
}

export function slugify(value: string): string {
  return normKey(value).replace(/ /g, '-').replace(/^-|-$/g, '') || 'item';
}

/** Mismo algoritmo que hashIdentitySha256() en src/lib/storage.ts. */
export function hashIdentitySha256(value: string): string {
  const cleaned = value.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!cleaned) return '';
  const digest = crypto
    .createHash('sha256')
    .update(`recommend.ar:identity:${cleaned}`)
    .digest('hex');
  return `sha256$${digest}`;
}

function safeUrl(value: unknown): string | null {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function canonicalProvince(raw: unknown): string {
  const key = normKey(raw).replace(/pcia/g, 'pcia').trim();
  const cleanKey = key.replace(/\s*pcia\s*$/, ' pcia').trim();
  return PROVINCE_ALIASES[cleanKey] || PROVINCE_ALIASES[key] || String(raw ?? '').trim();
}

function canonicalCity(raw: unknown, localidad: unknown): string | null {
  let value = String(raw ?? '').trim();
  if (!value) value = String(localidad ?? '').trim();
  if (!value || value === '*') return null;
  value = value.split(',')[0].replace(/\([^)]*\)/g, '').trim();
  if (!value) return null;
  const key = normKey(value);
  if (key === 'c a b a' || key === 'capital federal' || key === 'buenos aires') {
    return 'Ciudad Autónoma de Buenos Aires';
  }
  return value;
}

function canonicalProfession(raw: unknown): string {
  const value = String(raw ?? '').trim().replace(/\s+/g, ' ');
  const key = normKey(value);
  return PROFESSION_ALIASES[key] || value;
}

function branchForProfession(profession: string): BranchCatalog {
  if (/inmobiliari|corredor|tasac/i.test(profession)) return BRANCH_INMO;
  if (/arquitect|agrimens/i.test(profession)) {
    return {
      id: 'br_const',
      name: 'Construcción y Arquitectura',
      name_en: 'Construction & Architecture',
      name_pt: 'Construção e Arquitetura',
      slug: 'construccion',
      icon_name: 'Building2',
      sort_order: 4,
    };
  }
  if (/ingenier|informatic|quim|ambient|recursos hidricos/i.test(normKey(profession))) {
    return {
      id: 'br_tec',
      name: 'Técnica e Ingeniería',
      name_en: 'Tech & Engineering',
      name_pt: 'Tecnologia e Engenharia',
      slug: 'tecnica',
      icon_name: 'Cpu',
      sort_order: 3,
    };
  }
  if (/electric/i.test(profession)) {
    return {
      id: 'br_oficios',
      name: 'Oficios Especializados',
      name_en: 'Skilled Trades',
      name_pt: 'Ofícios Especializados',
      slug: 'oficios',
      icon_name: 'Wrench',
      sort_order: 7,
    };
  }
  return BRANCH_SERVICIOS;
}

function placeType(rubro: string | null): string {
  const key = rubro ? normKey(rubro) : '';
  if (key.includes('inmobiliaria')) return 'inmobiliaria';
  if (key.includes('arquitectura')) return 'estudio-arquitectura';
  if (key.includes('agrimensura')) return 'estudio-agrimensura';
  if (key.includes('judicial') || key.includes('justicia')) return 'institucion-publica';
  if (key.includes('colegio')) return 'colegio-profesional';
  return key ? slugify(key) : 'profesional';
}

function confidenceScore(raw: unknown): number {
  const key = normKey(raw);
  if (key === 'alta') return 80;
  if (key === 'media') return 50;
  if (key === 'baja') return 20;
  return 30;
}

function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function loadPrepared(): PreparedSeed {
  const sourcePath = path.join(process.cwd(), 'data', 'seed-top-200-profesionales.json');
  const raw = JSON.parse(fs.readFileSync(sourcePath, 'utf8')) as RawSeedRow[];
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('El archivo seed-top-200-profesionales.json no contiene filas.');
  }

  const placeByName = new Map<string, PreparedPlace>();
  const rows: PreparedRow[] = raw.map((source) => {
    const personId = String(source.id ?? '').trim();
    const originalProfession = String(source.profesion ?? '').trim();
    const professionName = canonicalProfession(originalProfession);
    const provinceName = canonicalProvince(source.provincia);
    const cityName = canonicalCity(source.lugar_ciudad, source.localidad);
    const dniDigits = String(source.dni ?? '').replace(/\D/g, '');
    const matricula = String(source.matricula ?? '').trim() || null;
    const fuente = String(source.fuente ?? '').trim() || null;
    const placeName = String(source.lugar_trabajo ?? '').trim() || null;
    const street = String(source.lugar_direccion ?? '').trim() || null;
    const rubro = String(source.lugar_rubro ?? '').trim() || null;
    const confianza = String(source.lugar_confianza ?? '').trim() || null;

    const emails = uniqueBy(
      [source.email, source.email_adicional]
        .map((value) => String(value ?? '').trim().toLowerCase())
        .filter((value) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)),
      (value) => value,
    );

    const socialLinks: Record<string, string> = {};
    const socialMap: Array<[string, unknown]> = [
      ['website', source.website],
      ['linkedin', source.linkedin],
      ['instagram', source.instagram],
      ['facebook', source.facebook],
      ['x', source.x],
    ];
    for (const [key, value] of socialMap) {
      const url = safeUrl(value);
      if (url) socialLinks[key] = url;
    }

    // Solo se crea un place cuando hay una dirección concreta. Profesionales
    // sin dirección exacta quedan sin lugar asociado (roles.place_id = NULL).
    let place: PreparedPlace | null = null;
    if (placeName && street) {
      const placeKey = normKey(placeName);
      const existing = placeByName.get(placeKey);
      if (existing) {
        place = existing;
      } else {
        place = {
          id: `place_seed200_${shortHash(placeKey)}`,
          slug: `${slugify(placeName)}-${shortHash(placeKey, 8)}`,
          name: placeName,
          type: placeType(rubro),
          street,
          cityName,
          provinceName,
          website: safeUrl(source.lugar_pagina),
          verificationScore: confidenceScore(confianza),
          rubro,
          fuente,
          confianza,
        };
        placeByName.set(placeKey, place);
      }
    }

    return {
      source,
      personId,
      slug: String(source.slug ?? '').trim(),
      firstName: String(source.first_name ?? '').trim(),
      lastName: String(source.last_name ?? '').trim(),
      bio: String(source.bio ?? '').trim() || null,
      phone: String(source.telefono ?? '').trim() || null,
      socialLinks,
      provinceName,
      professionName,
      originalProfession,
      cityName,
      dniHash: dniDigits ? hashIdentitySha256(dniDigits) : null,
      matricula,
      fuente,
      emails,
      place,
    };
  });

  const provinces = uniqueBy(
    rows.map((row) => ({
      id: `prov_seed200_${shortHash(normKey(row.provinceName))}`,
      name: row.provinceName,
      code: `S200-${shortHash(normKey(row.provinceName), 6).toUpperCase()}`,
    })),
    (item) => normKey(item.name),
  );

  const professionBranch = new Map<string, BranchCatalog>();
  const professions = uniqueBy(
    rows.map((row) => {
      const branch = branchForProfession(row.professionName);
      professionBranch.set(normKey(row.professionName), branch);
      const key = normKey(row.professionName);
      return {
        id: `prof_seed200_${shortHash(key)}`,
        name: row.professionName,
        slug: `seed200-${slugify(row.professionName)}-${shortHash(key, 8)}`,
        branchId: branch.id,
        name_en: row.professionName,
        name_pt: row.professionName,
      };
    }),
    (item) => normKey(item.name),
  );

  const branches = uniqueBy(
    [...professionBranch.values()],
    (item) => item.id,
  );

  const cityProvince = new Map<string, { name: string; provinceName: string }>();
  for (const row of rows) {
    if (!row.cityName) continue;
    const key = normKey(row.cityName);
    if (!cityProvince.has(key)) {
      cityProvince.set(key, { name: row.cityName, provinceName: row.provinceName });
    }
  }
  const cities = uniqueBy(
    [...cityProvince.entries()].map(([key, value]) => ({
      id: `city_seed200_${shortHash(key)}`,
      name: value.name,
      provinceName: value.provinceName,
    })),
    (item) => normKey(item.name),
  );

  return { rows, provinces, professions, branches, cities };
}

export function assertDevProject(url: string, allowForce: boolean): void {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    throw new Error('VITE_SUPABASE_URL no es una URL válida.');
  }
  if (host.includes(EXPECTED_DEV_REF)) return;
  if (allowForce) {
    console.warn(`ATENCIÓN: destino inesperado (${host}); --force habilitado.`);
    return;
  }
  throw new Error(
    `Destino inesperado: ${host}. Este seed está preparado para el proyecto dev ` +
      `(${EXPECTED_DEV_REF}). Usá --force solo si confirmás el proyecto.`,
  );
}
