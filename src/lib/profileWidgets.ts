/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ProfileWidgetConfig, ProfileWidgetType, Person } from '../types';

export interface WidgetDefinition {
  type: ProfileWidgetType;
  defaultTitle: string;
  description: string;
  category: 'core' | 'reputation' | 'attention' | 'info';
  iconName: string;
  defaultColSpan: 'full' | 'half' | 'third';
  defaultDensity: 'compact' | 'normal' | 'detailed';
  allowedSpans: ('full' | 'half' | 'third')[];
  supportsMoreLessInfo: boolean;
  defaultSettings?: Record<string, any>;
}

export const WIDGET_DEFINITIONS: Record<ProfileWidgetType, WidgetDefinition> = {
  bio: {
    type: 'bio',
    defaultTitle: 'Sobre el Profesional y Especialidades',
    description: 'Presentación del profesional, trayectoria, especialidades y biografía extendida.',
    category: 'core',
    iconName: 'User',
    defaultColSpan: 'full',
    defaultDensity: 'normal',
    allowedSpans: ['full', 'half'],
    supportsMoreLessInfo: true,
    defaultSettings: {
      showBio: true,
    },
  },
  radar: {
    type: 'radar',
    defaultTitle: 'Matriz de Confianza y Desempeño',
    description: 'Gráfico de radar interactivo de 10 dimensiones evaluadas por pacientes y colegas.',
    category: 'reputation',
    iconName: 'Radar',
    defaultColSpan: 'half',
    defaultDensity: 'detailed',
    allowedSpans: ['full', 'half'],
    supportsMoreLessInfo: true,
    defaultSettings: {
      showStrengths: true,
    },
  },
  stats: {
    type: 'stats',
    defaultTitle: 'Métricas Clave y Resumen de Reputación',
    description: 'Indicadores cuantitativos de Trust Score, cantidad de avales y nivel de validación.',
    category: 'reputation',
    iconName: 'TrendingUp',
    defaultColSpan: 'half',
    defaultDensity: 'normal',
    allowedSpans: ['full', 'half', 'third'],
    supportsMoreLessInfo: true,
  },
  places: {
    type: 'places',
    defaultTitle: 'Lugares de Atención y Consultorios',
    description: 'Establecimientos de atención con horarios, mapa interactivo, botón para pedir turno y QR.',
    category: 'attention',
    iconName: 'Building2',
    defaultColSpan: 'half',
    defaultDensity: 'detailed',
    allowedSpans: ['full', 'half'],
    supportsMoreLessInfo: true,
    defaultSettings: {
      showSchedules: true,
      showCoverages: true,
      showPaymentMethods: true,
      showMapButton: true,
      showQrButton: true,
    },
  },
  booking: {
    type: 'booking',
    defaultTitle: 'Turnero y Reserva Directa de Cita',
    description: 'Widget de reserva rápida para que los pacientes soliciten turno directamente desde el perfil.',
    category: 'attention',
    iconName: 'Calendar',
    defaultColSpan: 'half',
    defaultDensity: 'normal',
    allowedSpans: ['full', 'half'],
    supportsMoreLessInfo: false,
  },
  credentials: {
    type: 'credentials',
    defaultTitle: 'Títulos y Certificaciones Oficiales',
    description: 'Formación académica, títulos de grado, posgrados y credenciales verificadas.',
    category: 'info',
    iconName: 'Award',
    defaultColSpan: 'half',
    defaultDensity: 'normal',
    allowedSpans: ['full', 'half', 'third'],
    supportsMoreLessInfo: true,
    defaultSettings: {
      maxItems: 5,
    },
  },
  identity: {
    type: 'identity',
    defaultTitle: 'Registro Oficial y Matrícula',
    description: 'Identidad verificada, estado en el padrón oficial y matrícula habilitada.',
    category: 'info',
    iconName: 'ShieldCheck',
    defaultColSpan: 'half',
    defaultDensity: 'normal',
    allowedSpans: ['full', 'half', 'third'],
    supportsMoreLessInfo: true,
  },
  contact: {
    type: 'contact',
    defaultTitle: 'Canales de Contacto Directo',
    description: 'Teléfonos con protección contra spam, WhatsApp, redes sociales y tarjeta .vcf.',
    category: 'attention',
    iconName: 'Phone',
    defaultColSpan: 'half',
    defaultDensity: 'normal',
    allowedSpans: ['full', 'half', 'third'],
    supportsMoreLessInfo: true,
  },
  endorsers: {
    type: 'endorsers',
    defaultTitle: 'Recomendaciones y Testimonios Públicos',
    description: 'Muro de avales públicos emitidos por pacientes y colegas con sus evaluaciones.',
    category: 'reputation',
    iconName: 'HeartHandshake',
    defaultColSpan: 'full',
    defaultDensity: 'normal',
    allowedSpans: ['full', 'half'],
    supportsMoreLessInfo: true,
    defaultSettings: {
      maxItems: 6,
    },
  },
  faq: {
    type: 'faq',
    defaultTitle: 'Preguntas Frecuentes de la Consulta',
    description: 'Respuestas a dudas comunes: primera consulta, honorarios, atención virtual o presencial.',
    category: 'info',
    iconName: 'HelpCircle',
    defaultColSpan: 'full',
    defaultDensity: 'normal',
    allowedSpans: ['full', 'half'],
    supportsMoreLessInfo: true,
    defaultSettings: {
      faqItems: [
        {
          q: '¿Cómo es la modalidad de la primera consulta?',
          a: 'Evaluación inicial integral, revisión de antecedentes y definición de un plan personalizado.',
        },
        {
          q: '¿Atiende por obras sociales o prepagas?',
          a: 'Se atienden las coberturas listadas en los consultorios habilitados, además de consultas particulares con reintegro.',
        },
        {
          q: '¿Ofrece consultas virtuales o por videollamada?',
          a: 'Sí, para seguimiento de casos y consultas de orientación previa coordinación de horario.',
        },
      ],
    },
  },
};

