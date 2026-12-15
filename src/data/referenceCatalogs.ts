/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  RefCountry,
  RefIdType,
  RefProvince,
  RefCity,
  RefBranch,
  RefProfession,
  RefSpecialty,
} from '../types';

export const SEED_COUNTRIES: RefCountry[] = [
  { id: 'c_ar', code: 'AR', name_es: 'Argentina', name_en: 'Argentina', name_pt: 'Argentina' },
  { id: 'c_uy', code: 'UY', name_es: 'Uruguay', name_en: 'Uruguay', name_pt: 'Uruguai' },
  { id: 'c_br', code: 'BR', name_es: 'Brasil', name_en: 'Brazil', name_pt: 'Brasil' },
  { id: 'c_cl', code: 'CL', name_es: 'Chile', name_en: 'Chile', name_pt: 'Chile' },
  { id: 'c_py', code: 'PY', name_es: 'Paraguay', name_en: 'Paraguay', name_pt: 'Paraguai' },
];

export const SEED_ID_TYPES: RefIdType[] = [
  {
    id: 'id_dni',
    country_id: 'c_ar',
    code: 'DNI',
    category: 'national_id',
    name_es: 'Documento Nacional de Identidad',
    name_en: 'National Identity Document',
    name_pt: 'Documento Nacional de Identidade',
    validation_regex: '^[0-9]{7,8}$',
    sort_order: 1,
  },
  {
    id: 'id_cuit',
    country_id: 'c_ar',
    code: 'CUIT_CUIL',
    category: 'tax_id',
    name_es: 'CUIT / CUIL',
    name_en: 'Tax Identification Number',
    name_pt: 'Identificação Tributária',
    validation_regex: '^[0-9]{11}$',
    sort_order: 2,
  },
];

export const SEED_PROVINCES: RefProvince[] = [
  { id: 'p_mis', country_id: 'c_ar', code: 'MIS', name_es: 'Misiones', name_en: 'Misiones', name_pt: 'Misiones' },
  { id: 'p_caba', country_id: 'c_ar', code: 'CABA', name_es: 'Ciudad Autónoma de Buenos Aires', name_en: 'Buenos Aires City', name_pt: 'Cidade de Buenos Aires' },
  { id: 'p_bue', country_id: 'c_ar', code: 'BUE', name_es: 'Buenos Aires', name_en: 'Buenos Aires', name_pt: 'Buenos Aires' },
  { id: 'p_cba', country_id: 'c_ar', code: 'CBA', name_es: 'Córdoba', name_en: 'Cordoba', name_pt: 'Córdoba' },
  { id: 'p_sfe', country_id: 'c_ar', code: 'SFE', name_es: 'Santa Fe', name_en: 'Santa Fe', name_pt: 'Santa Fé' },
  { id: 'p_mdz', country_id: 'c_ar', code: 'MDZ', name_es: 'Mendoza', name_en: 'Mendoza', name_pt: 'Mendoza' },
];

export const SEED_CITIES: RefCity[] = [
  { id: 'city_pos', province_id: 'p_mis', name: 'Posadas', latitude: -27.3671, longitude: -55.8961 },
  { id: 'city_obe', province_id: 'p_mis', name: 'Oberá', latitude: -27.4871, longitude: -55.1199 },
  { id: 'city_caba', province_id: 'p_caba', name: 'Buenos Aires', latitude: -34.6037, longitude: -58.3816 },
  { id: 'city_sis', province_id: 'p_bue', name: 'San Isidro', latitude: -34.4716, longitude: -58.5284 },
  { id: 'city_mdp', province_id: 'p_bue', name: 'Mar del Plata', latitude: -38.0055, longitude: -57.5562 },
  { id: 'city_cba', province_id: 'p_cba', name: 'Córdoba Capital', latitude: -31.4201, longitude: -64.1888 },
  { id: 'city_ros', province_id: 'p_sfe', name: 'Rosario', latitude: -32.9587, longitude: -60.6930 },
  { id: 'city_mdz', province_id: 'p_mdz', name: 'Mendoza Capital', latitude: -32.8895, longitude: -68.8458 },
];

