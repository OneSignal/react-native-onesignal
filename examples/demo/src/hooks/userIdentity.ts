export type UserLookup = { onesignalId: string } | { externalId: string; jwt: string };

/** Identity Verification apps reject unauthenticated lookups, so a cached JWT selects the signed one. */
export function selectLookup(
  externalId: string | null,
  jwt: string | null,
  onesignalId: string | null,
): UserLookup | null {
  if (externalId && jwt) return { externalId, jwt };
  return onesignalId ? { onesignalId } : null;
}

export function describeLookup(lookup: UserLookup): string {
  return 'jwt' in lookup
    ? `external_id ${lookup.externalId}`
    : `onesignal_id ${lookup.onesignalId}`;
}

/**
 * The JWT to cache after a login, or undefined to keep the cached one. A same-user login with no
 * token keeps native's token, so the cache keeps its copy too.
 */
export function jwtToCacheOnLogin(
  nextExternalId: string,
  cachedExternalId: string | null,
  jwt: string | undefined,
): string | null | undefined {
  if (jwt) return jwt;
  return nextExternalId === cachedExternalId ? undefined : null;
}
