/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PublicEndorser } from '../../types';
import { CheckCircle2, UserCheck } from 'lucide-react';

interface EndorsersRowProps {
  endorsers: PublicEndorser[];
  totalUnique: number;
  onSelectEndorser?: (slugOrId: string) => void;
}

export const EndorsersRow: React.FC<EndorsersRowProps> = ({
  endorsers,
  totalUnique,
  onSelectEndorser,
}) => {
  if (totalUnique === 0) {
    return null;
  }

  const visibleEndorsers = endorsers.slice(0, 5);
  const remainingCount = totalUnique - visibleEndorsers.length;

  return (
    <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-2xl bg-[#131726]/60 border border-white/10 backdrop-blur-md">
      {/* Avatars group */}
      <div className="flex -space-x-2.5 overflow-hidden">
        {visibleEndorsers.map((endorser, idx) => (
          <div
            key={endorser.person_id || idx}
            className="relative group cursor-pointer"
            onClick={() => onSelectEndorser && endorser.profile_url && onSelectEndorser(endorser.profile_url.split('/p/')[1] || '')}
            title={`${endorser.first_name} ${endorser.last_name}`}
          >
            {endorser.avatar_url ? (
              <img
                src={endorser.avatar_url}
                alt={`${endorser.first_name} ${endorser.last_name}`}
                className="inline-block h-8 w-8 rounded-full ring-2 ring-[#080A12] object-cover transition-transform group-hover:scale-110 group-hover:z-10"
              />
            ) : (
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#7C3AED]/30 text-white text-xs font-semibold ring-2 ring-[#080A12] group-hover:scale-110 group-hover:z-10">
                {endorser.first_name[0]}
                {endorser.last_name[0]}
              </div>
            )}
          </div>
        ))}

        {remainingCount > 0 && (
          <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white text-[10px] font-bold ring-2 ring-[#080A12]">
            +{remainingCount}
          </div>
        )}
      </div>

      {/* Text descriptor according to specification */}
      <div className="text-xs text-white/80 leading-snug">
        <div className="flex items-center gap-1 font-medium text-white">
          <UserCheck className="w-3.5 h-3.5 text-[#7C3AED]" />
          <span>
            Recomendado por <strong className="text-white font-bold">{totalUnique}</strong> {totalUnique === 1 ? 'persona' : 'personas'}
          </span>
        </div>
        {visibleEndorsers.length > 0 && (
          <p className="text-[11px] text-white/50 mt-0.5">
            Entre ellos:{' '}
            {visibleEndorsers.map((e, i) => (
              <span key={e.person_id || i}>
                <span className="text-[#7C3AED] font-medium">{e.first_name} {e.last_name}</span>
                {i < visibleEndorsers.length - 1 ? ', ' : ''}
              </span>
            ))}
            {remainingCount > 0 ? ` y ${remainingCount} más.` : '.'}
          </p>
        )}
      </div>
    </div>
  );
};
