/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * RECOMMEND.AR — CV & LinkedIn PDF Extraction Utility
 */

export interface ParsedLinkedInData {
  headline?: string;
  summary?: string;
  experience?: string[];
  skills?: string[];
  detectedProfessions?: string[];
  rawTextPreview?: string;
}

export interface ParsedCVData {
  summary?: string;
  experienceSnippet?: string;
  detectedKeywords?: string[];
  rawTextPreview?: string;
  name?: string;
  headline?: string;
  email?: string;
  phone?: string;
  linkedinUrl?: string;
  skills?: string[];
  languages?: string[];
  experience?: string[];
  education?: string[];
  certifications?: string[];
}

type CVSection = 'summary' | 'skills' | 'languages' | 'experience' | 'education' | 'certifications' | 'contact';

/**
 * Normalizes text line breaks and extra whitespace
 */
function cleanText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

const PAGE_MARKER = /^(?:p[aá]gina|page)\s+\d+\s+(?:de|of)\s+\d+$/i;
const PAGE_MARKER_BRACKET = /^\[p[aá]gina\s+\d+\]$/i;

const SECTION_HEADERS: Array<{ section: CVSection; re: RegExp }> = [
  { section: 'contact', re: /^(contacto|contactar|contact)$/i },
  { section: 'summary', re: /^(extracto|resumen(?: profesional| laboral)?|summary|acerca de|about(?: me)?|perfil(?: profesional)?|objetivo|profile)$/i },
  { section: 'skills', re: /^(aptitudes principales|aptitudes|habilidades|competencias|skills|top skills)$/i },
  { section: 'languages', re: /^(idiomas|languages)$/i },
  { section: 'experience', re: /^(experiencia(?: profesional| laboral)?|experience)$/i },
  { section: 'education', re: /^(educaci[oó]n|education|formaci[oó]n(?:\s+academica)?|estudios)$/i },
  { section: 'certifications', re: /^(certificaci(?:on|ones)|certifications?|licencias)$/i },
];

const LANGUAGE_LEVELS = [
  'nativo', 'native', 'bilingüe', 'bilingue', 'bilingual',
  'professional', 'profesional', 'working', 'avanzado', 'intermedio',
  'básico', 'basico', 'fluido', 'elemental', 'conversacional',
];

const LANGUAGE_LEVEL_LINE = new RegExp(
  `^[A-Za-zÁÉÍÓÚáéíóúüÜÑñ]+(?:\\s+[A-Za-zÁÉÍÓÚáéíóúüÜÑñ]+)*\\s*[(（](?:${LANGUAGE_LEVELS.join('|')})(?:\\s+[A-Za-zÁÉÍÓÚáéíóúüÜÑñ]+)*[)）]\\s*$`,
  'i'
);

const KNOWN_LANGUAGES = new Set([
  'español', 'castellano', 'inglés', 'inglés', 'portugués', 'francés', 'alemán',
  'italiano', 'chino', 'mandarín', 'japonés', 'ruso', 'árabe', 'portugues',
  'ingles', 'frances', 'aleman', 'italiano',
]);

function isLanguageLine(line: string): boolean {
  if (LANGUAGE_LEVEL_LINE.test(line)) return true;
  const first = line.toLowerCase().split(' ')[0]?.replace(/[^\p{L}]/gu, '');
  return first ? KNOWN_LANGUAGES.has(first) : false;
}

const CONTACT_LINE = {
  email: /^[\w.+-]+@[\w-]+\.[\w.]+$/i,
  linkedin: /^(?:https?:\/\/)?(?:www\.)?(?:ar\.)?linkedin\.com\//i,
  phone: /^\+?[\d\s().-]{6,20}$/,
};

/**
 * Rejoins lines that were wrapped mid-name inside a list (e.g. a certification
 * whose name spans two printed lines in the PDF).
 */
