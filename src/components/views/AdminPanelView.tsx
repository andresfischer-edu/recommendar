/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { checkAdminSession, adminSignStorageUrl } from '../../lib/adminAuth';
import {
  ShieldCheck,
  Building2,
  GraduationCap,
  CreditCard,
  CheckCircle2,
  XCircle,
  FileText,
  AlertTriangle,
  ExternalLink,
  Sparkles,
  ArrowRight,
  Clock,
  UserCheck,
  ShieldAlert,
  Lock,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { PersonVerificationDoc } from '../../types';

function docDisplayType(doc: Pick<PersonVerificationDoc, 'document_type' | 'doc_type'>): string {
  return doc.document_type === 'id_front'
    ? 'DNI FRENTE'
    : doc.document_type === 'id_back'
    ? 'DNI DORSO'
    : doc.document_type === 'license_or_degree'
    ? 'MATRÍCULA / TÍTULO'
    : ((doc.document_type || doc.doc_type || 'DOCUMENTO') as string).toString().toUpperCase();
}

function statusBadgeClasses(status: string): string {
  return status === 'approved'
    ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
    : status === 'rejected'
    ? 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
    : 'bg-amber-500/10 text-amber-300 border border-amber-500/30';
}

interface AdminPanelViewProps {
  onNavigate: (view: string, param?: string) => void;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({ onNavigate }) => {
  const {
    state,
    currentUser,
    isAdmin,
    loginUser,
    logoutUser,
    approvePersonDoc,
    rejectPersonDoc,
    approvePlaceVerification,
    approveProfession,
    updatePersonPlan,
    resolveProfileDispute,
    premiumRequests,
    approvePremiumRequest,
    rejectPremiumRequest,
    refreshAdminVerifications,
    refreshAdminPlaceVerifications,
    privacyDeletionRequests,
    refreshAdminPremiumRequests,
    refreshAdminDisputes,
    refreshAdminDeletionRequests,
    resolvePrivacyDeletionRequest,
  } = useApp();

  const [adminTab, setAdminTab] = useState<'docs' | 'disputes' | 'places' | 'professions' | 'plans'>('docs');
  const [rejectReason, setRejectReason] = useState('');
  const [selectedDocForReject, setSelectedDocForReject] = useState<string | null>(null);
  const [disputeNotes, setDisputeNotes] = useState<Record<string, string>>({});

  // Admin login state (server-verified, HttpOnly cookie)
  const [adminPassword, setAdminPassword] = useState('');
  const [isAdminLoggingIn, setIsAdminLoggingIn] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);

  // Defense-in-depth: always re-validate the admin session against the server on
  // mount — a stale/forged client-side 'admin' role must never render admin tools.
  React.useEffect(() => {
    let cancelled = false;
    checkAdminSession().then((session) => {
      if (cancelled) return;
      if (!session.isAdmin) {
        console.warn('[AdminPanel] Admin session invalid on mount - downgrading.');
        logoutUser();
      } else {
        // Mirror the real cross-user queues (client anon role is owner-only).
        refreshAdminVerifications();
        refreshAdminPlaceVerifications();
        refreshAdminPremiumRequests();
        refreshAdminDisputes();
        refreshAdminDeletionRequests();
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-mirror the real queue once an admin session is actually established
  // (login can happen inside this panel, after the mount effect already ran).
  React.useEffect(() => {
    if (isAdmin) {
      refreshAdminVerifications();
      refreshAdminPlaceVerifications();
      refreshAdminPremiumRequests();
      refreshAdminDisputes();
      refreshAdminDeletionRequests();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const [refreshing, setRefreshing] = React.useState(false);
  const handleRefreshQueues = async () => {
    if (!isAdmin || refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([
        refreshAdminVerifications(),
        refreshAdminPlaceVerifications(),
        refreshAdminPremiumRequests(),
        refreshAdminDisputes(),
        refreshAdminDeletionRequests(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  // Refresh the queues every time the active tab changes so newly uploaded
  // documents appear without requiring a full page reload.
  React.useEffect(() => {
    if (
      isAdmin &&
      (adminTab === 'docs' || adminTab === 'disputes' || adminTab === 'places' || adminTab === 'plans')
    ) {
      void handleRefreshQueues();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminTab, isAdmin]);

  // Light-poll the queues while the panel stays open so pending documents
  // uploaded from another tab/window surface within a few seconds.
  React.useEffect(() => {
    if (!isAdmin) return;
    const t = setInterval(() => {
      refreshAdminVerifications();
      refreshAdminPlaceVerifications();
      refreshAdminPremiumRequests();
      refreshAdminDisputes();
      refreshAdminDeletionRequests();
    }, 20000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  // Individual documents are persisted as one row per file; the queue must show
  // ONE entry per person, with all their documents inside. We group by person
  // (ordered by most recent activity) and drop exact-duplicate re-uploads of
  // the same (person, type, file) so repeated uploads don't fill the queue.
  const verificationGroups = React.useMemo(() => {
    const latestByKey = new Map<string, PersonVerificationDoc>();
    const personActivity = new Map<string, string>();
    for (const doc of state.personVerificationDocs) {
      const key = `${doc.person_id}::${doc.document_type || doc.doc_type || ''}::${doc.file_url}`;
      const existing = latestByKey.get(key);
      if (!existing || (doc.created_at || '') >= (existing.created_at || '')) latestByKey.set(key, doc);
      const prevAct = personActivity.get(doc.person_id) || '';
      if ((doc.created_at || '') >= prevAct) personActivity.set(doc.person_id, doc.created_at || '');
    }
    const typeRank: Record<string, number> = { id_front: 0, id_back: 1, license_or_degree: 2 };
    const personIds = [...personActivity.keys()].sort((a, b) =>
      (personActivity.get(b) || '').localeCompare(personActivity.get(a) || '')
    );
    return personIds.map((pid) => ({
      person: state.persons.find((p) => p.id === pid),
      docs: [...latestByKey.values()]
        .filter((d) => d.person_id === pid)
        .sort((a, b) => {
          const ra = typeRank[a.document_type as string] ?? 99;
          const rb = typeRank[b.document_type as string] ?? 99;
          if (ra !== rb) return ra - rb;
          return (b.created_at || '').localeCompare(a.created_at || '');
        }),
    }));
  }, [state.personVerificationDocs, state.persons]);

  const [previewDoc, setPreviewDoc] = useState<{ src: string; title: string; isPdf?: boolean; cleanup?: () => void } | null>(null);
  const [deletionBusyId, setDeletionBusyId] = useState<string | null>(null);

  const isRenderablePreviewUrl = (url?: string | null): boolean =>
    typeof url === 'string' &&
    !/\.pdf(\?|$)/i.test(url) &&
    (url.startsWith('data:image/') || url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:'));

  // Browsers block top-level navigation to `data:` URLs (blank tab). Open the
  // document inline in a modal instead. `storage://` URIs are signed on demand
  // through the admin proxy; PDF data-URLs are resolved to a blob URL for <iframe>.
  const openDocumentPreview = async (src: string, title: string) => {
    let resolvedSrc = src;
    if (typeof resolvedSrc === 'string' && resolvedSrc.startsWith('storage://')) {
      const signedRes = await adminSignStorageUrl(resolvedSrc);
      if (!signedRes.success || !signedRes.signedUrl) {
        setPreviewDoc({ src: '', title: `${title} — Error al firmar archivo privado` });
        return;
      }
      resolvedSrc = signedRes.signedUrl;
    }

    const isPdf =
      typeof resolvedSrc === 'string' &&
      (resolvedSrc.startsWith('data:application/pdf') || /\.pdf(\?|$)/i.test(resolvedSrc));

    if (typeof resolvedSrc === 'string' && resolvedSrc.startsWith('data:application/pdf')) {
      try {
        const res = await fetch(resolvedSrc);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        setPreviewDoc({ src: url, title, isPdf: true, cleanup: () => URL.revokeObjectURL(url) });
        return;
      } catch {
        // fall through to a plain preview attempt below
      }
    }
    setPreviewDoc({ src: resolvedSrc, title, isPdf });
  };

  const closePreview = React.useCallback(() => {
    setPreviewDoc((prev) => {
      prev?.cleanup?.();
      return null;
    });
  }, []);

  React.useEffect(() => {
    if (!previewDoc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePreview();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewDoc, closePreview]);

  // If current session is not admin, show restricted banner with a real login form
  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mx-auto">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white">Panel de Administración Restringido</h2>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          Se requieren privilegios de Super Administrador para auditar documentos de identidad, verificar matrículas y homologar establecimientos.
        </p>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setAdminLoginError(null);
            setIsAdminLoggingIn(true);
            const res = await loginUser('admin', adminPassword);
            setIsAdminLoggingIn(false);
            if (!res.success) {
              setAdminLoginError(res.error || 'Credenciales de administrador incorrectas.');
            } else {
              setAdminPassword('');
            }
          }}
          className="w-full max-w-xs mx-auto space-y-3 pt-2"
        >
          <div className="relative">
            <input
              type="password"
              required
              placeholder="Contraseña de administrador"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder:text-white/30 focus:outline-none focus:border-purple-500/70"
            />
            <Lock className="w-3.5 h-3.5 text-white/40 absolute left-3 top-3" />
          </div>
          {adminLoginError && <p className="text-xs text-rose-400">{adminLoginError}</p>}
          <button
            type="submit"
            disabled={isAdminLoggingIn}
            className="w-full px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white text-xs font-semibold shadow-lg shadow-purple-600/30 transition-transform hover:scale-105 flex items-center justify-center gap-2"
          >
            {isAdminLoggingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            Ingresar como Super Admin
          </button>
        </form>
      </div>
    );
  }

  const pendingDocs = state.personVerificationDocs.filter((d) => d.status === 'pending');
  const pendingPlaces = state.placeVerifications.filter((p) => p.status === 'pending');
  const pendingProfessions = state.professions.filter((p) => p.status === 'pending');
  const pendingDisputes = (state.profileDisputes || []).filter((d) => d.status === 'pending');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Panel de Control y Verificación</h1>
            <p className="text-xs text-slate-400">
              Validación de Nivel 2, homologación de padrones y moderación de catálogo
            </p>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40">
          Super Admin Activo
        </span>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto text-xs font-medium">
        <button
          onClick={() => setAdminTab('docs')}
          className={`px-4 py-2 rounded-xl flex items-center gap-2 transition-all ${
            adminTab === 'docs'
              ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40 font-semibold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          Documentos Nivel 2 ({pendingDocs.length})
        </button>

        <button
          onClick={() => setAdminTab('disputes')}
          className={`px-4 py-2 rounded-xl flex items-center gap-2 transition-all ${
            adminTab === 'disputes'
              ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40 font-semibold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Disputas de Identidad ({pendingDisputes.length})
        </button>

        <button
          onClick={() => setAdminTab('places')}
          className={`px-4 py-2 rounded-xl flex items-center gap-2 transition-all ${
            adminTab === 'places'
              ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40 font-semibold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Lugares ({pendingPlaces.length})
        </button>

        <button
          onClick={() => setAdminTab('professions')}
          className={`px-4 py-2 rounded-xl flex items-center gap-2 transition-all ${
            adminTab === 'professions'
              ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40 font-semibold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          Profesiones Nuevas ({pendingProfessions.length})
        </button>

        <button
          onClick={() => setAdminTab('plans')}
          className={`px-4 py-2 rounded-xl flex items-center gap-2 transition-all ${
            adminTab === 'plans'
              ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40 font-semibold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          Planes y Asignaciones
        </button>
      </div>

      {/* TAB 1: IDENTITY DOCS QUEUE (Nivel 2) */}
      {adminTab === 'docs' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">Cola de Verificación de Identidad (Nivel 2)</h3>
              <p className="text-xs text-slate-400">
                Aprobar frente y dorso del DNI otorga <code>verification_level = 2</code> con insignia verde oficial; las matrículas y títulos validan credenciales individuales.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefreshQueues}
              disabled={refreshing}
              className="shrink-0 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 hover:text-white text-xs font-semibold flex items-center gap-2 transition-colors border border-white/10 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Recargando...' : 'Recargar cola'}</span>
            </button>
          </div>

          {verificationGroups.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 text-center text-xs text-slate-400">
              No hay documentos de verificación cargados.
            </div>
          ) : (
            <div className="space-y-4">
              {verificationGroups.map(({ person, docs }) => {
                const identity = state.personIdentities.find((i) => i.person_id === person?.id);
                const pendingCount = docs.filter((d) => d.status === 'pending').length;

                return (
                  <div
                    key={person?.id || docs[0]?.id}
                    className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3"
                  >
                    {/* Person header — one queue entry per professional */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        {person?.avatar_url ? (
                          <img
                            src={person.avatar_url}
                            alt={person.first_name}
                            className="w-10 h-10 rounded-xl object-cover ring-1 ring-slate-700 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                            <UserCheck className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-white text-sm">
                              {person ? `${person.first_name} ${person.last_name}` : 'Profesional'}
                            </h4>
                            {person?.slug && (
                              <span className="text-slate-500 font-mono text-[10px]">{person.slug}</span>
                            )}
                          </div>
                          <p className="text-slate-400 text-[11px]">
                            {docs.length} documento{docs.length === 1 ? '' : 's'} • {pendingCount} pendiente{pendingCount === 1 ? '' : 's'} de dictamen
                          </p>
                        </div>
                      </div>
                      <div className="text-slate-400 font-mono text-[11px] shrink-0">
                        DNI:{' '}
                        <strong>
                          {docs
                            .map(
                              (d) =>
                                (d.extracted_metadata as Record<string, any> | null)?.fields?.documentNumber ||
                                (d.extracted_metadata as Record<string, any> | null)?.documentNumber
                            )
                            .find(Boolean) ||
                            identity?.national_id_raw ||
                            'Protegido (hash)'}
                        </strong>
                      </div>
                    </div>

                    {/* Documents belonging to this person */}
                    <div className="space-y-2">
                      {docs.map((doc) => {
                        const displayUrl = doc.preview_url || doc.file_url;
                        const isThumbnail = isRenderablePreviewUrl(displayUrl);
                        const previewTitle = `${person ? `${person.first_name} ${person.last_name}` : 'Profesional'} — ${docDisplayType(doc)}`;

                        return (
                          <div
                            key={doc.id}
                            className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {isThumbnail ? (
                                <img
                                  src={displayUrl}
                                  alt={docDisplayType(doc)}
                                  className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0"
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-lg bg-slate-800/60 border border-slate-700 flex items-center justify-center text-slate-400 shrink-0">
                                  <FileText className="w-5 h-5" />
                                </div>
                              )}
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono text-[11px] font-bold text-slate-300">
                                    {docDisplayType(doc)}
                                  </span>
                                  <span className={`px-2 py-0.2 rounded text-[10px] font-semibold uppercase ${statusBadgeClasses(doc.status)}`}>
                                    {doc.status}
                                  </span>
                                  <span className="text-slate-500 text-[10px]">
                                    {new Date(doc.created_at).toLocaleDateString('es-AR')}
                                  </span>
                                </div>
                                {doc.rejection_reason && (
                                  <p className="text-rose-400 text-[11px]">
                                    Motivo de rechazo: {doc.rejection_reason}
                                  </p>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openDocumentPreview(doc.file_url, previewTitle)}
                                  className="text-indigo-400 hover:underline flex items-center gap-1 text-[11px] cursor-pointer"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Inspeccionar Documento Digital Adjunto (PDF/Imagen)
                                </button>
                              </div>
                            </div>

                            {doc.status === 'pending' && (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  onClick={() => {
                                    approvePersonDoc(doc.id);
                                    setTimeout(() => refreshAdminVerifications(), 400);
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 transition-colors shadow-md"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  {doc.document_type === 'license_or_degree' ? 'Aprobar Credencial' : 'Aprobar DNI'}
                                </button>

                                <button
                                  onClick={() => setSelectedDocForReject(doc.id)}
                                  className="px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-xs font-semibold flex items-center gap-1 transition-colors"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Rechazar
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Reject Reason Dialog */}
          {selectedDocForReject && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
              <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
                <h3 className="text-sm font-bold text-white">Rechazar Documento de Verificación</h3>
                <p className="text-xs text-slate-400">
                  Indica la causa para notificar al profesional:
                </p>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Ej: La imagen de la matrícula no es legible o se encuentra vencida."
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setSelectedDocForReject(null)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => {
                      rejectPersonDoc(selectedDocForReject, rejectReason);
                      setSelectedDocForReject(null);
                      setRejectReason('');
                      setTimeout(() => refreshAdminVerifications(), 400);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                  >
                    Confirmar Rechazo
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: IDENTITY DISPUTES (Camino B) */}
      {adminTab === 'disputes' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
              <span>Disputas de Titularidad e Identidad Civil ({pendingDisputes.length} pendientes)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Revisión probatoria de identidad civil para perfiles bloqueados o creados independientemente. Al aprobar, la titularidad del perfil se transfiere al reclamante, se activa el bloqueo de identidad (<code>identity_locked = true</code>) y se asienta en el log de auditoría.
            </p>
          </div>

          {/* Pending Disputes List */}
          {pendingDisputes.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 text-center text-xs text-slate-400">
              No hay disputas de identidad pendientes de resolución en este momento.
            </div>
          ) : (
            <div className="space-y-6">
              {pendingDisputes.map((dispute) => {
                const targetPerson = state.persons.find((p) => p.id === dispute.target_person_id);
                const notes = disputeNotes[dispute.id] || '';

                return (
                  <div
                    key={dispute.id}
                    className="p-6 rounded-2xl bg-slate-900/80 border border-amber-500/30 space-y-5"
                  >
                    {/* Header bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Disputa: {dispute.id}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(dispute.created_at).toLocaleString('es-AR')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400">Estado:</span>
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-500/20 text-amber-300">
                          Pendiente de Dictamen
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {/* Target Person Profile Info */}
                      <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2 text-xs">
                        <div className="font-bold text-slate-300 uppercase tracking-wider text-[10.5px]">
                          Perfil Objetivo en Disputa
                        </div>
                        {targetPerson ? (
                          <div className="flex items-center gap-3 pt-1">
                            <img
                              src={targetPerson.avatar_url || ''}
                              alt={targetPerson.first_name}
                              className="w-12 h-12 rounded-xl object-cover ring-1 ring-slate-800"
                            />
                            <div>
                              <div className="font-bold text-white text-sm">
                                {targetPerson.first_name} {targetPerson.last_name}
                              </div>
                              <div className="text-slate-400 text-[11px]">Slug: {targetPerson.slug}</div>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-purple-500/20 text-purple-300">
                                  Origen: {targetPerson.origin === 'seeded' ? 'Padrón Oficial' : 'Registro Directo'}
                                </span>
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300">
                                  Bloqueado: {targetPerson.identity_locked ? 'Sí' : 'No'}
                                </span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="text-rose-400">Perfil ID {dispute.target_person_id} no encontrado</div>
                        )}
                      </div>

                      {/* Claimant Details */}
                      <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2 text-xs">
                        <div className="font-bold text-slate-300 uppercase tracking-wider text-[10.5px]">
                          Datos del Reclamante Civil
                        </div>
                        <div className="space-y-1 pt-1 text-slate-300">
                          <div>
                            <strong>Nombre legal:</strong> {dispute.claimant_first_name} {dispute.claimant_last_name}
                          </div>
                          <div>
                            <strong>DNI Civil:</strong> <span className="font-mono text-purple-300 font-bold" title="Hash SHA-256 del DNI civil (el número original no se almacena)">{dispute.claimant_dni.slice(0, 12)}…</span>
                          </div>
                          <div>
                            <strong>Correo de contacto:</strong> {dispute.claimant_email}
                          </div>
                          <div>
                            <strong>Teléfono:</strong> {dispute.claimant_phone}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Explanation */}
                    <div className="space-y-1.5 text-xs">
                      <div className="font-bold text-slate-300 uppercase tracking-wider text-[10.5px]">
                        Fundamento y Declaración del Reclamante
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-200 text-xs italic leading-relaxed">
                        "{dispute.explanation}"
                      </div>
                    </div>

                    {/* Document Previews */}
                    <div className="space-y-2 text-xs">
                      <div className="font-bold text-slate-300 uppercase tracking-wider text-[10.5px]">
                        Documentación Civil Aportada
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* DNI Frente */}
                        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                          <span className="font-semibold text-slate-300 block text-[11px]">1. DNI Frente</span>
                          {(() => {
                            const src = dispute.documents_preview?.dni_front_url || dispute.documents.dni_front_url || '';
                            return (
                              <button
                                type="button"
                                onClick={() =>
                                  openDocumentPreview(src || dispute.documents.dni_front_url || '', 'DNI Frente — Disputa de identidad')
                                }
                                className="block w-full h-28 rounded-lg overflow-hidden border border-slate-800 hover:border-purple-500/50 transition-colors relative group cursor-pointer bg-slate-900"
                              >
                                {isRenderablePreviewUrl(src) ? (
                                  <img
                                    src={src}
                                    alt="DNI Frente"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-400 text-[10px]">
                                    <FileText className="w-5 h-5 text-purple-400" />
                                    <span>Archivo privado (Storage)</span>
                                  </div>
                                )}
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10.5px] font-semibold gap-1 transition-opacity">
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  Ver archivo
                                </div>
                              </button>
                            );
                          })()}
                        </div>

                        {/* DNI Dorso */}
                        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                          <span className="font-semibold text-slate-300 block text-[11px]">2. DNI Dorso</span>
                          {(() => {
                            const src = dispute.documents_preview?.dni_back_url || dispute.documents.dni_back_url || '';
                            return (
                              <button
                                type="button"
                                onClick={() =>
                                  openDocumentPreview(src || dispute.documents.dni_back_url || '', 'DNI Dorso — Disputa de identidad')
                                }
                                className="block w-full h-28 rounded-lg overflow-hidden border border-slate-800 hover:border-purple-500/50 transition-colors relative group cursor-pointer bg-slate-900"
                              >
                                {isRenderablePreviewUrl(src) ? (
                                  <img
                                    src={src}
                                    alt="DNI Dorso"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-400 text-[10px]">
                                    <FileText className="w-5 h-5 text-purple-400" />
                                    <span>Archivo privado (Storage)</span>
                                  </div>
                                )}
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10.5px] font-semibold gap-1 transition-opacity">
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  Ver archivo
                                </div>
                              </button>
                            );
                          })()}
                        </div>

                        {/* Factura / Servicio */}
                        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                          <span className="font-semibold text-slate-300 block text-[11px]">3. Factura / Servicio</span>
                          {(() => {
                            const src = dispute.documents_preview?.utility_bill_url || dispute.documents.utility_bill_url || '';
                            return (
                              <button
                                type="button"
                                onClick={() =>
                                  openDocumentPreview(src || dispute.documents.utility_bill_url || '', 'Factura / Servicio — Disputa de identidad')
                                }
                                className="block w-full h-28 rounded-lg overflow-hidden border border-slate-800 hover:border-purple-500/50 transition-colors relative group cursor-pointer bg-slate-900"
                              >
                                {isRenderablePreviewUrl(src) ? (
                                  <img
                                    src={src}
                                    alt="Factura de servicio"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-400 text-[10px]">
                                    <FileText className="w-5 h-5 text-purple-400" />
                                    <span>Archivo privado (Storage)</span>
                                  </div>
                                )}
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10.5px] font-semibold gap-1 transition-opacity">
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  Ver archivo
                                </div>
                              </button>
                            );
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Admin Resolution Notes & Actions */}
                    <div className="pt-3 border-t border-slate-800 space-y-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-300 block mb-1">
                          Observaciones y Dictamen Administrativo (quedará registrado en auditoría):
                        </label>
                        <input
                          type="text"
                          value={notes}
                          onChange={(e) =>
                            setDisputeNotes((prev) => ({ ...prev, [dispute.id]: e.target.value }))
                          }
                          placeholder="Ej: Documentación civil cotejada fehacientemente contra DNI y padrón provincial. Titularidad transferida."
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-purple-500/50 focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                        <button
                          onClick={() => {
                            const noteText = notes.trim() || 'Disputa rechazada por falta de congruencia documental.';
                            resolveProfileDispute(dispute.id, 'reject', noteText);
                          }}
                          className="px-4 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Rechazar Disputa</span>
                        </button>

                        <button
                          onClick={() => {
                            const noteText = notes.trim() || 'Documentación fehaciente validada. Titularidad civil transferida con éxito.';
                            resolveProfileDispute(dispute.id, 'approve', noteText);
                          }}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md transition-transform hover:scale-105 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Aprobar y Transferir Titularidad</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Audit Log / Historical Disputed Profiles */}
          <div className="pt-6 border-t border-slate-800 space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-400" />
              <span>Registro de Auditoría de Disputas ({state.disputeAuditLogs.length} eventos)</span>
            </h4>

            {state.disputeAuditLogs.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 text-xs text-slate-500 text-center">
                Aún no se han resuelto disputas en el historial.
              </div>
            ) : (
              <div className="space-y-2">
                {state.disputeAuditLogs.map((log) => {
                  const target = state.persons.find((p) => p.id === log.target_person_id);
                  return (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase font-mono ${
                              log.action === 'approved_transfer' || log.action === 'approved'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            }`}
                          >
                            {log.action === 'approved_transfer' ? 'Transferencia Aprobada' : log.action === 'rejected' ? 'Rechazada' : log.action}
                          </span>
                          <span className="text-white font-semibold">
                            {target ? `${target.first_name} ${target.last_name}` : log.target_person_id}
                          </span>
                          <span className="text-slate-400 text-[11px] font-mono">({log.dispute_id})</span>
                        </div>
                        <p className="text-slate-400 text-[11px] mt-1">
                          Resolución: "{log.notes}"
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-slate-400 text-[10.5px] font-mono">
                          {new Date(log.created_at).toLocaleString('es-AR')}
                        </div>
                        <div className="text-purple-400 text-[10.5px]">Por: {log.performed_by}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right to be Forgotten / Privacy Deletion Requests */}
          <div className="pt-6 border-t border-slate-800 space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <span>
                Solicitudes de Derecho al Olvido / Privacidad (
                {privacyDeletionRequests.filter((r) => r.status === 'pending').length} pendientes)
              </span>
            </h4>

            {privacyDeletionRequests.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 text-xs text-slate-500 text-center">
                No hay solicitudes de supresión registradas mediante canal legal/DPO.
              </div>
            ) : (
              <div className="space-y-2.5">
                {privacyDeletionRequests.map((req) => {
                  const target = req.target_person_id
                    ? state.persons.find((p) => p.id === req.target_person_id)
                    : undefined;
                  const isBusy = deletionBusyId === req.id;
                  return (
                    <div
                      key={req.id}
                      className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-rose-300">{req.ticket_ref}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                              req.status === 'approved_deleted'
                                ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                                : req.status === 'rejected'
                                ? 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
                                : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {req.status}
                          </span>
                          <span className="text-white font-semibold">{req.requester_name}</span>
                          <span className="text-slate-400 font-mono">({req.requester_email})</span>
                        </div>
                        <div className="text-slate-400 text-[11px]">
                          Identificador: <span className="font-mono">{req.profile_url_or_dni_hash.slice(0, 32)}</span>
                          {target ? ` • Perfil: ${target.first_name} ${target.last_name} (${target.slug})` : req.target_person_id ? ` • Perfil ID: ${req.target_person_id}` : ' • Sin perfil vinculado automáticamente'}
                        </div>
                        {req.reason && <p className="text-slate-300 italic text-[11px]">"{req.reason}"</p>}
                      </div>

                      {req.status === 'pending' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setDeletionBusyId(req.id);
                              await resolvePrivacyDeletionRequest(req.id, 'approve', 'Supresión ejecutada por administración.');
                              setDeletionBusyId(null);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Aprobar y Purgar</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setDeletionBusyId(req.id);
                              await resolvePrivacyDeletionRequest(req.id, 'reject', 'Solicitud rechazada por falta de acreditación.');
                              setDeletionBusyId(null);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Rechazar</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PLACES VERIFICATION */}
      {adminTab === 'places' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-white">Verificaciones de Establecimientos</h3>
            <p className="text-xs text-slate-400">
              Validar habilitaciones comerciales, contratos de locación y servicios médicos.
            </p>
          </div>

          <div className="space-y-3">
            {state.placeVerifications.map((pv) => {
              const place = state.places.find((p) => p.id === pv.place_id);

              return (
                <div
                  key={pv.id}
                  className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-white text-sm">{place?.name || 'Establecimiento'}</h4>
                      <span
                        className={`px-2 py-0.2 rounded text-[10px] font-semibold uppercase ${
                          pv.status === 'approved'
                            ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {pv.status}
                      </span>
                    </div>

                    <div className="text-slate-400 font-mono text-[11px]">
                      Documento: <strong>{pv.document_type || '—'}</strong> • Puntos:{' '}
                      <strong className="text-emerald-400">+{pv.score_awarded} pts</strong>
                    </div>

                    {pv.reviewed_by && (
                      <div className="text-slate-400 text-[11px]">
                        Revisado por: <strong>{pv.reviewed_by}</strong>
                        {pv.reviewed_at && <> • {new Date(pv.reviewed_at).toLocaleString('es-AR')}</>}
                      </div>
                    )}

                    <div className="text-slate-400 text-[11px]">
                      Solicitada: {new Date(pv.created_at).toLocaleString('es-AR')}
                    </div>
                  </div>

                  {pv.status === 'pending' && (
                    <button
                      onClick={() => {
                        approvePlaceVerification(pv.id);
                        setTimeout(() => refreshAdminPlaceVerifications(), 400);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 transition-colors shadow-md"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Aprobar y Sumar Puntos
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {state.placeVerifications.length === 0 && (
            <div className="p-8 rounded-2xl bg-slate-900/50 border border-dashed border-slate-800 text-center">
              <Building2 className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-slate-500">
                Sin solicitudes de verificación pendientes. Cuando un establecimiento solicite verificación, aparecerá aquí.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: NEW PROFESSIONS MODERATION */}
      {adminTab === 'professions' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-white">Catálogo de Profesiones</h3>
            <p className="text-xs text-slate-400">
              Homologar términos personalizados ingresados por profesionales en el registro.
            </p>
          </div>

          <div className="space-y-3">
            {state.professions.map((prof) => {
              const branch = state.branches.find((b) => b.id === prof.branch_id);

              return (
                <div
                  key={prof.id}
                  className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-4 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-white text-sm">{prof.name_es}</h4>
                      <span
                        className={`px-2 py-0.2 rounded text-[10px] font-semibold uppercase ${
                          prof.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {prof.status}
                      </span>
                    </div>
                    <p className="text-slate-400 mt-0.5">
                      Rama: <span className="text-indigo-300 font-medium">{branch?.name_es}</span>
                    </p>
                  </div>

                  {prof.status === 'pending' && (
                    <button
                      onClick={() => approveProfession(prof.id)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 shadow-md"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Homologar Oficialmente
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: MANUAL PLAN UPGRADES */}
      {adminTab === 'plans' && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-white">Asignación Manual de Planes (v0)</h3>
            <p className="text-xs text-slate-400">
              Modifica la suscripción de cualquier profesional entre Free, Pro y Premium.
            </p>
          </div>

          {/* Pending Premium Requests */}
          <div className="p-5 rounded-2xl bg-slate-900/70 border border-[#7C3AED]/30 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#A78BFA]" />
                Solicitudes de Plan Premium Pendientes
              </h4>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {(premiumRequests || []).filter((r) => r.status === 'pending').length}
              </span>
            </div>

            {(() => {
              const pending = (premiumRequests || []).filter((r) => r.status === 'pending');
              if (pending.length === 0) {
                return (
                  <p className="text-xs text-slate-400">
                    No hay solicitudes de upgrade a Premium pendientes.
                  </p>
                );
              }
              return (
                <div className="space-y-2">
                  {pending.map((req) => {
                    const p = state.persons.find((pp) => pp.id === req.person_id);
                    const alreadyPremium = p?.plan === 'premium';
                    return (
                      <div
                        key={req.id}
                        className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-700 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <span className="font-bold text-white block">
                            {req.requester_name || p ? `${p?.first_name} ${p?.last_name}`.trim() : 'Profesional'}
                            <span className="text-slate-400 font-mono text-[10px] ml-2">{p?.slug || req.person_id}</span>
                          </span>
                          <span className="text-slate-400 block">
                            Solicitado el {new Date(req.created_at).toLocaleDateString('es-AR')}
                            {req.notes ? ` • Nota: ${req.notes}` : ''}
                          </span>
                          {alreadyPremium && (
                            <span className="text-emerald-400 font-semibold block">
                              Ya posee el plan Premium (la solicitud puede archivarse).
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => approvePremiumRequest(req.id)}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                            Aprobar (otorgar Premium)
                          </button>
                          <button
                            onClick={() => rejectPremiumRequest(req.id)}
                            className="px-3.5 py-1.5 rounded-xl bg-rose-600/80 hover:bg-rose-500 text-white font-bold transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5 inline mr-1" />
                            Rechazar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {(() => {
              const recent = (premiumRequests || [])
                .filter((r) => r.status !== 'pending')
                .slice(0, 5);
              if (recent.length === 0) return null;
              return (
                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <span className="text-[11px] uppercase tracking-wider font-mono text-slate-500 block">
                    Historial reciente
                  </span>
                  {recent.map((req) => {
                    const p = state.persons.find((pp) => pp.id === req.person_id);
                    return (
                      <div key={req.id} className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>
                          {p ? `${p.first_name} ${p.last_name}` : req.person_id} —{' '}
                          {new Date(req.created_at).toLocaleDateString('es-AR')}
                        </span>
                        <span className={`font-mono font-bold uppercase ${req.status === 'approved' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {req.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          <div className="space-y-3">
            {state.persons.map((person) => (
              <div
                key={person.id}
                className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-center gap-3">
                  {person.avatar_url ? (
                    <img
                      src={person.avatar_url}
                      alt={person.first_name}
                      className="w-10 h-10 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-300 font-bold text-xs flex items-center justify-center">
                      {person.first_name[0]}{person.last_name[0]}
                    </div>
                  )}
                  <div>
                    <h4 className="font-bold text-white">
                      {person.first_name} {person.last_name}
                    </h4>
                    <p className="text-slate-400 font-mono text-[11px]">{person.slug}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {(['free', 'pro', 'premium'] as const).map((plan) => (
                    <button
                      key={plan}
                      onClick={() => updatePersonPlan(person.id, plan)}
                      className={`px-3 py-1.5 rounded-xl font-bold uppercase text-[11px] font-mono transition-all ${
                        person.plan === plan
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {plan}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Document Inline Preview (data: URLs can't open in a new tab) */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-in fade-in"
          onClick={closePreview}
        >
          <div
            className="relative w-full max-w-4xl max-h-[92vh] rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 shrink-0">
              <h3 className="text-sm font-bold text-white truncate pr-4">{previewDoc.title}</h3>
              <button
                type="button"
                onClick={closePreview}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
                aria-label="Cerrar vista previa"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-[calc(92vh-56px)] overflow-auto flex items-start justify-center bg-slate-950 min-h-[12rem]">
              {!previewDoc.src ? (
                <div className="text-xs text-rose-400 py-10">
                  No se pudo generar la vista previa firmada del documento.
                </div>
              ) : previewDoc.isPdf || previewDoc.src.startsWith('data:application/pdf') ? (
                <iframe
                  src={previewDoc.src}
                  title={previewDoc.title}
                  className="w-full h-[70vh] rounded-lg border border-slate-800 bg-white"
                />
              ) : (
                <img
                  src={previewDoc.src}
                  alt={previewDoc.title}
                  className="max-w-full max-h-[70vh] object-contain rounded-lg"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
