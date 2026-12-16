import { Platform } from 'react-native';
import { beforeEach, describe, expect, expectTypeOf, test, vi } from 'vite-plus/test';

import { mockRNOneSignal } from '../__mocks__/react-native';
import {
  IN_APP_MESSAGE_CLICKED,
  IN_APP_MESSAGE_DID_DISMISS,
  IN_APP_MESSAGE_DID_DISPLAY,
  IN_APP_MESSAGE_WILL_DISMISS,
  IN_APP_MESSAGE_WILL_DISPLAY,
  NOTIFICATION_CLICKED,
  NOTIFICATION_WILL_DISPLAY,
  PERMISSION_CHANGED,
  SUBSCRIPTION_CHANGED,
  USER_JWT_INVALIDATED,
  USER_STATE_CHANGED,
} from './constants/events';
import { IOS_NULL_SENTINEL } from './constants/internal';
import EventManager, { type EventListenerMap } from './events/EventManager';
import * as helpers from './helpers';
import { LogLevel, OneSignal, OSNotificationPermission } from './index';
import type { LiveActivitySetupOptions } from './types/liveActivities';
import type { UserChangedState, UserJwtInvalidatedEvent } from './types/user';

const mockPlatform = Platform;

const APP_ID = 'test-app-id';
const PUSH_ID = 'subscription-id';
const PUSH_TOKEN = 'push-token';

// spies
const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

const isNativeLoadedSpy = vi.spyOn(helpers, 'isNativeModuleLoaded');
const isValidCallbackSpy = vi.spyOn(helpers, 'isValidCallback');
const addEventManagerListenerSpy = vi.spyOn(EventManager.prototype, 'addEventListener');
const removeEventManagerListenerSpy = vi.spyOn(EventManager.prototype, 'removeEventListener');

const GLOBAL_KEY = '__oneSignalEventManager';

