/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, Suspense, lazy } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { dbg, dbgClear, dbgTrail, DebugTrailEntry } from './lib/debugLog';
import { clearPendingEmailConfirmation } from './lib/storage';
import {
  RouteState,
  parseLocationToRoute,
  buildUrlFromRoute,
  getRouteDocumentTitle,
} from './lib/router';
import { Navbar } from './components/Navbar';
import { RecommendIsotipo } from './components/ui/RecommendIsotipo';
import { AuthQuickModal } from './components/ui/AuthQuickModal';
import { HomeLandingView } from './components/views/HomeLandingView';

const AboutView = lazy(() => import('./components/views/AboutView').then((m) => ({ default: m.AboutView })));
const SearchExploreView = lazy(() => import('./components/views/SearchExploreView').then((m) => ({ default: m.SearchExploreView })));
const PublicProfileView = lazy(() => import('./components/views/PublicProfileView').then((m) => ({ default: m.PublicProfileView })));
const EndorseFlowView = lazy(() => import('./components/views/EndorseFlowView').then((m) => ({ default: m.EndorseFlowView })));
const PublicPlaceView = lazy(() => import('./components/views/PublicPlaceView').then((m) => ({ default: m.PublicPlaceView })));
const ClaimProfileView = lazy(() => import('./components/views/ClaimProfileView').then((m) => ({ default: m.ClaimProfileView })));
const RegisterProfessionalView = lazy(() => import('./components/views/RegisterProfessionalView').then((m) => ({ default: m.RegisterProfessionalView })));
const DashboardView = lazy(() => import('./components/views/DashboardView').then((m) => ({ default: m.DashboardView })));
const AdminPanelView = lazy(() => import('./components/views/AdminPanelView').then((m) => ({ default: m.AdminPanelView })));
const RightToBeForgottenView = lazy(() => import('./components/views/RightToBeForgottenView').then((m) => ({ default: m.RightToBeForgottenView })));
const IdentityDisputeView = lazy(() => import('./components/views/IdentityDisputeView').then((m) => ({ default: m.IdentityDisputeView })));

const ViewLoadingFallback: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 py-24 flex flex-col items-center justify-center gap-3 text-center">
    <div className="w-8 h-8 rounded-full border-2 border-[#7C3AED]/30 border-t-[#06B6D4] animate-spin" />
    <span className="text-xs text-white/60 tracking-wide">Cargando vista...</span>
  </div>
);

