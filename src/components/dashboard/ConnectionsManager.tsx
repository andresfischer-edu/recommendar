/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { UserConnection, Person, RoleMetrics, Role, Place } from '../../types';
import { TrustScoreBadge } from '../ui/TrustScoreBadge';
import { downloadVCardFile } from '../../lib/vcard';
import {
  BookmarkCheck,
  Search,
  Download,
  Calendar,
  HeartHandshake,
  Trash2,
  Edit3,
  Check,
  X,
  ExternalLink,
  Phone,
  Mail,
  MapPin,
  Sparkles,
  UserPlus,
  ShieldCheck,
  Tag,
  MessageSquare,
  ChevronRight,
  Filter,
  UserCheck,
} from 'lucide-react';

interface ConnectionsManagerProps {
  onNavigate: (view: string, param?: string) => void;
}

export const ConnectionsManager: React.FC<ConnectionsManagerProps> = ({ onNavigate }) => {
  const {
    state,
    currentUser,
    getFollowedConnections,
    unfollowPerson,
    updateConnectionNotes,
    toggleFollowPerson,
    getRolesByPerson,
  } = useApp();

  const connectionsData = getFollowedConnections();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [tempNotes, setTempNotes] = useState<string>('');
  const [tempCategory, setTempCategory] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Available categories in the user's collection
  const existingCategories: string[] = Array.from(
    new Set(
      connectionsData
        .map((c) => c.connection.category)
        .filter((cat): cat is string => typeof cat === 'string' && cat.trim().length > 0)
    )
  );

  const defaultCategories: string[] = ['Salud', 'Favoritos', 'Colegas', 'General'];
  const allCategories: string[] = Array.from(new Set([...defaultCategories, ...existingCategories]));

  // Filtered connections
  const filteredConnections = connectionsData.filter(({ connection, person, metrics }) => {
    const q = searchQuery.toLowerCase().trim();
    const fullName = `${person.first_name} ${person.last_name}`.toLowerCase();
    const category = (connection.category || '').toLowerCase();
    const notes = (connection.notes || '').toLowerCase();

    // Check professions
    const profNames = person.declared_professions
      .map((pId) => state.professions.find((p) => p.id === pId)?.name_es.toLowerCase() || '')
      .join(' ');

    const matchesSearch =
      !q ||
      fullName.includes(q) ||
      profNames.includes(q) ||
      category.includes(q) ||
      notes.includes(q);

    const matchesCategory =
      selectedCategory === 'all' ||
      (connection.category || 'General').toLowerCase() === selectedCategory.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  const handleStartEditNotes = (conn: UserConnection) => {
    setEditingNotesId(conn.id);
    setTempNotes(conn.notes || '');
    setTempCategory(conn.category || 'General');
  };

  const handleSaveNotes = (connId: string) => {
    updateConnectionNotes(connId, tempNotes, tempCategory);
    setEditingNotesId(null);
    setToastMsg('Notas personales actualizadas.');
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleCancelEdit = () => {
    setEditingNotesId(null);
  };

  const handleDownloadVCard = (person: Person) => {
    const roles = getRolesByPerson(person.id).filter((r) => r.is_active);
    downloadVCardFile({
      person,
      professions: state.professions,
      cities: state.cities,
      roles,
    });
    setToastMsg(`Tarjeta de contacto de ${person.first_name} descargada.`);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleRemoveConnection = (personId: string, personName: string) => {
    if (window.confirm(`¿Deseas eliminar a ${personName} de tu Directorio de Conexiones?`)) {
      unfollowPerson(personId);
      setToastMsg(`Has eliminado a ${personName} de tus conexiones.`);
      setTimeout(() => setToastMsg(null), 3000);
    }
  };

  // Suggestions for empty state or quick discovery
  const followedPersonIds = new Set(connectionsData.map((c) => c.person.id));
  const suggestedPersons = state.persons
    .filter((p) => p.id !== currentUser.person_id && !followedPersonIds.has(p.id))
    .slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Toast feedback */}
      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#6366F1]/20 via-[#7C3AED]/20 to-[#06B6D4]/20 border border-[#7C3AED]/40 text-white text-xs font-medium flex items-center justify-between animate-fadeIn shadow-lg">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span>{toastMsg}</span>
          </div>
          <button
            onClick={() => setToastMsg(null)}
            className="text-white/60 hover:text-white text-xs cursor-pointer font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#131726] to-[#191D2D] border border-white/10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-[#6366F1]/20 to-[#7C3AED]/20 text-[#7C3AED] border border-[#7C3AED]/30">
              <BookmarkCheck className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight">
              Mi Directorio de Conexiones
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white/80 font-mono text-xs font-semibold">
              {connectionsData.length} profesionales
            </span>
          </div>
          <p className="text-xs text-white/60 max-w-xl">
            Tu libreta personal de profesionales verificados. Guarda contactos en tu teléfono con 1 click, escribe notas privadas de seguimiento y gestiona tus recomendaciones.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('search')}
            className="px-4 py-2.5 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-[#7C3AED]/20 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Explorar Profesionales</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre, especialidad, notas o ciudad..."
            className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-[#131726]/60 border border-white/10 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#7C3AED] transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-xs cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
              selectedCategory === 'all'
                ? 'bg-white/15 text-white border-white/20 font-semibold shadow-sm'
                : 'bg-white/[0.03] text-white/60 hover:text-white border-white/5'
            }`}
          >
            Todos ({connectionsData.length})
          </button>
          {allCategories.map((cat) => {
            const count = connectionsData.filter(
              (c) => (c.connection.category || 'General').toLowerCase() === cat.toLowerCase()
            ).length;
            if (count === 0 && selectedCategory !== cat) return null;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                  selectedCategory === cat
                    ? 'bg-[#7C3AED]/20 text-[#A78BFA] border-[#7C3AED]/40 font-semibold shadow-sm'
                    : 'bg-white/[0.03] text-white/60 hover:text-white border-white/5'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Connections Grid */}
      {filteredConnections.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredConnections.map(({ connection, person, metrics }) => {
            const roles = getRolesByPerson(person.id).filter((r) => r.is_active);
            const mainProfessionObj = state.professions.find((p) => person.declared_professions.includes(p.id));
            const mainPlace = roles[0]?.place;
            const isEditing = editingNotesId === connection.id;

            return (
              <div
                key={connection.id}
                className="p-5 rounded-3xl bg-[#131726]/60 border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between gap-4 shadow-lg backdrop-blur-sm group"
              >
                {/* Card Top: Avatar, Info & Category Badge */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        {person.avatar_url ? (
                          <img
                            src={person.avatar_url}
                            alt={person.first_name}
                            className="w-12 h-12 rounded-2xl object-cover border border-white/10"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#6366F1]/20 via-[#7C3AED]/20 to-[#06B6D4]/20 border border-white/10 flex items-center justify-center font-bold text-white text-sm">
                            {person.first_name[0]}{person.last_name[0]}
                          </div>
                        )}
                        {person.verification_level >= 2 && (
                          <div
                            className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-slate-900 border border-emerald-400 text-emerald-400"
                            title="Identidad y Matrícula Verificadas Nivel 2"
                          >
                            <ShieldCheck className="w-3 h-3" />
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => onNavigate('profile', person.slug)}
                            className="font-bold text-white text-sm hover:text-[#7C3AED] transition-colors text-left cursor-pointer flex items-center gap-1"
                          >
                            <span>{person.first_name} {person.last_name}</span>
                          </button>
                        </div>
                        <p className="text-xs text-[#7C3AED] font-medium">
                          {mainProfessionObj?.name_es || 'Profesional'}
                        </p>
                        {mainPlace && (
                          <p className="text-[11px] text-white/50 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-white/40 shrink-0" />
                            <span className="truncate">{mainPlace.name}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Trust Score & Category Pill */}
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <TrustScoreBadge
                        score={metrics?.trust_score ?? 0}
                        totalEndorsements={metrics?.total_endorsements ?? 0}
                        size="sm"
                      />
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/5 border border-white/10 text-white/70">
                        {connection.category || 'General'}
                      </span>
                    </div>
                  </div>

                  {/* Private Notes Section */}
                  <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 text-xs space-y-2">
                    {isEditing ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Tag className="w-3.5 h-3.5 text-[#7C3AED]" />
                          <label className="text-[10px] uppercase font-bold text-white/60">Categoría:</label>
                          <input
                            type="text"
                            value={tempCategory}
                            onChange={(e) => setTempCategory(e.target.value)}
                            placeholder="Ej: Salud, Familia, Colega..."
                            className="flex-1 px-2.5 py-1 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#7C3AED]"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] uppercase font-bold text-white/60 block mb-1">
                            Notas Privadas:
                          </label>
                          <textarea
                            value={tempNotes}
                            onChange={(e) => setTempNotes(e.target.value)}
                            placeholder="Añade notas personales (ej: días de atención, derivado por, etc.)..."
                            rows={2}
                            className="w-full p-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-[#7C3AED] resize-none"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 text-[11px] font-medium cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveNotes(connection.id)}
                            className="px-3 py-1 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            Guardar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-white/50 uppercase tracking-wider">
                            <MessageSquare className="w-3 h-3 text-[#7C3AED]" />
                            <span>Nota personal:</span>
                          </div>
                          <p className="text-xs text-white/80 italic">
                            {connection.notes || (
                              <span className="text-white/30 not-italic">
                                Sin notas privadas. Haz clic en el lápiz para agregar una.
                              </span>
                            )}
                          </p>
                        </div>
                        <button
                          onClick={() => handleStartEditNotes(connection)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer shrink-0"
                          title="Editar notas o categoría"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Direct Contact Numbers (if available) */}
                  {person.phones && person.phones.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                      {person.phones.map((phone, pIdx) => {
                        const phVal = phone.number || phone.phone || '';
                        return (
                          <a
                            key={phone.id || `conn-ph-${pIdx}-${phVal}`}
                            href={`https://wa.me/${phVal.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-500/20 text-emerald-300 font-mono flex items-center gap-1 transition-colors"
                          >
                            <Phone className="w-3 h-3 text-emerald-400" />
                            <span>{phVal}</span>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Card Bottom: Action Buttons */}
                <div className="pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {/* vCard Download */}
                    <button
                      type="button"
                      onClick={() => handleDownloadVCard(person)}
                      className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/10 transition-colors cursor-pointer shadow-sm"
                      title="Descargar tarjeta (.vcf) para guardar en la agenda de tu teléfono"
                    >
                      <Download className="w-3.5 h-3.5 text-[#7C3AED]" />
                      <span>Guardar Contacto</span>
                    </button>

                    {/* Book Appointment if allowed */}
                    {person.allow_appointments !== false && (
                      <button
                        type="button"
                        onClick={() => onNavigate('profile', person.slug)}
                        className="px-3 py-1.5 rounded-full bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Pedir Turno</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('profile', person.slug)}
                      className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
                      title="Ver Perfil Público Completo"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveConnection(person.id, `${person.first_name} ${person.last_name}`)}
                      className="p-2 rounded-full bg-white/5 hover:bg-rose-500/20 text-white/50 hover:text-rose-400 transition-colors cursor-pointer"
                      title="Eliminar de mi Directorio"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="p-12 rounded-3xl bg-[#131726]/40 border border-white/10 text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-[#6366F1]/20 via-[#7C3AED]/20 to-[#06B6D4]/20 border border-white/10 flex items-center justify-center text-[#7C3AED] mx-auto">
            <BookmarkCheck className="w-8 h-8" />
          </div>

          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-bold text-white">
              {searchQuery ? 'No se encontraron coincidencias' : 'Tu directorio de conexiones está vacío'}
            </h3>
            <p className="text-xs text-white/60">
              {searchQuery
                ? `No encontramos profesionales que coincidan con "${searchQuery}". Intenta con otros términos.`
                : 'Puedes seguir a profesionales desde sus perfiles para tener a mano sus teléfonos, consultorios y descargar sus tarjetas de contacto en cualquier momento.'}
            </p>
          </div>

          {searchQuery ? (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
            >
              Restablecer filtros
            </button>
          ) : (
            <button
              onClick={() => onNavigate('search')}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-95 text-white text-xs font-bold shadow-lg shadow-[#7C3AED]/20 cursor-pointer"
            >
              Explorar Directorio de Profesionales
            </button>
          )}

          {/* Suggested items if any */}
          {suggestedPersons.length > 0 && !searchQuery && (
            <div className="pt-8 border-t border-white/10 max-w-2xl mx-auto text-left space-y-3">
              <h4 className="text-xs font-bold text-white/80 uppercase tracking-wider">
                Profesionales sugeridos para agregar a tus conexiones:
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {suggestedPersons.map((p) => {
                  const prof = state.professions.find((pr) => p.declared_professions.includes(pr.id));
                  return (
                    <div
                      key={p.id}
                      className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/15 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-xs text-white truncate">
                          {p.first_name} {p.last_name}
                        </p>
                        <p className="text-[11px] text-[#7C3AED] truncate">
                          {prof?.name_es || 'Profesional'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = toggleFollowPerson(p.id, 'Salud');
                          setToastMsg(res.message);
                          setTimeout(() => setToastMsg(null), 3000);
                        }}
                        className="w-full py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <UserPlus className="w-3 h-3 text-[#7C3AED]" />
                        <span>Seguir</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
