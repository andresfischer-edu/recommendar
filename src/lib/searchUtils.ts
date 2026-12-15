/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Person, RefProfession, RefSpecialty, RefCity, RefProvince, RefBranch, Place, Role } from '../types';

/**
 * Normalizes text:
 * - lowercase
 * - strips accents / diacritics (e.g. "médico" -> "medico", "Oberá" -> "obera")
 * - converts special characters and punctuation to spaces
 * - trims and collapses multi-spaces
 */
export function normalizeText(text: string | null | undefined): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics
    .replace(/[^a-z0-9\s]/g, ' ')   // replace non-alphanumeric with spaces
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes a single word (removes spaces and non-alphanumerics)
 */
export function normalizeWord(w: string | null | undefined): string {
  if (!w) return '';
  return w
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

/**
 * Strips common Spanish grammatical suffixes (plurals, gender inflections,
 * professional endings) to produce a normalized stem for robust morphological matching.
 * e.g.:
 * - "abogado", "abogada", "abogados", "abogadas" -> "abogad"
 * - "odontologo", "odontologa", "odontologia" -> "odontolog"
 * - "cardiologo", "cardiologa", "cardiologia" -> "cardiolog"
 * - "pediatra", "pediatras", "pediatria" -> "pediatr"
 * - "posadas", "posada" -> "posad"
 */
export function getSpanishStem(w: string): string {
  let s = normalizeWord(w);
  if (s.length <= 3) return s;

  // Plurals: -es, -s
  if (s.endsWith('es') && s.length >= 5) s = s.slice(0, -2);
  else if (s.endsWith('s') && s.length >= 4) s = s.slice(0, -1);

  // Professional / discipline endings
  if (s.endsWith('ologa') || s.endsWith('ologo')) s = s.slice(0, -5) + 'olog';
  else if (s.endsWith('ologia')) s = s.slice(0, -6) + 'olog';
  else if (s.endsWith('ica') || s.endsWith('ico')) s = s.slice(0, -3) + 'ic';
  else if (s.endsWith('ia') && s.length >= 5) s = s.slice(0, -2);
  else if ((s.endsWith('a') || s.endsWith('o')) && s.length >= 4) s = s.slice(0, -1);

  return s;
}

/**
 * Common Spanish stop words and connectors that can be ignored
 * when splitting complex phrases like "medico en posadas" -> ["medico", "posadas"]
 */
export const SPANISH_STOP_WORDS = new Set([
  'en', 'de', 'del', 'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas',
  'con', 'por', 'para', 'y', 'e', 'o', 'u', 'a', 'al', 'que', 'cerca', 'sobre',
  'depto', 'av', 'dr', 'dra', 'lic', 'sr', 'sra'
]);

/**
 * Precise Spanish domain synonyms and semantic equivalences.
 * Notice: synonyms are symmetric and do NOT cross distinct professions.
 * e.g. "medico" maps to "doctor" (both general medical practitioners),
 * but does NOT map to specific subspecialties like "pediatra" or "cardiologo".
 */
export const DOMAIN_SYNONYMS: Record<string, string[]> = {
  medico: ['doctor'],
  medica: ['doctora'],
  doctor: ['medico'],
  doctora: ['medica'],
  abogado: ['abogacia', 'legal', 'juridico', 'letrado', 'derecho'],
  abogada: ['abogacia', 'legal', 'juridico', 'letrada', 'derecho'],
  abogacia: ['abogado', 'abogada', 'legal', 'juridico', 'derecho'],
  dentista: ['odontologo', 'odontologa', 'odontologia'],
  odontologo: ['dentista', 'odontologia'],
  odontologa: ['dentista', 'odontologia'],
  odontologia: ['dentista', 'odontologo', 'odontologa'],
  psicologo: ['psicologa', 'psicologia', 'terapeuta', 'terapia'],
  psicologa: ['psicologo', 'psicologia', 'terapeuta', 'terapia'],
  psicologia: ['psicologo', 'psicologa', 'terapia'],
  sicologo: ['psicologo', 'psicologia'],
  sicologa: ['psicologa', 'psicologia'],
  arquitecto: ['arquitecta', 'arquitectura'],
  arquitecta: ['arquitecto', 'arquitectura'],
  arquitectura: ['arquitecto', 'arquitecta'],
  contador: ['contadora', 'contabilidad', 'impuestos', 'cpa'],
  contadora: ['contador', 'contabilidad', 'impuestos', 'cpa'],
  contabilidad: ['contador', 'contadora', 'impuestos'],
  kinesiologo: ['kinesiologa', 'kinesiologia', 'fisioterapia', 'fisioterapeuta', 'fisio'],
  kinesiologa: ['kinesiologo', 'kinesiologia', 'fisioterapia', 'fisioterapeuta', 'fisio'],
  kinesiologia: ['kinesiologo', 'kinesiologa', 'fisioterapia'],
  mecanico: ['mecanica', 'taller', 'automotriz'],
  mecanica: ['mecanico', 'taller', 'automotriz'],
};

/**
 * Calculates Levenshtein edit distance between two normalized strings
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

/**
 * Determines if a single search token matches a candidate target word or phrase
 * taking into account exact matching, morphological stem matching, prefix matching,
 * and guarded typo tolerance.
 */
export function matchTokenWithWord(token: string, targetWord: string): boolean {
  if (!token || !targetWord) return false;

  // Ignore stop words if targetWord is a stop word and token isn't
  if (SPANISH_STOP_WORDS.has(targetWord) && !SPANISH_STOP_WORDS.has(token)) {
    return false;
  }

  // 1. Direct equality
  if (targetWord === token) {
    return true;
  }

  // 2. Spanish stem equality (e.g. "abogado" vs "abogada", "pediatras" vs "pediatra", "posadas" vs "posada")
  const tokenStem = getSpanishStem(token);
  const targetStem = getSpanishStem(targetWord);
  if (tokenStem.length >= 4 && tokenStem === targetStem) {
    return true;
  }

  // 3. User typed a prefix query (at least 4 chars) of targetWord (e.g. "cardio" in "cardiologia", "posad" in "posadas")
  if (token.length >= 4 && targetWord.startsWith(token)) {
    return true;
  }

  // 4. Target word is a derivative or compound sharing the stem (e.g. "arquitectura" starts with "arquitect")
  if (tokenStem.length >= 5 && targetStem.startsWith(tokenStem)) {
    return true;
  }

  // 5. Guarded typo tolerance:
  // First character MUST match, difference in length <= 1, Levenshtein distance <= 1, minimum length 5
  if (token[0] === targetWord[0]) {
    const len = token.length;
    const tLen = targetWord.length;
    if (len >= 5 && Math.abs(tLen - len) <= 1) {
      if (levenshteinDistance(token, targetWord) <= 1) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Checks if a search token matches any word inside a target text string
 * or matches any recognized domain synonym
 */
export function matchTokenInText(token: string, targetText: string): boolean {
  const normalizedTarget = normalizeText(targetText);
  if (!normalizedTarget) return false;

  const targetWords = normalizedTarget.split(' ').filter((w) => w.length > 0);

  // Check token directly against target words
  for (const word of targetWords) {
    if (matchTokenWithWord(token, word)) {
      return true;
    }
  }

  // Check synonyms (e.g. dentista <-> odontologo, doctor <-> medico)
  const synonyms = DOMAIN_SYNONYMS[token] || DOMAIN_SYNONYMS[getSpanishStem(token)];
  if (synonyms) {
    for (const syn of synonyms) {
      const synTokens = syn.split(' ').filter(Boolean);
      // If multi-word synonym (e.g. "salud mental"), all tokens must match
      const allSynMatched = synTokens.every((st) =>
        targetWords.some((tw) => matchTokenWithWord(st, tw))
      );
      if (allSynMatched) return true;
    }
  }

  return false;
}

/**
 * Tokenizes a raw query string, stripping punctuation, diacritics, and Spanish stop words
 */
export function extractSearchTokens(rawQuery: string): string[] {
  const normalized = normalizeText(rawQuery);
  if (!normalized) return [];

  const rawTokens = normalized.split(' ').filter(Boolean);
  const filtered = rawTokens.filter((tok) => !SPANISH_STOP_WORDS.has(tok));

  // If filtering left nothing (e.g. user just searched "dr" or "en"), use raw tokens
  return filtered.length > 0 ? filtered : rawTokens;
}

export interface ProfessionalSearchContext {
  professions: RefProfession[];
  specialties: RefSpecialty[];
  branches: RefBranch[];
  cities: RefCity[];
  provinces: RefProvince[];
  places: Place[];
  getRolesByPerson: (personId: string) => Role[];
}

/**
 * Comprehensive and strictly scoped Matcher for a Professional profile against user query tokens.
 * A person matches if EVERY token in the query matches at least one attribute of the professional.
 */
export function matchPersonAgainstQuery(
  person: Person,
  queryTokens: string[],
  context: ProfessionalSearchContext
): boolean {
  if (queryTokens.length === 0) return true;

  // 1. Identity & Name
  const nameText = `${person.first_name} ${person.last_name}`;
  const bioText = person.bio || '';
  const slugText = person.slug || '';

  // 2. Professions & Specialties
  const professionEntities = person.declared_professions
    .map((id) => context.professions.find((p) => p.id === id))
    .filter(Boolean) as RefProfession[];
  const professionNames = professionEntities.map((p) => `${p.name_es} ${p.slug}`).join(' ');

  const specialtyNames = (person.declared_specialties || [])
    .map((id) => {
      const sp = context.specialties.find((s) => s.id === id);
      return sp ? `${sp.name_es} ${sp.slug}` : '';
    })
    .join(' ');

  // 3. Roles, Places, Cities, Provinces, Addresses, Health Coverages, Custom Titles
  const roles = context.getRolesByPerson(person.id);
  const placeEntities: Place[] = [];
  const cityNames: string[] = [];
  const provinceNames: string[] = [];
  const addressTexts: string[] = [];
  const healthCoverages: string[] = [];
  const customTitles: string[] = [];

  const addCity = (cityId?: string) => {
    if (!cityId) return;
    const city = context.cities.find((c) => c.id === cityId);
    if (city) {
      cityNames.push(city.name);
      const prov = context.provinces.find((p) => p.id === city.province_id);
      if (prov) {
        provinceNames.push(prov.name_es);
        if (prov.code) provinceNames.push(prov.code);
      }
    }
  };

  const addProv = (provId?: string) => {
    if (!provId) return;
    const prov = context.provinces.find((p) => p.id === provId);
    if (prov) {
      provinceNames.push(prov.name_es);
      if (prov.code) provinceNames.push(prov.code);
    }
  };

  if (person.work_address) {
    if (person.work_address.street) addressTexts.push(person.work_address.street);
    addCity(person.work_address.city_id);
    addProv(person.work_address.province_id);
  }

  if (person.home_address) {
    if (person.home_address.street) addressTexts.push(person.home_address.street);
    addCity(person.home_address.city_id);
    addProv(person.home_address.province_id);
  }

  roles.forEach((r) => {
    if (r.custom_title) customTitles.push(r.custom_title);
    if (r.health_coverages) healthCoverages.push(...r.health_coverages);

    const place = context.places.find((pl) => pl.id === r.place_id) || (r as any).place;
    if (place && place.id !== 'unknown') {
      placeEntities.push(place);
      if (place.street) addressTexts.push(place.street);
      if (place.health_coverages) healthCoverages.push(...place.health_coverages);
      addCity(place.city_id);
      addProv(place.province_id);
    }
  });

  const placesText = placeEntities.map((pl) => `${pl.name} ${pl.type}`).join(' ');
  const locationsText = `${cityNames.join(' ')} ${provinceNames.join(' ')} ${addressTexts.join(' ')}`;
  const healthCoveragesText = healthCoverages.join(' ');
  const customTitlesText = customTitles.join(' ');

  // 4. Branch category slugs (e.g. "salud", "construccion", "legal", "finanzas")
  const branchEntities = professionEntities
    .map((p) => context.branches.find((b) => b.id === p.branch_id))
    .filter(Boolean) as RefBranch[];
  const branchSlugs = branchEntities.map((b) => b.slug).join(' ');

  // Build composite searchable corpus
  const compositeSearchable = [
    nameText,
    bioText,
    slugText,
    professionNames,
    specialtyNames,
    branchSlugs,
    placesText,
    locationsText,
    healthCoveragesText,
    customTitlesText,
  ].join(' ');

  // Every token in queryTokens MUST match somewhere in this person's profile
  for (const token of queryTokens) {
    const tokenMatched = matchTokenInText(token, compositeSearchable);
    if (!tokenMatched) {
      return false;
    }
  }

  return true;
}

