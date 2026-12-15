/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { RecommendIsotipo } from './ui/RecommendIsotipo';
import {
  Sparkles,
  Search,
  Building2,
  LayoutDashboard,
  ShieldCheck,
  User,
  RotateCcw,
  ChevronDown,
  KeyRound,
  UserPlus,
  LogIn,
  LogOut,
  ExternalLink,
  Calendar,
  Sun,
  Moon,
} from 'lucide-react';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string, param?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, onNavigate }) => {
  const { state, currentUser, currentPerson, isAdmin, openAuthModal, logoutUser, resetAllData } = useApp();
  const { isLight, toggleTheme } = useTheme();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // Count pending admin items
  const pendingDocsCount = state.personVerificationDocs.filter((d) => d.status === 'pending').length;
  const pendingPlacesCount = state.placeVerifications.filter((p) => p.status === 'pending').length;
  const pendingProfCount = state.professions.filter((p) => p.status === 'pending').length;
  const totalPendingAdmin = pendingDocsCount + pendingPlacesCount + pendingProfCount;

  const isGuest = currentUser.role === 'guest';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#080A12]/80 backdrop-blur-xl transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer"
          >
            <div className="relative flex items-center justify-center transition-transform group-hover:scale-105">
              <RecommendIsotipo size={32} className="drop-shadow-[0_2px_10px_rgba(99,102,241,0.25)]" />
            </div>

            <div className="hidden sm:block">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold tracking-tight text-white text-lg">
                  Recommend<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6366F1] to-[#7C3AED]">.ar</span>
                </span>
              </div>
              <p className="text-[10px] text-white/50 tracking-tight">
                Reputación Portátil Verificada
              </p>
            </div>
          </button>
        </div>

        {/* Center Nav Links - Frosted Capsule */}
        <nav className="hidden md:flex items-center gap-1 bg-[#131726]/60 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md text-xs font-medium">
          <button
            onClick={() => onNavigate('search')}
            className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              currentView === 'search'
                ? 'bg-white/15 text-white border border-white/20 shadow-sm font-semibold'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            Explorar
          </button>

          <button
            onClick={() => onNavigate('places')}
            className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              currentView === 'places'
                ? 'bg-white/15 text-white border border-white/20 shadow-sm font-semibold'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Lugares
          </button>

          <button
            onClick={() => onNavigate('about')}
            className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              currentView === 'about'
                ? 'bg-white/15 text-white border border-white/20 shadow-sm font-semibold'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#7C3AED]" />
            Acerca de
          </button>

          <button
            onClick={() => onNavigate('dashboard')}
            className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
              currentView.startsWith('dashboard') && !currentView.includes('admin')
                ? 'bg-white/15 text-white border border-white/20 shadow-sm font-semibold'
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Mi Dashboard
          </button>

          {isAdmin && (
            <button
              onClick={() => onNavigate('admin')}
              className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
                currentView === 'admin'
                  ? 'bg-[#7C3AED]/25 text-[#A78BFA] border border-[#7C3AED]/40 shadow-sm font-semibold'
                  : 'text-[#A78BFA]/70 hover:text-white hover:bg-white/5'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin
              {totalPendingAdmin > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-[#7C3AED]/30 text-white border border-[#7C3AED]/40">
                  {totalPendingAdmin}
                </span>
              )}
            </button>
          )}
        </nav>

        {/* Right Tools: Light Switch Toggle, Claim, New Professional & User Session */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Button to turn on or off the light - Icon only */}
          <button
            type="button"
            id="navbar-light-toggle-btn"
            onClick={toggleTheme}
            className={`flex items-center justify-center p-2 rounded-xl border backdrop-blur-md transition-all duration-300 cursor-pointer shadow-xs group ${
              isLight
                ? 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30 text-amber-900'
                : 'bg-white/10 hover:bg-white/15 border-white/15 text-white/90'
            }`}
            title={isLight ? 'Apagar la luz (Modo oscuro)' : 'Encender la luz (Modo claro)'}
            aria-label={isLight ? 'Apagar la luz' : 'Encender la luz'}
          >
            {isLight ? (
              <Sun className="w-4 h-4 text-amber-500 group-hover:rotate-45 transition-transform duration-300" />
            ) : (
              <Moon className="w-4 h-4 text-amber-300 group-hover:-rotate-12 transition-transform duration-300" />
            )}
          </button>

          {/* Quick Claim & Register Buttons (Only for Guests / Not Logged In) */}
          {isGuest && (
            <>
              <button
                onClick={() => onNavigate('claim')}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 backdrop-blur-md transition-all cursor-pointer shadow-sm"
                title="Reclamar perfil precargado del padrón oficial con búsqueda previa"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Reclamar Perfil</span>
              </button>

              <button
                onClick={() => onNavigate('register')}
                className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 backdrop-blur-md transition-all shadow-md shadow-[#7C3AED]/20 cursor-pointer"
                title="Registrar nuevo profesional"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Registrar Profesional</span>
              </button>
            </>
          )}

          {/* Guest Login or Logged-in User Menu */}
          {isGuest ? (
            <button
              onClick={() =>
                openAuthModal({
                  title: 'Iniciar Sesión en Recommend.ar',
                  subtitle: 'Ingresa con Google, LinkedIn, correo o DNI en un clic para gestionar tus credenciales y turnos.',
                  onSuccess: () => onNavigate('dashboard'),
                })
              }
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white backdrop-blur-md transition-all cursor-pointer shadow-sm"
            >
              <LogIn className="w-3.5 h-3.5 text-[#7C3AED]" />
              <span>Iniciar Sesión</span>
            </button>
          ) : (
            <div className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-2xl bg-[#131726]/70 border border-white/10 hover:border-white/20 backdrop-blur-md transition-all text-left cursor-pointer"
              >
                <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-[#6366F1]/30 to-[#7C3AED]/30 border border-white/10 flex items-center justify-center text-xs font-bold text-white overflow-hidden">
                  {currentPerson?.avatar_url ? (
                    <img
                      src={currentPerson.avatar_url}
                      alt={currentUser.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    currentUser.name[0]
                  )}
                </div>

                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold text-white/90 flex items-center gap-1">
                    <span className="truncate max-w-[130px]">{currentUser.name}</span>
                    {currentPerson?.verification_level === 2 && (
                      <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <div className="text-[10px] text-white/50 capitalize">
                    {currentUser.role === 'admin'
                      ? 'Super Admin'
                      : currentPerson
                      ? `Nivel ${currentPerson.verification_level || 1} • ${currentPerson.plan.toUpperCase()}`
                      : 'Usuario Registrado'}
                  </div>
                </div>

                <ChevronDown className="w-3.5 h-3.5 text-white/50 hidden sm:block" />
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 p-2.5 rounded-3xl bg-[#131726]/95 border border-white/10 shadow-2xl backdrop-blur-2xl z-50 animate-in fade-in space-y-1">
                  {/* Account Header */}
                  <div className="px-3 py-2 border-b border-white/10 text-xs">
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <span>{currentUser.name}</span>
                      {currentPerson?.verification_level === 2 && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                          N2 Pro
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-white/50 truncate mt-0.5">
                      {currentPerson ? `${currentPerson.slug}@recommend.ar` : 'Cuenta activa'}
                    </p>
                  </div>

                  {/* Navigation actions */}
                  <div className="py-1 space-y-0.5 text-xs">
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onNavigate('dashboard');
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-white/80 hover:text-white hover:bg-white/5 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#7C3AED]" />
                      <span>Mi Panel de Control</span>
                    </button>

                    {currentPerson && (
                      <>
                        <button
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            onNavigate('profile', currentPerson.slug);
                          }}
                          className="w-full px-3 py-2 rounded-xl text-left text-white/80 hover:text-white hover:bg-white/5 flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4 text-white/50" />
                          <span>Ver Mi Perfil Público</span>
                        </button>

                        <button
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            onNavigate('dashboard', 'citas');
                          }}
                          className="w-full px-3 py-2 rounded-xl text-left text-white/80 hover:text-white hover:bg-white/5 flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Calendar className="w-4 h-4 text-white/50" />
                          <span>Agenda y Turnos</span>
                        </button>
                      </>
                    )}

                    {isAdmin && (
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onNavigate('admin');
                        }}
                        className="w-full px-3 py-2 rounded-xl text-left text-[#A78BFA] hover:text-white hover:bg-[#7C3AED]/20 flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#7C3AED]" />
                        <span>Panel de Administración</span>
                      </button>
                    )}
                  </div>

                  {/* Account actions: Theme Switch, Logout & Reset */}
                  <div className="pt-2 border-t border-white/10 space-y-1">
                    <button
                      onClick={() => toggleTheme()}
                      className="w-full px-3 py-2 rounded-xl text-white/80 hover:text-white hover:bg-white/5 text-xs flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        {isLight ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-amber-300" />}
                        <span>{isLight ? 'Luz encendida (Claro)' : 'Luz apagada (Oscuro)'}</span>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-white/80">
                        {isLight ? 'Apagar' : 'Encender'}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        logoutUser();
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-white/70 hover:text-rose-300 hover:bg-rose-950/20 text-xs flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-rose-400" />
                      <span>Cerrar Sesión</span>
                    </button>

                    <button
                      onClick={() => {
                        resetAllData();
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full px-3 py-1.5 rounded-xl text-white/40 hover:text-white/70 hover:bg-white/5 text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restablecer datos locales</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile nav sub-bar */}
      <div className="md:hidden flex items-center justify-around border-t border-white/10 bg-[#131726]/60 backdrop-blur-md py-2.5 px-4 text-xs">
        <button
          onClick={() => onNavigate('search')}
          className={`flex flex-col items-center gap-1 ${
            currentView === 'search' ? 'text-white font-semibold' : 'text-white/50'
          }`}
        >
          <Search className="w-4 h-4" />
          <span>Explorar</span>
        </button>

        <button
          onClick={() => onNavigate('places')}
          className={`flex flex-col items-center gap-1 ${
            currentView === 'places' ? 'text-white font-semibold' : 'text-white/50'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Lugares</span>
        </button>

        <button
          onClick={() => onNavigate('dashboard')}
          className={`flex flex-col items-center gap-1 ${
            currentView.startsWith('dashboard') ? 'text-white font-semibold' : 'text-white/50'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Dashboard</span>
        </button>

        {isAdmin && (
          <button
            onClick={() => onNavigate('admin')}
            className={`flex flex-col items-center gap-1 ${
              currentView === 'admin' ? 'text-[#A78BFA] font-semibold' : 'text-white/50'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Admin</span>
          </button>
        )}
      </div>
    </header>
  );
};