function rejoinContinuationLines(lines: string[]): string[] {
  const out: string[] = [];
  for (const line of lines) {
    const prev = out[out.length - 1];
    const isContinuation = /^[(（]/.test(line) || line.length <= 20;
    if (prev && !/[.…!?:)\]»]$/.test(prev) && isContinuation) {
      out[out.length - 1] = `${prev} ${line}`;
    } else {
      out.push(line);
    }
  }
  return out;
}

const PROFESSION_KEYWORDS = [
  'Médico', 'Médica', 'Cardiólogo', 'Cardióloga', 'Pediatra', 'Dermatólogo', 'Dermatóloga',
  'Psicólogo', 'Psicóloga', 'Odontólogo', 'Odontóloga', 'Kinesiólogo', 'Kinesióloga',
  'Abogado', 'Abogada', 'Contador', 'Contadora', 'Arquitecto', 'Arquitecta',
  'Ingeniero', 'Ingeniera', 'Nutricionista', 'Veterinario', 'Veterinaria',
  'Electricista', 'Plomero', 'Gasista', 'Profesor', 'Profesora', 'Desarrollador',
  'Administrador', 'Administradora', 'Sistemas', 'DevOps', 'Datos', 'Diseñador', 'Diseñadora',
];

function detectProfessions(fullText: string): string[] {
  const found: string[] = [];
  PROFESSION_KEYWORDS.forEach((kw) => {
    if (new RegExp(`\\b${kw}\\b`, 'i').test(fullText) && !found.includes(kw)) {
      found.push(kw);
    }
  });
  return found;
}

function splitSections(lines: string[]): Record<CVSection, string[]> {
  const sections: Record<CVSection, string[]> = {
    summary: [],
    skills: [],
    languages: [],
    experience: [],
    education: [],
    certifications: [],
    contact: [],
  };

  let current: CVSection | null = null;

  for (const line of lines) {
    let matchedHeader: { section: CVSection; re: RegExp } | undefined;
    for (const header of SECTION_HEADERS) {
      if (header.re.test(line)) {
        matchedHeader = header;
        break;
      }
    }

    if (matchedHeader) {
      current = matchedHeader.section;
      continue;
    }

    if (current) {
      sections[current].push(line);
    }
  }

  return sections;
}

/**
 * Core parser used by both the generic and the LinkedIn exporters.
 * Handles multi-column exports (e.g. LinkedIn) whose content stream interleaves
 * the sidebar (skills, languages, certifications) with the main body.
 */
