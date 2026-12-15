/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { METRIC_DEFINITIONS } from './constants';
import type {
  Endorsement,
  EndorsementScores,
  MetricRank,
  Person,
  PublicEndorser,
  RoleMetrics,
  TrustScoreBreakdown,
} from '../types';

export function clampEndorsementScores(scores: Partial<EndorsementScores> | Record<string, unknown>): EndorsementScores {
  const result = {} as EndorsementScores;
  for (const def of METRIC_DEFINITIONS) {
    const v = (scores as any)?.[def.key];
    let num = typeof v === 'number' && Number.isFinite(v) ? v : 75;
    num = Math.round(num);
    if (num < 0) num = 0;
    if (num > 100) num = 100;
    (result as any)[def.key] = num;
  }
  return result;
}

export function recalculateRoleMetrics(
  personId: string,
  professionId: string,
  allEndorsements: Endorsement[],
  persons: Person[],
  existingMetricId?: string
): RoleMetrics {
  const matching = allEndorsements.filter(
    (e) => e.person_id === personId && e.profession_id === professionId
  );

  const person = persons.find((p) => p.id === personId);
  const verifLevel = person?.verification_level ?? 1;
  // Official verification level (15% component)
  const verificationScore = verifLevel >= 2 ? 100 : verifLevel === 1 ? 70 : 30;

  if (matching.length === 0) {
    return {
      id: existingMetricId || `rm_${personId}_${professionId}`,
      person_id: personId,
      profession_id: professionId,
      avg_punctuality: 0,
      avg_communication: 0,
      avg_price_quality: 0,
      avg_effectiveness: 0,
      avg_treatment: 0,
      avg_transparency: 0,
      avg_expertise: 0,
      avg_availability: 0,
      avg_organization: 0,
      avg_retention: 0,
      trust_score: 0,
      has_verified: false,
      breakdown: {
        dimensions_score: 0,
        volume_score: 0,
        verification_score: verificationScore,
        verified_count: 0,
        social_count: 0,
        has_verified: false,
      },
      total_endorsements: 0,
      verified_endorsements: 0,
      unique_endorsers: 0,
      top_strengths: [],
      bottom_areas: [],
      public_endorsers: [],
      updated_at: new Date().toISOString(),
    };
  }

  // Filter verified endorsements (Camino A: appointment, Camino B: confirmed_relationship)
  const verified = matching.filter(
    (e) => e.counts_toward_trust_score === true ||
           e.verification_source === 'appointment' ||
           e.verification_source === 'confirmed_relationship'
  );

  const votersSet = new Set<string>();
  const publicVoters: PublicEndorser[] = [];

  matching.forEach((item) => {
    votersSet.add(item.voter_person_id || 'anon:' + item.id);
    if (item.is_public && item.voter_person_id) {
      const voterPerson = persons.find((p) => p.id === item.voter_person_id);
      if (voterPerson) {
        if (!publicVoters.some((pv) => pv.person_id === voterPerson.id)) {
          publicVoters.push({
            person_id: voterPerson.id,
            first_name: voterPerson.first_name,
            last_name: voterPerson.last_name,
            avatar_url: voterPerson.avatar_url,
            profile_url: `/es/p/${voterPerson.slug}`,
          });
        }
      }
    }
  });

  // Calculate would_work_again percentage across all endorsements with this response
  const wouldWorkAgainAnswers = matching.filter((e) => typeof e.would_work_again === 'boolean');
  const wouldWorkAgainYes = wouldWorkAgainAnswers.filter((e) => e.would_work_again === true);
  const would_work_again_pct = wouldWorkAgainAnswers.length > 0
    ? Math.round((wouldWorkAgainYes.length / wouldWorkAgainAnswers.length) * 100)
    : undefined;

  // Case 1: No verified endorsements
  if (verified.length === 0) {
    // We compute unverified arithmetic averages for reference, but trust_score is 0 (unverified state)
    const rawTotals: Record<keyof EndorsementScores, number> = {
      punctuality: 0,
      communication: 0,
      price_quality: 0,
      effectiveness: 0,
      treatment: 0,
      transparency: 0,
      expertise: 0,
      availability: 0,
      organization: 0,
      retention: 0,
    };
    matching.forEach((item) => {
      (Object.keys(rawTotals) as Array<keyof EndorsementScores>).forEach((k) => {
        rawTotals[k] += clampEndorsementScores(item.scores)[k] || 0;
      });
    });
    const rawCount = matching.length;
    const rawAvgs: Record<keyof EndorsementScores, number> = {
      punctuality: Number((rawTotals.punctuality / rawCount).toFixed(1)),
      communication: Number((rawTotals.communication / rawCount).toFixed(1)),
      price_quality: Number((rawTotals.price_quality / rawCount).toFixed(1)),
      effectiveness: Number((rawTotals.effectiveness / rawCount).toFixed(1)),
      treatment: Number((rawTotals.treatment / rawCount).toFixed(1)),
      transparency: Number((rawTotals.transparency / rawCount).toFixed(1)),
      expertise: Number((rawTotals.expertise / rawCount).toFixed(1)),
      availability: Number((rawTotals.availability / rawCount).toFixed(1)),
      organization: Number((rawTotals.organization / rawCount).toFixed(1)),
      retention: Number((rawTotals.retention / rawCount).toFixed(1)),
    };

    const rankedMetrics: MetricRank[] = (Object.keys(rawAvgs) as Array<keyof EndorsementScores>).map(
      (key) => {
        const def = METRIC_DEFINITIONS.find((m) => m.key === key);
        return {
          metric: key,
          label: def ? def.label : key,
          avg: rawAvgs[key],
        };
      }
    );
    rankedMetrics.sort((a, b) => b.avg - a.avg);

    return {
      id: existingMetricId || `rm_${personId}_${professionId}`,
      person_id: personId,
      profession_id: professionId,
      avg_punctuality: rawAvgs.punctuality,
      avg_communication: rawAvgs.communication,
      avg_price_quality: rawAvgs.price_quality,
      avg_effectiveness: rawAvgs.effectiveness,
      avg_treatment: rawAvgs.treatment,
      avg_transparency: rawAvgs.transparency,
      avg_expertise: rawAvgs.expertise,
      avg_availability: rawAvgs.availability,
      avg_organization: rawAvgs.organization,
      avg_retention: rawAvgs.retention,
      trust_score: 0, // Explicitly 0: displays "Sin evaluaciones verificadas aún"
      has_verified: false,
      breakdown: {
        dimensions_score: 0,
        volume_score: 0,
        verification_score: verificationScore,
        verified_count: 0,
        social_count: matching.length,
        has_verified: false,
      },
      total_endorsements: matching.length,
      verified_endorsements: 0,
      unique_endorsers: votersSet.size,
      would_work_again_pct,
      top_strengths: rankedMetrics.slice(0, 3),
      bottom_areas: [...rankedMetrics].reverse().slice(0, 2),
      public_endorsers: publicVoters,
      updated_at: new Date().toISOString(),
    };
  }

  // Case 2: At least one verified endorsement
  // 1. Recency weights on verified endorsements
  const weights = verified.map((item) => {
    const dateStr = item.ended_at || item.created_at;
    const timestamp = new Date(dateStr).getTime();
    const ageDays = isNaN(timestamp) ? 0 : Math.max(0, (Date.now() - timestamp) / (1000 * 3600 * 24));
    // Gentle decay: 1.0 down to 0.70 over 2 years (15% per 365 days)
    return Math.max(0.70, Math.min(1.0, 1.0 - (ageDays / 365) * 0.15));
  });

  const sumWeights = weights.reduce((acc, curr) => acc + curr, 0);
  const avgRecencyWeight = sumWeights / verified.length;

  // 2. Bayesian shrinkage per dimension: (C * mu0 + sum(w_i * s_i)) / (C + sum(w_i))
  const C = 3;
  const mu0 = 75;
  const dimensionKeys = METRIC_DEFINITIONS.map((m) => m.key as keyof EndorsementScores);
  const avgs: Record<keyof EndorsementScores, number> = {} as any;

  dimensionKeys.forEach((key) => {
    let weightedSum = 0;
    verified.forEach((item, idx) => {
      const clamped = clampEndorsementScores(item.scores);
      const val = typeof clamped[key] === 'number' ? clamped[key] : mu0;
      weightedSum += weights[idx] * val;
    });
    const bayesianAvg = (C * mu0 + weightedSum) / (C + sumWeights);
    avgs[key] = Number(bayesianAvg.toFixed(1));
  });

  // 3. Dimensions Score (70% component): average of the 10 shrunk dimensions
  const allDimensionValues = Object.values(avgs).filter((v): v is number => typeof v === 'number' && !isNaN(v));
  const sumDimensions = allDimensionValues.reduce((acc, curr) => acc + curr, 0);
  const dimensionsScore = allDimensionValues.length > 0 ? sumDimensions / allDimensionValues.length : 0;

  // 4. Volume Score (15% component): progressive curve from 1 to 10 verified endorsements
  const verifiedCount = verified.length;
  const volumeScore = Math.min(100, Math.round(25 + 75 * Math.min(1, verifiedCount / 10)));

  // 5. Official Verification Level Score (15% component)
  // verificationScore is already calculated above (100, 70, or 30)

  // 6. Composite Trust Score: 70% dimensions + 15% volume + 15% verification level
  const compositeTrustScore = Number(
    (0.70 * dimensionsScore + 0.15 * volumeScore + 0.15 * verificationScore).toFixed(1)
  );

  const rankedMetrics: MetricRank[] = dimensionKeys.map((key) => {
    const def = METRIC_DEFINITIONS.find((m) => m.key === key);
    return {
      metric: key,
      label: def ? def.label : key,
      avg: avgs[key],
    };
  });

  rankedMetrics.sort((a, b) => b.avg - a.avg);
  const topStrengths = rankedMetrics.slice(0, 3);
  const bottomAreas = [...rankedMetrics].reverse().slice(0, 2);

  const breakdown: TrustScoreBreakdown = {
    dimensions_score: Number(dimensionsScore.toFixed(1)),
    volume_score: volumeScore,
    verification_score: verificationScore,
    verified_count: verifiedCount,
    social_count: matching.length - verifiedCount,
    has_verified: true,
    recency_weight_avg: Number(avgRecencyWeight.toFixed(2)),
  };

  return {
    id: existingMetricId || `rm_${personId}_${professionId}`,
    person_id: personId,
    profession_id: professionId,
    avg_punctuality: avgs.punctuality,
    avg_communication: avgs.communication,
    avg_price_quality: avgs.price_quality,
    avg_effectiveness: avgs.effectiveness,
    avg_treatment: avgs.treatment,
    avg_transparency: avgs.transparency,
    avg_expertise: avgs.expertise,
    avg_availability: avgs.availability,
    avg_organization: avgs.organization,
    avg_retention: avgs.retention,
    trust_score: compositeTrustScore,
    has_verified: true,
    breakdown,
    total_endorsements: matching.length,
    verified_endorsements: verifiedCount,
    unique_endorsers: votersSet.size,
    would_work_again_pct,
    top_strengths: topStrengths,
    bottom_areas: bottomAreas,
    public_endorsers: publicVoters,
    updated_at: new Date().toISOString(),
  };
}

