/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Person, Role, Place, RefProfession, RefCity } from '../types';

export interface VCardOptions {
  person: Person;
  professions?: RefProfession[];
  cities?: RefCity[];
  roles?: (Role & { place: Place; profession: RefProfession })[];
}

/**
 * Generates standard vCard 3.0 string formatted for iOS, Android, Outlook & macOS contacts.
 */
export function generateVCardData({ person, professions = [], cities = [], roles = [] }: VCardOptions): string {
  const primaryProfId = person.declared_professions?.[0];
  const primaryProf = professions.find((p) => p.id === primaryProfId);
  const primaryTitle = primaryProf?.name_es || 'Profesional';

  const cityName = cities.find((c) => c.id === person.work_address?.city_id)?.name || '';

  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${person.last_name || ''};${person.first_name || ''};;;`,
    `FN:${person.first_name || ''} ${person.last_name || ''}`.trim(),
    'ORG:Recommend.ar',
    `TITLE:${primaryTitle}`,
  ];

  // Phones (prefer WhatsApp or professional mobile)
  const publicPhones = person.phones?.filter((p) => p.is_public !== false) || [];
  if (publicPhones.length > 0) {
    publicPhones.forEach((p, idx) => {
      const rawNumber = p.number || p.phone || '';
      if (rawNumber) {
        const cleanNumber = rawNumber.trim();
        const typeLabel = p.type === 'whatsapp' ? 'CELL,VOICE' : 'WORK,VOICE';
        const pref = idx === 0 ? ';type=pref' : '';
        lines.push(`TEL;TYPE=${typeLabel}${pref}:${cleanNumber}`);
      }
    });
  }

  // Email
  if ((person as any).email) {
    lines.push(`EMAIL;TYPE=INTERNET,WORK:${(person as any).email}`);
  } else if (person.slug) {
    lines.push(`EMAIL;TYPE=INTERNET,WORK:${person.slug}@recommend.ar`);
  }

  // Address
  if (person.work_address?.street) {
    lines.push(`ADR;TYPE=WORK:;;${person.work_address.street};${cityName};;;Argentina`);
  } else if (roles.length > 0 && roles[0].place) {
    lines.push(`ADR;TYPE=WORK:;;${roles[0].place.street};${cityName};;;Argentina`);
  }

  // Official Profile URL
  const profileUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/es/p/${person.slug}`
    : `https://recommend.ar/es/p/${person.slug}`;
  lines.push(`URL;TYPE=WORK:${profileUrl}`);

  // Social Links
  if (person.social_links?.instagram) {
    lines.push(`X-SOCIALPROFILE;type=instagram:${person.social_links.instagram}`);
  }
  if (person.social_links?.linkedin) {
    lines.push(`X-SOCIALPROFILE;type=linkedin:${person.social_links.linkedin}`);
  }
  if (person.social_links?.website) {
    lines.push(`URL;TYPE=WEBSITE:${person.social_links.website}`);
  }

  // Notes
  const bioClean = person.bio ? person.bio.replace(/[\r\n]+/g, ' ') : '';
  const noteText = `Profesional verificado en Recommend.ar (${primaryTitle}). Enlace oficial: ${profileUrl}. ${bioClean}`;
  lines.push(`NOTE:${noteText}`);

  lines.push('END:VCARD');
  return lines.join('\r\n');
}

/**
 * Creates and triggers a download of a .vcf contact card file in the browser.
 */
export function downloadVCardFile(options: VCardOptions): boolean {
  try {
    const vcardText = generateVCardData(options);
    const blob = new Blob([vcardText], { type: 'text/vcard;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    const firstNameClean = (options.person.first_name || 'Contacto').replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]/g, '_');
    const lastNameClean = (options.person.last_name || '').replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]/g, '_');
    const fileName = `${firstNameClean}_${lastNameClean}_Recommend.vcf`;

    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch (err) {
    console.error('Error downloading vCard:', err);
    return false;
  }
}
