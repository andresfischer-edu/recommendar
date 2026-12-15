/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { RoleQRCodeModal } from '../ui/RoleQRCodeModal';
import { ShareProfileModal } from '../ui/ShareProfileModal';
import { AppointmentsManager } from '../dashboard/AppointmentsManager';
import { QuotesManager } from '../dashboard/QuotesManager';
import { ConnectionsManager } from '../dashboard/ConnectionsManager';
import { ClientDashboardView } from '../dashboard/ClientDashboardView';
import { DashboardLoginView, PendingEmailConfirmationView } from '../dashboard/DashboardAuthViews';
import { OverviewTab } from '../dashboard/OverviewTab';
import { ProfileIdentityTab } from '../dashboard/ProfileIdentityTab';
import { PlacesTab } from '../dashboard/PlacesTab';
import { SchedulesTab } from '../dashboard/SchedulesTab';
import { CredentialsTab } from '../dashboard/CredentialsTab';
import { EndorsementsTab } from '../dashboard/EndorsementsTab';
import { PlanBillingTab } from '../dashboard/PlanBillingTab';
import { GooglePlacesSyncModal } from '../places/GooglePlacesSyncModal';
import { EditPlaceModal } from '../places/EditPlaceModal';
import { getPendingEmailConfirmation } from '../../lib/storage';
import { Role, Place, RefProfession, Person, PersonVerificationDoc } from '../../types';
import {
  LayoutDashboard,
  User,
  Building2,
  Clock,
  Calendar,
  Award,
  HeartHandshake,
  CreditCard,
  ExternalLink,
  ShieldCheck,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Lock,
  BookmarkCheck,
  Share2,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface DashboardViewProps {
  initialTab?: string;
  onNavigate: (view: string, param?: string) => void;
}

type ProfessionalTabId =
  | 'overview'
  | 'profile'
  | 'places'
  | 'schedules'
  | 'credentials'
  | 'endorsements'
  | 'appointments'
  | 'quotes'
  | 'connections'
  | 'plan';

interface ProfessionalDashboardContentProps {
  currentPerson: Person;
  initialTab?: string;
  onNavigate: (view: string, param?: string) => void;
}

const normalizeProfTab = (tab?: string): ProfessionalTabId => {
  if (!tab) return 'overview';
  if (tab === 'citas' || tab === 'turnos' || tab === 'appointments') return 'appointments';
  if (tab === 'presupuestos' || tab === 'quotes') return 'quotes';
  if (tab === 'conexiones' || tab === 'connections' || tab === 'guardados') return 'connections';
  if (tab === 'plan' || tab === 'planes') return 'plan';
  if (tab === 'perfil' || tab === 'profile') return 'profile';
  if (tab === 'lugares' || tab === 'places') return 'places';
  if (tab === 'horarios' || tab === 'schedules') return 'schedules';
  if (tab === 'credenciales' || tab === 'titulos' || tab === 'credentials') return 'credentials';
  if (tab === 'recomendaciones' || tab === 'endorsements') return 'endorsements';
  if (tab === 'overview' || tab === 'resumen') return 'overview';
  return 'overview';
};

const ProfessionalDashboardContent: React.FC<ProfessionalDashboardContentProps> = ({
  currentPerson,
  initialTab = 'overview',
  onNavigate,
}) => {
  const { isLight } = useTheme();
  const {
    state,
    getRolesByPerson,
    getCredentialsByPerson,
    getMetricsForPerson,
    getPersonGlobalTrust,
    updateProfileVisibility,
    deleteAccountAndProfile,
    getFollowedConnections,
    isPlaceOwner,
  } = useApp();

  const [activeTab, setActiveTab] = useState<ProfessionalTabId>(() => normalizeProfTab(initialTab));

  useEffect(() => {
    if (initialTab) {
      setActiveTab(normalizeProfTab(initialTab));
    }
  }, [initialTab]);

  // Horizontal scroll state & refs for tab navigation
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = tabsContainerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 6);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 6);
  }, []);

  useEffect(() => {
    const el = tabsContainerRef.current;
    if (!el) return;
    updateScrollButtons();
    el.addEventListener('scroll', updateScrollButtons, { passive: true });
    window.addEventListener('resize', updateScrollButtons);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => updateScrollButtons());
      ro.observe(el);
    }
    return () => {
      el.removeEventListener('scroll', updateScrollButtons);
      window.removeEventListener('resize', updateScrollButtons);
      if (ro) ro.disconnect();
    };
  }, [updateScrollButtons]);

  useEffect(() => {
    const el = tabsContainerRef.current;
    if (!el) return;
    const activeBtn = el.querySelector<HTMLElement>(`[data-tab="${activeTab}"]`);
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
    const timer = setTimeout(updateScrollButtons, 350);
    return () => clearTimeout(timer);
  }, [activeTab, updateScrollButtons]);

  const scrollTabs = (direction: 'left' | 'right') => {
    const el = tabsContainerRef.current;
    if (!el) return;
    const offset = Math.max(180, Math.floor(el.clientWidth * 0.65));
    el.scrollBy({
      left: direction === 'left' ? -offset : offset,
      behavior: 'smooth',
    });
    setTimeout(updateScrollButtons, 360);
  };

  const handleTabsWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = tabsContainerRef.current;
    if (!el) return;
    if (el.scrollWidth > el.clientWidth) {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && Math.abs(e.deltaY) > 4) {
        el.scrollLeft += e.deltaY;
        updateScrollButtons();
      }
    }
  };

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [selectedRoleForQR, setSelectedRoleForQR] = useState<
    (Role & { place: Place; profession: RefProfession }) | null
  >(null);
  const [selectedPlaceForGoogleSync, setSelectedPlaceForGoogleSync] = useState<Place | null>(null);
  const [selectedPlaceForEdit, setSelectedPlaceForEdit] = useState<Place | null>(null);

  const [isPublic, setIsPublic] = useState(currentPerson.is_public !== false);
  const [avatarUrl, setAvatarUrl] = useState(currentPerson.avatar_url || '');
  const [profileSuccessMsg, setProfileSuccessMsg] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setAvatarUrl(currentPerson.avatar_url || '');
    setIsPublic(currentPerson.is_public !== false);
  }, [currentPerson]);

  const handleToggleVisibility = (newVal: boolean) => {
    setIsPublic(newVal);
    updateProfileVisibility(currentPerson.id, newVal);
  };

  const handleProfileSavedSuccess = () => {
    setProfileSuccessMsg(true);
    setTimeout(() => setProfileSuccessMsg(false), 3000);
  };

  const handleExecuteAccountDeletion = async () => {
    if (isDeletingAccount) return;
    setDeleteError(null);
    setIsDeletingAccount(true);
    try {
      const res = await deleteAccountAndProfile(currentPerson.id);
      if (!res.success) {
        setDeleteError(res.error || 'No se pudo eliminar la cuenta. Intenta nuevamente.');
        return;
      }
      setIsDeleteModalOpen(false);
      onNavigate('home');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const allRoles = getRolesByPerson(currentPerson.id);
  const activeRoles = allRoles.filter((r) => r.is_active);
  const ownedPlaces = state.places.filter((p) => isPlaceOwner(p, currentPerson.id));
  const totalPlacesCount = new Set([
    ...activeRoles.map((r) => r.place_id),
    ...ownedPlaces.map((p) => p.id),
  ]).size;
  const credentials = getCredentialsByPerson(currentPerson.id);
  const globalTrust = getPersonGlobalTrust(currentPerson.id);
  const identity = state.personIdentities.find((i) => i.person_id === currentPerson.id);
  const metrics = getMetricsForPerson(currentPerson.id);

  const professionalAppointments = state.appointments.filter(
    (a) => a.professional_person_id === currentPerson.id
  );
  const pendingAppointmentsCount = professionalAppointments.filter(
    (a) => a.status === 'pending'
  ).length;

  const professionalQuotes = (state.quoteRequests || []).filter(
    (q) => q.professional_person_id === currentPerson.id
  );
  const pendingQuotesCount = professionalQuotes.filter((q) => q.status === 'pending').length;

  const userConnectionsCount = getFollowedConnections().length;

  const completenessSteps = [
    {
      title: 'Foto y Biografía básica',
      completed: !!currentPerson.avatar_url && currentPerson.bio.length > 20,
      tab: 'profile',
    },
    { title: 'Identidad', completed: !!identity?.national_id_hash, tab: 'profile' },
    { title: 'Lugares de Atención', completed: activeRoles.length > 0, tab: 'places' },
    {
      title: 'Horarios de Trabajo',
      completed: state.workSchedules.some((ws) => activeRoles.some((r) => r.id === ws.role_id)),
      tab: 'schedules',
    },
    { title: 'Títulos o Certificaciones', completed: credentials.length > 0, tab: 'credentials' },
    {
      title: 'Primeras 5 Recomendaciones',
      completed: (metrics?.unique_endorsers || 0) >= 5,
      tab: 'endorsements',
    },
  ];
  const completedCount = completenessSteps.filter((s) => s.completed).length;
  const completenessPercent = Math.round((completedCount / completenessSteps.length) * 100);

  const latestVerificationByType = new Map<string, PersonVerificationDoc>();
  for (const d of state.personVerificationDocs || []) {
    if (d.person_id !== currentPerson.id) continue;
    const type = d.document_type || d.doc_type || '';
    if (type !== 'id_front' && type !== 'id_back') continue;
    const existing = latestVerificationByType.get(type);
    if (!existing || (d.created_at || '') >= (existing.created_at || '')) {
      latestVerificationByType.set(type, d);
    }
  }
  const latestVerificationDocs = [...latestVerificationByType.values()];
  const isIdentityVerified =
    currentPerson.verification_level === 2 ||
    (latestVerificationDocs.length > 0 && latestVerificationDocs.every((d) => d.status === 'approved'));
  const hasPendingVerification = latestVerificationDocs.some((d) => d.status === 'pending');
  const rejectedVerificationDocs = latestVerificationDocs.filter((d) => d.status === 'rejected');
  const rejectedVerificationReasons = rejectedVerificationDocs
    .map((d) => {
      const type = d.document_type === 'id_front' ? 'DNI Frente' : 'DNI Dorso';
      return `${type}: ${d.rejection_reason || 'Sin motivo especificado'}`;
    })
    .join(' — ');

  const isPremium = (currentPerson.plan || 'free') === 'premium';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div className="flex items-center gap-4">
          <img
            src={
              avatarUrl ||
              currentPerson.avatar_url ||
              'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=250&auto=format&fit=crop&q=80'
            }
            alt={currentPerson.first_name}
            className="w-14 h-14 rounded-2xl object-cover ring-2 ring-white/10 shadow-md"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-white">
                {currentPerson.first_name} {currentPerson.last_name}
              </h1>
              {isIdentityVerified ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  Nivel 2 Verificado
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[#7C3AED]/15 text-[#7C3AED] border border-[#7C3AED]/30">
                  Nivel 1 Básico
                </span>
              )}

              <button
                type="button"
                onClick={() => handleToggleVisibility(!isPublic)}
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  isPublic
                    ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20'
                }`}
                title="Haz clic para alternar visibilidad pública en el directorio"
              >
                {isPublic ? (
                  <>
                    <Globe className="w-3 h-3 text-emerald-400" />
                    <span>Perfil Público Activo</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3 text-amber-400" />
                    <span>Perfil Privado (Oculto)</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsShareModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-white/90 hover:text-white text-xs font-semibold border border-white/10 shadow-sm transition-all cursor-pointer"
                title="Compartir perfil por enlace, redes sociales o código QR"
              >
                <Share2 className="w-3.5 h-3.5 text-[#7C3AED]" />
                <span>Compartir Perfil</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleToggleVisibility(!isPublic)}
            className={`px-3 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all border cursor-pointer ${
              isPublic
                ? 'bg-emerald-950/40 hover:bg-emerald-900/40 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-950/40 hover:bg-amber-900/40 text-amber-300 border-amber-500/30'
            }`}
          >
            {isPublic ? (
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>{isPublic ? 'Público' : 'Oculto'}</span>
          </button>

          <button
            onClick={() => setIsShareModalOpen(true)}
            className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/10 cursor-pointer"
            title="Compartir perfil por enlace, redes sociales o código QR"
          >
            <Share2 className="w-3.5 h-3.5 text-[#7C3AED]" />
            <span>Compartir</span>
          </button>

          <button
            onClick={() => onNavigate('profile', currentPerson.slug)}
            className="px-4 sm:px-5 py-2 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-[#7C3AED]/20 transition-all cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
            Ver Perfil Público
          </button>
        </div>
      </div>

      {/* Tabs Navigation Bar */}
      <div className="relative group/tabs flex items-center">
        {canScrollLeft && (
          <div
            className={`absolute left-0 top-0 bottom-2 z-20 flex items-center pr-6 pl-0.5 pointer-events-none transition-all duration-300 ${
              isLight
                ? 'bg-gradient-to-r from-slate-50 via-slate-50/95 to-transparent'
                : 'bg-gradient-to-r from-[#080A12] via-[#080A12]/95 to-transparent'
            }`}
          >
            <button
              type="button"
              onClick={() => scrollTabs('left')}
              aria-label="Desplazar menú hacia la izquierda"
              title="Ver secciones a la izquierda"
              className={`pointer-events-auto p-1.5 sm:p-2 rounded-full transition-all cursor-pointer shadow-lg active:scale-90 flex items-center justify-center ${
                isLight
                  ? 'bg-white/95 hover:bg-white text-slate-700 hover:text-slate-900 border border-slate-200/90 shadow-slate-300/40'
                  : 'bg-[#131726]/95 hover:bg-white/20 text-white/90 hover:text-white border border-white/20 shadow-black/70'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        )}

        <div
          ref={tabsContainerRef}
          onWheel={handleTabsWheel}
          className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-white/10 scrollbar-none text-xs font-medium scroll-smooth select-none w-full px-0.5"
          tabIndex={0}
          role="tablist"
          aria-label="Navegación de secciones del panel"
        >
          <button
            onClick={() => setActiveTab('overview')}
            data-tab="overview"
            data-active={activeTab === 'overview'}
            className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'overview'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Resumen
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            data-tab="profile"
            data-active={activeTab === 'profile'}
            className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'profile'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <User className="w-4 h-4" />
            Mi Perfil e Identidad
          </button>

          <button
            onClick={() => setActiveTab('places')}
            data-tab="places"
            data-active={activeTab === 'places'}
            className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'places'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Mis Lugares ({totalPlacesCount})
          </button>

          <button
            onClick={() => setActiveTab('schedules')}
            data-tab="schedules"
            data-active={activeTab === 'schedules'}
            className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'schedules'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Clock className="w-4 h-4" />
            Horarios
          </button>

          <button
            onClick={() => setActiveTab('credentials')}
            data-tab="credentials"
            data-active={activeTab === 'credentials'}
            className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'credentials'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Award className="w-4 h-4" />
            Credenciales ({credentials.length})
          </button>

          <button
            onClick={() => setActiveTab('endorsements')}
            data-tab="endorsements"
            data-active={activeTab === 'endorsements'}
            className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'endorsements'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <HeartHandshake className="w-4 h-4" />
            Recomendaciones ({metrics?.total_endorsements || 0})
          </button>

          <button
            onClick={() => setActiveTab('appointments')}
            data-tab="appointments"
            data-active={activeTab === 'appointments'}
            className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'appointments'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Turnos Solicitados</span>
            {pendingAppointmentsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-slate-950 animate-pulse">
                {pendingAppointmentsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('quotes')}
            data-tab="quotes"
            data-active={activeTab === 'quotes'}
            className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'quotes'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Presupuestos</span>
            {pendingQuotesCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-400 text-slate-950 animate-pulse">
                {pendingQuotesCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('connections')}
            data-tab="connections"
            data-active={activeTab === 'connections'}
            className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'connections'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <BookmarkCheck className="w-4 h-4" />
            <span>Mis Conexiones ({userConnectionsCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('plan')}
            data-tab="plan"
            data-active={activeTab === 'plan'}
            className={`px-4 py-2 rounded-full flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer shrink-0 ${
              activeTab === 'plan'
                ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white font-semibold shadow-md'
                : 'text-white/60 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            Mi cuenta
          </button>
        </div>

        {canScrollRight && (
          <div
            className={`absolute right-0 top-0 bottom-2 z-20 flex items-center pl-6 pr-0.5 pointer-events-none transition-all duration-300 ${
              isLight
                ? 'bg-gradient-to-l from-slate-50 via-slate-50/95 to-transparent'
                : 'bg-gradient-to-l from-[#080A12] via-[#080A12]/95 to-transparent'
            }`}
          >
            <button
              type="button"
              onClick={() => scrollTabs('right')}
              aria-label="Desplazar menú hacia la derecha"
              title="Ver más secciones a la derecha"
              className={`pointer-events-auto px-3 py-1.5 rounded-full transition-all cursor-pointer shadow-lg active:scale-95 flex items-center gap-1.5 text-[11px] font-semibold ${
                isLight
                  ? 'bg-white/95 hover:bg-white text-slate-800 border border-slate-200/90 shadow-slate-300/40'
                  : 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white border border-white/20 shadow-black/70'
              }`}
            >
              <span>Ver más</span>
              <ChevronRight className="w-4 h-4 animate-pulse" />
            </button>
          </div>
        )}
      </div>

      {profileSuccessMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 backdrop-blur-md">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Cambios guardados correctamente en la base de datos.</span>
        </div>
      )}

      {activeTab === 'overview' && (
        <OverviewTab
          isLight={isLight}
          pendingAppointmentsCount={pendingAppointmentsCount}
          pendingQuotesCount={pendingQuotesCount}
          completenessSteps={completenessSteps}
          completenessPercent={completenessPercent}
          globalTrust={globalTrust}
          activeRolesCount={activeRoles.length}
          metrics={metrics}
          onSelectTab={setActiveTab}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileIdentityTab
          currentPerson={currentPerson}
          identity={identity}
          avatarUrl={avatarUrl}
          onAvatarChange={setAvatarUrl}
          isPublic={isPublic}
          onToggleVisibility={handleToggleVisibility}
          isPremium={isPremium}
          isIdentityVerified={isIdentityVerified}
          hasPendingVerification={hasPendingVerification}
          rejectedVerificationDocs={rejectedVerificationDocs}
          rejectedVerificationReasons={rejectedVerificationReasons}
          onOpenPlanTab={() => setActiveTab('plan')}
          onProfileSavedSuccess={handleProfileSavedSuccess}
        />
      )}

      {activeTab === 'places' && (
        <PlacesTab
          currentPerson={currentPerson}
          ownedPlaces={ownedPlaces}
          allRoles={allRoles}
          onSelectPlaceForEdit={setSelectedPlaceForEdit}
          onSelectPlaceForGoogleSync={setSelectedPlaceForGoogleSync}
          onSelectRoleForQR={(role) => {
            setSelectedRoleForQR(role);
            setIsQRModalOpen(true);
          }}
          onOpenSchedulesTab={() => setActiveTab('schedules')}
          onNavigate={onNavigate}
        />
      )}

      {activeTab === 'schedules' && <SchedulesTab activeRoles={activeRoles} />}

      {activeTab === 'credentials' && (
        <CredentialsTab currentPerson={currentPerson} credentials={credentials} />
      )}

      {activeTab === 'endorsements' && (
        <EndorsementsTab
          currentPerson={currentPerson}
          activeRoles={activeRoles}
          globalTrust={globalTrust}
          metrics={metrics}
          onOpenQRModal={(role) => {
            setSelectedRoleForQR(role);
            setIsQRModalOpen(true);
          }}
        />
      )}

      {activeTab === 'appointments' && (
        <AppointmentsManager
          person={currentPerson}
          isPremium={isPremium}
          onRequirePremium={() => setActiveTab('plan')}
        />
      )}

      {activeTab === 'quotes' && (
        <QuotesManager
          person={currentPerson}
          isPremium={isPremium}
          onRequirePremium={() => setActiveTab('plan')}
        />
      )}

      {activeTab === 'plan' && (
        <PlanBillingTab
          currentPerson={currentPerson}
          isIdentityVerified={isIdentityVerified}
          isPublic={isPublic}
          onOpenDeleteModal={() => setIsDeleteModalOpen(true)}
        />
      )}

      {activeTab === 'connections' && <ConnectionsManager onNavigate={onNavigate} />}

      {/* Confirmation Modal: Delete Account / Derecho al Olvido */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[#131726] border border-red-500/30 shadow-2xl space-y-5">
            <div className="flex items-center gap-3 text-red-400">
              <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">¿Confirmas la eliminación permanente?</h3>
                <p className="text-xs text-white/50">Esta acción no se puede deshacer.</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 text-xs text-white/70 space-y-2 leading-relaxed">
              <p>
                Estás a punto de ejercer tu <strong>Derecho al Olvido</strong> sobre el perfil de{' '}
                <strong>
                  {currentPerson.first_name} {currentPerson.last_name}
                </strong>
                .
              </p>
              <p className="text-[11px] text-white/50">
                Al confirmar, toda la información de tu perfil será suprimida de la base de datos pública y serás
                redirigido a la página de inicio.
              </p>
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={handleExecuteAccountDeletion}
                className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-red-900/40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeletingAccount ? 'Eliminando...' : 'Sí, Eliminar Mi Perfil'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {isShareModalOpen && !isDeleteModalOpen && (
        <ShareProfileModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          person={currentPerson}
        />
      )}

      {isQRModalOpen && !isDeleteModalOpen && (
        <RoleQRCodeModal
          person={currentPerson}
          role={selectedRoleForQR || undefined}
          isOpen={isQRModalOpen}
          onClose={() => setIsQRModalOpen(false)}
          onNavigateToRecommend={(url) => {
            const path = url.split('/recommend')[1] || '';
            setIsQRModalOpen(false);
            onNavigate('recommend', `${currentPerson.slug}${path}`);
          }}
        />
      )}

      {selectedPlaceForGoogleSync && (
        <GooglePlacesSyncModal
          place={selectedPlaceForGoogleSync}
          isOpen={true}
          onClose={() => setSelectedPlaceForGoogleSync(null)}
        />
      )}

      {selectedPlaceForEdit && (
        <EditPlaceModal
          place={selectedPlaceForEdit}
          isOpen={true}
          onClose={() => setSelectedPlaceForEdit(null)}
          onOpenGoogleSync={() => {
            const p = selectedPlaceForEdit;
            setSelectedPlaceForEdit(null);
            setSelectedPlaceForGoogleSync(p);
          }}
        />
      )}
    </div>
  );
};

export const DashboardView: React.FC<DashboardViewProps> = ({ initialTab = 'overview', onNavigate }) => {
  const { currentPerson, currentUser, state } = useApp();

  const sessionProfessionalPerson: Person | undefined = (() => {
    if (currentUser.role !== 'person') return undefined;
    const ownId = currentUser.person_id || currentUser.id;
    const sessionAuthId = currentUser.auth_user_id || currentUser.id;
    const sessionEmail = (currentUser.email || '').trim().toLowerCase();
    const owned = state.persons.filter(
      (p) =>
        p.profile_type === 'professional' &&
        (p.id === ownId ||
          (!!sessionAuthId && p.auth_user_id === sessionAuthId) ||
          (!!sessionEmail &&
            state.personEmails.some((pe) => pe.person_id === p.id && pe.email.toLowerCase() === sessionEmail)))
    );
    if (owned.length === 0) return undefined;
    return owned.find((p) => p.id === ownId) || owned[0];
  })();

  if (!currentPerson) {
    if (currentUser.role === 'person') {
      const pendingEmail = getPendingEmailConfirmation() || currentUser.email || '';
      if (pendingEmail) {
        return <PendingEmailConfirmationView email={pendingEmail} onNavigate={onNavigate} />;
      }
    }
    return <DashboardLoginView onLoggedIn={() => {}} onNavigate={onNavigate} />;
  }

  if (sessionProfessionalPerson && currentPerson.profile_type !== 'professional') {
    return (
      <ProfessionalDashboardContent
        key={sessionProfessionalPerson.id}
        currentPerson={sessionProfessionalPerson}
        initialTab={initialTab}
        onNavigate={onNavigate}
      />
    );
  }

  if (currentPerson.profile_type === 'client') {
    return <ClientDashboardView initialTab={initialTab} onNavigate={onNavigate} />;
  }

  return (
    <ProfessionalDashboardContent
      key={currentPerson.id}
      currentPerson={currentPerson}
      initialTab={initialTab}
      onNavigate={onNavigate}
    />
  );
};
