import React, { useState } from 'react';
import { Search, MapPin, Star, Loader2, CheckCircle2, AlertCircle, X, Unlink, ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Place } from '../../types';
import { GoogleIcon } from './GooglePlaceWidget';

interface GooglePlacesSyncModalProps {
  place: Place;
  isOpen: boolean;
  onClose: () => void;
}

interface PlaceSearchResult {
  place_id: string;
  name: string;
  address: string;
  rating?: number;
  user_ratings_total?: number;
  google_maps_uri?: string;
  business_status?: string;
}

export const GooglePlacesSyncModal: React.FC<GooglePlacesSyncModalProps> = ({
  place,
  isOpen,
  onClose,
}) => {
  const { searchGooglePlaces, syncGooglePlace, unlinkGooglePlace, state, canManagePlaceGoogleSync } = useApp();
  const city = state.cities.find((c) => c.id === place.city_id);

  const isAuthorized = canManagePlaceGoogleSync(place);

  const [query, setQuery] = useState(`${place.name} ${city?.name || ''}`.trim());
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    if (!isAuthorized) {
      setErrorMessage('Solo el Super Administrador y el Propietario del lugar pueden vincular con Google Places.');
      return;
    }

    setIsSearching(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const res = await searchGooglePlaces(query);
    setIsSearching(false);
    setHasSearched(true);

    if (res.success && res.places) {
      setSearchResults(res.places);
      if (res.places.length === 0) {
        setErrorMessage('No se encontraron establecimientos en Google Maps con esa búsqueda.');
      }
    } else {
      setErrorMessage('Servicio no disponible');
    }
  };

  const handleSync = async (googlePlaceId: string) => {
    if (!isAuthorized) {
      setErrorMessage('Solo el Super Administrador y el Propietario del lugar pueden vincular con Google Places.');
      return;
    }

    setSelectedPlaceId(googlePlaceId);
    setIsSyncing(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const res = await syncGooglePlace(place.id, googlePlaceId);
    setIsSyncing(false);

    if (res.success) {
      setSuccessMessage('¡Establecimiento vinculado y sincronizado exitosamente con Google Places!');
      setTimeout(() => {
        onClose();
      }, 1400);
    } else {
      setErrorMessage('Servicio no disponible');
    }
  };

  const handleUnlink = () => {
    if (!isAuthorized) {
      setErrorMessage('Solo el Super Administrador y el Propietario del lugar pueden desvincular Google Places.');
      return;
    }

    if (confirm('¿Estás seguro de que deseas desvincular este lugar de Google Places?')) {
      unlinkGooglePlace(place.id);
      setSuccessMessage('Establecimiento desvinculado.');
      setTimeout(() => {
        onClose();
      }, 800);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="w-full max-w-xl p-6 rounded-3xl bg-[#131726]/95 border border-white/10 shadow-2xl text-white space-y-5 max-h-[90vh] overflow-y-auto backdrop-blur-xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-xl bg-white/10 border border-white/10">
              <GoogleIcon className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-white">Vincular con Google Places</h3>
              <p className="text-xs text-white/50">{place.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Authorization Check */}
        {!isAuthorized ? (
          <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center space-y-3">
            <ShieldAlert className="w-10 h-10 text-amber-400 mx-auto" />
            <h4 className="text-sm font-bold text-amber-300">Acceso Exclusivo</h4>
            <p className="text-xs text-white/70 max-w-md mx-auto leading-relaxed">
              La vinculación y sincronización con Google Places únicamente puede ser realizada por el <b>Super Administrador</b> o por el <b>Propietario verificado</b> de este establecimiento.
            </p>
            <div className="pt-2">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Currently Linked Status */}
            {place.google_place && (
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Vinculado actualmente con Google
                  </span>
                  <div className="text-white font-medium">
                    Calificación: <span className="text-amber-400 font-bold">★ {place.google_place.rating}</span> ({place.google_place.user_rating_count} reseñas)
                  </div>
                  <div className="text-white/40 text-[11px]">
                    ID: {place.google_place.google_place_id}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleSync(place.google_place!.google_place_id)}
                    disabled={isSyncing}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium border border-white/10 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSyncing ? 'Sincronizando...' : 'Actualizar Ahora'}
                  </button>
                  <button
                    onClick={handleUnlink}
                    className="p-1.5 rounded-xl text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition-all cursor-pointer"
                    title="Desvincular establecimiento"
                  >
                    <Unlink className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Search Form */}
            <form onSubmit={handleSearch} className="space-y-2">
              <label className="text-xs font-semibold text-white/80 block">
                Buscar establecimiento en Google Maps:
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Nombre de la clínica, sanatorio o consultorio..."
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-white text-xs focus:border-[#6366F1] focus:outline-none placeholder:text-white/30"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching || !query.trim()}
                  className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#6366F1] to-[#7C3AED] hover:opacity-90 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-md shadow-[#6366F1]/20 transition-all shrink-0"
                >
                  {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>Buscar</span>
                </button>
              </div>
            </form>

            {/* Feedback Messages */}
            {errorMessage && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Results List */}
            {hasSearched && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-white/70 uppercase tracking-wider">
                  Resultados encontrados ({searchResults.length})
                </h4>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {searchResults.map((res) => (
                    <div
                      key={res.place_id}
                      className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white truncate">{res.name}</span>
                          {res.rating ? (
                            <span className="flex items-center gap-1 text-amber-400 font-semibold shrink-0">
                              <Star className="w-3 h-3 fill-amber-400" />
                              {res.rating.toFixed(1)} ({res.user_ratings_total})
                            </span>
                          ) : null}
                        </div>
                        <p className="text-white/50 text-[11px] flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-white/40 shrink-0" />
                          <span className="truncate">{res.address}</span>
                        </p>
                      </div>

                      <button
                        onClick={() => handleSync(res.place_id)}
                        disabled={isSyncing}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-90 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all shrink-0 shadow-sm"
                      >
                        {isSyncing && selectedPlaceId === res.place_id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Sincronizando...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Vincular y Sincronizar</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Footer Note */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-white/40">
          <span>Sincronización oficial con Google Places</span>
          <button
            onClick={onClose}
            className="text-white/60 hover:text-white cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