export const DEFAULT_PROFILE_WIDGETS: ProfileWidgetConfig[] = [
  {
    id: 'w_bio',
    type: 'bio',
    title: 'Sobre el Profesional y Especialidades',
    visible: true,
    colSpan: 'full',
    density: 'normal',
    order: 0,
    customSettings: {
      showBio: true,
    },
  },
  {
    id: 'w_radar',
    type: 'radar',
    title: 'Matriz de Confianza y Desempeño',
    visible: true,
    colSpan: 'half',
    density: 'detailed',
    order: 1,
    customSettings: {
      showStrengths: true,
    },
  },
  {
    id: 'w_stats',
    type: 'stats',
    title: 'Métricas Clave y Resumen de Reputación',
    visible: true,
    colSpan: 'half',
    density: 'normal',
    order: 2,
  },
  {
    id: 'w_places',
    type: 'places',
    title: 'Lugares de Atención y Consultorios',
    visible: true,
    colSpan: 'half',
    density: 'detailed',
    order: 3,
    customSettings: {
      showSchedules: true,
      showCoverages: true,
      showPaymentMethods: true,
      showMapButton: true,
      showQrButton: true,
    },
  },
  {
    id: 'w_booking',
    type: 'booking',
    title: 'Turnero y Reserva Directa',
    visible: true,
    colSpan: 'half',
    density: 'normal',
    order: 4,
  },
  {
    id: 'w_credentials',
    type: 'credentials',
    title: 'Títulos y Certificaciones Oficiales',
    visible: true,
    colSpan: 'half',
    density: 'normal',
    order: 5,
    customSettings: {
      maxItems: 4,
    },
  },
  {
    id: 'w_identity',
    type: 'identity',
    title: 'Registro Oficial y Matrícula',
    visible: true,
    colSpan: 'half',
    density: 'normal',
    order: 6,
  },
  {
    id: 'w_contact',
    type: 'contact',
    title: 'Canales de Contacto Directo',
    visible: true,
    colSpan: 'half',
    density: 'normal',
    order: 7,
  },
  {
    id: 'w_endorsers',
    type: 'endorsers',
    title: 'Recomendaciones y Testimonios Públicos',
    visible: true,
    colSpan: 'full',
    density: 'normal',
    order: 8,
    customSettings: {
      maxItems: 6,
    },
  },
  {
    id: 'w_faq',
    type: 'faq',
    title: 'Preguntas Frecuentes de la Consulta',
    visible: false,
    colSpan: 'full',
    density: 'normal',
    order: 9,
    customSettings: {
      faqItems: [
        {
          q: '¿Cómo es la modalidad de la primera consulta?',
          a: 'Evaluación inicial integral, revisión de antecedentes y definición de un plan personalizado.',
        },
        {
          q: '¿Atiende por obras sociales o prepagas?',
          a: 'Se atienden las coberturas listadas en los consultorios habilitados, además de consultas particulares con reintegro.',
        },
        {
          q: '¿Ofrece consultas virtuales o por videollamada?',
          a: 'Sí, para seguimiento de casos y consultas de orientación previa coordinación de horario.',
        },
      ],
    },
  },
];

/**
 * Returns the normalized and sorted list of widgets for a person.
 * If person does not have a widget layout defined, returns the default.
 */
export function getPersonWidgets(person?: Person): ProfileWidgetConfig[] {
  if (!person || !person.widget_layout || person.widget_layout.length === 0) {
    return JSON.parse(JSON.stringify(DEFAULT_PROFILE_WIDGETS));
  }

  // Merge any newly defined widget types that might not exist in an older saved layout
  const existingTypes = new Set(person.widget_layout.map((w) => w.type));
  const merged = [...person.widget_layout];

  DEFAULT_PROFILE_WIDGETS.forEach((def) => {
    if (!existingTypes.has(def.type)) {
      merged.push({
        ...def,
        visible: false, // by default hidden so it can be added from catalog
        order: merged.length,
      });
    }
  });

  return merged.sort((a, b) => a.order - b.order);
}
