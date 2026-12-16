export type UserLookup = { onesignalId: string } | { externalId: string; jwt: string };

/**
 * Signed when the cached user has a JWT, as Identity Verification apps require; otherwise native's
 * OneSignal ID once the backend has assigned one. Null when there is nothing to fetch yet, or when
 * native is on another user (without privacy consent native ignores login).
 */
export function selectLookup(
  cachedExternalId: string | null,
  nativeExternalId: string | null,
  jwt: string | null,
  onesignalId: string | null,
): UserLookup | null {
  if ((nativeExternalId || null) !== cachedExternalId) return null;
  if (cachedExternalId && jwt) return { externalId: cachedExternalId, jwt };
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