export interface GlobalTrustResult {
  score: number;
  hasVerified: boolean;
  totalUnique: number;
  totalEndorsements: number;
  verifiedEndorsements: number;
  breakdown: TrustScoreBreakdown;
}

// Global profile trust score calculation (weighted across all verified professions)
export function getGlobalTrustScore(personId: string, roleMetrics: RoleMetrics[]): GlobalTrustResult {
  const personMetrics = roleMetrics.filter((rm) => rm.person_id === personId);
  if (personMetrics.length === 0) {
    return {
      score: 0,
      hasVerified: false,
      totalUnique: 0,
      totalEndorsements: 0,
      verifiedEndorsements: 0,
      breakdown: {
        dimensions_score: 0,
        volume_score: 0,
        verification_score: 0,
        verified_count: 0,
        social_count: 0,
        has_verified: false,
      },
    };
  }

  let totalVerified = 0;
  let totalAllEndorsements = 0;
  let maxUnique = 0;
  let weightedScoreSum = 0;
  let dimWeightedSum = 0;
  let volWeightedSum = 0;
  let verifWeightedSum = 0;

  personMetrics.forEach((m) => {
    const vCount = typeof m.verified_endorsements === 'number' ? m.verified_endorsements : 0;
    const tCount = typeof m.total_endorsements === 'number' ? m.total_endorsements : 0;
    const uCount = typeof m.unique_endorsers === 'number' ? m.unique_endorsers : 0;

    totalAllEndorsements += tCount;
    totalVerified += vCount;
    if (uCount > maxUnique) maxUnique = uCount;

    if (m.has_verified && vCount > 0) {
      const tScore = typeof m.trust_score === 'number' && !isNaN(m.trust_score) ? m.trust_score : 0;
      weightedScoreSum += tScore * vCount;
      if (m.breakdown) {
        dimWeightedSum += m.breakdown.dimensions_score * vCount;
        volWeightedSum += m.breakdown.volume_score * vCount;
        verifWeightedSum += m.breakdown.verification_score * vCount;
      }
    }
  });

  if (totalVerified === 0) {
    return {
      score: 0,
      hasVerified: false,
      totalUnique: maxUnique,
      totalEndorsements: totalAllEndorsements,
      verifiedEndorsements: 0,
      breakdown: {
        dimensions_score: 0,
        volume_score: 0,
        verification_score: personMetrics[0]?.breakdown?.verification_score ?? 70,
        verified_count: 0,
        social_count: totalAllEndorsements,
        has_verified: false,
      },
    };
  }

  const finalScore = Number((weightedScoreSum / totalVerified).toFixed(1));
  return {
    score: !isNaN(finalScore) ? finalScore : 0,
    hasVerified: true,
    totalUnique: maxUnique,
    totalEndorsements: totalAllEndorsements,
    verifiedEndorsements: totalVerified,
    breakdown: {
      dimensions_score: Number((dimWeightedSum / totalVerified).toFixed(1)),
      volume_score: Number((volWeightedSum / totalVerified).toFixed(1)),
      verification_score: Number((verifWeightedSum / totalVerified).toFixed(1)),
      verified_count: totalVerified,
      social_count: totalAllEndorsements - totalVerified,
      has_verified: true,
    },
  };
}
