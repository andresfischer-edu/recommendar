import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { METRIC_DEFINITIONS } from '../../lib/constants';
import { GlobalTrustResult } from '../../lib/reputationCalc';
import { Person, Place, RefProfession, Role, RoleMetrics } from '../../types';
import {
  Send,
  QrCode,
  ShieldCheck,
  Building2,
  Check,
  CheckCircle2,
  CalendarCheck,
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  X,
} from 'lucide-react';

export interface EndorsementsTabProps {
  currentPerson: Person;
  activeRoles: (Role & { place: Place; profession: RefProfession })[];
  globalTrust: GlobalTrustResult;
  metrics: RoleMetrics | undefined;
  onOpenQRModal: (role: (Role & { place: Place; profession: RefProfession }) | null) => void;
}

export const EndorsementsTab: React.FC<EndorsementsTabProps> = ({
  currentPerson,
  activeRoles,
  globalTrust,
  metrics,
  onOpenQRModal,
}) => {
  const { state, createEvaluationRequest, confirmEvaluationRequest, declineEvaluationRequest } = useApp();

  const [endorsementFilter, setEndorsementFilter] = useState<'all' | 'verified' | 'social'>('all');
  const [isInviteEvalModalOpen, setIsInviteEvalModalOpen] = useState(false);
  const [inviteEvaluatorId, setInviteEvaluatorId] = useState('');
  const [inviteRelationshipType, setInviteRelationshipType] = useState<string>('colleague');
  const [invitePlace, setInvitePlace] = useState('');
  const [inviteRole, setInviteRole] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [inviteFeedback, setInviteFeedback] = useState<string | null>(null);

  const verifiedCount = globalTrust.verifiedEndorsements;
  const totalCount = globalTrust.totalEndorsements;
  const socialCount = Math.max(0, totalCount - verifiedCount);
  const verifiedRatioPct = totalCount > 0 ? Math.round((verifiedCount / totalCount) * 100) : 0;
  const reelectionPct = typeof metrics?.would_work_again_pct === 'number' ? metrics.would_work_again_pct : 100;
  const dimWeighted = Number((globalTrust.breakdown.dimensions_score * 0.7).toFixed(1));
  const volWeighted = Number((globalTrust.breakdown.volume_score * 0.15).toFixed(1));
  const verifWeighted = Number((globalTrust.breakdown.verification_score * 0.15).toFixed(1));

  const incomingRequests = (state.evaluationRequests || []).filter(
    (r) => r.invited_evaluator_id === currentPerson.id && r.status === 'pending'
  );
  const outgoingRequests = (state.evaluationRequests || []).filter(
    (r) => r.requester_id === currentPerson.id
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span>Recomendaciones y Trust Score Oficial</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              Fase 1 Activa
            </span>
          </h3>
          <p className="text-xs text-white/50 mt-0.5">
            Cálculo compuesto por desempeño bayesiano, volumen auditado y validación de vínculos profesionales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsInviteEvalModalOpen(true)}
            className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/10 transition-all cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-[#7C3AED]" />
            Invitar a Validar Vínculo
          </button>

          <button
            onClick={() => onOpenQRModal(activeRoles[0] || null)}
            className="px-4 py-2 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-[#7C3AED]/20 cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            Obtener QR
          </button>
        </div>
      </div>

      {/* Phase 1 Trust Score Composite Breakdown Card */}
      {globalTrust && (
        <div className="p-6 rounded-3xl bg-gradient-to-br from-[#131726]/90 to-[#131726]/50 border border-white/10 shadow-xl backdrop-blur-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center font-mono font-extrabold text-xl shadow-[0_0_15px_rgba(16,185,129,0.25)]">
                {globalTrust.score}
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Trust Score Oficial Computado
                </div>
                <div className="text-[11px] text-white/50">
                  {verifiedCount} verificadas ({verifiedRatioPct}% del total) • {reelectionPct}% tasa de reelección
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                {verifiedCount} Verificadas
              </span>
              <span className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-white/5 text-white/60 border border-white/10">
                {socialCount} Avales Sociales
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10 text-xs">
            <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-white/60">70% Dimensiones (Bayesiano)</span>
                <span className="font-mono font-bold text-white">{dimWeighted} pts</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#6366F1] to-[#7C3AED]"
                  style={{ width: `${Math.min(100, (dimWeighted / 70) * 100)}%` }}
                />
              </div>
              <div className="text-[10px] text-white/40">
                Media empírica: {globalTrust.breakdown.dimensions_score} (shrinkage C=3)
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-white/60">15% Volumen y Madurez</span>
                <span className="font-mono font-bold text-white">{volWeighted} pts</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#7C3AED] to-[#06B6D4]"
                  style={{ width: `${Math.min(100, (volWeighted / 15) * 100)}%` }}
                />
              </div>
              <div className="text-[10px] text-white/40">{verifiedCount}/10 avales para tope</div>
            </div>

            <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-white/60">15% Nivel de Verificación</span>
                <span className="font-mono font-bold text-white">{verifWeighted} pts</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-emerald-400"
                  style={{ width: `${Math.min(100, (verifWeighted / 15) * 100)}%` }}
                />
              </div>
              <div className="text-[10px] text-white/40">{verifiedRatioPct}% verificadas (Turnos + Vínculos)</div>
            </div>
          </div>
        </div>
      )}

      {/* Camino B: Solicitudes de Validación de Vínculo Profesional */}
      <div className="p-5 rounded-3xl bg-[#131726]/60 border border-white/10 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Building2 className="w-4 h-4 text-[#7C3AED]" />
            <span>Validación de Vínculos Profesionales (Camino B)</span>
          </div>
          {incomingRequests.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {incomingRequests.length} pendiente{incomingRequests.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        {incomingRequests.length > 0 ? (
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-white/70">
              Colegas o instituciones que solicitaron validar vínculo contigo:
            </div>
            {incomingRequests.map((req) => {
              const requesterPerson = state.persons.find((p) => p.id === req.requester_id);
              return (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>{requesterPerson ? `${requesterPerson.first_name} ${requesterPerson.last_name}` : 'Profesional'}</span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] bg-[#7C3AED]/20 text-[#A78BFA]">
                        {req.relationship_type || 'Colega'}
                      </span>
                    </div>
                    {req.organization_or_place && (
                      <div className="text-[11px] text-white/60">
                        {req.organization_or_place} {req.role_at_time ? `• ${req.role_at_time}` : ''}
                      </div>
                    )}
                    {req.message && <div className="text-[11px] text-white/50 italic">"{req.message}"</div>}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => confirmEvaluationRequest(req.id)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Confirmar Vínculo
                    </button>
                    <button
                      onClick={() => declineEvaluationRequest(req.id)}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 text-xs font-medium transition-colors cursor-pointer"
                    >
                      Rechazar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 text-xs text-white/50 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>No tienes solicitudes de vínculo pendientes de confirmación.</span>
          </div>
        )}

        {outgoingRequests.length > 0 && (
          <div className="pt-2 border-t border-white/5 space-y-2">
            <div className="text-xs font-semibold text-white/70">
              Vínculos que solicitaste a otros profesionales:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {outgoingRequests.map((req) => {
                const targetPerson = state.persons.find((p) => p.id === req.invited_evaluator_id);
                return (
                  <div key={req.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-white text-[11px]">
                        {targetPerson ? `${targetPerson.first_name} ${targetPerson.last_name}` : req.invited_email || 'Destinatario'}
                      </div>
                      <div className="text-[10px] text-white/40">{req.organization_or_place || req.relationship_type}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        req.status === 'confirmed'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : req.status === 'declined'
                          ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {req.status === 'confirmed' ? 'Confirmado' : req.status === 'declined' ? 'Rechazado' : 'Pendiente'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Endorsements Filter & List */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white/[0.03] border border-white/10">
            <button
              type="button"
              onClick={() => setEndorsementFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                endorsementFilter === 'all' ? 'bg-white/15 text-white shadow-sm' : 'text-white/50 hover:text-white'
              }`}
            >
              Todas ({state.endorsements.filter((e) => e.person_id === currentPerson.id).length})
            </button>
            <button
              type="button"
              onClick={() => setEndorsementFilter('verified')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                endorsementFilter === 'verified'
                  ? 'bg-emerald-500/20 text-emerald-300 shadow-sm border border-emerald-500/30'
                  : 'text-white/50 hover:text-white'
              }`}
            >
              Verificadas (
              {
                state.endorsements.filter(
                  (e) =>
                    e.person_id === currentPerson.id &&
                    (e.verification_source === 'appointment' || e.verification_source === 'confirmed_relationship')
                ).length
              }
              )
            </button>
            <button
              type="button"
              onClick={() => setEndorsementFilter('social')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                endorsementFilter === 'social' ? 'bg-white/15 text-white shadow-sm' : 'text-white/50 hover:text-white'
              }`}
            >
              Avales Sociales (
              {
                state.endorsements.filter(
                  (e) =>
                    e.person_id === currentPerson.id &&
                    (e.verification_source === 'none' || !e.verification_source)
                ).length
              }
              )
            </button>
          </div>

          <span className="text-[11px] text-white/40">Ordenado cronológicamente con ponderación por recencia</span>
        </div>

        {state.endorsements
          .filter((e) => {
            if (e.person_id !== currentPerson.id) return false;
            const isVerified =
              e.verification_source === 'appointment' || e.verification_source === 'confirmed_relationship';
            if (endorsementFilter === 'verified') return isVerified;
            if (endorsementFilter === 'social') return !isVerified;
            return true;
          })
          .map((endorsement) => {
            const voterPerson = state.persons.find((p) => p.id === endorsement.voter_person_id);
            const role = state.roles.find((r) => r.id === endorsement.role_id);
            const place = role ? state.places.find((pl) => pl.id === role.place_id) : undefined;
            const isVerified =
              endorsement.verification_source === 'appointment' ||
              endorsement.verification_source === 'confirmed_relationship';

            const scoreValues = Object.values(endorsement.scores || {}).filter(
              (v): v is number => typeof v === 'number' && !isNaN(v)
            );
            const avg =
              scoreValues.length > 0
                ? (scoreValues.reduce((a: number, b: number) => a + b, 0) / scoreValues.length).toFixed(1)
                : '0.0';

            return (
              <div
                key={endorsement.id}
                className={`p-5 rounded-3xl border backdrop-blur-md space-y-3.5 shadow-lg transition-all ${
                  isVerified ? 'bg-[#131726]/70 border-white/10' : 'bg-[#131726]/40 border-white/5'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 text-[#7C3AED] flex items-center justify-center font-bold text-xs">
                      {voterPerson ? voterPerson.first_name[0] : 'V'}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white text-xs">
                          {voterPerson
                            ? `${voterPerson.first_name} ${voterPerson.last_name}`
                            : endorsement.evaluator_name || 'Evaluador Registrado'}
                        </span>

                        {endorsement.verification_source === 'appointment' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                            <CalendarCheck className="w-3 h-3" /> Turno Verificado
                          </span>
                        )}
                        {endorsement.verification_source === 'confirmed_relationship' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/30 flex items-center gap-1">
                            <Building2 className="w-3 h-3" /> Vínculo Confirmado
                          </span>
                        )}
                        {(endorsement.verification_source === 'none' || !endorsement.verification_source) && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-white/50 border border-white/10 flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" /> Aval Social
                          </span>
                        )}

                        {isVerified ? (
                          <span className="text-[10px] text-emerald-400 font-medium">✓ Computa al Trust Score</span>
                        ) : (
                          <span className="text-[10px] text-white/40">Sin cómputo en índice</span>
                        )}
                      </div>

                      <div className="text-[11px] text-white/50 mt-0.5 flex flex-wrap items-center gap-x-2">
                        {place && <span>Atendido en {place.name}</span>}
                        {endorsement.organization_or_place && <span>• {endorsement.organization_or_place}</span>}
                        {endorsement.relationship_type && (
                          <span className="capitalize">• Rol: {endorsement.relationship_type}</span>
                        )}
                        {endorsement.role_at_time && <span>({endorsement.role_at_time})</span>}
                        {endorsement.started_at && (
                          <span>
                            • Período: {endorsement.started_at} - {endorsement.ended_at || 'Actual'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {endorsement.would_work_again !== undefined && (
                      <span
                        className={`text-[11px] font-semibold flex items-center gap-1 ${
                          endorsement.would_work_again ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {endorsement.would_work_again ? (
                          <>
                            <ThumbsUp className="w-3 h-3" /> Recomienda
                          </>
                        ) : (
                          <>
                            <ThumbsDown className="w-3 h-3" /> No volvería
                          </>
                        )}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5 pl-2 border-l border-white/10">
                      <span className="text-xs text-white/50">Promedio:</span>
                      <span className="font-mono font-extrabold text-emerald-400 text-sm">{avg} / 100</span>
                    </div>
                  </div>
                </div>

                {endorsement.comments && (
                  <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 text-xs text-white/80 leading-relaxed italic">
                    "{endorsement.comments}"
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 border-t border-white/5 text-[10px]">
                  {METRIC_DEFINITIONS.map((def) => (
                    <div key={def.key} className="p-2 rounded-2xl bg-white/[0.03] border border-white/5 flex justify-between">
                      <span className="text-white/60 truncate">{def.shortLabel}</span>
                      <span className="font-mono font-bold text-white ml-1">{endorsement.scores?.[def.key] ?? '-'}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
      </div>

      {/* Modal to invite colleague/patient to certify relationship */}
      {isInviteEvalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[#131726] border border-white/10 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#7C3AED]" />
                Invitar a Validar Vínculo Profesional (Camino B)
              </h4>
              <button
                onClick={() => {
                  setIsInviteEvalModalOpen(false);
                  setInviteFeedback(null);
                }}
                className="text-white/40 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {inviteFeedback && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs">
                {inviteFeedback}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setInviteFeedback(null);
                if (!inviteEvaluatorId) {
                  setInviteFeedback('Selecciona un usuario o colega a invitar.');
                  return;
                }
                const res = createEvaluationRequest({
                  requester_id: currentPerson.id,
                  invited_evaluator_id: inviteEvaluatorId,
                  relationship_type: inviteRelationshipType,
                  organization_or_place: invitePlace.trim() || undefined,
                  role_at_time: inviteRole.trim() || undefined,
                  message: inviteMessage.trim() || undefined,
                });
                if (res.success) {
                  setIsInviteEvalModalOpen(false);
                  setInviteEvaluatorId('');
                  setInvitePlace('');
                  setInviteRole('');
                  setInviteMessage('');
                } else {
                  setInviteFeedback(res.error || 'Error al enviar solicitud.');
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="text-white/70 block mb-1">Colega o Usuario Registrado *</label>
                <select
                  value={inviteEvaluatorId}
                  onChange={(e) => setInviteEvaluatorId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white focus:outline-none focus:border-[#7C3AED]/50"
                >
                  <option value="" className="bg-[#131726]">
                    Selecciona un usuario...
                  </option>
                  {state.persons
                    .filter((p) => p.id !== currentPerson.id)
                    .map((p) => (
                      <option key={p.id} value={p.id} className="bg-[#131726]">
                        {p.first_name} {p.last_name} ({p.profile_type === 'professional' ? 'Profesional' : 'Usuario'})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-white/70 block mb-1">Tipo de Vínculo *</label>
                <select
                  value={inviteRelationshipType}
                  onChange={(e) => setInviteRelationshipType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white focus:outline-none focus:border-[#7C3AED]/50"
                >
                  <option value="colleague" className="bg-[#131726]">
                    Colega Profesional / Médico
                  </option>
                  <option value="patient" className="bg-[#131726]">
                    Paciente Atendido
                  </option>
                  <option value="employer" className="bg-[#131726]">
                    Director de Institución / Empleador
                  </option>
                  <option value="subordinate" className="bg-[#131726]">
                    Equipo a Cargo / Residente
                  </option>
                  <option value="business_partner" className="bg-[#131726]">
                    Socio Comercial
                  </option>
                </select>
              </div>

              <div>
                <label className="text-white/70 block mb-1">Institución u Hospital</label>
                <input
                  type="text"
                  placeholder="Ej. Hospital Madariaga"
                  value={invitePlace}
                  onChange={(e) => setInvitePlace(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                />
              </div>

              <div>
                <label className="text-white/70 block mb-1">Cargo o Puesto Desempeñado</label>
                <input
                  type="text"
                  placeholder="Ej. Médico de Guardia / Consultorio 4"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50"
                />
              </div>

              <div>
                <label className="text-white/70 block mb-1">Mensaje Opcional</label>
                <textarea
                  rows={2}
                  placeholder="Hola, te invito a validar nuestro vínculo profesional para el Trust Score en Recommend.ar..."
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:border-[#7C3AED]/50 resize-none"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsInviteEvalModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-bold transition-all shadow-md shadow-[#7C3AED]/20"
                >
                  Enviar Solicitud
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