const dispatchEvent = <K extends keyof EventListenerMap>(
  eventName: K,
  payload: Parameters<EventListenerMap[K]>[0],
) => {
  const manager = (globalThis as Record<string, unknown>)[GLOBAL_KEY] as EventManager;
  manager['eventListenerArrayMap']
    .get(eventName)
    ?.slice()
    .forEach((handler) => {
      handler(payload);
    });
};

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('OneSignal', () => {
  beforeEach(() => {
    mockPlatform.OS = 'ios';
    isNativeLoadedSpy.mockReturnValue(true);
    isValidCallbackSpy.mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  describe('LogLevel enum', () => {
    test.each([
      [LogLevel.None, 0],
      [LogLevel.Fatal, 1],
      [LogLevel.Error, 2],
      [LogLevel.Warn, 3],
      [LogLevel.Info, 4],
      [LogLevel.Debug, 5],
      [LogLevel.Verbose, 6],
    ])('should have correct enum values', (logLevel: number, expected: number) => {
      expect(logLevel).toBe(expected);
    });
  });

  describe('initialize', () => {
    test('should initialize OneSignal with appId', () => {
      OneSignal.initialize(APP_ID);
      expect(mockRNOneSignal.initialize).toHaveBeenCalledWith(APP_ID);

      // test permission change listener
      dispatchEvent(PERMISSION_CHANGED, true);
      const permission = OneSignal.Notifications.hasPermission();
      expect(permission).toBe(true);

      // test push subscription change listener
      const pushData = {
        previous: {
          id: '',
          token: '',
          optedIn: false,
        },
        current: {
          id: 'subscription-id',
          token: 'push-token',
          optedIn: true,
        },
      };
      dispatchEvent(SUBSCRIPTION_CHANGED, pushData);
      const pushSubscription = OneSignal.User.pushSubscription.getPushSubscriptionId();
      expect(pushSubscription).toBe('subscription-id');

      // reset push subscription
      dispatchEvent(SUBSCRIPTION_CHANGED, {
        ...pushData,
        current: { id: '', token: '', optedIn: false },
      });
    });

    test('should not initialize if native module is not loaded', () => {
      isNativeLoadedSpy.mockReturnValue(false);
      OneSignal.initialize(APP_ID);
      expect(mockRNOneSignal.initialize).not.toHaveBeenCalled();
    });

    test('should forward a null appId to native', () => {
      OneSignal.initialize(null as unknown as string);
      expect(mockRNOneSignal.initialize).toHaveBeenCalledWith(null);
    });

    test('should forward an empty appId to native', () => {
      OneSignal.initialize('');
      expect(mockRNOneSignal.initialize).toHaveBeenCalledWith('');
    });

    test('should not forward a non-string appId to native', () => {
      OneSignal.initialize(42 as unknown as string);
      expect(mockRNOneSignal.initialize).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith('[OneSignal] initialize: appId must be a string');
    });

    test('should keep a permission event that arrives before the startup read resolves', async () => {
      let resolveStartupRead: ((granted: boolean) => void) | undefined;
      vi.mocked(mockRNOneSignal.hasNotificationPermission).mockReturnValueOnce(
        new Promise<boolean>((resolve) => {
          resolveStartupRead = resolve;
        }),
      );

      OneSignal.initialize(APP_ID);
      dispatchEvent(PERMISSION_CHANGED, true);
      resolveStartupRead!(false);
      await flushPromises();

      expect(OneSignal.Notifications.hasPermission()).toBe(true);

      dispatchEvent(PERMISSION_CHANGED, false);
    });

    test('should keep a subscription event that arrives before the startup reads resolve', async () => {
      let resolveStartupRead: ((id: string) => void) | undefined;
      vi.mocked(mockRNOneSignal.getPushSubscriptionId).mockReturnValueOnce(
        new Promise<string>((resolve) => {
          resolveStartupRead = resolve;
        }),
      );

      OneSignal.initialize(APP_ID);
      dispatchEvent(SUBSCRIPTION_CHANGED, {
        previous: { id: '', token: '', optedIn: false },
        current: { id: PUSH_ID, token: PUSH_TOKEN, optedIn: true },
      });
      resolveStartupRead!('stale-id');
      await flushPromises();

      expect(OneSignal.User.pushSubscription.getPushSubscriptionId()).toBe(PUSH_ID);

      dispatchEvent(SUBSCRIPTION_CHANGED, {
        previous: { id: PUSH_ID, token: PUSH_TOKEN, optedIn: true },
        current: { id: '', token: '', optedIn: false },
      });
    });

    test('should warn instead of rejecting when a startup read fails', async () => {
      vi.mocked(mockRNOneSignal.hasNotificationPermission).mockRejectedValueOnce(
        new Error('native failure'),
      );

      OneSignal.initialize(APP_ID);
      await flushPromises();

      expect(console.warn).toHaveBeenCalledWith(
        '[OneSignal] could not read initial state; a native initialize error may be logged above',
        expect.any(Error),
      );
    });
  });

  describe('login', () => {
    test('should login with externalId', () => {
      OneSignal.login('external-123');
      expect(mockRNOneSignal.login).toHaveBeenCalledWith('external-123', null);
    });

    test('should not login if native module is not loaded', () => {
      isNativeLoadedSpy.mockReturnValue(false);
      OneSignal.login('external-123');
      expect(mockRNOneSignal.login).not.toHaveBeenCalled();
    });

    test('should forward a null externalId to native', () => {
      OneSignal.login(null as unknown as string);
      expect(mockRNOneSignal.login).toHaveBeenCalledWith(null, null);
    });

    test('should forward an empty externalId to native', () => {
      OneSignal.login('');
      expect(mockRNOneSignal.login).toHaveBeenCalledWith('', null);
    });

    test('should not forward a non-string externalId to native', () => {
      OneSignal.login(42 as unknown as string);
      expect(mockRNOneSignal.login).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith('[OneSignal] login: externalId must be a string');
    });

    test('should pass the JWT to native login', () => {
      OneSignal.login('external-123', 'test-jwt');
      expect(mockRNOneSignal.login).toHaveBeenCalledWith('external-123', 'test-jwt');
    });

    test('should send an empty JWT as null', () => {
      OneSignal.login('external-123', '');
      expect(mockRNOneSignal.login).toHaveBeenCalledWith('external-123', null);
    });

    test('should send null for a JWT containing a NUL', () => {
      OneSignal.login('external-123', 'a\u0000b');
      expect(mockRNOneSignal.login).toHaveBeenCalledWith('external-123', null);
    });

    test('should not forward a non-string JWT to native', () => {
      OneSignal.login('external-123', 42 as unknown as string);
      expect(mockRNOneSignal.login).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith('[OneSignal] login: jwt must be a string');
    });
  });

  describe('updateUserJwt', () => {
    test('should update the user JWT', () => {
      OneSignal.updateUserJwt('external-123', 'test-jwt');
      expect(mockRNOneSignal.updateUserJwt).toHaveBeenCalledWith('external-123', 'test-jwt');
    });

    test('should not update if native module is not loaded', () => {
      isNativeLoadedSpy.mockReturnValue(false);
      OneSignal.updateUserJwt('external-123', 'test-jwt');
      expect(mockRNOneSignal.updateUserJwt).not.toHaveBeenCalled();
    });

    test('should forward blank values to native', () => {
      OneSignal.updateUserJwt('', undefined as unknown as string);
      expect(mockRNOneSignal.updateUserJwt).toHaveBeenCalledWith('', null);
    });

    test('should not forward non-string values to native', () => {
      OneSignal.updateUserJwt(42 as unknown as string, 'test-jwt');
      OneSignal.updateUserJwt('external-123', {} as unknown as string);
      expect(mockRNOneSignal.updateUserJwt).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith(
        '[OneSignal] updateUserJwt: externalId must be a string',
      );
      expect(errorSpy).toHaveBeenCalledWith('[OneSignal] updateUserJwt: token must be a string');
    });
  });

  describe('logout', () => {
    test('should logout', () => {
      OneSignal.logout();
      expect(mockRNOneSignal.logout).toHaveBeenCalled();
    });

    test('should not logout if native module is not loaded', () => {
      isNativeLoadedSpy.mockReturnValue(false);
      OneSignal.logout();
      expect(mockRNOneSignal.logout).not.toHaveBeenCalled();
    });
  });

  describe('setConsentRequired', () => {
    test('should set consent required', () => {
      OneSignal.setConsentRequired(true);
      expect(mockRNOneSignal.setPrivacyConsentRequired).toHaveBeenCalledWith(true);
    });

    test('should not set consent if native module is not loaded', () => {
      isNativeLoadedSpy.mockReturnValue(false);
      OneSignal.setConsentRequired(true);
      expect(mockRNOneSignal.setPrivacyConsentRequired).not.toHaveBeenCalled();
    });

    test.each([undefined, null, 'true', 1])('should not set consent required with %s', (value) => {
      OneSignal.setConsentRequired(value as unknown as boolean);
      expect(mockRNOneSignal.setPrivacyConsentRequired).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith(
        '[OneSignal] setConsentRequired: required must be a boolean',
      );
    });
  });

  describe('setConsentGiven', () => {
    test('should set consent given', () => {
      OneSignal.setConsentGiven(true);
      expect(mockRNOneSignal.setPrivacyConsentGiven).toHaveBeenCalledWith(true);
    });

    test('should not set consent if native module is not loaded', () => {
      isNativeLoadedSpy.mockReturnValue(false);
      OneSignal.setConsentGiven(true);
      expect(mockRNOneSignal.setPrivacyConsentGiven).not.toHaveBeenCalled();
    });

    test.each([undefined, null, 'false', 0])('should not set consent given with %s', (value) => {
      OneSignal.setConsentGiven(value as unknown as boolean);
      expect(mockRNOneSignal.setPrivacyConsentGiven).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith(
        '[OneSignal] setConsentGiven: granted must be a boolean',
      );
    });
  });

  describe('Debug', () => {
    describe('setLogLevel', () => {
      test('should set log level', () => {
        OneSignal.Debug.setLogLevel(LogLevel.Info);
        expect(mockRNOneSignal.setLogLevel).toHaveBeenCalledWith(LogLevel.Info);
      });

      test('should not set log level if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.Debug.setLogLevel(LogLevel.Info);
        expect(mockRNOneSignal.setLogLevel).not.toHaveBeenCalled();
      });

      test.each([-1, 7])('should not set log level for out-of-range level %s', (level) => {
        OneSignal.Debug.setLogLevel(level as LogLevel);
        expect(mockRNOneSignal.setLogLevel).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith(
          '[OneSignal] setLogLevel: level must be a LogLevel value',
        );
      });

      test.each([2.5, '2', null, undefined, NaN])(
        'should not set log level for non-integer level %s',
        (level) => {
          OneSignal.Debug.setLogLevel(level as unknown as LogLevel);
          expect(mockRNOneSignal.setLogLevel).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalledWith(
            '[OneSignal] setLogLevel: level must be an integer',
          );
        },
      );
    });

    describe('setAlertLevel', () => {
      test('should set alert level', () => {
        OneSignal.Debug.setAlertLevel(LogLevel.Warn);
        expect(mockRNOneSignal.setAlertLevel).toHaveBeenCalledWith(LogLevel.Warn);
      });

      test('should not set alert level if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.Debug.setAlertLevel(LogLevel.Warn);
        expect(mockRNOneSignal.setAlertLevel).not.toHaveBeenCalled();
      });

      test('should not set alert level for an invalid level', () => {
        OneSignal.Debug.setAlertLevel(99 as LogLevel);
        expect(mockRNOneSignal.setAlertLevel).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith(
          '[OneSignal] setAlertLevel: level must be a LogLevel value',
        );
      });
    });
  });

  describe('LiveActivities', () => {
    describe('enter', () => {
      test('should enter live activity on iOS', () => {
        const handler = vi.fn();
        OneSignal.LiveActivities.enter('activity-id', 'token', handler);
        expect(mockRNOneSignal.enterLiveActivity).toHaveBeenCalledWith(
          'activity-id',
          'token',
          handler,
        );
      });

      test('should use default handler if not provided', () => {
        OneSignal.LiveActivities.enter('activity-id', 'token');
        expect(mockRNOneSignal.enterLiveActivity).toHaveBeenCalledWith(
          'activity-id',
          'token',
          expect.any(Function),
        );
      });

      test('should not enter if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.LiveActivities.enter('activity-id', 'token');
        expect(mockRNOneSignal.enterLiveActivity).not.toHaveBeenCalled();
      });

      test('should not enter on Android', () => {
        mockPlatform.OS = 'android';
        OneSignal.LiveActivities.enter('activity-id', 'token');
        expect(mockRNOneSignal.enterLiveActivity).not.toHaveBeenCalled();
      });

      test.each([
        ['', 'token', '[OneSignal] enter: activityId is required'],
        [123, 'token', '[OneSignal] enter: activityId is required'],
        ['activity-id', null, '[OneSignal] enter: token is required'],
      ])('should not enter with activityId %s and token %s', (activityId, token, message) => {
        OneSignal.LiveActivities.enter(activityId as string, token as string);
        expect(mockRNOneSignal.enterLiveActivity).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith(message);
      });

      test.each([null, 1, {}])('should not enter with handler %s', (handler) => {
        OneSignal.LiveActivities.enter(
          'activity-id',
          'token',
          handler as unknown as (result: object) => void,
        );
        expect(mockRNOneSignal.enterLiveActivity).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith('[OneSignal] enter: handler must be a function');
      });
    });

    describe('exit', () => {
      test('should exit live activity on iOS', () => {
        const handler = vi.fn();
        OneSignal.LiveActivities.exit('activity-id', handler);
        expect(mockRNOneSignal.exitLiveActivity).toHaveBeenCalledWith('activity-id', handler);
      });

      test('should use default handler if not provided', () => {
        OneSignal.LiveActivities.exit('activity-id');
        expect(mockRNOneSignal.exitLiveActivity).toHaveBeenCalledWith(
          'activity-id',
          expect.any(Function),
        );
      });

      test('should not exit if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.LiveActivities.exit('activity-id');
        expect(mockRNOneSignal.exitLiveActivity).not.toHaveBeenCalled();
      });

      test('should not exit on Android', () => {
        mockPlatform.OS = 'android';
        OneSignal.LiveActivities.exit('activity-id');
        expect(mockRNOneSignal.exitLiveActivity).not.toHaveBeenCalled();
        mockPlatform.OS = 'ios';
      });

      test.each([null, '', 1])('should not exit with activityId %s', (activityId) => {
        OneSignal.LiveActivities.exit(activityId as string);
        expect(mockRNOneSignal.exitLiveActivity).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith('[OneSignal] exit: activityId is required');
      });

      test.each([null, 'cb'])('should not exit with handler %s', (handler) => {
        OneSignal.LiveActivities.exit(
          'activity-id',
          handler as unknown as (result: object) => void,
        );
        expect(mockRNOneSignal.exitLiveActivity).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith('[OneSignal] exit: handler must be a function');
      });
    });

    describe('setPushToStartToken', () => {
      test('should set push to start token on iOS', () => {
        OneSignal.LiveActivities.setPushToStartToken('activity-type', 'token');
        expect(mockRNOneSignal.setPushToStartToken).toHaveBeenCalledWith('activity-type', 'token');
      });

      test('should not set token if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.LiveActivities.setPushToStartToken('activity-type', 'token');
        expect(mockRNOneSignal.setPushToStartToken).not.toHaveBeenCalled();
      });

      test('should not set token on Android', () => {
        mockPlatform.OS = 'android';
        OneSignal.LiveActivities.setPushToStartToken('activity-type', 'token');
        expect(mockRNOneSignal.setPushToStartToken).not.toHaveBeenCalled();
        mockPlatform.OS = 'ios';
      });

      test.each([
        [undefined, 'token', '[OneSignal] setPushToStartToken: activityType is required'],
        ['activity-type', 7, '[OneSignal] setPushToStartToken: token is required'],
      ])('should not set token with %s and %s', (activityType, token, message) => {
        OneSignal.LiveActivities.setPushToStartToken(activityType as string, token as string);
        expect(mockRNOneSignal.setPushToStartToken).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith(message);
      });
    });

    describe('removePushToStartToken', () => {
      test('should remove push to start token on iOS', () => {
        OneSignal.LiveActivities.removePushToStartToken('activity-type');
        expect(mockRNOneSignal.removePushToStartToken).toHaveBeenCalledWith('activity-type');
      });

      test('should not remove token if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.LiveActivities.removePushToStartToken('activity-type');
        expect(mockRNOneSignal.removePushToStartToken).not.toHaveBeenCalled();
      });

      test('should not remove token on Android', () => {
        mockPlatform.OS = 'android';
        OneSignal.LiveActivities.removePushToStartToken('activity-type');
        expect(mockRNOneSignal.removePushToStartToken).not.toHaveBeenCalled();
        mockPlatform.OS = 'ios';
      });

      test.each([null, '', {}])('should not remove token with activityType %s', (activityType) => {
        OneSignal.LiveActivities.removePushToStartToken(activityType as string);
        expect(mockRNOneSignal.removePushToStartToken).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith(
          '[OneSignal] removePushToStartToken: activityType is required',
        );
      });
    });

    describe('setupDefault', () => {
      test('should setup default live activity on iOS', () => {
        const options = { enablePushToStart: true, enablePushToUpdate: false };
        OneSignal.LiveActivities.setupDefault(options);
        expect(mockRNOneSignal.setupDefaultLiveActivity).toHaveBeenCalledWith(options);
      });

      test('should setup default without options', () => {
        OneSignal.LiveActivities.setupDefault();
        expect(mockRNOneSignal.setupDefaultLiveActivity).toHaveBeenCalledWith(null);
      });

      test('should not setup if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.LiveActivities.setupDefault();
        expect(mockRNOneSignal.setupDefaultLiveActivity).not.toHaveBeenCalled();
      });

      test('should not setup on Android', () => {
        mockPlatform.OS = 'android';
        OneSignal.LiveActivities.setupDefault();
        expect(mockRNOneSignal.setupDefaultLiveActivity).not.toHaveBeenCalled();
        mockPlatform.OS = 'ios';
      });

      test('should allow options with only one flag', () => {
        OneSignal.LiveActivities.setupDefault({
          enablePushToStart: false,
        } as LiveActivitySetupOptions);
        expect(mockRNOneSignal.setupDefaultLiveActivity).toHaveBeenCalledWith({
          enablePushToStart: false,
        });
      });

      test.each([
        ['a string', 'abc', '[OneSignal] setupDefault: options must be an object'],
        ['an array', [], '[OneSignal] setupDefault: options must be an object'],
        [
          'a null flag',
          { enablePushToStart: null },
          '[OneSignal] setupDefault: enablePushToStart must be a boolean',
        ],
        [
          'an object flag',
          { enablePushToUpdate: {} },
          '[OneSignal] setupDefault: enablePushToUpdate must be a boolean',
        ],
      ])('should not setup with %s', (_description, options, message) => {
        OneSignal.LiveActivities.setupDefault(options as unknown as LiveActivitySetupOptions);
        expect(mockRNOneSignal.setupDefaultLiveActivity).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith(message);
      });
    });

    describe('startDefault', () => {
      test('should start default live activity on iOS', () => {
        const attributes = { key: 'value' };
        const content = { text: 'content' };
        OneSignal.LiveActivities.startDefault('activity-id', attributes, content);
        expect(mockRNOneSignal.startDefaultLiveActivity).toHaveBeenCalledWith(
          'activity-id',
          attributes,
          content,
        );
      });

      test('should not start if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.LiveActivities.startDefault('activity-id', {}, {});
        expect(mockRNOneSignal.startDefaultLiveActivity).not.toHaveBeenCalled();
      });

      test('should not start on Android', () => {
        mockPlatform.OS = 'android';
        OneSignal.LiveActivities.startDefault('activity-id', {}, {});
        expect(mockRNOneSignal.startDefaultLiveActivity).not.toHaveBeenCalled();
        mockPlatform.OS = 'ios';
      });

      test.each([
        [null, {}, {}, '[OneSignal] startDefault: activityId is required'],
        ['activity-id', null, {}, '[OneSignal] startDefault: attributes must be an object'],
        ['activity-id', {}, 'content', '[OneSignal] startDefault: content must be an object'],
        ['activity-id', {}, [], '[OneSignal] startDefault: content must be an object'],
      ])('should not start with %s, %s, %s', (activityId, attributes, content, message) => {
        OneSignal.LiveActivities.startDefault(
          activityId as string,
          attributes as object,
          content as object,
        );
        expect(mockRNOneSignal.startDefaultLiveActivity).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith(message);
      });
    });
  });

  describe('User.pushSubscription', () => {
    describe('addEventListener', () => {
      test('should validate callback', () => {
        const listener = vi.fn();
        OneSignal.User.pushSubscription.addEventListener('change', listener);
        expect(helpers.isValidCallback).toHaveBeenCalledWith(listener);
      });

      test('should add push subscription change listener', () => {
        const listener = vi.fn();
        OneSignal.User.pushSubscription.addEventListener('change', listener);
        expect(mockRNOneSignal.addPushSubscriptionObserver).toHaveBeenCalled();
        expect(addEventManagerListenerSpy).toHaveBeenCalledWith(SUBSCRIPTION_CHANGED, listener);
      });

      test('should not add listener if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        const listener = vi.fn();
        OneSignal.User.pushSubscription.addEventListener('change', listener);
        expect(mockRNOneSignal.addPushSubscriptionObserver).not.toHaveBeenCalled();
      });
    });

    describe('removeEventListener', () => {
      test('should not remove listener if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        const listener = vi.fn();
        OneSignal.User.pushSubscription.removeEventListener('change', listener);
        expect(removeEventManagerListenerSpy).not.toHaveBeenCalled();
      });

      test('should remove push subscription change listener', () => {
        const listener = vi.fn();
        OneSignal.User.pushSubscription.removeEventListener('change', listener);
        expect(removeEventManagerListenerSpy).toHaveBeenCalledWith(SUBSCRIPTION_CHANGED, listener);
      });
    });

    describe('getPushSubscriptionId (deprecated)', () => {
      test('should return empty string if native module not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        const result = OneSignal.User.pushSubscription.getPushSubscriptionId();
        expect(result).toBe('');
      });

      test('should log deprecation warning and return the push id', async () => {
        // with no push id
        const result = OneSignal.User.pushSubscription.getPushSubscriptionId();
        expect(result).toBe('');
        expect(console.warn).toHaveBeenCalledWith(
          '[OneSignal] This method has been deprecated. Use getIdAsync instead for getting push subscription id.',
        );

        // with a push id
        mockRNOneSignal.getPushSubscriptionId.mockResolvedValue(PUSH_ID);
        OneSignal.initialize(APP_ID);
        await vi.waitFor(() => {
          const result2 = OneSignal.User.pushSubscription.getPushSubscriptionId();
          expect(result2).toBe(PUSH_ID);
        });
      });
    });

    describe('getIdAsync', () => {
      test('should get push subscription id', async () => {
        mockRNOneSignal.getPushSubscriptionId.mockResolvedValue(PUSH_ID);
        const result = await OneSignal.User.pushSubscription.getIdAsync();
        expect(result).toBe(PUSH_ID);
        expect(mockRNOneSignal.getPushSubscriptionId).toHaveBeenCalled();
      });

      test('should reject if native module is not loaded', async () => {
        isNativeLoadedSpy.mockReturnValue(false);
        await expect(OneSignal.User.pushSubscription.getIdAsync()).rejects.toThrow(
          'OneSignal native module not loaded',
        );
      });
    });

    describe('getPushSubscriptionToken (deprecated)', () => {
      test('should return empty string if native module not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        const result = OneSignal.User.pushSubscription.getPushSubscriptionToken();
        expect(result).toBe('');
      });

      test('should log deprecation warning and return the push token', async () => {
        // with no push token
        const result = OneSignal.User.pushSubscription.getPushSubscriptionToken();
        expect(result).toBe('');
        expect(console.warn).toHaveBeenCalledWith(
          '[OneSignal] This method has been deprecated. Use getTokenAsync instead for getting push subscription token.',
        );

        // with a push token
        vi.mocked(mockRNOneSignal.getPushSubscriptionToken).mockResolvedValue(PUSH_TOKEN);
        OneSignal.initialize(APP_ID);
        await vi.waitFor(() => {
          const result2 = OneSignal.User.pushSubscription.getPushSubscriptionToken();
          expect(result2).toBe(PUSH_TOKEN);
        });
      });
    });

    describe('getTokenAsync', () => {
      test('should get push subscription token', async () => {
        vi.mocked(mockRNOneSignal.getPushSubscriptionToken).mockResolvedValue(PUSH_TOKEN);
        const result = await OneSignal.User.pushSubscription.getTokenAsync();
        expect(result).toBe(PUSH_TOKEN);
        expect(mockRNOneSignal.getPushSubscriptionToken).toHaveBeenCalled();
      });

      test('should reject if native module is not loaded', async () => {
        isNativeLoadedSpy.mockReturnValue(false);
        await expect(OneSignal.User.pushSubscription.getTokenAsync()).rejects.toThrow(
          'OneSignal native module not loaded',
        );
      });
    });

    describe('getOptedIn (deprecated)', () => {
      test('should return false if native module not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        const result = OneSignal.User.pushSubscription.getOptedIn();
        expect(result).toBe(false);
      });

      test('should log deprecation warning and return the opted in status', async () => {
        // with no opted in status
        const result = OneSignal.User.pushSubscription.getOptedIn();
        expect(result).toBe(false);
        expect(console.warn).toHaveBeenCalledWith(
          '[OneSignal] This method has been deprecated. Use getOptedInAsync instead for getting push subscription opted in status.',
        );

        // with a opted in status
        vi.mocked(mockRNOneSignal.getOptedIn).mockResolvedValue(true);
        OneSignal.initialize(APP_ID);
        await vi.waitFor(() => {
          const result2 = OneSignal.User.pushSubscription.getOptedIn();
          expect(result2).toBe(true);
        });
      });
    });

    describe('getOptedInAsync', () => {
      test('should get opted in status', async () => {
        vi.mocked(mockRNOneSignal.getOptedIn).mockResolvedValue(true);
        const result = await OneSignal.User.pushSubscription.getOptedInAsync();
        expect(result).toBe(true);
        expect(mockRNOneSignal.getOptedIn).toHaveBeenCalled();
      });

      test('should reject if native module is not loaded', async () => {
        isNativeLoadedSpy.mockReturnValue(false);
        await expect(OneSignal.User.pushSubscription.getOptedInAsync()).rejects.toThrow(
          'OneSignal native module not loaded',
        );
      });
    });

    describe('optOut', () => {
      test('should opt out', () => {
        OneSignal.User.pushSubscription.optOut();
        expect(mockRNOneSignal.optOut).toHaveBeenCalled();
      });

      test('should not opt out if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.pushSubscription.optOut();
        expect(mockRNOneSignal.optOut).not.toHaveBeenCalled();
      });
    });

    describe('optIn', () => {
      test('should opt in', () => {
        OneSignal.User.pushSubscription.optIn();
        expect(mockRNOneSignal.optIn).toHaveBeenCalled();
      });

      test('should not opt in if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.pushSubscription.optIn();
        expect(mockRNOneSignal.optIn).not.toHaveBeenCalled();
      });
    });
  });

  describe('User', () => {
    const EMAIL = 'test@example.com';
    const SMS_NUMBER = '+1234567890';

    describe('addEventListener', () => {
      test('should add user state change listener', () => {
        const listener = vi.fn();
        OneSignal.User.addEventListener('change', listener);
        expect(mockRNOneSignal.addUserStateObserver).toHaveBeenCalled();
        expect(addEventManagerListenerSpy).toHaveBeenCalledWith(USER_STATE_CHANGED, listener);
      });

      test('should validate callback', () => {
        const listener = vi.fn();
        OneSignal.User.addEventListener('change', listener);
        expect(helpers.isValidCallback).toHaveBeenCalledWith(listener);
      });

      test('should not add listener if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        const listener = vi.fn();
        OneSignal.User.addEventListener('change', listener);
        expect(mockRNOneSignal.addUserStateObserver).not.toHaveBeenCalled();
      });

      test('should type an inline listener from the event name', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.addEventListener('change', (event) => {
          expectTypeOf(event).toEqualTypeOf<UserChangedState>();
        });
        OneSignal.User.addEventListener('userJwtInvalidated', (event) => {
          expectTypeOf(event).toEqualTypeOf<UserJwtInvalidatedEvent>();
        });
      });
    });

    describe('removeEventListener', () => {
      test('should remove user state change listener', () => {
        const listener = vi.fn();
        OneSignal.User.removeEventListener('change', listener);
        expect(removeEventManagerListenerSpy).toHaveBeenCalledWith(USER_STATE_CHANGED, listener);
      });

      test('should not remove listener if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        const listener = vi.fn();
        OneSignal.User.removeEventListener('change', listener);
        expect(removeEventManagerListenerSpy).not.toHaveBeenCalled();
      });
    });

    describe('userJwtInvalidated listener', () => {
      test('should register the native listener after the first JS listener', () => {
        const listener = vi.fn();
        mockRNOneSignal.addUserJwtInvalidatedListener.mockImplementation(() => {
          dispatchEvent(USER_JWT_INVALIDATED, { externalId: 'user-1' });
        });

        OneSignal.User.addEventListener('userJwtInvalidated', listener);

        expect(helpers.isValidCallback).toHaveBeenCalledWith(listener);
        expect(listener).toHaveBeenCalledWith({ externalId: 'user-1' });
        expect(mockRNOneSignal.addUserStateObserver).not.toHaveBeenCalled();
        OneSignal.User.removeEventListener('userJwtInvalidated', listener);
        mockRNOneSignal.addUserJwtInvalidatedListener.mockReset();
      });

      test('should register once for several listeners and release after the last', () => {
        const first = vi.fn();
        const second = vi.fn();

        OneSignal.User.addEventListener('userJwtInvalidated', first);
        OneSignal.User.addEventListener('userJwtInvalidated', second);
        expect(mockRNOneSignal.addUserJwtInvalidatedListener).toHaveBeenCalledOnce();

        OneSignal.User.removeEventListener('userJwtInvalidated', first);
        expect(mockRNOneSignal.removeUserJwtInvalidatedListener).not.toHaveBeenCalled();
        dispatchEvent(USER_JWT_INVALIDATED, { externalId: 'user-1' });
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledWith({ externalId: 'user-1' });

        OneSignal.User.removeEventListener('userJwtInvalidated', second);
        expect(mockRNOneSignal.removeUserJwtInvalidatedListener).toHaveBeenCalledOnce();
      });

      test('should register again on the next add after release', () => {
        const listener = vi.fn();

        OneSignal.User.addEventListener('userJwtInvalidated', listener);
        OneSignal.User.removeEventListener('userJwtInvalidated', listener);
        OneSignal.User.addEventListener('userJwtInvalidated', listener);

        expect(mockRNOneSignal.addUserJwtInvalidatedListener).toHaveBeenCalledTimes(2);
        OneSignal.User.removeEventListener('userJwtInvalidated', listener);
      });

      test('should not release when removing a listener that was never added', () => {
        OneSignal.User.removeEventListener('userJwtInvalidated', vi.fn());
        expect(mockRNOneSignal.removeUserJwtInvalidatedListener).not.toHaveBeenCalled();
      });

      test('should keep userJwtInvalidated separate from change', () => {
        const jwtListener = vi.fn();
        const changeListener = vi.fn();

        OneSignal.User.addEventListener('userJwtInvalidated', jwtListener);
        OneSignal.User.addEventListener('change', changeListener);
        dispatchEvent(USER_JWT_INVALIDATED, { externalId: 'user-1' });

        expect(jwtListener).toHaveBeenCalledOnce();
        expect(changeListener).not.toHaveBeenCalled();
        OneSignal.User.removeEventListener('userJwtInvalidated', jwtListener);
        OneSignal.User.removeEventListener('change', changeListener);
      });

      test('should not register if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        const listener = vi.fn();

        OneSignal.User.addEventListener('userJwtInvalidated', listener);
        OneSignal.User.removeEventListener('userJwtInvalidated', listener);

        expect(mockRNOneSignal.addUserJwtInvalidatedListener).not.toHaveBeenCalled();
        expect(mockRNOneSignal.removeUserJwtInvalidatedListener).not.toHaveBeenCalled();
      });
    });

    describe('getOnesignalId', () => {
      test('should get onesignal id', async () => {
        const mockId = 'onesignal-id';
        vi.mocked(mockRNOneSignal.getOnesignalId).mockResolvedValue(mockId);

        const result = await OneSignal.User.getOnesignalId();
        expect(result).toBe(mockId);
        expect(mockRNOneSignal.getOnesignalId).toHaveBeenCalled();
      });

      test('should reject if native module is not loaded', async () => {
        isNativeLoadedSpy.mockReturnValue(false);
        await expect(OneSignal.User.getOnesignalId()).rejects.toThrow(
          'OneSignal native module not loaded',
        );
      });
    });

    describe('getExternalId', () => {
      test('should get external id', async () => {
        const mockId = 'external-id';
        vi.mocked(mockRNOneSignal.getExternalId).mockResolvedValue(mockId);

        const result = await OneSignal.User.getExternalId();
        expect(result).toBe(mockId);
        expect(mockRNOneSignal.getExternalId).toHaveBeenCalled();
      });

      test('should reject if native module is not loaded', async () => {
        isNativeLoadedSpy.mockReturnValue(false);
        await expect(OneSignal.User.getExternalId()).rejects.toThrow(
          'OneSignal native module not loaded',
        );
      });
    });

    describe('setLanguage', () => {
      test('should set language', () => {
        OneSignal.User.setLanguage('en');
        expect(mockRNOneSignal.setLanguage).toHaveBeenCalledWith('en');
      });

      test('forwards an empty language so native can reset', () => {
        OneSignal.User.setLanguage('');
        expect(mockRNOneSignal.setLanguage).toHaveBeenCalledWith('');
      });

      test('does not set a null language', () => {
        OneSignal.User.setLanguage(null as unknown as string);
        expect(mockRNOneSignal.setLanguage).not.toHaveBeenCalled();
      });

      test('should not set language if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.setLanguage('en');
        expect(mockRNOneSignal.setLanguage).not.toHaveBeenCalled();
      });
    });

    describe('addAlias', () => {
      test('should add alias', () => {
        OneSignal.User.addAlias('label', 'id');
        expect(mockRNOneSignal.addAlias).toHaveBeenCalledWith('label', 'id');
      });

      test('should not add alias if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.addAlias('label', 'id');
        expect(mockRNOneSignal.addAlias).not.toHaveBeenCalled();
      });
    });

    describe('addAliases', () => {
      test('should add aliases', () => {
        const aliases = { label1: 'id1', label2: 'id2' };
        OneSignal.User.addAliases(aliases);
        expect(mockRNOneSignal.addAliases).toHaveBeenCalledWith(aliases);
      });

      test('should not add aliases if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.addAliases({});
        expect(mockRNOneSignal.addAliases).not.toHaveBeenCalled();
      });

      test.each([
        { description: 'an empty label', aliases: { '': 'id' } },
        { description: 'an empty id', aliases: { label: '' } },
        { description: 'a null id', aliases: { label: null } },
        { description: 'a non-object', aliases: ['x'] },
      ])('should not add aliases with $description', ({ aliases }) => {
        OneSignal.User.addAliases(aliases as unknown as Record<string, string>);
        expect(mockRNOneSignal.addAliases).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalled();
      });
    });

    describe('removeAlias', () => {
      test('should remove alias', () => {
        OneSignal.User.removeAlias('label');
        expect(mockRNOneSignal.removeAlias).toHaveBeenCalledWith('label');
      });

      test('should not remove alias if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.removeAlias('label');
        expect(mockRNOneSignal.removeAlias).not.toHaveBeenCalled();
      });
    });

    describe('removeAliases', () => {
      test('should remove aliases', () => {
        const labels = ['label1', 'label2'];
        OneSignal.User.removeAliases(labels);
        expect(mockRNOneSignal.removeAliases).toHaveBeenCalledWith(labels);
      });

      test('should not remove aliases if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.removeAliases(['label']);
        expect(mockRNOneSignal.removeAliases).not.toHaveBeenCalled();
      });

      test('should not remove aliases with an empty label', () => {
        OneSignal.User.removeAliases(['label', '']);
        expect(mockRNOneSignal.removeAliases).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith('[OneSignal] removeAliases: label is required');
      });

      test('should not remove aliases if labels is not an array', () => {
        OneSignal.User.removeAliases(null as unknown as string[]);
        expect(mockRNOneSignal.removeAliases).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith(
          '[OneSignal] removeAliases: labels must be an array of strings',
        );
      });
    });

    describe('addEmail', () => {
      test('should add email', () => {
        OneSignal.User.addEmail(EMAIL);
        expect(mockRNOneSignal.addEmail).toHaveBeenCalledWith(EMAIL);
      });

      test('should not add email if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.addEmail(EMAIL);
        expect(mockRNOneSignal.addEmail).not.toHaveBeenCalled();
      });

      test('should not add email if email is null', () => {
        OneSignal.User.addEmail(null as unknown as string);
        expect(mockRNOneSignal.addEmail).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith('[OneSignal] addEmail: email is required');
      });

      test('should not add email if email is empty', () => {
        OneSignal.User.addEmail('');
        expect(mockRNOneSignal.addEmail).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith('[OneSignal] addEmail: email is required');
      });
    });

    describe('removeEmail', () => {
      test('should remove email', () => {
        OneSignal.User.removeEmail(EMAIL);
        expect(mockRNOneSignal.removeEmail).toHaveBeenCalledWith(EMAIL);
      });

      test('should not remove email if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.removeEmail('test@example.com');
        expect(mockRNOneSignal.removeEmail).not.toHaveBeenCalled();
      });
    });

    describe('addSms', () => {
      test('should add SMS', () => {
        OneSignal.User.addSms(SMS_NUMBER);
        expect(mockRNOneSignal.addSms).toHaveBeenCalledWith(SMS_NUMBER);
      });

      test('should not add SMS if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.addSms(SMS_NUMBER);
        expect(mockRNOneSignal.addSms).not.toHaveBeenCalled();
      });
    });

    describe('removeSms', () => {
      test('should remove SMS', () => {
        OneSignal.User.removeSms(SMS_NUMBER);
        expect(mockRNOneSignal.removeSms).toHaveBeenCalledWith(SMS_NUMBER);
      });

      test('should not remove SMS if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.removeSms(SMS_NUMBER);
        expect(mockRNOneSignal.removeSms).not.toHaveBeenCalled();
      });
    });

    describe('addTag', () => {
      test('should add tag', () => {
        OneSignal.User.addTag('key', 'value');
        expect(mockRNOneSignal.addTag).toHaveBeenCalledWith('key', 'value');
      });

      test('should not add tag if key is missing', () => {
        OneSignal.User.addTag('', 'value');
        expect(errorSpy).toHaveBeenCalled();
        expect(mockRNOneSignal.addTag).not.toHaveBeenCalled();
      });

      test('should not add tag if value is null', () => {
        OneSignal.User.addTag('key', null as unknown as string);
        expect(errorSpy).toHaveBeenCalled();
        expect(mockRNOneSignal.addTag).not.toHaveBeenCalled();
      });

      test.each([
        [5, '5'],
        [false, 'false'],
      ])('should convert tag value %s to a string', (value, expected) => {
        OneSignal.User.addTag('key', value as unknown as string);
        expect(mockRNOneSignal.addTag).toHaveBeenCalledWith('key', expected);
      });

      test('should not add tag if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.addTag('key', 'value');
        expect(mockRNOneSignal.addTag).not.toHaveBeenCalled();
      });
    });

    describe('addTags', () => {
      test('should add tags', () => {
        const tags = { key1: 'value1', key2: 'value2' };
        OneSignal.User.addTags(tags);
        expect(mockRNOneSignal.addTags).toHaveBeenCalledWith(tags);
      });

      test('should not add tags if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.addTags({ key: 'value' });
        expect(mockRNOneSignal.addTags).not.toHaveBeenCalled();
      });

      test('should allow an empty tag value', () => {
        OneSignal.User.addTags({ level: '' });
        expect(mockRNOneSignal.addTags).toHaveBeenCalledWith({ level: '' });
      });

      test('should convert non-string tag values to strings', () => {
        OneSignal.User.addTags({ age: 5, vip: true } as unknown as Record<string, string>);
        expect(mockRNOneSignal.addTags).toHaveBeenCalledWith({ age: '5', vip: 'true' });
      });

      test.each([
        { description: 'an empty key', tags: { '': 'value' } },
        { description: 'a null value', tags: { key: null } },
        { description: 'a non-object', tags: 'abc' },
        { description: 'null', tags: null },
      ])('should not add tags with $description', ({ tags }) => {
        OneSignal.User.addTags(tags as unknown as Record<string, string>);
        expect(mockRNOneSignal.addTags).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalled();
      });
    });

    describe('removeTag', () => {
      test('should remove tag', () => {
        OneSignal.User.removeTag('key');
        expect(mockRNOneSignal.removeTag).toHaveBeenCalledWith('key');
      });

      test('should not remove tag if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.removeTag('key');
        expect(mockRNOneSignal.removeTag).not.toHaveBeenCalled();
      });
    });

    describe('removeTags', () => {
      test('should remove tags', () => {
        const keys = ['key1', 'key2'];
        OneSignal.User.removeTags(keys);
        expect(mockRNOneSignal.removeTags).toHaveBeenCalledWith(keys);
      });

      test('should not remove tags if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.removeTags(['key']);
        expect(mockRNOneSignal.removeTags).not.toHaveBeenCalled();
      });

      test('should not remove tags with an empty key', () => {
        OneSignal.User.removeTags(['']);
        expect(mockRNOneSignal.removeTags).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith('[OneSignal] removeTags: key is required');
      });

      test('should not remove tags if keys is not an array', () => {
        OneSignal.User.removeTags('key' as unknown as string[]);
        expect(mockRNOneSignal.removeTags).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith(
          '[OneSignal] removeTags: keys must be an array of strings',
        );
      });
    });

    describe('getTags', () => {
      test('should get tags', async () => {
        const mockTags = { key1: 'value1', key2: 'value2' };
        vi.mocked(mockRNOneSignal.getTags).mockResolvedValue(mockTags);

        const result = await OneSignal.User.getTags();
        expect(result).toEqual(mockTags);
        expect(mockRNOneSignal.getTags).toHaveBeenCalled();
      });

      test('should reject if native module is not loaded', async () => {
        isNativeLoadedSpy.mockReturnValue(false);
        await expect(OneSignal.User.getTags()).rejects.toThrow(
          'OneSignal native module not loaded',
        );
      });
    });

    describe('trackEvent', () => {
      test('should track event with name and properties', () => {
        const properties = { key: 'value', count: 42 };
        OneSignal.User.trackEvent('purchase', properties);
        expect(mockRNOneSignal.trackEvent).toHaveBeenCalledWith('purchase', properties);
      });

      describe.each(['android', 'ios'] as const)('JSON round-trip on %s', (os) => {
        const sent = (value: Record<string, unknown>) =>
          os === 'ios' ? helpers.encodeNullsForIOS(value) : value;

        beforeEach(() => {
          mockPlatform.OS = os;
        });

        test.each([
          {
            description: 'NaN and Infinity as null',
            properties: { abc: NaN, def: Infinity, nested: { items: [1, -Infinity] } },
            expected: { abc: null, def: null, nested: { items: [1, null] } },
          },
          {
            description: 'a Date as an ISO string',
            properties: { at: new Date('2026-01-02T03:04:05.000Z') },
            expected: { at: '2026-01-02T03:04:05.000Z' },
          },
          {
            description: 'undefined values and functions dropped',
            properties: { kept: 'yes', missing: undefined, fn: () => {} },
            expected: { kept: 'yes' },
          },
          {
            description: 'JSON values unchanged',
            properties: { s: 'x', n: 1.5, b: false, nil: null, list: ['a', { deep: 2 }] },
            expected: { s: 'x', n: 1.5, b: false, nil: null, list: ['a', { deep: 2 }] },
          },
        ])('should send $description', ({ properties, expected }) => {
          OneSignal.User.trackEvent('purchase', properties);
          expect(mockRNOneSignal.trackEvent).toHaveBeenCalledWith('purchase', sent(expected));
        });

        test('should not mutate the caller properties', () => {
          const properties = { abc: NaN };
          OneSignal.User.trackEvent('purchase', properties);
          expect(properties.abc).toBeNaN();
        });
      });

      test('should track event with just name using default empty properties', () => {
        OneSignal.User.trackEvent('page_view');
        expect(mockRNOneSignal.trackEvent).toHaveBeenCalledWith('page_view', {});
      });

      test('should not track event if native module is not loaded', () => {
        isNativeLoadedSpy.mockReturnValue(false);
        OneSignal.User.trackEvent('event');
        expect(mockRNOneSignal.trackEvent).not.toHaveBeenCalled();
      });

      test.each(['', null, undefined])('should not track event with name %s', (name) => {
        OneSignal.User.trackEvent(name as unknown as string);
        expect(mockRNOneSignal.trackEvent).not.toHaveBeenCalled();
        expect(errorSpy).toHaveBeenCalledWith('[OneSignal] trackEvent: name is required');
      });

      test('should not track event if properties are not serializable', () => {
        const circular: Record<string, unknown> = {};
        circular.self = circular;
        OneSignal.User.trackEvent('event', circular);
        expect(errorSpy).toHaveBeenCalledWith(
          '[OneSignal] trackEvent: properties must be a JSON-serializable object',
        );
        expect(mockRNOneSignal.trackEvent).not.toHaveBeenCalled();
      });

      test('should not track event if properties is not an object', () => {
        OneSignal.User.trackEvent('event', 'invalid' as unknown as Record<string, unknown>);
        expect(errorSpy).toHaveBeenCalledWith(
          '[OneSignal] trackEvent: properties must be a JSON-serializable object',
        );
        expect(mockRNOneSignal.trackEvent).not.toHaveBeenCalled();
      });

      describe('iOS null handling', () => {
        beforeEach(() => {
          mockPlatform.OS = 'ios';
        });

        test('replaces top-level null with sentinel', () => {
          OneSignal.User.trackEvent('event', { someNum: 1, someNull: null });
          expect(mockRNOneSignal.trackEvent).toHaveBeenCalledWith('event', {
            someNum: 1,
            someNull: IOS_NULL_SENTINEL,
          });
        });

        test('replaces nested-object null with sentinel', () => {
          OneSignal.User.trackEvent('event', {
            someObject: { abc: '123', nested: { def: '456' }, ghi: null },
          });
          expect(mockRNOneSignal.trackEvent).toHaveBeenCalledWith('event', {
            someObject: { abc: '123', nested: { def: '456' }, ghi: IOS_NULL_SENTINEL },
          });
        });

        test('replaces null inside arrays with sentinel', () => {
          OneSignal.User.trackEvent('event', { arr: [1, null, 'x'] });
          expect(mockRNOneSignal.trackEvent).toHaveBeenCalledWith('event', {
            arr: [1, IOS_NULL_SENTINEL, 'x'],
          });
        });

        test('replaces null inside mixed arrays of objects with sentinel', () => {
          OneSignal.User.trackEvent('event', {
            mixed: [1, '2', { abc: '123' }, null],
          });
          expect(mockRNOneSignal.trackEvent).toHaveBeenCalledWith('event', {
            mixed: [1, '2', { abc: '123' }, IOS_NULL_SENTINEL],
          });
        });

        test('leaves primitives untouched', () => {
          const props = { n: 1, f: 3.14, s: 'abc', b: true };
          OneSignal.User.trackEvent('event', props);
          expect(mockRNOneSignal.trackEvent).toHaveBeenCalledWith('event', props);
        });

        test('does not mutate the caller-supplied properties object', () => {
          const props = {
            top: null,
            nested: { ghi: null },
            arr: [1, null],
          };
          const snapshot = JSON.parse(JSON.stringify(props));
          OneSignal.User.trackEvent('event', props);
          expect(props).toEqual(snapshot);
        });
      });

      describe('Android null handling', () => {
        beforeEach(() => {
          mockPlatform.OS = 'android';
        });

        test('passes properties through unchanged (no sentinel substitution)', () => {
          const props = {
            someNum: 123,
            someNull: null,
            someObject: { ghi: null },
            arr: [1, null],
          };
          OneSignal.User.trackEvent('event', props);
          expect(mockRNOneSignal.trackEvent).toHaveBeenCalledWith('event', props);
        });
      });
    });

    describe('Notifications', () => {
      describe('hasPermission (deprecated)', () => {
        test('should log deprecation warning', () => {
          const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
          OneSignal.Notifications.hasPermission();
          expect(consoleSpy).toHaveBeenCalled();
          consoleSpy.mockRestore();
        });
      });

      describe('getPermissionAsync', () => {
        test('should get permission status', async () => {
          vi.mocked(mockRNOneSignal.hasNotificationPermission).mockResolvedValue(true);
          const result = await OneSignal.Notifications.getPermissionAsync();
          expect(result).toBe(true);
          expect(mockRNOneSignal.hasNotificationPermission).toHaveBeenCalled();
        });
      });

      describe('requestPermission', () => {
        test('should request permission', async () => {
          vi.mocked(mockRNOneSignal.requestNotificationPermission).mockResolvedValue(true);
          const result = await OneSignal.Notifications.requestPermission(true);
          expect(result).toBe(true);
          expect(mockRNOneSignal.requestNotificationPermission).toHaveBeenCalledWith(true);
        });

        test('should reject if native module is not loaded', async () => {
          isNativeLoadedSpy.mockReturnValue(false);
          await expect(OneSignal.Notifications.requestPermission(true)).rejects.toThrow(
            'OneSignal native module not loaded',
          );
        });

        test('should default fallbackToSettings to false', async () => {
          vi.mocked(mockRNOneSignal.requestNotificationPermission).mockResolvedValue(true);
          await OneSignal.Notifications.requestPermission();
          expect(mockRNOneSignal.requestNotificationPermission).toHaveBeenCalledWith(false);
        });

        test('should treat null fallbackToSettings as false', async () => {
          vi.mocked(mockRNOneSignal.requestNotificationPermission).mockResolvedValue(true);
          await OneSignal.Notifications.requestPermission(null);
          expect(mockRNOneSignal.requestNotificationPermission).toHaveBeenCalledWith(false);
        });

        test.each(['true', 1])('should reject fallbackToSettings %s', async (value) => {
          await expect(
            OneSignal.Notifications.requestPermission(value as unknown as boolean),
          ).rejects.toThrow('fallbackToSettings must be a boolean');
          expect(mockRNOneSignal.requestNotificationPermission).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalledWith(
            '[OneSignal] requestPermission: fallbackToSettings must be a boolean',
          );
        });
      });

      describe('canRequestPermission', () => {
        test('should check if can request permission', async () => {
          vi.mocked(mockRNOneSignal.canRequestNotificationPermission).mockResolvedValue(true);
          const result = await OneSignal.Notifications.canRequestPermission();
          expect(result).toBe(true);
          expect(mockRNOneSignal.canRequestNotificationPermission).toHaveBeenCalled();
        });

        test('should reject if native module is not loaded', async () => {
          isNativeLoadedSpy.mockReturnValue(false);
          await expect(OneSignal.Notifications.canRequestPermission()).rejects.toThrow(
            'OneSignal native module not loaded',
          );
        });
      });

      describe('registerForProvisionalAuthorization', () => {
        beforeEach(() => {
          mockPlatform.OS = 'ios';
        });

        test('should register for provisional authorization on iOS', () => {
          const handler = vi.fn();
          OneSignal.Notifications.registerForProvisionalAuthorization(handler);

          expect(mockRNOneSignal.registerForProvisionalAuthorization).toHaveBeenCalledWith(handler);
          expect(helpers.isValidCallback).toHaveBeenCalledWith(handler);
        });

        test('should not register if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          const handler = vi.fn();

          OneSignal.Notifications.registerForProvisionalAuthorization(handler);
          expect(mockRNOneSignal.registerForProvisionalAuthorization).not.toHaveBeenCalled();
        });

        test('should log message on Android', () => {
          mockPlatform.OS = 'android';
          const handler = vi.fn();

          OneSignal.Notifications.registerForProvisionalAuthorization(handler);
          expect(console.warn).toHaveBeenCalledWith(
            '[OneSignal] registerForProvisionalAuthorization: this function is not supported on Android',
          );
          expect(mockRNOneSignal.registerForProvisionalAuthorization).not.toHaveBeenCalled();
        });
      });

      describe('permissionNative', () => {
        test('should get native permission', async () => {
          vi.mocked(mockRNOneSignal.permissionNative).mockResolvedValue(
            OSNotificationPermission.Authorized,
          );
          const result = await OneSignal.Notifications.permissionNative();

          expect(result).toBe(OSNotificationPermission.Authorized);
          expect(mockRNOneSignal.permissionNative).toHaveBeenCalled();
        });

        test('should reject if native module is not loaded', async () => {
          isNativeLoadedSpy.mockReturnValue(false);
          await expect(OneSignal.Notifications.permissionNative()).rejects.toThrow(
            'OneSignal native module not loaded',
          );
        });
      });

      describe('addEventListener', () => {
        test('should add click listener', () => {
          const listener = vi.fn();
          OneSignal.Notifications.addEventListener('click', listener);

          expect(mockRNOneSignal.addNotificationClickListener).toHaveBeenCalled();
          expect(addEventManagerListenerSpy).toHaveBeenCalledWith(NOTIFICATION_CLICKED, listener);
          expect(helpers.isValidCallback).toHaveBeenCalledWith(listener);
        });

        test('should add foregroundWillDisplay listener', () => {
          const listener = vi.fn();
          OneSignal.Notifications.addEventListener('foregroundWillDisplay', listener);

          expect(mockRNOneSignal.addNotificationForegroundLifecycleListener).toHaveBeenCalled();
          expect(addEventManagerListenerSpy).toHaveBeenCalledWith(
            NOTIFICATION_WILL_DISPLAY,
            listener,
          );
          expect(helpers.isValidCallback).toHaveBeenCalledWith(listener);
        });

        test('should add permissionChange listener', () => {
          const listener = vi.fn();
          OneSignal.Notifications.addEventListener('permissionChange', listener);

          expect(mockRNOneSignal.addPermissionObserver).toHaveBeenCalled();
          expect(addEventManagerListenerSpy).toHaveBeenCalledWith(PERMISSION_CHANGED, listener);
          expect(helpers.isValidCallback).toHaveBeenCalledWith(listener);
        });

        test('should not add listener if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          const listener = vi.fn();
          OneSignal.Notifications.addEventListener('click', listener);
          expect(mockRNOneSignal.addNotificationClickListener).not.toHaveBeenCalled();
        });
      });

      describe('removeEventListener', () => {
        test('should remove click listener', () => {
          const listener = vi.fn();
          OneSignal.Notifications.removeEventListener('click', listener);

          expect(removeEventManagerListenerSpy).toHaveBeenCalledWith(
            NOTIFICATION_CLICKED,
            listener,
          );
        });

        test('should remove foregroundWillDisplay listener', () => {
          const listener = vi.fn();
          OneSignal.Notifications.removeEventListener('foregroundWillDisplay', listener);

          expect(removeEventManagerListenerSpy).toHaveBeenCalledWith(
            NOTIFICATION_WILL_DISPLAY,
            listener,
          );
        });

        test('should remove permissionChange listener', () => {
          const listener = vi.fn();
          OneSignal.Notifications.removeEventListener('permissionChange', listener);

          expect(removeEventManagerListenerSpy).toHaveBeenCalledWith(PERMISSION_CHANGED, listener);
        });
      });

      describe('clearAll', () => {
        test('should clear all notifications', () => {
          OneSignal.Notifications.clearAll();
          expect(mockRNOneSignal.clearAllNotifications).toHaveBeenCalled();
        });

        test('should not clear if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.Notifications.clearAll();
          expect(mockRNOneSignal.clearAllNotifications).not.toHaveBeenCalled();
        });
      });

      describe('removeNotification', () => {
        const NOTIFICATION_ID = 123;
        beforeEach(() => {
          mockPlatform.OS = 'android';
        });

        test('should remove notification on Android', () => {
          OneSignal.Notifications.removeNotification(NOTIFICATION_ID);
          expect(mockRNOneSignal.removeNotification).toHaveBeenCalledWith(NOTIFICATION_ID);
        });

        test.each(['123', null, 1.5, NaN])('should not remove for invalid id %s', (id) => {
          OneSignal.Notifications.removeNotification(id as unknown as number);
          expect(mockRNOneSignal.removeNotification).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalledWith(
            '[OneSignal] removeNotification: id must be an integer',
          );
        });

        test('should not remove if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.Notifications.removeNotification(NOTIFICATION_ID);
          expect(mockRNOneSignal.removeNotification).not.toHaveBeenCalled();
        });

        test('should log message on iOS', () => {
          mockPlatform.OS = 'ios';
          OneSignal.Notifications.removeNotification(NOTIFICATION_ID);
          expect(console.warn).toHaveBeenCalled();
          expect(mockRNOneSignal.removeNotification).not.toHaveBeenCalled();
        });
      });

      describe('removeGroupedNotifications', () => {
        const GROUP_ID = 'group-id';

        beforeEach(() => {
          mockPlatform.OS = 'android';
        });

        test('should remove grouped notifications on Android', () => {
          OneSignal.Notifications.removeGroupedNotifications(GROUP_ID);
          expect(mockRNOneSignal.removeGroupedNotifications).toHaveBeenCalledWith(GROUP_ID);
        });

        test('should not remove if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.Notifications.removeGroupedNotifications(GROUP_ID);

          expect(mockRNOneSignal.removeGroupedNotifications).not.toHaveBeenCalled();
        });

        test.each([null, undefined, ''])('should not remove with group id %s', (id) => {
          OneSignal.Notifications.removeGroupedNotifications(id as string);

          expect(mockRNOneSignal.removeGroupedNotifications).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalledWith(
            '[OneSignal] removeGroupedNotifications: id is required',
          );
        });

        test('should log message on iOS', () => {
          mockPlatform.OS = 'ios';
          OneSignal.Notifications.removeGroupedNotifications(GROUP_ID);

          expect(console.warn).toHaveBeenCalledWith(
            '[OneSignal] removeGroupedNotifications: this function is not supported on iOS',
          );
          expect(mockRNOneSignal.removeGroupedNotifications).not.toHaveBeenCalled();
        });
      });
    });

    describe('InAppMessages', () => {
      describe('addEventListener', () => {
        test('should add click listener', () => {
          const listener = vi.fn();
          OneSignal.InAppMessages.addEventListener('click', listener);

          expect(mockRNOneSignal.addInAppMessageClickListener).toHaveBeenCalled();
          expect(addEventManagerListenerSpy).toHaveBeenCalledWith(IN_APP_MESSAGE_CLICKED, listener);
          expect(helpers.isValidCallback).toHaveBeenCalledWith(listener);
        });

        test('should add willDisplay listener', () => {
          const listener = vi.fn();
          OneSignal.InAppMessages.addEventListener('willDisplay', listener);

          expect(mockRNOneSignal.addInAppMessagesLifecycleListener).toHaveBeenCalled();
          expect(addEventManagerListenerSpy).toHaveBeenCalledWith(
            IN_APP_MESSAGE_WILL_DISPLAY,
            listener,
          );
          expect(helpers.isValidCallback).toHaveBeenCalledWith(listener);
        });

        test('should add didDisplay listener', () => {
          const listener = vi.fn();
          OneSignal.InAppMessages.addEventListener('didDisplay', listener);

          expect(mockRNOneSignal.addInAppMessagesLifecycleListener).toHaveBeenCalled();
          expect(addEventManagerListenerSpy).toHaveBeenCalledWith(
            IN_APP_MESSAGE_DID_DISPLAY,
            listener,
          );
          expect(helpers.isValidCallback).toHaveBeenCalledWith(listener);
        });

        test('should add willDismiss listener', () => {
          const listener = vi.fn();
          OneSignal.InAppMessages.addEventListener('willDismiss', listener);

          expect(mockRNOneSignal.addInAppMessagesLifecycleListener).toHaveBeenCalled();
          expect(addEventManagerListenerSpy).toHaveBeenCalledWith(
            IN_APP_MESSAGE_WILL_DISMISS,
            listener,
          );
          expect(helpers.isValidCallback).toHaveBeenCalledWith(listener);
        });

        test('should add didDismiss listener', () => {
          const listener = vi.fn();
          OneSignal.InAppMessages.addEventListener('didDismiss', listener);

          expect(mockRNOneSignal.addInAppMessagesLifecycleListener).toHaveBeenCalled();
          expect(addEventManagerListenerSpy).toHaveBeenCalledWith(
            IN_APP_MESSAGE_DID_DISMISS,
            listener,
          );
          expect(helpers.isValidCallback).toHaveBeenCalledWith(listener);
        });

        test('should not add listener if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          const listener = vi.fn();
          OneSignal.InAppMessages.addEventListener('click', listener);
          expect(mockRNOneSignal.addInAppMessageClickListener).not.toHaveBeenCalled();
        });
      });

      describe('removeEventListener', () => {
        test.each([
          ['click', IN_APP_MESSAGE_CLICKED],
          ['willDisplay', IN_APP_MESSAGE_WILL_DISPLAY],
          ['didDisplay', IN_APP_MESSAGE_DID_DISPLAY],
          ['willDismiss', IN_APP_MESSAGE_WILL_DISMISS],
          ['didDismiss', IN_APP_MESSAGE_DID_DISMISS],
        ])('should remove %s listener', (eventName: string, eventConstant: string) => {
          const listener = vi.fn();
          OneSignal.InAppMessages.removeEventListener(eventName as any, listener);
          expect(removeEventManagerListenerSpy).toHaveBeenCalledWith(eventConstant, listener);
        });

        test('should not validate the listener', () => {
          OneSignal.InAppMessages.removeEventListener('click', null as unknown as () => void);
          expect(isValidCallbackSpy).not.toHaveBeenCalled();
        });
      });

      describe('addTrigger', () => {
        test('should add trigger', () => {
          OneSignal.InAppMessages.addTrigger('key', 'value');
          expect(mockRNOneSignal.addTrigger).toHaveBeenCalledWith('key', 'value');
        });

        test('should not add trigger if key is missing', () => {
          OneSignal.InAppMessages.addTrigger('', 'value');
          expect(errorSpy).toHaveBeenCalled();
          expect(mockRNOneSignal.addTrigger).not.toHaveBeenCalled();
        });

        test('should allow an empty value', () => {
          OneSignal.InAppMessages.addTrigger('key', '');
          expect(mockRNOneSignal.addTrigger).toHaveBeenCalledWith('key', '');
        });

        test.each([null, undefined, false, 5, {}])(
          'should not add trigger for value %s',
          (value) => {
            OneSignal.InAppMessages.addTrigger('key', value as unknown as string);
            expect(errorSpy).toHaveBeenCalledWith('[OneSignal] addTrigger: value must be a string');
            expect(mockRNOneSignal.addTrigger).not.toHaveBeenCalled();
          },
        );

        test('should not add trigger if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.InAppMessages.addTrigger('key', 'value');
          expect(mockRNOneSignal.addTrigger).not.toHaveBeenCalled();
        });
      });

      describe('addTriggers', () => {
        test('should add triggers', () => {
          const triggers = { key1: 'value1', key2: 'value2' };
          OneSignal.InAppMessages.addTriggers(triggers);
          expect(mockRNOneSignal.addTriggers).toHaveBeenCalledWith(triggers);
        });

        test('should not add triggers if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.InAppMessages.addTriggers({ key: 'value' });
          expect(mockRNOneSignal.addTriggers).not.toHaveBeenCalled();
        });

        test('should allow an empty trigger value', () => {
          OneSignal.InAppMessages.addTriggers({ key: '' });
          expect(mockRNOneSignal.addTriggers).toHaveBeenCalledWith({ key: '' });
        });

        test.each([
          { description: 'an empty key', triggers: { '': 'value' } },
          { description: 'a null value', triggers: { key: null } },
          { description: 'a non-object', triggers: ['a'] },
        ])('should not add triggers with $description', ({ triggers }) => {
          OneSignal.InAppMessages.addTriggers(triggers as unknown as Record<string, string>);
          expect(mockRNOneSignal.addTriggers).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalled();
        });
      });

      describe('removeTrigger', () => {
        test('should remove trigger', () => {
          OneSignal.InAppMessages.removeTrigger('key');
          expect(mockRNOneSignal.removeTrigger).toHaveBeenCalledWith('key');
        });

        test('should not remove trigger if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.InAppMessages.removeTrigger('key');
          expect(mockRNOneSignal.removeTrigger).not.toHaveBeenCalled();
        });
      });

      describe('removeTriggers', () => {
        test('should remove triggers', () => {
          const keys = ['key1', 'key2'];
          OneSignal.InAppMessages.removeTriggers(keys);
          expect(mockRNOneSignal.removeTriggers).toHaveBeenCalledWith(keys);
        });

        test('should not remove triggers if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.InAppMessages.removeTriggers(['key']);
          expect(mockRNOneSignal.removeTriggers).not.toHaveBeenCalled();
        });

        test('should not remove triggers with an empty key', () => {
          OneSignal.InAppMessages.removeTriggers(['']);
          expect(mockRNOneSignal.removeTriggers).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalledWith('[OneSignal] removeTriggers: key is required');
        });

        test('should not remove triggers if keys is not an array', () => {
          OneSignal.InAppMessages.removeTriggers('key' as unknown as string[]);
          expect(mockRNOneSignal.removeTriggers).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalledWith(
            '[OneSignal] removeTriggers: keys must be an array of strings',
          );
        });
      });

      describe('clearTriggers', () => {
        test('should clear triggers', () => {
          OneSignal.InAppMessages.clearTriggers();
          expect(mockRNOneSignal.clearTriggers).toHaveBeenCalled();
        });

        test('should not clear triggers if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.InAppMessages.clearTriggers();
          expect(mockRNOneSignal.clearTriggers).not.toHaveBeenCalled();
        });
      });

      describe('setPaused', () => {
        test('should set paused', () => {
          OneSignal.InAppMessages.setPaused(true);
          expect(mockRNOneSignal.paused).toHaveBeenCalledWith(true);
        });

        test('should not set paused if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.InAppMessages.setPaused(true);
          expect(mockRNOneSignal.paused).not.toHaveBeenCalled();
        });

        test.each([undefined, null, 'true', 1, {}])('should not set paused with %s', (value) => {
          OneSignal.InAppMessages.setPaused(value as unknown as boolean);
          expect(mockRNOneSignal.paused).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalledWith('[OneSignal] setPaused: pause must be a boolean');
        });
      });

      describe('getPaused', () => {
        test('should get paused status', async () => {
          vi.mocked(mockRNOneSignal.getPaused).mockResolvedValue(true);
          const result = await OneSignal.InAppMessages.getPaused();
          expect(result).toBe(true);
          expect(mockRNOneSignal.getPaused).toHaveBeenCalled();
        });

        test('should reject if native module is not loaded', async () => {
          isNativeLoadedSpy.mockReturnValue(false);
          await expect(OneSignal.InAppMessages.getPaused()).rejects.toThrow(
            'OneSignal native module not loaded',
          );
        });
      });
    });

    describe('Location', () => {
      describe('requestPermission', () => {
        test('should request location permission', () => {
          OneSignal.Location.requestPermission();
          expect(mockRNOneSignal.requestLocationPermission).toHaveBeenCalled();
        });

        test('should not request permission if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.Location.requestPermission();
          expect(mockRNOneSignal.requestLocationPermission).not.toHaveBeenCalled();
        });
      });

      describe('setShared', () => {
        test('should set location shared', () => {
          OneSignal.Location.setShared(true);
          expect(mockRNOneSignal.setLocationShared).toHaveBeenCalledWith(true);
        });

        test('should not set shared if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.Location.setShared(true);
          expect(mockRNOneSignal.setLocationShared).not.toHaveBeenCalled();
        });

        test.each([undefined, null, 'false', 0])('should not set shared with %s', (value) => {
          OneSignal.Location.setShared(value as unknown as boolean);
          expect(mockRNOneSignal.setLocationShared).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalledWith('[OneSignal] setShared: shared must be a boolean');
        });
      });

      describe('isShared', () => {
        test('should check if location is shared', async () => {
          vi.mocked(mockRNOneSignal.isLocationShared).mockResolvedValue(true);
          const result = await OneSignal.Location.isShared();
          expect(result).toBe(true);
          expect(mockRNOneSignal.isLocationShared).toHaveBeenCalled();
        });

        test('should reject if native module is not loaded', async () => {
          isNativeLoadedSpy.mockReturnValue(false);
          await expect(OneSignal.Location.isShared()).rejects.toThrow(
            'OneSignal native module not loaded',
          );
        });
      });
    });

    describe('Session', () => {
      const OUTCOME_NAME = 'outcome-name';

      describe('addOutcome', () => {
        test('should add outcome', () => {
          OneSignal.Session.addOutcome(OUTCOME_NAME);
          expect(mockRNOneSignal.addOutcome).toHaveBeenCalledWith(OUTCOME_NAME);
        });

        test('should not add outcome if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.Session.addOutcome(OUTCOME_NAME);
          expect(mockRNOneSignal.addOutcome).not.toHaveBeenCalled();
        });

        test.each(['', null])('should not add outcome with name %s', (name) => {
          OneSignal.Session.addOutcome(name as unknown as string);
          expect(mockRNOneSignal.addOutcome).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalledWith('[OneSignal] addOutcome: name is required');
        });
      });

      describe('addUniqueOutcome', () => {
        test('should add unique outcome', () => {
          OneSignal.Session.addUniqueOutcome(OUTCOME_NAME);
          expect(mockRNOneSignal.addUniqueOutcome).toHaveBeenCalledWith(OUTCOME_NAME);
        });

        test('should not add unique outcome if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.Session.addUniqueOutcome(OUTCOME_NAME);
          expect(mockRNOneSignal.addUniqueOutcome).not.toHaveBeenCalled();
        });

        test('should not add unique outcome with an empty name', () => {
          OneSignal.Session.addUniqueOutcome('');
          expect(mockRNOneSignal.addUniqueOutcome).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalledWith('[OneSignal] addUniqueOutcome: name is required');
        });
      });

      describe('addOutcomeWithValue', () => {
        test('should add outcome with string value', () => {
          OneSignal.Session.addOutcomeWithValue(OUTCOME_NAME, '100');
          expect(mockRNOneSignal.addOutcomeWithValue).toHaveBeenCalledWith(OUTCOME_NAME, 100);
        });

        test('should add outcome with number value', () => {
          OneSignal.Session.addOutcomeWithValue(OUTCOME_NAME, 100);
          expect(mockRNOneSignal.addOutcomeWithValue).toHaveBeenCalledWith(OUTCOME_NAME, 100);
        });

        test('should not add outcome if native module is not loaded', () => {
          isNativeLoadedSpy.mockReturnValue(false);
          OneSignal.Session.addOutcomeWithValue(OUTCOME_NAME, 100);
          expect(mockRNOneSignal.addOutcomeWithValue).not.toHaveBeenCalled();
        });

        test.each([-5, 0, 0.5])('should allow value %s', (value) => {
          OneSignal.Session.addOutcomeWithValue(OUTCOME_NAME, value);
          expect(mockRNOneSignal.addOutcomeWithValue).toHaveBeenCalledWith(OUTCOME_NAME, value);
        });

        test.each([NaN, Infinity, 'abc', '', ' ', null, undefined])(
          'should not add outcome with value %s',
          (value) => {
            OneSignal.Session.addOutcomeWithValue(OUTCOME_NAME, value as unknown as number);
            expect(mockRNOneSignal.addOutcomeWithValue).not.toHaveBeenCalled();
            expect(errorSpy).toHaveBeenCalledWith(
              '[OneSignal] addOutcomeWithValue: value must be a finite number',
            );
          },
        );

        test('should not add outcome with an empty name', () => {
          OneSignal.Session.addOutcomeWithValue('', 1);
          expect(mockRNOneSignal.addOutcomeWithValue).not.toHaveBeenCalled();
          expect(errorSpy).toHaveBeenCalledWith(
            '[OneSignal] addOutcomeWithValue: name is required',
          );
        });
      });
    });
  });
});

// Last: re-evaluating the module replaces the shared event manager.
describe('module re-evaluation', () => {
  test('should detach the native JWT listener when the old manager had handlers', async () => {
    isNativeLoadedSpy.mockReturnValue(true);
    OneSignal.User.addEventListener('userJwtInvalidated', vi.fn());
    vi.resetModules();
    vi.doMock('./events/EventManager', () => ({ default: EventManager }));

    await import('./index');
    const { mockRNOneSignal: reloaded } = await import('../__mocks__/react-native');

    expect(reloaded.removeUserJwtInvalidatedListener).toHaveBeenCalledOnce();
    vi.doUnmock('./events/EventManager');
  });
});