const AppContent: React.FC = () => {
  const { state, authModal, closeAuthModal, openAuthModal } = useApp();
  const { isLight } = useTheme();
  const [route, setRoute] = useState<RouteState>(() =>
    typeof window !== 'undefined'
      ? parseLocationToRoute(window.location.pathname, window.location.search)
      : { view: 'home' }
  );

  useEffect(() => {
    dbg('page_load');
    const onHide = () => dbg('page_hide');
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') dbg('page_hidden');
    };
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseLocationToRoute(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    let personName: string | undefined;
    let placeName: string | undefined;
    if ((route.view === 'profile' || route.view === 'person' || route.view === 'recommend') && route.param) {
      const slug = route.param.split('?')[0];
      const p = state.persons.find((item) => item.slug === slug);
      if (p) personName = `${p.first_name} ${p.last_name}`.trim();
    } else if (route.view === 'place' && route.param) {
      const pl = state.places.find((item) => item.slug === route.param);
      if (pl) placeName = pl.name;
    }
    document.title = getRouteDocumentTitle(route, { personName, placeName });

    const canonicalHref = `${window.location.origin}${buildUrlFromRoute(route)}`;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalHref);
  }, [route, state.persons, state.places]);

  // History API router
  const handleNavigate = (view: string, param?: string) => {
    if (view === 'login') {
      openAuthModal({
        title: 'Iniciar Sesión / Registro',
        subtitle: param
          ? 'Inicia sesión o regístrate para reclamar la titularidad del establecimiento en Mis Lugares.'
          : 'Inicia sesión o regístrate para continuar.',
        onSuccess: () => {
          if (param) {
            const nextRoute: RouteState = { view: 'place', param };
            const nextUrl = buildUrlFromRoute(nextRoute, window.location.search);
            if (window.location.pathname + window.location.search !== nextUrl) {
              window.history.pushState(null, '', nextUrl);
            }
            setRoute(nextRoute);
          }
        },
      });
      return;
    }
    const nextRoute: RouteState = { view, param };
    const nextUrl = buildUrlFromRoute(nextRoute, window.location.search);
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderCurrentView = () => {
    switch (route.view) {
      case 'home':
        return <HomeLandingView onNavigate={handleNavigate} />;

      case 'about':
        return <AboutView onNavigate={handleNavigate} />;

      case 'search':
      case 'explore':
        return <SearchExploreView param={route.param} onNavigate={handleNavigate} />;

      case 'profile':
      case 'person':
        return <PublicProfileView slug={route.param || ''} onNavigate={handleNavigate} />;

      case 'recommend':
        return <EndorseFlowView param={route.param || ''} onNavigate={handleNavigate} />;


      case 'places':
        return <PublicPlaceView onNavigate={handleNavigate} />;

      case 'place':
        return <PublicPlaceView slug={route.param} onNavigate={handleNavigate} />;

      case 'claim':
        return <ClaimProfileView slug={route.param} onNavigate={handleNavigate} />;

      case 'dispute':
        return <IdentityDisputeView slug={route.param} onNavigate={handleNavigate} />;

      case 'register':
        return <RegisterProfessionalView onNavigate={handleNavigate} />;

      case 'dashboard':
        return <DashboardView initialTab={route.param} onNavigate={handleNavigate} />;

      case 'admin':
        return <AdminPanelView onNavigate={handleNavigate} />;

      case 'derecho-al-olvido':
      case 'olvido':
        return <RightToBeForgottenView onNavigate={handleNavigate} />;

      default:
        return <HomeLandingView onNavigate={handleNavigate} />;
    }
  };

  return (
    <div
      className={`min-h-screen ${
        isLight ? 'bg-[#F0F9FF] text-[#1e293b]' : 'bg-[#080A12] text-[#F8FAFC]'
      } flex flex-col selection:bg-[#7C3AED] selection:text-white font-sans antialiased relative overflow-x-hidden transition-colors duration-300`}
    >
      {/* Ambient Luminous Glow Orbs */}
      {isLight ? (
        <>
          <div className="glow-orb glow-orb-1 fixed top-[-10%] left-[-10%] w-[650px] h-[650px] rounded-full bg-[#C7D2FE] opacity-50 blur-[100px] pointer-events-none z-0 transition-opacity duration-500" />
          <div className="glow-orb glow-orb-2 fixed bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#DDD6FE] opacity-55 blur-[100px] pointer-events-none z-0 transition-opacity duration-500" />
          <div className="glow-orb glow-orb-3 fixed top-[25%] right-[5%] w-[350px] h-[350px] rounded-full bg-[#A5F3FC] opacity-35 blur-[80px] pointer-events-none z-0 transition-opacity duration-500" />
        </>
      ) : (
        <>
          <div className="glow-orb glow-orb-1 fixed top-[-10%] left-[-10%] w-[650px] h-[650px] rounded-full bg-[#5B21B6] opacity-35 blur-[100px] pointer-events-none z-0 transition-opacity duration-500" />
          <div className="glow-orb glow-orb-2 fixed bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#7C3AED] opacity-35 blur-[100px] pointer-events-none z-0 transition-opacity duration-500" />
          <div className="glow-orb glow-orb-3 fixed top-[25%] right-[5%] w-[350px] h-[350px] rounded-full bg-[#06B6D4] opacity-25 blur-[80px] pointer-events-none z-0 transition-opacity duration-500" />
        </>
      )}

      {/* Top Navigation */}
      <Navbar currentView={route.view} onNavigate={handleNavigate} />

      {/* Resultado de la validación de correo (?emailConfirmed / ?emailConfirmError) */}
      <EmailConfirmationBanner />

      {/* Global Auth Modal - Singleton instance strictly prevents overlapping auth dialogs */}
      <AuthQuickModal
        isOpen={authModal.isOpen}
        title={authModal.title}
        subtitle={authModal.subtitle}
        onClose={closeAuthModal}
        onSuccess={authModal.onSuccess}
      />

      {/* Main Content View */}
      <main className="flex-1 relative z-10">
        <Suspense fallback={<ViewLoadingFallback />}>{renderCurrentView()}</Suspense>
      </main>

      <DebugTrailOverlay />

      {/* Frosted Glass Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#131726]/40 backdrop-blur-xl py-10 mt-auto text-xs transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center">
              <RecommendIsotipo size={26} className="drop-shadow-[0_2px_8px_rgba(99,102,241,0.2)]" />
            </div>
            <div>
              <span className="font-extrabold text-white tracking-tight">
                Recommend<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6366F1] to-[#7C3AED]">.ar</span>
              </span>
              <p className="text-[11px] text-white/50">
                Infraestructura de reputación profesional verificada y portabilidad de prestigio.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-white/60 text-[11px] font-medium">
            <button
              onClick={() => handleNavigate('home')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Inicio
            </button>
            <button
              onClick={() => handleNavigate('about')}
              className="hover:text-[#7C3AED] transition-colors cursor-pointer"
            >
              Acerca de Recommend.ar
            </button>
            <button
              onClick={() => handleNavigate('search')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Explorar
            </button>
            <button
              onClick={() => handleNavigate('places')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Establecimientos
            </button>
            <button
              onClick={() => handleNavigate('claim')}
              className="hover:text-amber-300 transition-colors cursor-pointer"
            >
              Reclamar Perfil de Padrón
            </button>
            <button
              onClick={() => handleNavigate('register')}
              className="hover:text-[#7C3AED] transition-colors cursor-pointer"
            >
              Nuevo Profesional
            </button>
            <button
              onClick={() => handleNavigate('derecho-al-olvido')}
              className="hover:text-rose-400 text-white/50 transition-colors cursor-pointer"
            >
              Derecho al Olvido
            </button>
          </div>

          <div className="text-[10px] text-white/40 uppercase tracking-widest font-mono">
            Recommend.ar • v0
          </div>
        </div>
      </footer>
    </div>
  );
};

/**
 * Muestra el resultado de la validación de correo cuando el titular vuelve
 * desde el enlace (`?emailConfirmed=1` o `?emailConfirmError=...`). Limpia la
 * query para que no se repita al recargar.
 */
const EmailConfirmationBanner: React.FC = () => {
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const ok = params.get('emailConfirmed');
    const err = params.get('emailConfirmError');
    if (!ok && !err) return;
    const email = params.get('email') || '';
    if (ok) {
      clearPendingEmailConfirmation();
      setStatus({
        kind: 'ok',
        text: `Correo ${email ? `${email} ` : ''}confirmado. Ya podés iniciar sesión desde cualquier dispositivo.`,
      });
    } else {
      const messages: Record<string, string> = {
        expired: 'El enlace de confirmación venció. Pedí uno nuevo desde la aplicación.',
        signature: 'El enlace de confirmación no es válido.',
        malformed: 'El enlace de confirmación no es válido.',
        secret: 'La confirmación por correo no está configurada en el servidor.',
        server: 'No pudimos confirmar tu correo en este momento. Intentá de nuevo más tarde.',
      };
      setStatus({ kind: 'error', text: messages[err || ''] || 'No pudimos confirmar tu correo.' });
    }
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  if (!status) return null;
  const isOk = status.kind === 'ok';
  return (
    <div className="relative z-20 px-4 pt-3">
      <div
        className={`max-w-3xl mx-auto rounded-xl border px-4 py-3 text-sm flex items-start justify-between gap-3 ${
          isOk
            ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
            : 'border-rose-400/30 bg-rose-500/10 text-rose-200'
        }`}
      >
        <span>{status.text}</span>
        <button
          onClick={() => setStatus(null)}
          className="shrink-0 text-white/60 hover:text-white"
          aria-label="Cerrar aviso"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

/**
 * Debug-only floating trail viewer. Enable it with `?dbg=1` in the URL and the
 * breadcrumb trail survives full reloads, so we can see the last steps before a
 * mobile tab got restored/killed during a photo upload.
 */
const DebugTrailOverlay: React.FC = () => {
  const [trail, setTrail] = useState<DebugTrailEntry[]>([]);

  useEffect(() => {
    setTrail(dbgTrail());
    const id = setInterval(() => setTrail(dbgTrail()), 1000);
    return () => clearInterval(id);
  }, []);

  const show =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('dbg');
  if (!show) return null;

  return (
    <div
      className="fixed bottom-2 left-2 z-[9999] max-h-56 w-[260px] overflow-auto rounded-xl bg-black/85 text-[10px] font-mono text-emerald-300 p-2.5 border border-white/10 pointer-events-none"
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-white/60 font-semibold">dbg trail</span>
        <button
          type="button"
          onClick={dbgClear}
          className="text-white/40 hover:text-white text-[10px] pointer-events-auto cursor-pointer"
        >
          limpiar
        </button>
      </div>
      {trail.length === 0 && <div className="text-white/30">(vacío)</div>}
      {trail.slice(-25).map((e, i) => (
        <div key={i} className="whitespace-nowrap">
          {new Date(e.ts).toLocaleTimeString()} {e.t}
        </div>
      ))}
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ThemeProvider>
  );
}
