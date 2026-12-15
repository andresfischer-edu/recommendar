/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { EndorsementScores } from '../types';

export interface MetricDefinition {
  key: keyof EndorsementScores;
  label: string;
  shortLabel: string;
  description: string;
  iconName: string;
}

export const METRIC_DEFINITIONS: MetricDefinition[] = [
  {
    key: 'punctuality',
    label: 'Puntualidad y Cumplimiento',
    shortLabel: 'Puntualidad',
    description: 'Respeto riguroso de los tiempos, citas acordadas y plazos comprometidos.',
    iconName: 'Clock',
  },
  {
    key: 'communication',
    label: 'Claridad en la Comunicación',
    shortLabel: 'Comunicación',
    description: 'Explicaciones comprensibles, escucha activa y respuesta oportuna.',
    iconName: 'MessageSquare',
  },
  {
    key: 'price_quality',
    label: 'Relación Precio / Calidad',
    shortLabel: 'Precio/Calidad',
    description: 'Equilibrio justo entre el valor cobrado y el servicio prestado.',
    iconName: 'Scale',
  },
  {
    key: 'effectiveness',
    label: 'Efectividad y Resultados',
    shortLabel: 'Efectividad',
    description: 'Capacidad de resolver el problema o necesidad planteada con éxito.',
    iconName: 'CheckCircle2',
  },
  {
    key: 'treatment',
    label: 'Trato Humano y Empatía',
    shortLabel: 'Trato Humano',
    description: 'Calidez, respeto, contención y cordialidad profesional.',
    iconName: 'HeartHandshake',
  },
  {
    key: 'transparency',
    label: 'Transparencia y Honestidad',
    shortLabel: 'Transparencia',
    description: 'Claridad en presupuestos, alcances y diagnósticos sin sorpresas.',
    iconName: 'ShieldCheck',
  },
  {
    key: 'expertise',
    label: 'Idoneidad y Conocimiento Técnico',
    shortLabel: 'Idoneidad',
    description: 'Sólida formación, actualización constante y precisión técnica.',
    iconName: 'Award',
  },
  {
    key: 'availability',
    label: 'Disponibilidad y Accesibilidad',
    shortLabel: 'Disponibilidad',
    description: 'Facilidad para contactar, coordinar citas y gestionar urgencias.',
    iconName: 'CalendarCheck',
  },
  {
    key: 'organization',
    label: 'Organización e Instalaciones',
    shortLabel: 'Organización',
    description: 'Orden del espacio de trabajo, higiene y gestión administrativa.',
    iconName: 'Layers',
  },
  {
    key: 'retention',
    label: 'Fidelización y Recomendación',
    shortLabel: 'Fidelización',
    description: 'Índice de certeza con el que volvería a contratar y recomendar a otros.',
    iconName: 'Sparkles',
  },
];

export const DAYS_OF_WEEK = [
  { value: 1, label: 'Lunes', short: 'Lun' },
  { value: 2, label: 'Martes', short: 'Mar' },
  { value: 3, label: 'Miércoles', short: 'Mié' },
  { value: 4, label: 'Jueves', short: 'Jue' },
  { value: 5, label: 'Viernes', short: 'Vie' },
  { value: 6, label: 'Sábado', short: 'Sáb' },
  { value: 0, label: 'Domingo', short: 'Dom' },
];

export const PAYMENT_METHOD_OPTIONS = [
  { type: 'efectivo', label: 'Efectivo' },
  { type: 'transferencia', label: 'Transferencia bancaria / Alias' },
  { type: 'debito', label: 'Tarjeta de Débito' },
  { type: 'credito', label: 'Tarjeta de Crédito' },
  { type: 'mercadopago', label: 'MercadoPago / Billeteras' },
  { type: 'qr', label: 'Pago QR interoperable' },
  { type: 'obra_social', label: 'Obras Sociales y Prepagas' },
];

export const COMMON_HEALTH_COVERAGES = [
  'OSDE',
  'Swiss Medical',
  'Galeno',
  'Medifé',
  'IOMA',
  'PAMI',
  'Omint',
  'Sancor Salud',
  'IPS Misiones',
  'Federada Salud',
  'Particular con reintegro',
];
