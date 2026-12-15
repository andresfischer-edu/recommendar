import { AppState, getGlobalTrustScore, GlobalTrustResult } from '../../lib/storage';
import { Credential, Person, Place, RefProfession, Role, RoleMetrics } from '../../types';

export function mergeAdminSnapshotRows<T>(
  existing: T[],
  incoming: unknown[] | undefined,
  getKey: (row: NoInfer<T>) => string,
  incomingKeyField = 'id'
): T[] {
  if (!incoming || incoming.length === 0) return existing;
  const map = new Map(existing.map((row) => [getKey(row), row]));
  for (const raw of incoming) {
    const obj = raw as Record<string, unknown>;
    const key = obj[incomingKeyField] as string | undefined;
    if (!key) continue;
    map.set(key, Object.assign({}, map.get(key), obj) as unknown as T);
  }
  return [...map.values()];
}

export function createEntitySelectors(state: AppState) {
  const getPersonBySlug = (slug: string): Person | undefined => state.persons.find((p) => p.slug === slug);

  const getPlaceBySlug = (slug: string): Place | undefined => state.places.find((p) => p.slug === slug);

  const getRolesByPerson = (personId: string): (Role & { place: Place; profession: RefProfession })[] => {
    return state.roles
      .filter((r) => r.person_id === personId)
      .map((role) => {
        const place: Place = state.places.find((pl) => pl.id === role.place_id) || {
          id: 'unknown',
          name: 'Lugar no especificado',
          slug: 'unknown',
          type: 'Consultorio',
          status: 'active',
          street: '',
          city_id: '',
          province_id: '',
          country_id: '',
          phone: '',
          website: '',
          verification_score: 0,
          needs_review: false,
          health_coverages: [],
          created_at: '',
          updated_at: '',
        };
        const profession: RefProfession = state.professions.find((prof) => prof.id === role.profession_id) || {
          id: 'unknown',
          branch_id: '',
          name_es: 'Profesión',
          name_en: 'Profession',
          name_pt: 'Profissão',
          slug: 'prof',
          status: 'active',
          created_at: '',
        };
        return {
          ...role,
          place,
          profession,
        };
      });
  };

  const getCredentialsByPerson = (personId: string): Credential[] => {
    return state.credentials
      .filter((c) => c.person_id === personId)
      .sort((a, b) => a.display_order - b.display_order);
  };

  const getMetricsForPerson = (personId: string, professionId?: string): RoleMetrics | undefined => {
    if (professionId) {
      return state.roleMetrics.find((rm) => rm.person_id === personId && rm.profession_id === professionId);
    }
    return state.roleMetrics.find((rm) => rm.person_id === personId);
  };

  const getPersonGlobalTrust = (personId: string): GlobalTrustResult => {
    return getGlobalTrustScore(personId, state.roleMetrics);
  };

  return {
    getPersonBySlug,
    getPlaceBySlug,
    getRolesByPerson,
    getCredentialsByPerson,
    getMetricsForPerson,
    getPersonGlobalTrust,
  };
}
