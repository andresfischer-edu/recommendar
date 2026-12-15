/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Person, Role, Place, RefProfession, Credential, ProfileWidgetConfig, ProfileWidgetType, WidgetColSpan, WidgetDensity } from '../../types';
import { TrustScoreBadge } from '../ui/TrustScoreBadge';
import { EndorsersRow } from '../ui/EndorsersRow';
import { RoleQRCodeModal } from '../ui/RoleQRCodeModal';
import { PlaceMapModal } from '../ui/PlaceMapModal';
import { AppointmentBookingModal } from '../ui/AppointmentBookingModal';
import { downloadVCardFile } from '../../lib/vcard';
import { getPersonWidgets, DEFAULT_PROFILE_WIDGETS } from '../../lib/profileWidgets';

// Modular Profile Widgets
import { WidgetWrapper } from '../profile/widgets/WidgetWrapper';
import { BioWidget } from '../profile/widgets/BioWidget';
import { RadarWidget } from '../profile/widgets/RadarWidget';
import { StatsWidget } from '../profile/widgets/StatsWidget';
import { PlacesWidget } from '../profile/widgets/PlacesWidget';
import { BookingWidget } from '../profile/widgets/BookingWidget';
import { CredentialsWidget } from '../profile/widgets/CredentialsWidget';
import { IdentityWidget } from '../profile/widgets/IdentityWidget';
import { ContactWidget } from '../profile/widgets/ContactWidget';
import { EndorsersWidget } from '../profile/widgets/EndorsersWidget';
import { FaqWidget } from '../profile/widgets/FaqWidget';

// Management Modals
import { AddWidgetModal } from '../profile/AddWidgetModal';
import { EditProfileBasicModal } from '../profile/EditProfileBasicModal';
import { QuoteRequestModal } from '../ui/QuoteRequestModal';

import {
  ShieldCheck,
  Award,
  Sparkles,
  MapPin,
  Clock,
  Share2,
  QrCode,
  HeartHandshake,
  CheckCircle2,
  ExternalLink,
  Phone,
  Mail,
  Instagram,
  Linkedin,
  Globe,
  KeyRound,
  FileCheck,
  ChevronRight,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Lock,
  Calendar,
  UserCheck,
  Bookmark,
  BookmarkCheck,
  Download,
  Sliders,
  Plus,
  RotateCcw,
  Check,
  Edit3,
  Eye,
  Settings,
  FileSpreadsheet,
  Loader2,
} from 'lucide-react';

interface PublicProfileViewProps {
  slug: string;
  onNavigate: (view: string, param?: string) => void;
}

