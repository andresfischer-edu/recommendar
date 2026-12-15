import React, { useState } from 'react';
import { Star, Clock, ExternalLink, ChevronDown, ChevronUp, CheckCircle2, AlertCircle } from 'lucide-react';
import { Place, GoogleReviewItem } from '../../types';

interface GooglePlaceWidgetProps {
  place: Place;
  className?: string;
  onOpenSyncModal?: () => void;
  canManage?: boolean;
}

export const GooglePlaceWidget: React.FC<GooglePlaceWidgetProps> = ({
  place,
  className = '',
  onOpenSyncModal,
  canManage = false,
}) => {
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [showHours, setShowHours] = useState(false);

  const googleData = place.google_place;

  if (!googleData || !googleData.sync_enabled) {
    if (!canManage) return null;

    return (
      <div
        className={`p-5 rounded-3xl border border-white/10 bg-gradient-to-br from-[#131726]/80 via-[#191D2D]/50 to-[#131726]/80 backdrop-blur-md ${className}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
              <GoogleIcon className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                Google Places no vinculado
              </h4>
              <p className="text-xs text-white/50">
                Vincula este establecimiento para importar calificaciones, opiniones verificadas y horarios oficiales.
              </p>
            </div>
          </div>
          {onOpenSyncModal && (
            <button
              onClick={onOpenSyncModal}
              className="px-4 py-2 rounded-2xl bg-gradient-to-r from-[#6366F1] via-[#7C3AED] to-[#06B6D4] hover:opacity-90 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all shrink-0 cursor-pointer shadow-md shadow-[#6366F1]/20"
            >
              <GoogleIcon className="w-4 h-4" />
              Vincular con Google
            </button>
          )}
        </div>
      </div>
    );
  }

  const reviews: GoogleReviewItem[] = googleData.reviews || [];
  const displayedReviews = showAllReviews ? reviews : reviews.slice(0, 3);
  const isOpen = googleData.regular_opening_hours?.open_now;
  const hoursList = googleData.regular_opening_hours?.weekday_descriptions || [];

  return (
    <div
      className={`p-6 rounded-3xl border border-white/10 bg-[#131726]/70 backdrop-blur-md text-white space-y-6 shadow-xl ${className}`}
    >
      {/* Header with Google Brand & Overall Rating */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-white/10 border border-white/10">
              <GoogleIcon className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-white/80">
              Google Maps
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-blue-400" />
              Ficha Verificada
            </span>
          </div>

          <div className="flex items-baseline gap-2 pt-1">
            <span className="text-3xl font-extrabold tracking-tight text-white">
              {googleData.rating > 0 ? googleData.rating.toFixed(1) : 'S/D'}
            </span>
            <div className="flex items-center gap-0.5 text-amber-400">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${
                    s <= Math.round(googleData.rating)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-white/20'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-white/50">
              ({googleData.user_rating_count.toLocaleString()}{' '}
              {googleData.user_rating_count === 1 ? 'opinión' : 'opiniones'} en Google)
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:self-center">
          {isOpen !== undefined && (
            <span
              className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 border ${
                isOpen
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${isOpen ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`}
              />
              {isOpen ? 'Abierto ahora' : 'Cerrado en este momento'}
            </span>
          )}

          {googleData.google_maps_url && (
            <a
              href={googleData.google_maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/15 transition-all cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-white/70" />
              Ver en Google Maps
            </a>
          )}

          {canManage && onOpenSyncModal && (
            <button
              onClick={onOpenSyncModal}
              className="px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-medium border border-white/10 transition-all cursor-pointer"
            >
              Actualizar datos
            </button>
          )}
        </div>
      </div>

      {/* Editorial Summary if available */}
      {googleData.editorial_summary && (
        <p className="text-xs text-white/70 italic bg-white/[0.02] p-3 rounded-2xl border border-white/5">
          "{googleData.editorial_summary}"
        </p>
      )}

      {/* Official Opening Hours Accordion */}
      {hoursList.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
          <button
            onClick={() => setShowHours(!showHours)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#7C3AED]" />
              Horarios de atención regulares (Google Maps)
            </span>
            {showHours ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showHours && (
            <div className="px-4 pb-4 pt-1 space-y-1.5 border-t border-white/5 text-xs text-white/60 font-mono">
              {hoursList.map((desc, idx) => (
                <div key={idx} className="flex justify-between py-0.5">
                  <span>{desc}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reviews Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-white uppercase tracking-wider">
            Reseñas reales importadas ({reviews.length})
          </h4>
          {reviews.length > 3 && (
            <button
              onClick={() => setShowAllReviews(!showAllReviews)}
              className="text-xs text-[#7C3AED] hover:underline cursor-pointer"
            >
              {showAllReviews ? 'Ver menos' : `Ver todas (${reviews.length})`}
            </button>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="text-xs text-white/40 py-2">
            No se encontraron opiniones públicas recientes para esta ficha en Google Maps.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {displayedReviews.map((rev, i) => (
              <div
                key={rev.id || i}
                className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-white/20 transition-all space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    {rev.author_photo_url ? (
                      <img
                        src={rev.author_photo_url}
                        alt={rev.author_name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover border border-white/10"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6366F1] to-[#7C3AED] flex items-center justify-center text-xs font-bold text-white shrink-0">
                        {rev.author_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate">{rev.author_name}</p>
                      <p className="text-[10px] text-white/40">{rev.relative_time_description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3 h-3 ${
                          s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-white/10'
                        }`}
                      />
                    ))}
                  </div>

                  <p className="text-xs text-white/80 line-clamp-4 leading-relaxed">
                    {rev.text || 'Calificación otorgada sin comentario escrito.'}
                  </p>
                </div>

                {rev.author_profile_url && (
                  <a
                    href={rev.author_profile_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-[#7C3AED] hover:underline flex items-center gap-1 pt-1"
                  >
                    <span>Perfil en Google</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Attribution Requirement */}
      <div className="pt-2 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between text-[11px] text-white/40 gap-2">
        <span className="flex items-center gap-1.5">
          <GoogleIcon className="w-3.5 h-3.5" />
          Información y opiniones provistas por Google Maps
        </span>
        {googleData.last_synced_at && (
          <span>
            Última sincronización: {new Date(googleData.last_synced_at).toLocaleDateString('es-AR', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
          </span>
        )}
      </div>
    </div>
  );
};

// Google Multicolor Vector Icon
export const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24">
    <path
      fill="#6366F1"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.15z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.94 0 12s.45 3.84 1.25 5.42l4.03-3.15z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
    />
  </svg>
);