export const SEED_BRANCHES: RefBranch[] = [
  { id: 'br_salud', name_es: 'Salud y Medicina', name_en: 'Health & Medicine', name_pt: 'Saúde e Medicina', icon_name: 'Stethoscope', slug: 'salud', sort_order: 1 },
  { id: 'br_legal', name_es: 'Legal y Jurídico', name_en: 'Legal & Judicial', name_pt: 'Jurídico', icon_name: 'Scale', slug: 'legal', sort_order: 2 },
  { id: 'br_tec', name_es: 'Técnica e Ingeniería', name_en: 'Tech & Engineering', name_pt: 'Tecnologia e Engenharia', icon_name: 'Cpu', slug: 'tecnica', sort_order: 3 },
  { id: 'br_const', name_es: 'Construcción y Arquitectura', name_en: 'Construction & Architecture', name_pt: 'Construção e Arquitetura', icon_name: 'Building2', slug: 'construccion', sort_order: 4 },
  { id: 'br_psi', name_es: 'Psicología y Bienestar', name_en: 'Psychology & Wellness', name_pt: 'Psicologia e Bem-estar', icon_name: 'Brain', slug: 'bienestar', sort_order: 5 },
  { id: 'br_fin', name_es: 'Finanzas y Contabilidad', name_en: 'Finance & Accounting', name_pt: 'Finanças e Contabilidade', icon_name: 'TrendingUp', slug: 'finanzas', sort_order: 6 },
  { id: 'br_oficios', name_es: 'Oficios Especializados', name_en: 'Skilled Trades', name_pt: 'Ofícios Especializados', icon_name: 'Wrench', slug: 'oficios', sort_order: 7 },
  { id: 'br_edu', name_es: 'Educación y Capacitación', name_en: 'Education', name_pt: 'Educação', icon_name: 'GraduationCap', slug: 'educacion', sort_order: 8 },
];

export const SEED_PROFESSIONS: RefProfession[] = [
  { id: 'prof_cardio', branch_id: 'br_salud', name_es: 'Médico/a Cardiólogo/a', name_en: 'Cardiologist', name_pt: 'Cardiologista', slug: 'cardiologia', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'prof_odonto', branch_id: 'br_salud', name_es: 'Odontólogo/a Integral', name_en: 'Dentist', name_pt: 'Dentista', slug: 'odontologia', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'prof_pediatra', branch_id: 'br_salud', name_es: 'Médico/a Pediatra', name_en: 'Pediatrician', name_pt: 'Pediatra', slug: 'pediatria', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'prof_abog_civil', branch_id: 'br_legal', name_es: 'Abogado/a Civil y Comercial', name_en: 'Civil Lawyer', name_pt: 'Advogado Civil', slug: 'abogacia-civil', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'prof_abog_lab', branch_id: 'br_legal', name_es: 'Abogado/a Laboral', name_en: 'Labor Lawyer', name_pt: 'Advogado Trabalhista', slug: 'abogacia-laboral', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'prof_arqui', branch_id: 'br_const', name_es: 'Arquitecto/a Proyectista', name_en: 'Architect', name_pt: 'Arquiteto', slug: 'arquitectura', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'prof_psico', branch_id: 'br_psi', name_es: 'Lic. en Psicología Clínica', name_en: 'Clinical Psychologist', name_pt: 'Psicólogo Clínico', slug: 'psicologia-clinica', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'prof_conta', branch_id: 'br_fin', name_es: 'Contador/a Público/a', name_en: 'Certified Public Accountant', name_pt: 'Contador', slug: 'contador-publico', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'prof_mecanica', branch_id: 'br_oficios', name_es: 'Mecánico/a Electrónico Automotriz', name_en: 'Auto Mechanic', name_pt: 'Mecânico Automotivo', slug: 'mecanica-automotriz', status: 'active', created_at: '2026-01-01T00:00:00Z' },
];

export const SEED_SPECIALTIES: RefSpecialty[] = [
  { id: 'spec_ecocardio', profession_id: 'prof_cardio', name_es: 'Ecocardiografía Doppler', name_en: 'Doppler Echocardiography', name_pt: 'Ecocardiograma', slug: 'ecocardiografia', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'spec_arritmias', profession_id: 'prof_cardio', name_es: 'Electrocardiografía y Arritmias', name_en: 'Arrhythmia', name_pt: 'Arritmias', slug: 'arritmias', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'spec_implantes', profession_id: 'prof_odonto', name_es: 'Implantología y Prótesis Fijas', name_en: 'Implantology', name_pt: 'Implantodontia', slug: 'implantologia', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'spec_ortodoncia', profession_id: 'prof_odonto', name_es: 'Ortodoncia Invisible', name_en: 'Orthodontics', name_pt: 'Ortodontia', slug: 'ortodoncia', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'spec_tcc', profession_id: 'prof_psico', name_es: 'Terapia Cognitivo Conductual (TCC)', name_en: 'CBT', name_pt: 'TCC', slug: 'terapia-tcc', status: 'active', created_at: '2026-01-01T00:00:00Z' },
  { id: 'spec_sustentable', profession_id: 'prof_arqui', name_es: 'Arquitectura Bioclimática', name_en: 'Bioclimatic Design', name_pt: 'Arquitetura Bioclimática', slug: 'bioclimatica', status: 'active', created_at: '2026-01-01T00:00:00Z' },
];
