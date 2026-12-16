import { describe, expect, test } from 'vite-plus/test';

import { describeLookup, jwtToCacheOnLogin, selectLookup } from './userIdentity';

describe('selectLookup', () => {
  test('uses the signed lookup when the cached user has a JWT', () => {
    expect(selectLookup('alice', 'alice', 'jwt', 'os-id')).toEqual({
      externalId: 'alice',
      jwt: 'jwt',
    });
  });

  test("falls back to native's OneSignal ID without a JWT", () => {
    expect(selectLookup('alice', 'alice', null, 'os-id')).toEqual({ onesignalId: 'os-id' });
    expect(selectLookup(null, null, null, 'os-id')).toEqual({ onesignalId: 'os-id' });
  });

  test('ignores a JWT when no user is cached', () => {
    expect(selectLookup(null, null, 'jwt', 'os-id')).toEqual({ onesignalId: 'os-id' });
  });

  test('returns null when there is nothing to look up yet', () => {
    expect(selectLookup('alice', 'alice', null, null)).toBeNull();
    expect(selectLookup(null, null, null, null)).toBeNull();
  });

  test('returns null when native is on another user', () => {
    expect(selectLookup('alice', 'bob', 'jwt', 'os-id')).toBeNull();
    expect(selectLookup('alice', null, 'jwt', 'os-id')).toBeNull();
    expect(selectLookup(null, 'bob', null, 'os-id')).toBeNull();
  });

  test('treats an empty native external ID as anonymous', () => {
    expect(selectLookup(null, '', null, 'os-id')).toEqual({ onesignalId: 'os-id' });
  });
});

describe('describeLookup', () => {
  test('names the alias without the token', () => {
    expect(describeLookup({ externalId: 'alice', jwt: 'secret' })).toBe('external_id alice');
    expect(describeLookup({ onesignalId: 'os-id' })).toBe('onesignal_id os-id');
  });
});

describe('jwtToCacheOnLogin', () => {
  test('caches a given JWT', () => {
    expect(jwtToCacheOnLogin('alice', 'alice', 'jwt')).toBe('jwt');
    expect(jwtToCacheOnLogin('alice', 'bob', 'jwt')).toBe('jwt');
  });

  test('keeps the cached JWT on a same-user login without one', () => {
    expect(jwtToCacheOnLogin('alice', 'alice', undefined)).toBeUndefined();
    expect(jwtToCacheOnLogin('alice', 'alice', '')).toBeUndefined();
  });

  test('clears the cached JWT when switching without one', () => {
    expect(jwtToCacheOnLogin('alice', 'bob', undefined)).toBeNull();
    expect(jwtToCacheOnLogin('alice', null, undefined)).toBeNull();
  });
});