export const PublicProfileView: React.FC<PublicProfileViewProps> = ({ slug, onNavigate }) => {
  const {
    state,
    currentUser,
    openAuthModal,
    getPersonBySlug,
    getRolesByPerson,
    getCredentialsByPerson,
    getMetricsForPerson,
    getPersonGlobalTrust,
    isFollowingPerson,
    toggleFollowPerson,
    updateProfileWidgets,
    resetProfileWidgets,
    updateBasicInfo,
    updatePhones,
    updateSocialLinks,
    isAuthorizedForPerson,
    isHydrating,
    ensurePersonHydrated,
  } = useApp();

  const [isSlugHydrating, setIsSlugHydrating] = useState(false);

  useEffect(() => {
    let active = true;
    const cleanSlug = slug.split('?')[0].trim();
    if (!cleanSlug) return;
    setIsSlugHydrating(true);
    ensurePersonHydrated(cleanSlug)
      .catch(() => false)
      .finally(() => {
        if (active) setIsSlugHydrating(false);
      });
    return () => {
      active = false;
    };
  }, [slug, ensurePersonHydrated]);

  const person = getPersonBySlug(slug);

  // Widget System State
  const [isEditMode, setIsEditMode] = useState(false);
  const [widgets, setWidgets] = useState<ProfileWidgetConfig[]>([]);
  const [isAddWidgetOpen, setIsAddWidgetOpen] = useState(false);
  const [isEditBasicOpen, setIsEditBasicOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modals state
  const [selectedRoleForQR, setSelectedRoleForQR] = useState<(Role & { place: Place; profession: RefProfession }) | null>(null);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [selectedPlaceForMap, setSelectedPlaceForMap] = useState<Place | null>(null);

  // Booking Modal State
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedRoleForBooking, setSelectedRoleForBooking] = useState<(Role & { place: Place; profession: RefProfession }) | null>(null);
  const [selectedProfId, setSelectedProfId] = useState<string>('');

  // Quote Request Modal State
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);

  // Sync widgets when person changes
  useEffect(() => {
    if (person) {
      setWidgets(getPersonWidgets(person));
    }
  }, [person?.id, person?.widget_layout]);

  if (!person) {
    if (isHydrating || isSlugHydrating) {
      return (
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 mx-auto mb-4">
            <Loader2 className="w-8 h-8 text-[#06B6D4] animate-spin" />
          </div>
          <h2 className="text-xl font-bold text-white">Cargando perfil...</h2>
        </div>
      );
    }
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 mx-auto mb-4">
          <AlertTriangle className="w-8 h-8 text-[#F59E0B]" />
        </div>
        <h2 className="text-xl font-bold text-white">Perfil profesional no encontrado</h2>
        <p className="text-sm text-white/50 mt-2 max-w-md mx-auto">
          El identificador solicitado no existe o el perfil ha sido deshabilitado.
        </p>
        <button
          onClick={() => onNavigate('search')}
          className="mt-6 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-semibold shadow-lg shadow-[#7C3AED]/20 cursor-pointer"
        >
          Volver a Explorar
        </button>
      </div>
    );
  }

  const allRoles = getRolesByPerson(person.id);
  const activeRoles = allRoles.filter((r) => r.is_active);
  const credentials = getCredentialsByPerson(person.id).filter((c) => c.is_visible);
  const globalTrust = getPersonGlobalTrust(person.id);

  // Group roles by profession
  const professionIds = Array.from(new Set(person.declared_professions));
  const activeProfId = selectedProfId || professionIds[0] || 'prof_cardio';

  const selectedMetrics = getMetricsForPerson(person.id, activeProfId);
  const selectedProfessionObj = state.professions.find((p) => p.id === activeProfId);

  const isOwner = isAuthorizedForPerson ? isAuthorizedForPerson(person.id) : Boolean(
    currentUser.role !== 'guest' &&
    currentUser.person_id &&
    (currentUser.person_id === person.id || (currentUser.auth_user_id && person.auth_user_id === currentUser.auth_user_id))
  );

  // Security guard: If the user is not the owner, force disable any edit state and modals
  useEffect(() => {
    if (!isOwner) {
      setIsEditMode(false);
      setIsAddWidgetOpen(false);
      setIsEditBasicOpen(false);
    }
  }, [isOwner, person.id]);

  const effectiveEditMode = isEditMode && isOwner;
  const isSeeded = person.profile_status === 'seeded';
  const isRegistered = currentUser.role !== 'guest' && !!currentUser.person_id;
  const allowAppointments = person.allow_appointments !== false;
  const allowQuotes = person.allow_quote_requests !== false;
  const isPremiumPerson = (person.plan || 'free') === 'premium';
  const isFollowing = isFollowingPerson(person.id);

  // Widget Actions (Strictly guarded by isOwner)
  const handleMoveWidget = (id: string, direction: 'up' | 'down') => {
    if (!isOwner) return;
    const visibleList = widgets.filter((w) => w.visible).sort((a, b) => a.order - b.order);
    const currentIndex = visibleList.findIndex((w) => w.id === id);
    if (currentIndex === -1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= visibleList.length) return;

    const currentWidget = visibleList[currentIndex];
    const targetWidget = visibleList[targetIndex];

    const newWidgets = widgets.map((w) => {
      if (w.id === currentWidget.id) return { ...w, order: targetWidget.order };
      if (w.id === targetWidget.id) return { ...w, order: currentWidget.order };
      return w;
    });

    setWidgets(newWidgets.sort((a, b) => a.order - b.order));
  };

  const handleUpdateSpan = (id: string, newSpan: WidgetColSpan) => {
    if (!isOwner) return;
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, colSpan: newSpan } : w))
    );
  };

  const handleUpdateDensity = (id: string, newDensity: WidgetDensity) => {
    if (!isOwner) return;
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, density: newDensity } : w))
    );
  };

  const handleRemoveWidget = (id: string) => {
    if (!isOwner) return;
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, visible: false } : w))
    );
    setToastMsg('Widget retirado del perfil. Puedes volver a agregarlo desde la galería.');
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleAddWidget = (type: ProfileWidgetType, colSpan?: WidgetColSpan) => {
    if (!isOwner) return;
    const existing = widgets.find((w) => w.type === type);
    const maxOrder = widgets.length > 0 ? Math.max(...widgets.map((w) => w.order)) : 0;

    if (existing) {
      setWidgets((prev) =>
        prev.map((w) =>
          w.type === type
            ? { ...w, visible: true, colSpan: colSpan || w.colSpan, order: maxOrder + 1 }
            : w
        )
      );
    } else {
      const def = DEFAULT_PROFILE_WIDGETS.find((d) => d.type === type);
      const newWidget: ProfileWidgetConfig = {
        id: `w_${type}_${Date.now()}`,
        type,
        title: def?.title || type,
        visible: true,
        colSpan: colSpan || def?.colSpan || 'half',
        density: def?.density || 'normal',
        order: maxOrder + 1,
        customSettings: def?.customSettings,
      };
      setWidgets((prev) => [...prev, newWidget]);
    }

    setToastMsg('¡Widget añadido al perfil con éxito!');
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleUpdateSettings = (id: string, settings: Record<string, any>) => {
    if (!isOwner) return;
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, customSettings: settings } : w))
    );
  };

  const handleSaveLayout = () => {
    if (!isOwner) return;
    updateProfileWidgets(person.id, widgets);
    setToastMsg('¡Configuración de widgets guardada permanentemente!');
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleResetLayout = () => {
    if (!isOwner) return;
    resetProfileWidgets(person.id);
    setWidgets(JSON.parse(JSON.stringify(DEFAULT_PROFILE_WIDGETS)));
    setToastMsg('Se ha restablecido la distribución de widgets predeterminada.');
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleSaveBasicInfo = (data: {
    first_name: string;
    last_name: string;
    bio: string;
    avatar_url: string;
    phones?: any[];
    social_links?: any;
  }) => {
    if (!isOwner) return;
    updateBasicInfo(person.id, {
      first_name: data.first_name,
      last_name: data.last_name,
      bio: data.bio,
      avatar_url: data.avatar_url,
    });
    if (data.phones) {
      updatePhones(person.id, data.phones);
    }
    if (data.social_links) {
      updateSocialLinks(person.id, data.social_links);
    }
    setToastMsg('Datos básicos actualizados correctamente.');
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleDownloadContactCard = () => {
    if (!isRegistered) {
      openAuthModal({
        title: 'Descargar Tarjeta de Contacto (.vcf)',
        subtitle: `Para descargar y guardar automáticamente los teléfonos y datos de ${person.first_name} ${person.last_name} en tu celular, debes iniciar sesión o registrarte.`,
        onSuccess: () => {
          downloadVCardFile({ person, professions: state.professions, cities: state.cities, roles: activeRoles });
          setToastMsg('¡Tarjeta de contacto descargada! Ábrela para guardarla en tus contactos.');
          setTimeout(() => setToastMsg(null), 4000);
        },
      });
      return;
    }
    downloadVCardFile({ person, professions: state.professions, cities: state.cities, roles: activeRoles });
    setToastMsg('¡Tarjeta de contacto descargada! Ábrela para guardarla en tu celular.');
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleToggleFollow = () => {
    if (!isRegistered) {
      openAuthModal({
        title: `Seguir a ${person.first_name} ${person.last_name}`,
        subtitle: `Inicia sesión o regístrate para agregar a este profesional a tu Directorio de Conexiones personal en tu Dashboard.`,
        onSuccess: () => {
          const res = toggleFollowPerson(person.id);
          setToastMsg(res.message);
          setTimeout(() => setToastMsg(null), 4000);
        },
      });
      return;
    }
    const res = toggleFollowPerson(person.id);
    setToastMsg(res.message);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleOpenBooking = (role?: (Role & { place: Place; profession: RefProfession })) => {
    if (!allowAppointments) return;
    setIsQRModalOpen(false);
    setSelectedPlaceForMap(null);

    if (!isRegistered) {
      openAuthModal({
        title: 'Identifícate para Pedir Turno',
        subtitle: `Para solicitar un turno con ${person.first_name} ${person.last_name}, debes iniciar sesión o registrarte con tus datos.`,
        onSuccess: () => {
          setSelectedRoleForBooking(role || activeRoles[0] || null);
          setIsBookingModalOpen(true);
        },
      });
    } else {
      setSelectedRoleForBooking(role || activeRoles[0] || null);
      setIsBookingModalOpen(true);
    }
  };

  const handleOpenQuoteRequest = () => {
    if (!allowQuotes) return;
    setIsQRModalOpen(false);
    setSelectedPlaceForMap(null);

    if (!isRegistered) {
      openAuthModal({
        title: 'Identifícate para Solicitar Presupuesto',
        subtitle: `Para solicitar un presupuesto detallado a ${person.first_name} ${person.last_name}, debes iniciar sesión o registrarte.`,
        onSuccess: () => {
          setIsQuoteModalOpen(true);
        },
      });
    } else {
      setIsQuoteModalOpen(true);
    }
  };

  const handleRevealPhone = () => {
    if (!isRegistered) {
      openAuthModal({
        title: 'Teléfono de Contacto Protegido',
        subtitle: 'Para proteger la privacidad y prevenir spam comercial, los teléfonos directos solo son accesibles para usuarios registrados de Recommend.ar.',
      });
    }
  };

  const visibleWidgets = widgets.filter((w) => w.visible).sort((a, b) => a.order - b.order);

  // Render individual widget contents
  const renderWidgetContent = (w: ProfileWidgetConfig) => {
    switch (w.type) {
      case 'bio':
        return (
          <BioWidget
            person={person}
            widget={w}
            branches={state.branches}
            professions={state.professions}
            specialties={state.specialties}
            isEditMode={effectiveEditMode}
            onEditBio={() => isOwner && setIsEditBasicOpen(true)}
          />
        );
      case 'radar':
        return (
          <RadarWidget
            person={person}
            widget={w}
            metrics={selectedMetrics}
            totalEndorsements={globalTrust.totalEndorsements}
          />
        );
      case 'stats':
        return (
          <StatsWidget
            person={person}
            widget={w}
            metrics={selectedMetrics}
            totalEndorsements={globalTrust.totalEndorsements}
          />
        );
      case 'places':
        return (
          <PlacesWidget
            person={person}
            widget={w}
            roles={activeRoles}
            places={state.places}
            workSchedules={state.workSchedules}
            cities={state.cities}
            onOpenMap={(place) => setSelectedPlaceForMap(place)}
            onOpenQR={(role) => {
              const p = state.places.find((pl) => pl.id === role.place_id);
              const pr = state.professions.find((pf) => pf.id === role.profession_id);
              if (p && pr) {
                setSelectedRoleForQR({ ...role, place: p, profession: pr });
                setIsQRModalOpen(true);
              }
            }}
            onOpenBooking={(role) => {
              const p = state.places.find((pl) => pl.id === role.place_id);
              const pr = state.professions.find((pf) => pf.id === role.profession_id);
              if (p && pr) {
                handleOpenBooking({ ...role, place: p, profession: pr });
              }
            }}
          />
        );
      case 'booking':
        return (
          <BookingWidget
            person={person}
            widget={w}
            roles={activeRoles}
            places={state.places}
            planLocked={!isPremiumPerson}
            onOpenBooking={(role) => {
              if (role) {
                const p = state.places.find((pl) => pl.id === role.place_id);
                const pr = state.professions.find((pf) => pf.id === role.profession_id);
                if (p && pr) {
                  handleOpenBooking({ ...role, place: p, profession: pr });
                  return;
                }
              }
              handleOpenBooking();
            }}
          />
        );
      case 'credentials':
        return (
          <CredentialsWidget
            person={person}
            widget={w}
            credentials={credentials}
          />
        );
      case 'identity':
        return (
          <IdentityWidget
            person={person}
            widget={w}
          />
        );
      case 'contact':
        return (
          <ContactWidget
            person={person}
            widget={w}
            isRegistered={isRegistered}
            onRevealPhone={handleRevealPhone}
            onDownloadVCard={handleDownloadContactCard}
          />
        );
      case 'endorsers':
        return (
          <EndorsersWidget
            person={person}
            widget={w}
            endorsements={state.endorsements.filter((e) => e.person_id === person.id)}
            onNavigateToRecommend={() =>
              onNavigate('recommend', `${person.slug}${activeRoles[0] ? `?role=${activeRoles[0].id}` : ''}`)
            }
          />
        );
      case 'faq':
        return (
          <FaqWidget
            person={person}
            widget={w}
            isEditMode={isEditMode}
            onUpdateSettings={(s) => handleUpdateSettings(w.id, s)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Seeded Profile Banner (Camino A CTA) */}
      {isSeeded && !person.identity_locked && !isOwner && (
        <div className="bg-[#131726]/90 border-b border-amber-500/30 py-3 px-4 text-center backdrop-blur-md">
          <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-amber-200 text-left">
              <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Perfil Precargado Oficial:</strong> Esta ficha proviene del padrón profesional. Si sos <strong>{person.first_name} {person.last_name}</strong>, podés reclamar tu titularidad verificada.
              </span>
            </div>
            <button
              onClick={() => onNavigate('claim', person.slug)}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 hover:opacity-95 text-slate-950 font-bold tracking-tight shadow-md transition-all shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Reclamar este Perfil
            </button>
          </div>
        </div>
      )}

      {/* Header Cover & Profile Hero */}
      <div className="relative border-b border-white/10 bg-[#131726]/40 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            {/* Left: Avatar + Info */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="relative group">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-tr from-[#6366F1] via-[#7C3AED] to-[#06B6D4] p-1 shadow-[0_0_30px_rgba(124,58,237,0.3)]">
                  {person.avatar_url ? (
                    <img
                      src={person.avatar_url}
                      alt={`${person.first_name} ${person.last_name}`}
                      className="w-full h-full rounded-[22px] object-cover bg-[#131726]"
                    />
                  ) : (
                    <div className="w-full h-full rounded-[22px] bg-[#131726] flex items-center justify-center text-2xl font-extrabold text-[#7C3AED]">
                      {person.first_name[0]}
                      {person.last_name[0]}
                    </div>
                  )}
                </div>

                {person.verification_level === 2 && (
                  <div
                    className="absolute -bottom-2 -right-2 p-1.5 rounded-xl bg-emerald-500 text-slate-950 shadow-lg"
                    title="Nivel 2 Verificado: Identidad cotejada con documentación oficial"
                  >
                    <ShieldCheck className="w-4 h-4 stroke-[2.5]" />
                  </div>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    {person.first_name} {person.last_name}
                  </h1>

                  {person.verification_level === 2 ? (
                    <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      Verificado Nivel 2
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-medium bg-white/10 text-white/60 border border-white/10">
                      Nivel 1 Básico
                    </span>
                  )}

                  {person.plan !== 'free' && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#7C3AED]/20 text-[#7C3AED] border border-[#7C3AED]/40 font-mono">
                      {person.plan}
                    </span>
                  )}
                </div>

                {/* Primary Profession Tags */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-white/80">
                  {person.declared_professions.map((profId) => {
                    const prof = state.professions.find((p) => p.id === profId);
                    return prof ? (
                      <span key={profId} className="font-semibold text-[#7C3AED]">
                        {prof.name_es}
                      </span>
                    ) : null;
                  })}
                  {person.work_address && (
                    <span className="text-white/40 flex items-center gap-1 before:content-['•'] before:mr-1">
                      <MapPin className="w-3 h-3 text-white/40" />
                      {state.cities.find((c) => c.id === person.work_address?.city_id)?.name || 'Posadas'}
                    </span>
                  )}
                </div>

                {/* Short bio preview */}
                {person.bio && (
                  <p className="mt-3 text-xs sm:text-sm text-white/70 leading-relaxed max-w-xl line-clamp-2">
                    {person.bio}
                  </p>
                )}
              </div>
            </div>

            {/* Right: Trust Score summary & Action Buttons */}
            <div className="flex flex-col sm:items-end gap-3 shrink-0 w-full sm:w-auto">
              <TrustScoreBadge
                score={globalTrust.score}
                hasVerified={globalTrust.hasVerified}
                verifiedEndorsements={globalTrust.verifiedEndorsements}
                totalEndorsements={globalTrust.totalEndorsements}
                breakdown={globalTrust.breakdown}
                wouldWorkAgainPct={selectedMetrics?.would_work_again_pct}
                size="lg"
              />

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                {/* WIDGET CUSTOMIZATION TOGGLE - STRICTLY OWNER-ONLY */}
                {isOwner && (
                  isPremiumPerson ? (
                    <button
                      type="button"
                      onClick={() => setIsEditMode(!isEditMode)}
                      className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md ${
                        effectiveEditMode
                          ? 'bg-[#7C3AED] text-white ring-2 ring-[#7C3AED]/50 animate-pulse'
                          : 'bg-white/10 hover:bg-[#7C3AED]/20 border border-[#7C3AED]/40 text-[#A78BFA]'
                      }`}
                      title="Personalizar, reordenar, agrandar o agregar bloques a tu perfil"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>{effectiveEditMode ? 'Finalizar Edición' : 'Personalizar Widgets'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('dashboard', 'plan')}
                      className="px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md bg-white/5 border border-[#7C3AED]/30 text-[#7C3AED]/70 hover:text-[#A78BFA]"
                      title="Personalizar la página pública requiere el plan Premium"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Personalizar Widgets</span>
                      <Sparkles className="w-3 h-3 text-amber-300" />
                    </button>
                  )
                )}

                {/* Follow Button */}
                {!isOwner && (
                  <button
                    onClick={handleToggleFollow}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                      isFollowing
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                        : 'bg-white/10 hover:bg-white/15 border-white/15 text-white'
                    }`}
                    title={isFollowing ? 'Siguiendo - Click para dejar de seguir' : 'Seguir a este profesional para tu directorio'}
                  >
                    {isFollowing ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 text-amber-400" />
                        <span className="hidden sm:inline">Siguiendo</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5 text-white/70" />
                        <span className="hidden sm:inline">Seguir</span>
                      </>
                    )}
                  </button>
                )}

                {/* Download Contact Card (vCard) */}
                <button
                  onClick={handleDownloadContactCard}
                  className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                  title="Descargar tarjeta de contacto para guardar automáticamente en la agenda del teléfono (.vcf)"
                >
                  <Download className="w-3.5 h-3.5 text-[#7C3AED]" />
                  <span className="hidden sm:inline">Guardar Contacto</span>
                </button>

                <button
                  onClick={() => {
                    setSelectedRoleForQR(activeRoles[0] || null);
                    setIsQRModalOpen(true);
                  }}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-colors cursor-pointer"
                  title="Generar código QR para imprimir o compartir"
                >
                  <QrCode className="w-4 h-4 text-[#7C3AED]" />
                </button>

                {!isOwner && (
                  <>
                    {isPremiumPerson && allowAppointments && (
                      <button
                        onClick={() => handleOpenBooking()}
                        className="px-4 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:opacity-95 text-white text-xs font-bold tracking-wide shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Calendar className="w-4 h-4" />
                        <span>Pedir Turno</span>
                      </button>
                    )}

                    {isPremiumPerson && allowQuotes && (
                      <button
                        onClick={handleOpenQuoteRequest}
                        className="px-4 py-2 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white text-xs font-bold tracking-wide shadow-lg shadow-purple-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        title="Solicitar cotización o presupuesto formal"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>Solicitar Presupuesto</span>
                      </button>
                    )}

                    <button
                      onClick={() => onNavigate('recommend', `${person.slug}${activeRoles[0] ? `?role=${activeRoles[0].id}` : ''}`)}
                      className="flex-1 sm:flex-initial px-4 py-2 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-bold tracking-wide shadow-lg shadow-[#7C3AED]/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <HeartHandshake className="w-4 h-4" />
                      <span>Recomendar</span>
                    </button>
                  </>
                )}

                {isOwner && !allowQuotes && (
                  <span className="px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center gap-1.5" title="Has pausado los presupuestos desde tu dashboard">
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Presupuestos pausados por ti</span>
                  </span>
                )}

                {isOwner && !isPremiumPerson && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={() => onNavigate('dashboard', 'plan')}
                    className="px-3 py-1.5 rounded-full bg-[#7C3AED]/10 border border-[#7C3AED]/30 text-[#A78BFA] text-xs flex items-center gap-1.5 cursor-pointer hover:bg-[#7C3AED]/20 transition-colors"
                    title="Turnos, presupuestos y personalización se activan con el plan Premium"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Turnero y Presupuestos en plan Premium</span>
                    <Sparkles className="w-3 h-3 text-amber-300" />
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Toast Notification Banner */}
          {toastMsg && (
            <div className="mt-4 p-3 rounded-2xl bg-gradient-to-r from-[#6366F1]/20 via-[#7C3AED]/20 to-[#06B6D4]/20 border border-[#7C3AED]/40 text-white text-xs font-medium flex items-center justify-between animate-fadeIn shadow-lg">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{toastMsg}</span>
              </div>
              <button
                onClick={() => setToastMsg(null)}
                className="text-white/60 hover:text-white text-xs ml-2 cursor-pointer font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {/* Public Endorsers Row */}
          {selectedMetrics && (
            <div className="mt-6">
              <EndorsersRow
                endorsers={selectedMetrics.public_endorsers}
                totalUnique={selectedMetrics.unique_endorsers}
                onSelectEndorser={(endorserSlug) => onNavigate('profile', endorserSlug)}
              />
            </div>
          )}
        </div>
      </div>

      {/* EDIT MODE CONTROL PANEL / STICKY TOOLBAR - ONLY SHOWN TO OWNER */}
      {effectiveEditMode && (
        <div className="sticky top-0 z-30 bg-[#131726]/95 border-b border-[#7C3AED]/40 py-3 px-4 shadow-2xl backdrop-blur-md animate-fadeIn">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-white">
              <div className="p-1.5 rounded-xl bg-[#7C3AED]/20 text-[#A78BFA] border border-[#7C3AED]/30">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-white block">
                  Modo de Personalización de Perfil Activo
                </span>
                <span className="text-[11px] text-white/50 block">
                  Reordena (⬆️/⬇️), redimensiona (↔️ Completo/Mitad/Tercio) y muestra más o menos información (📑/📄)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Add Widget Button */}
              <button
                type="button"
                onClick={() => setIsAddWidgetOpen(true)}
                className="px-3.5 py-1.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold flex items-center gap-1.5 shadow-md shadow-[#7C3AED]/20 cursor-pointer transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar Widget</span>
              </button>

              {/* Edit Basic Info Button */}
              <button
                type="button"
                onClick={() => setIsEditBasicOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#7C3AED]" />
                <span>Editar Datos Básicos</span>
              </button>

              {/* Reset to Default Layout */}
              <button
                type="button"
                onClick={handleResetLayout}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/5 text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                title="Restablecer diseño original"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restablecer</span>
              </button>

              {/* Save Layout Button */}
              <button
                type="button"
                onClick={handleSaveLayout}
                className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1.5 shadow-md shadow-emerald-500/20 cursor-pointer transition-all"
              >
                <Check className="w-4 h-4" />
                <span>Guardar Diseño</span>
              </button>

              {/* Exit Edit Mode */}
              <button
                type="button"
                onClick={() => setIsEditMode(false)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Profile Grid Area (Bento-Grid of Modular Widgets) */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Profession Tabs (if multiple professions) */}
        {professionIds.length > 1 && (
          <div className="mb-6 flex items-center gap-2 border-b border-white/10 pb-3 overflow-x-auto">
            {professionIds.map((profId) => {
              const prof = state.professions.find((p) => p.id === profId);
              const isSelected = activeProfId === profId;
              return (
                <button
                  key={profId}
                  onClick={() => setSelectedProfId(profId)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] text-white shadow-md'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {prof?.name_es || 'Especialidad'}
                </button>
              );
            })}
          </div>
        )}

        {/* The Dynamic Widgets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-start">
          {visibleWidgets.map((w, index) => (
            <WidgetWrapper
              key={w.id}
              widget={w}
              isEditMode={effectiveEditMode}
              isFirst={index === 0}
              isLast={index === visibleWidgets.length - 1}
              onMoveUp={() => handleMoveWidget(w.id, 'up')}
              onMoveDown={() => handleMoveWidget(w.id, 'down')}
              onUpdateSpan={(span) => handleUpdateSpan(w.id, span)}
              onUpdateDensity={(dens) => handleUpdateDensity(w.id, dens)}
              onRemove={() => handleRemoveWidget(w.id)}
              onUpdateSettings={(settings) => handleUpdateSettings(w.id, settings)}
            >
              {renderWidgetContent(w)}
            </WidgetWrapper>
          ))}
        </div>

        {/* Empty State when all widgets removed */}
        {visibleWidgets.length === 0 && (
          <div className="py-20 text-center rounded-3xl bg-white/[0.02] border border-white/10 space-y-4">
            <Sliders className="w-12 h-12 text-[#7C3AED] mx-auto opacity-40" />
            <h3 className="text-lg font-bold text-white">
              No hay widgets activos en el perfil
            </h3>
            <p className="text-xs text-white/50 max-w-sm mx-auto">
              {isOwner
                ? 'Has ocultado o retirado todos los bloques del perfil. Puedes agregar los que desees desde la galería o restablecer el diseño inicial.'
                : 'El profesional aún no ha configurado bloques visibles en su perfil.'}
            </p>
            {isOwner && (
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddWidgetOpen(true)}
                  className="px-5 py-2.5 rounded-full bg-[#7C3AED] text-white font-bold text-xs shadow-lg shadow-[#7C3AED]/20 cursor-pointer"
                >
                  + Agregar Widgets
                </button>
                <button
                  type="button"
                  onClick={handleResetLayout}
                  className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-xs cursor-pointer"
                >
                  Restablecer Diseño
                </button>
              </div>
            )}
          </div>
        )}

        {/* Profile Identity & Legal Protection Footer */}
        <div className="mt-12 pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-white/40">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-white/30 shrink-0" />
            <span>
              Ficha profesional registrada bajo los términos de Recommend.ar • Origen:{' '}
              <strong className="text-white/60 font-mono">
                {person.origin === 'seeded' ? 'Padrón Oficial' : 'Registro Directo'}
              </strong>
              {person.identity_locked && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded bg-white/5 text-purple-300 font-mono">
                  Titularidad Bloqueada
                </span>
              )}
            </span>
          </div>

          {!isOwner && (
            <button
              onClick={() => onNavigate('dispute', person.slug)}
              className="text-white/50 hover:text-purple-300 transition-colors flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>¿Sos el titular legítimo? Iniciar disputa de identidad</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Add Widget Gallery Modal - ONLY ACCESSIBLE TO OWNER */}
      {isAddWidgetOpen && isOwner && (
        <AddWidgetModal
          isOpen={isAddWidgetOpen}
          onClose={() => setIsAddWidgetOpen(false)}
          activeWidgets={widgets}
          onAddWidget={handleAddWidget}
        />
      )}

      {/* Edit Basic Info Modal - ONLY ACCESSIBLE TO OWNER */}
      {isEditBasicOpen && isOwner && (
        <EditProfileBasicModal
          person={person}
          professions={state.professions}
          specialties={state.specialties}
          isOpen={isEditBasicOpen}
          onClose={() => setIsEditBasicOpen(false)}
          onSave={handleSaveBasicInfo}
        />
      )}

      {/* Role QR Code Modal */}
      {isQRModalOpen && (
        <RoleQRCodeModal
          person={person}
          role={selectedRoleForQR || undefined}
          isOpen={isQRModalOpen}
          onClose={() => setIsQRModalOpen(false)}
          onNavigateToRecommend={(url) => {
            const path = url.split('/recommend')[1] || '';
            setIsQRModalOpen(false);
            onNavigate('recommend', `${person.slug}${path}`);
          }}
        />
      )}

      {/* Place Map Modal */}
      {selectedPlaceForMap && !isQRModalOpen && (
        <PlaceMapModal
          place={selectedPlaceForMap}
          city={state.cities.find((c) => c.id === selectedPlaceForMap.city_id)}
          isOpen={true}
          onClose={() => setSelectedPlaceForMap(null)}
        />
      )}

      {/* Appointment Booking Modal */}
      {isBookingModalOpen && !isQRModalOpen && !selectedPlaceForMap && (
        <AppointmentBookingModal
          person={person}
          initialRole={selectedRoleForBooking}
          isOpen={isBookingModalOpen}
          onClose={() => setIsBookingModalOpen(false)}
        />
      )}

      {/* Quote Request Modal */}
      {isQuoteModalOpen && (
        <QuoteRequestModal
          isOpen={isQuoteModalOpen}
          onClose={() => setIsQuoteModalOpen(false)}
          professional={person}
          onSuccess={() => {
            setToastMsg('¡Solicitud de presupuesto enviada con éxito al profesional!');
            setTimeout(() => setToastMsg(null), 5000);
          }}
        />
      )}
    </div>
  );
};
