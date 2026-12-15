/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { IS_DEMO_MODE } from '../../lib/storage';
import { Person, DisputeDocuments } from '../../types';
import {
  ShieldAlert,
  ShieldCheck,
  FileText,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Clock,
  User,
  Mail,
  Phone,
  Building,
  HelpCircle,
  FileCheck2,
  Search,
  ExternalLink,
  Lock,
} from 'lucide-react';

interface IdentityDisputeViewProps {
  slug?: string;
  onNavigate: (view: string, param?: string) => void;
}

export const IdentityDisputeView: React.FC<IdentityDisputeViewProps> = ({ slug: initialSlug, onNavigate }) => {
  const {
    state,
    currentUser,
    getPersonBySlug,
    submitProfileDispute,
    getPendingDisputeForClaimant,
    ensurePersonHydrated,
    isHydrating,
  } = useApp();

  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialSlug && initialSlug !== 'search' ? initialSlug : null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [isSlugHydrating, setIsSlugHydrating] = useState(false);

  useEffect(() => {
    setSelectedSlug(initialSlug && initialSlug !== 'search' ? initialSlug : null);
  }, [initialSlug]);

  useEffect(() => {
    let active = true;
    if (!selectedSlug) return;
    setIsSlugHydrating(true);
    ensurePersonHydrated(selectedSlug)
      .catch(() => false)
      .finally(() => {
        if (active) setIsSlugHydrating(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSlug, ensurePersonHydrated]);

  const targetPerson = useMemo(() => {
    if (!selectedSlug) return null;
    return getPersonBySlug(selectedSlug) || null;
  }, [selectedSlug, state.persons]);

  // Form Fields
  const [claimantFirstName, setClaimantFirstName] = useState(
    currentUser.name ? currentUser.name.split(' ')[0] : ''
  );
  const [claimantLastName, setClaimantLastName] = useState(
    currentUser.name ? currentUser.name.split(' ').slice(1).join(' ') : ''
  );
  const [claimantEmail, setClaimantEmail] = useState(currentUser.email || '');
  const [claimantPhone, setClaimantPhone] = useState('+54 9 376 400-0000');
  const [claimantDni, setClaimantDni] = useState('');
  const [explanation, setExplanation] = useState('');
  const [swornStatement, setSwornStatement] = useState(false);

  // Documents
  const [documents, setDocuments] = useState<DisputeDocuments>({
    dni_front_url: '',
    dni_back_url: '',
    utility_bill_url: '',
  });
  const [extractionWarnings, setExtractionWarnings] = useState<string[]>([]);
  const [isProcessingDniFront, setIsProcessingDniFront] = useState(false);
  const [isProcessingDniBack, setIsProcessingDniBack] = useState(false);
  const [isProcessingUtility, setIsProcessingUtility] = useState(false);

  const handleDniFrontSelected = async (file: File) => {
    const previewUrl = URL.createObjectURL(file);
    setDocuments((p) => ({ ...p, dni_front_url: previewUrl }));
    setIsProcessingDniFront(true);
    try {
      const { processDocumentClientSide } = await import('../../lib/document-extraction');
      const res = await processDocumentClientSide(file, {
        expectedType: 'dni_argentina',
        declaredDni: claimantDni,
        declaredFullName:
          claimantFirstName && claimantLastName
            ? `${claimantFirstName} ${claimantLastName}`
            : targetPerson
            ? `${targetPerson.first_name} ${targetPerson.last_name}`
            : undefined,
      });
      if (res.warnings && res.warnings.length > 0) {
        setExtractionWarnings((prev) => Array.from(new Set([...prev, ...res.warnings])));
      }
      if (res.fields?.documentNumber && !claimantDni) {
        setClaimantDni(res.fields.documentNumber);
      }
      if (res.fields?.givenNames && !claimantFirstName) {
        setClaimantFirstName(res.fields.givenNames);
      }
      if (res.fields?.surname && !claimantLastName) {
        setClaimantLastName(res.fields.surname);
      }
    } catch (err) {
      console.warn('Silent dispute dni front extraction error:', err);
    } finally {
      setIsProcessingDniFront(false);
    }
  };

  const handleDniBackSelected = async (file: File) => {
    const previewUrl = URL.createObjectURL(file);
    setDocuments((p) => ({ ...p, dni_back_url: previewUrl }));
    setIsProcessingDniBack(true);
    try {
      const { processDocumentClientSide } = await import('../../lib/document-extraction');
      const res = await processDocumentClientSide(file, {
        expectedType: 'dni_argentina',
        declaredDni: claimantDni,
        declaredFullName:
          claimantFirstName && claimantLastName
            ? `${claimantFirstName} ${claimantLastName}`
            : targetPerson
            ? `${targetPerson.first_name} ${targetPerson.last_name}`
            : undefined,
      });
      if (res.warnings && res.warnings.length > 0) {
        setExtractionWarnings((prev) => Array.from(new Set([...prev, ...res.warnings])));
      }
      if (res.fields?.documentNumber && !claimantDni) {
        setClaimantDni(res.fields.documentNumber);
      }
    } catch (err) {
      console.warn('Silent dispute dni back extraction error:', err);
    } finally {
      setIsProcessingDniBack(false);
    }
  };

  const handleUtilityBillSelected = async (file: File) => {
    const previewUrl = URL.createObjectURL(file);
    setDocuments((p) => ({ ...p, utility_bill_url: previewUrl }));
    setIsProcessingUtility(true);
    try {
      const { processDocumentClientSide } = await import('../../lib/document-extraction');
      const res = await processDocumentClientSide(file, {
        expectedType: 'utility_bill',
      });
      if (res.warnings && res.warnings.length > 0) {
        setExtractionWarnings((prev) => Array.from(new Set([...prev, ...res.warnings])));
      }
    } catch (err) {
      console.warn('Silent dispute utility bill extraction error:', err);
    } finally {
      setIsProcessingUtility(false);
    }
  };

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedDisputeId, setSubmittedDisputeId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter candidate profiles if no profile selected
  const searchableProfiles = useMemo(() => {
    return state.persons.filter((p) => {
      if (p.profile_type !== 'professional') return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const fullName = `${p.first_name} ${p.last_name}`.toLowerCase();
      return fullName.includes(q) || p.slug.includes(q);
    });
  }, [state.persons, searchQuery]);

  // Check if claimant already has a pending dispute
  const existingPendingDispute = useMemo(() => {
    if (!targetPerson) return undefined;
    return getPendingDisputeForClaimant(targetPerson.id);
  }, [targetPerson, state.profileDisputes, currentUser]);

  const handleQuickFillDemo = () => {
    if (!targetPerson) return;
    setClaimantFirstName(targetPerson.first_name);
    setClaimantLastName(targetPerson.last_name);
    setClaimantEmail(`legit.${targetPerson.slug}@gmail.com`);
    setClaimantPhone('+54 9 376 488-9900');
    setClaimantDni('28990123');
    setExplanation(
      `Soy el Dr. ${targetPerson.first_name} ${targetPerson.last_name}. Soy el titular legítimo de este perfil civil y profesional. Presento mi DNI civil y constancia oficial para solicitar el traspaso formal y bloqueo de titularidad a mi cuenta.`
    );
    setDocuments({
      dni_front_url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop&q=80',
      dni_back_url: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=80',
      utility_bill_url: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=600&auto=format&fit=crop&q=80',
    });
    setSwornStatement(true);
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPerson) {
      setErrorMessage('Debes seleccionar el perfil a disputar.');
      return;
    }

    if (!swornStatement) {
      setErrorMessage('Debes aceptar la declaración jurada de veracidad de datos.');
      return;
    }

    if (explanation.trim().length < 40) {
      setErrorMessage('Por favor fundamenta tu reclamo con al menos 40 caracteres explicativos.');
      return;
    }

    if (!documents.dni_front_url || !documents.dni_back_url || !documents.utility_bill_url) {
      setErrorMessage('Debes adjuntar los tres documentos probatorios (DNI frente, DNI dorso y factura de servicio).');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await submitProfileDispute({
        target_person_id: targetPerson.id,
        claimant_first_name: claimantFirstName,
        claimant_last_name: claimantLastName,
        claimant_email: claimantEmail,
        claimant_phone: claimantPhone,
        claimant_dni: claimantDni,
        documents,
        explanation,
        extraction_warnings: extractionWarnings,
      });

      if (!result.success) {
        setErrorMessage(result.error || 'Ocurrió un error al registrar la disputa.');
        return;
      }

      setSubmittedDisputeId(result.disputeId || 'disp_created');
    } catch (err) {
      console.error('[IdentityDispute] Error submitting dispute:', err);
      setErrorMessage('Ocurrió un error al registrar la disputa.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // SUCCESS VIEW
  if (submittedDisputeId || existingPendingDispute) {
    const disp = existingPendingDispute || {
      id: submittedDisputeId,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="p-8 rounded-3xl bg-[#131726]/90 border border-purple-500/30 shadow-2xl backdrop-blur-2xl space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="text-center space-y-2">
            <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Ticket: {disp.id}
            </span>
            <h2 className="text-xl font-bold text-white">Disputa de Identidad en Revisión</h2>
            <p className="text-xs text-white/60 max-w-md mx-auto leading-relaxed">
              Tu solicitud de traspaso y verificación de titularidad ha sido registrada correctamente en el sistema de auditoría.
            </p>
          </div>

          {targetPerson && (
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center gap-4 text-xs">
              <img
                src={targetPerson.avatar_url || ''}
                alt={targetPerson.first_name}
                className="w-12 h-12 rounded-xl object-cover ring-1 ring-white/10 shrink-0"
              />
              <div>
                <div className="font-bold text-white text-sm">
                  {targetPerson.first_name} {targetPerson.last_name}
                </div>
                <div className="text-white/50 text-[11px]">Perfil disputado: {targetPerson.slug}</div>
                <div className="text-purple-400 font-mono text-[10.5px] mt-0.5">
                  Estado: En auditoría administrativa (plazo 24-48 hs hábiles)
                </div>
              </div>
            </div>
          )}

          {/* Timeline */}
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3">
            <div className="text-xs font-bold text-white/80">Proceso de resolución legal:</div>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 text-[10px] font-bold">
                  ✓
                </div>
                <div>
                  <div className="text-white font-medium">1. Documentación Recibida</div>
                  <div className="text-[11px] text-white/50">DNI frente, dorso y factura oficial resguardados bajo estricto secreto.</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 text-[10px] font-bold">
                  2
                </div>
                <div>
                  <div className="text-white font-medium">2. Cotejo de Identidad Civil y Padrón</div>
                  <div className="text-[11px] text-white/50">El equipo de administración coteja los datos contra el registro provincial y antecedentes de la cuenta.</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-white/10 text-white/40 flex items-center justify-center shrink-0 text-[10px] font-bold">
                  3
                </div>
                <div>
                  <div className="text-white/60 font-medium">3. Resolución y Transferencia de Titularidad</div>
                  <div className="text-[11px] text-white/40">Al ser aprobada, el perfil se transfiere a tu cuenta, se bloquea su identidad (identity_locked) y se notifica a las partes.</div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            <button
              onClick={() => onNavigate('dashboard')}
              className="w-full sm:flex-1 py-3 px-4 rounded-full bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Ir a Mi Panel de Control</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {targetPerson && (
              <button
                onClick={() => onNavigate('profile', targetPerson.slug)}
                className="w-full sm:w-auto py-3 px-5 rounded-full bg-white/10 hover:bg-white/15 text-white/80 font-semibold text-xs transition-colors cursor-pointer"
              >
                Volver al Perfil
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="p-6 sm:p-8 rounded-3xl bg-[#131726]/80 border border-white/10 shadow-2xl backdrop-blur-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-purple-600 p-0.5 shadow-md">
              <div className="w-full h-full bg-[#080A12] rounded-[14px] flex items-center justify-center text-white font-bold">
                <ShieldAlert className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <div>
              <h2 className="font-bold text-white text-sm sm:text-base flex items-center gap-2">
                <span>Disputa de Identidad y Titularidad</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 font-mono">
                  Camino B
                </span>
              </h2>
              <p className="text-[11px] text-white/50">
                Resolución administrativa para perfiles bloqueados o creados independientemente
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate('search')}
            className="text-xs text-white/50 hover:text-white transition-colors cursor-pointer"
          >
            Cancelar
          </button>
        </div>

        {/* Informative Notice */}
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200/90 leading-relaxed flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold text-amber-300 block">¿Por qué este trámite requiere verificación documental?</span>
            <p className="text-[11.5px] text-white/70">
              Cuando un perfil ya cuenta con titularidad asignada o no proviene directamente del padrón precargado oficial, el sistema previene usurpaciones silenciosas exigiendo acreditación fehaciente de la identidad civil (DNI y servicio a nombre del titular).
            </p>
          </div>
        </div>

        {/* Step 0: If no target profile is selected, let user pick */}
        {!targetPerson && selectedSlug && (isHydrating || isSlugHydrating) && (
          <div className="py-8 text-center space-y-2">
            <div className="w-7 h-7 rounded-full border-2 border-[#7C3AED]/30 border-t-[#06B6D4] animate-spin mx-auto" />
            <p className="text-xs text-white/60">Buscando perfil para disputa...</p>
          </div>
        )}
        {!targetPerson && !(selectedSlug && (isHydrating || isSlugHydrating)) && (
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white">Selecciona el perfil sobre el que deseas reclamar titularidad:</h3>
              <p className="text-xs text-white/60">
                Ingresa el nombre o slug del profesional para iniciar el proceso de disputa formal.
              </p>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="Buscar por nombre o apellido..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-white placeholder:text-white/40 text-xs sm:text-sm focus:border-white/25 focus:outline-none"
              />
              <Search className="w-4 h-4 text-white/40 absolute left-4 top-3.5" />
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {searchableProfiles.map((p) => {
                const mainProf = state.professions.find((pr) => pr.id === p.declared_professions[0]);
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedSlug(p.slug)}
                    className="p-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 transition-all flex items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.avatar_url || ''}
                        alt={p.first_name}
                        className="w-10 h-10 rounded-xl object-cover ring-1 ring-white/10 shrink-0"
                      />
                      <div className="truncate">
                        <div className="font-bold text-white text-xs truncate">
                          {p.first_name} {p.last_name}
                        </div>
                        <div className="text-[11px] text-white/50 truncate">
                          {mainProf?.name_es || 'Profesional'} • {p.slug}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-purple-400 font-semibold group-hover:translate-x-1 transition-transform">
                      Seleccionar →
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Profile Selected Banner */}
        {targetPerson && (
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <img
                src={targetPerson.avatar_url || ''}
                alt={targetPerson.first_name}
                className="w-12 h-12 rounded-xl object-cover ring-1 ring-white/10"
              />
              <div>
                <div className="font-bold text-white text-sm">
                  {targetPerson.first_name} {targetPerson.last_name}
                </div>
                <div className="text-white/50 text-[11px] flex items-center gap-2 mt-0.5">
                  <span>{targetPerson.slug}</span>
                  <span>•</span>
                  <span className="font-mono text-purple-400">
                    {targetPerson.origin === 'seeded' ? 'Padrón Oficial' : 'Registro Directo'}
                  </span>
                  {targetPerson.identity_locked && (
                    <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold">
                      Bloqueado
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedSlug(null)}
              className="text-xs text-purple-400 hover:underline font-medium cursor-pointer"
            >
              Cambiar perfil
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2 backdrop-blur-md">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Dispute Submission Form */}
        {targetPerson && (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Quick Demo Button (dev/demo only) */}
            {IS_DEMO_MODE && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleQuickFillDemo}
                  className="text-[11px] px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 font-semibold border border-purple-500/30 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>Cargar datos de prueba (Simulación)</span>
                </button>
              </div>
            )}

            {/* Section 1: Claimant Info */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-white/90 uppercase tracking-wider flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-purple-400" />
                <span>1. Datos del Reclamante Legítimo</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-semibold text-white/80 block mb-1">Nombre *</label>
                  <input
                    type="text"
                    required
                    value={claimantFirstName}
                    onChange={(e) => setClaimantFirstName(e.target.value)}
                    placeholder="Tu nombre legal"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white font-medium focus:border-white/25 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-white/80 block mb-1">Apellido *</label>
                  <input
                    type="text"
                    required
                    value={claimantLastName}
                    onChange={(e) => setClaimantLastName(e.target.value)}
                    placeholder="Tu apellido legal"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white font-medium focus:border-white/25 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-white/80 block mb-1">DNI (Civil) *</label>
                  <input
                    type="text"
                    required
                    value={claimantDni}
                    onChange={(e) => setClaimantDni(e.target.value)}
                    placeholder="Ej: 28990123"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white font-mono focus:border-white/25 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-semibold text-white/80 block mb-1">Teléfono de Contacto *</label>
                  <input
                    type="text"
                    required
                    value={claimantPhone}
                    onChange={(e) => setClaimantPhone(e.target.value)}
                    placeholder="Ej: +54 9 376 400-0000"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white font-mono focus:border-white/25 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-semibold text-white/80 block mb-1">Correo Electrónico de Contacto *</label>
                  <input
                    type="email"
                    required
                    value={claimantEmail}
                    onChange={(e) => setClaimantEmail(e.target.value)}
                    placeholder="ejemplo@correo.com"
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white focus:border-white/25 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Documentary Evidence */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-white/90 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-purple-400" />
                <span>2. Documentación Civil Probatoria Obligatoria</span>
              </h3>
              <p className="text-[11px] text-white/50 leading-relaxed">
                Adjunta copias nítidas de tu DNI civil y un servicio o impuesto a tu nombre para validar tu residencia y titularidad.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* DNI Frente */}
                <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2 text-xs">
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span>1. DNI Frente *</span>
                    {documents.dni_front_url && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  </div>
                  {documents.dni_front_url ? (
                    <div className="relative group rounded-xl overflow-hidden h-24 border border-white/10">
                      <img
                        src={documents.dni_front_url}
                        alt="DNI Frente"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setDocuments((p) => ({ ...p, dni_front_url: '' }))}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10.5px] font-bold transition-opacity cursor-pointer"
                      >
                        Cambiar
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="dispute-dni-front"
                      className="w-full h-24 rounded-xl border border-dashed border-white/20 hover:border-purple-400/50 bg-white/[0.02] hover:bg-white/[0.05] flex flex-col items-center justify-center gap-1 text-white/50 hover:text-white transition-all cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-purple-400" />
                      <span className="text-[10.5px] font-medium">Subir foto frente</span>
                      {isProcessingDniFront && (
                        <span className="text-[9px] text-purple-300 animate-pulse">Procesando...</span>
                      )}
                    </label>
                  )}
                  <input
                    id="dispute-dni-front"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleDniFrontSelected(file);
                    }}
                    className="hidden"
                  />
                </div>

                {/* DNI Dorso */}
                <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2 text-xs">
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span>2. DNI Dorso *</span>
                    {documents.dni_back_url && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  </div>
                  {documents.dni_back_url ? (
                    <div className="relative group rounded-xl overflow-hidden h-24 border border-white/10">
                      <img
                        src={documents.dni_back_url}
                        alt="DNI Dorso"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setDocuments((p) => ({ ...p, dni_back_url: '' }))}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10.5px] font-bold transition-opacity cursor-pointer"
                      >
                        Cambiar
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="dispute-dni-back"
                      className="w-full h-24 rounded-xl border border-dashed border-white/20 hover:border-purple-400/50 bg-white/[0.02] hover:bg-white/[0.05] flex flex-col items-center justify-center gap-1 text-white/50 hover:text-white transition-all cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-purple-400" />
                      <span className="text-[10.5px] font-medium">Subir foto dorso</span>
                      {isProcessingDniBack && (
                        <span className="text-[9px] text-purple-300 animate-pulse">Procesando...</span>
                      )}
                    </label>
                  )}
                  <input
                    id="dispute-dni-back"
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleDniBackSelected(file);
                    }}
                    className="hidden"
                  />
                </div>

                {/* Factura / Servicio */}
                <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2 text-xs">
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span>3. Factura / Servicio *</span>
                    {documents.utility_bill_url && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  </div>
                  {documents.utility_bill_url ? (
                    <div className="relative group rounded-xl overflow-hidden h-24 border border-white/10">
                      <img
                        src={documents.utility_bill_url}
                        alt="Factura"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setDocuments((p) => ({ ...p, utility_bill_url: '' }))}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10.5px] font-bold transition-opacity cursor-pointer"
                      >
                        Cambiar
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="dispute-utility-bill"
                      className="w-full h-24 rounded-xl border border-dashed border-white/20 hover:border-purple-400/50 bg-white/[0.02] hover:bg-white/[0.05] flex flex-col items-center justify-center gap-1 text-white/50 hover:text-white transition-all cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-purple-400" />
                      <span className="text-[10.5px] font-medium">Subir servicio o impuesto</span>
                      {isProcessingUtility && (
                        <span className="text-[9px] text-purple-300 animate-pulse">Procesando...</span>
                      )}
                    </label>
                  )}
                  <input
                    id="dispute-utility-bill"
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUtilityBillSelected(file);
                    }}
                    className="hidden"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Explanation */}
            <div className="space-y-2 text-xs">
              <label className="font-bold text-white/90 uppercase tracking-wider block">
                3. Fundamento y Explicación del Reclamo *
              </label>
              <textarea
                required
                rows={4}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Explicá detalladamente por qué sos el titular legítimo de este perfil civil y profesional, o las circunstancias del reclamo..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-white text-xs leading-relaxed focus:border-white/25 focus:outline-none placeholder:text-white/30"
              />
              <div className="text-[11px] text-white/40 text-right font-mono">
                {explanation.trim().length} / mín. 40 caracteres
              </div>
            </div>

            {/* Section 4: Sworn Declaration */}
            <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 flex items-start gap-3 text-xs">
              <input
                type="checkbox"
                id="sworn"
                required
                checked={swornStatement}
                onChange={(e) => setSwornStatement(e.target.checked)}
                className="mt-1 rounded accent-purple-500 cursor-pointer"
              />
              <label htmlFor="sworn" className="text-white/80 leading-relaxed cursor-pointer select-none">
                <strong>Declaración Jurada:</strong> Declaro bajo juramento que toda la información y documentación aportada es auténtica, verídica y corresponde a mi persona civil. Entiendo que la falsificación de identidad constituye delito penal conforme a las leyes de la República Argentina.
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-amber-500 via-purple-600 to-indigo-600 hover:opacity-95 text-white font-bold text-xs shadow-lg shadow-purple-600/20 transition-transform hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>Presentar Disputa de Identidad para Revisión</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