export function parseCVText(fullText: string): ParsedCVData {
  const cleaned = cleanText(fullText);
  const lines = cleaned
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !PAGE_MARKER.test(l) && !PAGE_MARKER_BRACKET.test(l));

  const sections = splitSections(lines);

  // --- Summary: narrative paragraph under the profile/summary header ---------
  let summary = '';
  const summaryCandidates = sections.summary.filter(
    (l) => !isLanguageLine(l) && !CONTACT_LINE.email.test(l) && !CONTACT_LINE.linkedin.test(l)
  );
  if (summaryCandidates.length > 0) {
    summary = summaryCandidates.join(' ').replace(/\s+/g, ' ').trim();
  }
  // Fallback: first paragraph with decent length (typical single-page CVs)
  if (!summary) {
    const firstLongPara = lines.slice(1, 12).find(
      (l) => l.length > 50 && l.length < 500 && !isLanguageLine(l) && !CONTACT_LINE.email.test(l)
    );
    if (firstLongPara) summary = firstLongPara;
  }

  // --- Sidebar lists (skills, languages, certifications) --------------------
  const skills = Array.from(
    new Set(
      sections.skills
        .map((l) => l.replace(/^•\s*/, '').trim())
        .filter((l) => l.length >= 2 && l.length <= 60)
    )
  ).slice(0, 20);

  const languages = Array.from(
    new Set(lines.filter((l) => isLanguageLine(l)).map((l) => l.trim()))
  ).slice(0, 12);

  const certifications = rejoinContinuationLines(
    Array.from(
      new Set(
        sections.certifications
          .map((l) => l.replace(/^•\s*/, '').trim())
          .filter((l) => l.length >= 3 && l.length <= 80)
      )
    )
  ).slice(0, 20);

  // --- Experience & education (raw lines for review, not auto-saved) --------
  const experience = sections.experience
    .map((l) => l.trim())
    .filter((l) => l && l.length < 200)
    .slice(0, 40);
  const education = sections.education
    .map((l) => l.trim())
    .filter((l) => l && l.length < 200)
    .slice(0, 20);

  const detectedProfessions = detectProfessions(cleaned);
  const detectedKeywords = Array.from(
    new Set([...skills, ...detectedProfessions].map((k) => k.trim().toLowerCase()))
  );

  // --- Contact & identity (heuristic on the top of the document) ------------
  // Multi-column exports (LinkedIn) emit the sidebar first, so name/headline
  // candidates must be excluded when they collide with sidebar entries.
  const sectionLookups = new Set(
    [...skills, ...certifications, ...experience, ...education].map((l) => l.toLowerCase())
  );
  let email: string | undefined;
  let linkedinUrl: string | undefined;
  let phone: string | undefined;
  let name: string | undefined;
  let headline: string | undefined;

  for (const line of lines) {
    if (!email && CONTACT_LINE.email.test(line)) {
      email = line;
      continue;
    }
    if (!linkedinUrl && CONTACT_LINE.linkedin.test(line)) {
      linkedinUrl = line;
      continue;
    }
    if (!phone && CONTACT_LINE.phone.test(line) && !/[a-zA-Z]/i.test(line)) {
      phone = line;
      continue;
    }
    if (
      !name &&
      line.length >= 3 &&
      line.length <= 60 &&
      /\s/.test(line) &&
      !/[|@/]/.test(line) &&
      !isLanguageLine(line) &&
      !SECTION_HEADERS.some((h) => h.re.test(line)) &&
      !sectionLookups.has(line.toLowerCase()) &&
      !CONTACT_LINE.linkedin.test(line)
    ) {
      name = line;
      continue;
    }
    if (
      name &&
      !headline &&
      line.length >= 3 &&
      line.length <= 120 &&
      !SECTION_HEADERS.some((h) => h.re.test(line)) &&
      !CONTACT_LINE.linkedin.test(line)
    ) {
      headline = line;
      break;
    }
  }

  return {
    summary: summary ? summary.slice(0, 500) : undefined,
    experienceSnippet: experience.slice(0, 4).join(' • '),
    detectedKeywords: detectedKeywords.slice(0, 20),
    rawTextPreview: cleaned.slice(0, 300),
    name,
    headline,
    email,
    phone,
    linkedinUrl,
    skills,
    languages,
    experience,
    education,
    certifications,
  };
}

/**
 * Parses exported LinkedIn profile PDF text
 */
export function parseLinkedInPDFText(fullText: string): ParsedLinkedInData {
  const parsed = parseCVText(fullText);
  return {
    headline: parsed.headline ?? parsed.summary,
    summary: parsed.summary,
    experience: parsed.experience,
    skills: parsed.skills,
    detectedProfessions: parsed.detectedKeywords,
    rawTextPreview: parsed.rawTextPreview,
  };
}

/**
 * Parses generic CV PDF text
 */
export function parseGeneralCVPDFText(fullText: string): ParsedCVData {
  const parsed = parseCVText(fullText);
  return {
    summary: parsed.summary,
    experienceSnippet: parsed.experienceSnippet,
    detectedKeywords: parsed.detectedKeywords,
    rawTextPreview: parsed.rawTextPreview,
    name: parsed.name,
    headline: parsed.headline,
    email: parsed.email,
    phone: parsed.phone,
    linkedinUrl: parsed.linkedinUrl,
    skills: parsed.skills,
    languages: parsed.languages,
    experience: parsed.experience,
    education: parsed.education,
    certifications: parsed.certifications,
  };
}