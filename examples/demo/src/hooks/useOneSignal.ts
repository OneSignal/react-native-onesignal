import { ONESIGNAL_APP_ID } from '@env';
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  LogLevel,
  OneSignal,
  type InAppMessageClickEvent,
  type InAppMessageDidDismissEvent,
  type InAppMessageDidDisplayEvent,
  type InAppMessageWillDismissEvent,
  type InAppMessageWillDisplayEvent,
  type NotificationClickEvent,
  type NotificationWillDisplayEvent,
  type PushSubscriptionChangedState,
  type UserChangedState,
  type UserJwtInvalidatedEvent,
} from 'react-native-onesignal';

import { DEFAULT_APP_ID } from '../config';
import { NotificationType } from '../models/NotificationType';
import { log } from '../services/LogService';
import OneSignalApiService from '../services/OneSignalApiService';
import PreferencesService from '../services/PreferencesService';
import { jwtToCacheOnLogin, selectLookup } from './userIdentity';

function resolveAppId(): string {
  return ONESIGNAL_APP_ID?.trim() || DEFAULT_APP_ID;
}

const apiService = OneSignalApiService.getInstance();
const preferences = PreferencesService.getInstance();

async function postNotification(type: NotificationType): Promise<boolean> {
  const subscriptionId = await OneSignal.User.pushSubscription.getIdAsync();
  if (!subscriptionId) return false;
  return apiService.sendNotification(type, subscriptionId);
}

async function postCustomNotification(title: string, body: string): Promise<boolean> {
  const subscriptionId = await OneSignal.User.pushSubscription.getIdAsync();
  if (!subscriptionId) return false;
  return apiService.sendCustomNotification(title, body, subscriptionId);
}

function mergePairs<V>(prev: [string, V][], next: Record<string, V>): [string, V][] {
  const merged = new Map(prev);
  for (const [k, v] of Object.entries(next)) merged.set(k, v);
  return Array.from(merged.entries());
}

function mergeUnique<T>(prev: T[], next: T[]): T[] {
  return Array.from(new Set([...prev, ...next]));
}

export type UseOneSignalReturn = {
  appId: string;
  consentRequired: boolean;
  privacyConsentGiven: boolean;
  externalUserId: string | undefined;
  oneSignalId: string | undefined;
  pushSubscriptionId: string | undefined;
  pushSubscriptionToken: string | undefined;
  isPushEnabled: boolean;
  hasNotificationPermission: boolean;
  inAppMessagesPaused: boolean;
  locationShared: boolean;
  language: string;
  aliasesList: [string, string][];
  emailsList: string[];
  smsNumbersList: string[];
  tagsList: [string, string][];
  triggersList: [string, string][];
  isLoading: boolean;
  isReady: boolean;
  loginUser: (externalUserId: string, jwt?: string) => Promise<void>;
  logoutUser: () => Promise<void>;
  updateUserJwt: (externalUserId: string, token: string) => Promise<void>;
  setLanguage: (language: string) => Promise<void>;
  setConsentRequired: (required: boolean) => Promise<void>;
  setConsentGiven: (granted: boolean) => Promise<void>;
  promptPush: () => Promise<boolean>;
  setPushEnabled: (enabled: boolean) => void;
  sendNotification: (type: NotificationType) => Promise<void>;
  sendCustomNotification: (title: string, body: string) => Promise<void>;
  clearAllNotifications: () => void;
  setIamPaused: (paused: boolean) => Promise<void>;
  sendIamTrigger: (iamType: string) => void;
  addAlias: (label: string, id: string) => void;
  addAliases: (pairs: Record<string, string>) => void;
  addEmail: (email: string) => void;
  removeEmail: (email: string) => void;
  addSms: (sms: string) => void;
  removeSms: (sms: string) => void;
  addTag: (key: string, value: string) => void;
  addTags: (pairs: Record<string, string>) => void;
  removeSelectedTags: (keys: string[]) => void;
  sendOutcome: (name: string) => void;
  sendUniqueOutcome: (name: string) => void;
  sendOutcomeWithValue: (name: string, value: number) => void;
  addTrigger: (key: string, value: string) => void;
  addTriggers: (pairs: Record<string, string>) => void;
  removeSelectedTriggers: (keys: string[]) => void;
  clearTriggers: () => void;
  trackEvent: (name: string, properties?: Record<string, unknown>) => void;
  setLocationShared: (shared: boolean) => Promise<void>;
  checkLocationShared: () => Promise<boolean>;
  requestLocationPermission: () => void;
  startDefaultLiveActivity: (activityId: string, attributes: object, content: object) => void;
  updateLiveActivity: (activityId: string, eventUpdates: Record<string, unknown>) => Promise<void>;
  endLiveActivity: (activityId: string) => Promise<void>;
};

function useOneSignalState(): UseOneSignalReturn {
  const [appId, setAppId] = useState(resolveAppId);
  const [consentRequired, setConsentRequiredState] = useState(false);
  const [privacyConsentGiven, setPrivacyConsentGivenState] = useState(false);
  const [externalUserId, setExternalUserId] = useState<string | undefined>(undefined);
  const [oneSignalId, setOneSignalId] = useState<string | undefined>(undefined);
  const [pushSubscriptionId, setPushSubscriptionId] = useState<string | undefined>(undefined);
  const [pushSubscriptionToken, setPushSubscriptionToken] = useState<string | undefined>(undefined);
  const [isPushEnabled, setIsPushEnabled] = useState(false);
  const [hasNotificationPermission, setHasNotificationPermission] = useState(false);
  const [inAppMessagesPaused, setInAppMessagesPaused] = useState(false);
  const [locationShared, setLocationSharedState] = useState(false);
  const [language, setLanguageState] = useState('');
  const [aliasesList, setAliasesList] = useState<[string, string][]>([]);
  const [emailsList, setEmailsList] = useState<string[]>([]);
  const [smsNumbersList, setSmsNumbersList] = useState<string[]>([]);
  const [tagsList, setTagsList] = useState<[string, string][]>([]);
  const [triggersList, setTriggersList] = useState<[string, string][]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const requestSequenceRef = useRef(0);

  // Refreshes replace the lists; other fetches merge so local edits the server hasn't
  // reflected yet stay visible.
  const fetchUserDataFromApi = useCallback(async (replace = false) => {
    const requestId = requestSequenceRef.current + 1;
    requestSequenceRef.current = requestId;
    setIsLoading(true);

    try {
      const [cachedExternalId, cachedJwt, onesignalId] = await Promise.all([
        preferences.getExternalUserId(),
        preferences.getJwt(),
        OneSignal.User.getOnesignalId(),
      ]);
      const lookup = selectLookup(cachedExternalId, cachedJwt, onesignalId);
      if (!lookup || requestSequenceRef.current !== requestId) return;

      const userData = await apiService.fetchUser(lookup);
      if (!userData || requestSequenceRef.current !== requestId) return;

      const [externalId, storedExternalId] = await Promise.all([
        OneSignal.User.getExternalId(),
        preferences.getExternalUserId(),
      ]);

      if (requestSequenceRef.current !== requestId) return;
      // Logout or a user switch while this was in flight; AsyncStorage writes land after the
      // sequence bump, so a fetch can start in between and read the previous user.
      if (storedExternalId !== cachedExternalId) return;

      if (replace) {
        setAliasesList(Object.entries(userData.aliases));
        setTagsList(Object.entries(userData.tags));
        setEmailsList(userData.emails);
        setSmsNumbersList(userData.smsNumbers);
      } else {
        setAliasesList((prev) => mergePairs(prev, userData.aliases));
        setTagsList((prev) => mergePairs(prev, userData.tags));
        setEmailsList((prev) => mergeUnique(prev, userData.emails));
        setSmsNumbersList((prev) => mergeUnique(prev, userData.smsNumbers));
      }
      setExternalUserId(externalId ?? userData.externalId);
    } catch (err) {
      console.error(`Fetch user error: ${String(err)}`);
    } finally {
      if (requestSequenceRef.current === requestId) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let pushChanged = false;
    let permissionChanged = false;
    let userChanged = false;

    const handleIamWillDisplay = (e: InAppMessageWillDisplayEvent) => {
      log.show(`IAM willDisplay: ${e.message.messageId}`);
    };

    const handleIamDidDisplay = (e: InAppMessageDidDisplayEvent) => {
      log.show(`IAM didDisplay: ${e.message.messageId}`);
    };

    const handleIamWillDismiss = (e: InAppMessageWillDismissEvent) => {
      log.show(`IAM willDismiss: ${e.message.messageId}`);
    };

    const handleIamDidDismiss = (e: InAppMessageDidDismissEvent) => {
      log.show(`IAM didDismiss: ${e.message.messageId}`);
    };

    const handleIamClick = (e: InAppMessageClickEvent) => {
      log.show(`IAM click: ${e.message.messageId}`);
    };

    const handleNotificationClick = (e: NotificationClickEvent) => {
      log.show(`Notif click: ${e.notification.notificationId} ${e.notification.title ?? ''}`);

      // uncomment to see the full event object
      // console.log('[OneSignal] click event: ', e);
    };

    const handleForegroundWillDisplay = (e: NotificationWillDisplayEvent) => {
      const notification = e.getNotification();
      log.show(`Notif willDisplay: ${notification.notificationId} ${notification.title ?? ''}`);

      // uncomment to see the full event object
      // console.log('[OneSignal] will display event: ', e.getNotification());

      // uncomment to test preventing the default display behavior
      // e.preventDefault();

      // can call this after preventDefault (within ~25 seconds) to force display of notification
      // e.getNotification().display();

      // example with a delay (assumes preventDefault was called)
      // console.log('[OneSignal] forcing display of notification in x seconds');
      // let seconds = 24;
      // const interval = setInterval(() => {
      //   seconds--;
      //   console.log(`[OneSignal] displaying notification in ${seconds} seconds`);
      //   if (seconds <= 0) {
      //     console.log('[OneSignal] displaying notification');
      //     e.getNotification().display();
      //     clearInterval(interval);
      //   }
      // }, 1000);
    };

    const pushSubHandler = (event: PushSubscriptionChangedState) => {
      pushChanged = true;
      const { previous, current } = event;
      const fmtToken = (t: string | undefined) => (t ? `${t.slice(0, 8)}…` : 'null');
      log.show(
        `Push subscription changed: id=${previous.id ?? 'null'} → ${current.id ?? 'null'}, optedIn=${previous.optedIn} → ${current.optedIn}, token=${fmtToken(previous.token)} → ${fmtToken(current.token)}`,
      );
      setPushSubscriptionId(current.id ?? undefined);
      setPushSubscriptionToken(current.token ?? undefined);
      setIsPushEnabled(current.optedIn);
    };

    const permissionHandler = (granted: boolean) => {
      permissionChanged = true;
      log.show(`Permission changed: ${granted}`);
      setHasNotificationPermission(granted);
    };

    const userChangeHandler = (event: UserChangedState) => {
      userChanged = true;
      requestSequenceRef.current++;
      const nextOnesignalId = event.current.onesignalId ?? null;
      log.show(
        `User changed: onesignalId=${nextOnesignalId ?? 'null'}, externalId=${event.current.externalId ?? 'null'}`,
      );

      setOneSignalId(nextOnesignalId ?? undefined);
      setExternalUserId(event.current.externalId ?? undefined);

      if (nextOnesignalId === null) {
        setIsLoading(false);
        return;
      }

      fetchUserDataFromApi();
    };

    // The tester recovers with Update User JWT. Native has already dropped the token, so drop the
    // cached copy too; otherwise the signed fetch keeps sending a rejected bearer.
    const jwtInvalidatedHandler = async (event: UserJwtInvalidatedEvent) => {
      log.show(`JWT invalidated: ${event.externalId}`);
      try {
        if (event.externalId === (await preferences.getExternalUserId())) {
          await preferences.setJwt(null);
        }
      } catch (err) {
        log.error(`Failed to clear cached JWT: ${String(err)}`);
      }
    };

    const load = async () => {
      const nextAppId = resolveAppId();
      const [
        nextConsentRequired,
        nextPrivacyConsentGiven,
        nextIamPaused,
        nextLocationShared,
        nextLanguage,
      ] = await Promise.all([
        preferences.getConsentRequired(),
        preferences.getPrivacyConsent(),
        preferences.getIamPaused(),
        preferences.getLocationShared(),
        preferences.getLanguage(),
      ]);
      const storedExternalUserId = (await preferences.getExternalUserId()) ?? undefined;
      if (cancelled) return;

      apiService.setAppId(nextAppId);

      OneSignal.Debug.setLogLevel(LogLevel.Verbose);
      OneSignal.setConsentRequired(nextConsentRequired);
      OneSignal.setConsentGiven(nextPrivacyConsentGiven);
      OneSignal.initialize(nextAppId);

      OneSignal.LiveActivities.setupDefault({
        enablePushToStart: true,
        enablePushToUpdate: true,
      });

      OneSignal.InAppMessages.setPaused(nextIamPaused);
      OneSignal.Location.setShared(nextLocationShared);

      // Native persists its own token. Passing the cached copy would put back a token that was
      // just invalidated and clear the invalidation held for the listener below.
      if (storedExternalUserId) {
        OneSignal.login(storedExternalUserId);
      }

      OneSignal.InAppMessages.addEventListener('willDisplay', handleIamWillDisplay);
      OneSignal.InAppMessages.addEventListener('didDisplay', handleIamDidDisplay);
      OneSignal.InAppMessages.addEventListener('willDismiss', handleIamWillDismiss);
      OneSignal.InAppMessages.addEventListener('didDismiss', handleIamDidDismiss);
      OneSignal.InAppMessages.addEventListener('click', handleIamClick);
      OneSignal.Notifications.addEventListener('click', handleNotificationClick);
      OneSignal.Notifications.addEventListener('permissionChange', permissionHandler);
      OneSignal.Notifications.addEventListener(
        'foregroundWillDisplay',
        handleForegroundWillDisplay,
      );

      OneSignal.User.pushSubscription.addEventListener('change', pushSubHandler);
      OneSignal.User.addEventListener('change', userChangeHandler);
      OneSignal.User.addEventListener('userJwtInvalidated', jwtInvalidatedHandler);

      log.info(`Initialized with app ID: ${nextAppId}`);

      const [externalId, initialOnesignalId, pushId, pushToken, pushOptedIn, hasPerm] =
        await Promise.all([
          OneSignal.User.getExternalId(),
          OneSignal.User.getOnesignalId(),
          OneSignal.User.pushSubscription.getIdAsync(),
          OneSignal.User.pushSubscription.getTokenAsync(),
          OneSignal.User.pushSubscription.getOptedInAsync(),
          OneSignal.Notifications.getPermissionAsync(),
        ]);
      if (cancelled) return;

      setAppId(nextAppId);
      setConsentRequiredState(nextConsentRequired);
      setPrivacyConsentGivenState(nextPrivacyConsentGiven);
      setInAppMessagesPaused(nextIamPaused);
      setLocationSharedState(nextLocationShared);
      setLanguageState(nextLanguage);
      if (!pushChanged) {
        setPushSubscriptionId(pushId ?? undefined);
        setPushSubscriptionToken(pushToken ?? undefined);
        setIsPushEnabled(pushOptedIn);
      }
      if (!permissionChanged) setHasNotificationPermission(hasPerm);
      setIsReady(true);

      if (!userChanged) {
        setExternalUserId(externalId ?? storedExternalUserId);
        setOneSignalId(initialOnesignalId ?? undefined);
        if (initialOnesignalId) await fetchUserDataFromApi();
      }
    };

    void load().catch((err) => {
      if (cancelled) return;
      console.error(`Initial load error: ${String(err)}`);
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
      requestSequenceRef.current++;
      OneSignal.InAppMessages.removeEventListener('willDisplay', handleIamWillDisplay);
      OneSignal.InAppMessages.removeEventListener('didDisplay', handleIamDidDisplay);
      OneSignal.InAppMessages.removeEventListener('willDismiss', handleIamWillDismiss);
      OneSignal.InAppMessages.removeEventListener('didDismiss', handleIamDidDismiss);
      OneSignal.InAppMessages.removeEventListener('click', handleIamClick);
      OneSignal.Notifications.removeEventListener('click', handleNotificationClick);
      OneSignal.Notifications.removeEventListener('permissionChange', permissionHandler);
      OneSignal.Notifications.removeEventListener(
        'foregroundWillDisplay',
        handleForegroundWillDisplay,
      );
      OneSignal.User.pushSubscription.removeEventListener('change', pushSubHandler);
      OneSignal.User.removeEventListener('change', userChangeHandler);
      OneSignal.User.removeEventListener('userJwtInvalidated', jwtInvalidatedHandler);
    };
  }, [fetchUserDataFromApi]);

  // Clears only the cached choice. setLanguage('') would send the device
  // language and overwrite the user's backend value.
  const resetLanguagePicker = async () => {
    setLanguageState('');
    await preferences.setLanguage('');
  };

  const loginUser = async (nextExternalUserId: string, jwt?: string) => {
    const cachedExternalId = await preferences.getExternalUserId();
    const jwtToCache = jwtToCacheOnLogin(nextExternalUserId, cachedExternalId, jwt);
    if (nextExternalUserId === cachedExternalId) {
      // Same user: native emits no user change and keeps its token when none is passed.
      try {
        if (jwtToCache !== undefined) await preferences.setJwt(jwtToCache);
        OneSignal.login(nextExternalUserId, jwt);
        await resetLanguagePicker();
        log.info(`Logged in as: ${nextExternalUserId}`);
      } catch (err) {
        log.error(`Login error: ${String(err)}`);
        return;
      }
      // Same as updateUserJwt: no OneSignal ID means Create User is still held.
      if (await OneSignal.User.getOnesignalId()) await fetchUserDataFromApi(true);
      else setIsLoading(false);
      return;
    }

    requestSequenceRef.current++;
    setAliasesList([]);
    setEmailsList([]);
    setSmsNumbersList([]);
    setTagsList([]);
    setTriggersList([]);
    setIsLoading(true);

    try {
      // fetchUserDataFromApi reads these back, and the user change can arrive right after login.
      await preferences.setExternalUserId(nextExternalUserId);
      await preferences.setJwt(jwtToCache ?? null);
      OneSignal.login(nextExternalUserId, jwt);
      setExternalUserId(nextExternalUserId);
      await resetLanguagePicker();
      log.info(`Logged in as: ${nextExternalUserId}`);
      // The user 'change' listener runs fetchUserDataFromApi once the new
      // onesignalId is assigned; that call clears isLoading in its finally.
    } catch (err) {
      log.error(`Login error: ${String(err)}`);
      setIsLoading(false);
    }
  };

  // An empty code tells the native SDK to fall back to the device language.
  const setLanguage = async (nextLanguage: string) => {
    OneSignal.User.setLanguage(nextLanguage);
    setLanguageState(nextLanguage);
    await preferences.setLanguage(nextLanguage);
    log.info(`Language set to: ${nextLanguage || 'device default'}`);
  };

  const logoutUser = async () => {
    requestSequenceRef.current++;
    setIsLoading(false);
    OneSignal.logout();
    setExternalUserId(undefined);
    setAliasesList([]);
    setEmailsList([]);
    setSmsNumbersList([]);
    setTagsList([]);
    setTriggersList([]);
    log.info('Logged out');
    try {
      await preferences.setExternalUserId(null);
      await preferences.setJwt(null);
      await resetLanguagePicker();
    } catch (err) {
      log.error(`Logout error: ${String(err)}`);
    }
  };

  const updateUserJwt = async (targetExternalUserId: string, token: string) => {
    OneSignal.updateUserJwt(targetExternalUserId, token);
    log.info(`Updated JWT for: ${targetExternalUserId}`);
    if (targetExternalUserId !== (await preferences.getExternalUserId())) return;
    await preferences.setJwt(token);
    // A user whose Create User is still held has no OneSignal ID; the user change listener
    // fetches once native sends it. Until then, stop the login spinner so a rejected token
    // doesn't leave it up.
    if (await OneSignal.User.getOnesignalId()) await fetchUserDataFromApi(true);
    else setIsLoading(false);
  };

  const setConsentRequired = async (required: boolean) => {
    setConsentRequiredState(required);
    OneSignal.setConsentRequired(required);
    await preferences.setConsentRequired(required);
  };

  const setConsentGiven = async (granted: boolean) => {
    setPrivacyConsentGivenState(granted);
    OneSignal.setConsentGiven(granted);
    await preferences.setPrivacyConsent(granted);
  };

  // Memoized so HomeScreen's push-prompt useEffect dependency doesn't
  // re-fire on unrelated state changes in this provider.
  const promptPush = useCallback(() => OneSignal.Notifications.requestPermission(true), []);

  const setPushEnabled = (enabled: boolean) => {
    if (enabled) {
      OneSignal.User.pushSubscription.optIn();
    } else {
      OneSignal.User.pushSubscription.optOut();
    }
    setIsPushEnabled(enabled);
    log.info(enabled ? 'Push enabled' : 'Push disabled');
  };

  const sendNotification = async (type: NotificationType) => {
    const success = await postNotification(type);
    log.info(success ? `Notification sent: ${type}` : 'Failed to send notification');
  };

  const sendCustomNotification = async (title: string, body: string) => {
    const success = await postCustomNotification(title, body);
    log.info(success ? `Notification sent: ${title}` : 'Failed to send notification');
  };

  const clearAllNotifications = () => {
    OneSignal.Notifications.clearAll();
    log.info('All notifications cleared');
  };

  const setIamPaused = async (paused: boolean) => {
    setInAppMessagesPaused(paused);
    OneSignal.InAppMessages.setPaused(paused);
    await preferences.setIamPaused(paused);
    log.info(paused ? 'In-app messages paused' : 'In-app messages resumed');
  };

  const sendIamTrigger = (iamType: string) => {
    OneSignal.InAppMessages.addTrigger('iam_type', iamType);
    setTriggersList((prev) => mergePairs(prev, { iam_type: iamType }));
    log.info(`Sent In-App Message: ${iamType}`);
  };

  const addAlias = (label: string, id: string) => {
    OneSignal.User.addAlias(label, id);
    setAliasesList((prev) => mergePairs(prev, { [label]: id }));
    log.info(`Alias added: ${label}`);
  };

  const addAliases = (pairs: Record<string, string>) => {
    OneSignal.User.addAliases(pairs);
    setAliasesList((prev) => mergePairs(prev, pairs));
    log.info(`${Object.keys(pairs).length} alias(es) added`);
  };

  const addEmail = (email: string) => {
    OneSignal.User.addEmail(email);
    setEmailsList((prev) => mergeUnique(prev, [email]));
    log.info(`Email added: ${email}`);
  };

  const removeEmail = (email: string) => {
    OneSignal.User.removeEmail(email);
    setEmailsList((prev) => prev.filter((value) => value !== email));
    log.info(`Email removed: ${email}`);
  };

  const addSms = (sms: string) => {
    OneSignal.User.addSms(sms);
    setSmsNumbersList((prev) => mergeUnique(prev, [sms]));
    log.info(`SMS added: ${sms}`);
  };

  const removeSms = (sms: string) => {
    OneSignal.User.removeSms(sms);
    setSmsNumbersList((prev) => prev.filter((value) => value !== sms));
    log.info(`SMS removed: ${sms}`);
  };

  const addTag = (key: string, value: string) => {
    OneSignal.User.addTag(key, value);
    setTagsList((prev) => mergePairs(prev, { [key]: value }));
    log.info(`Tag added: ${key}`);
  };

  const addTags = (pairs: Record<string, string>) => {
    OneSignal.User.addTags(pairs);
    setTagsList((prev) => mergePairs(prev, pairs));
    log.info(`${Object.keys(pairs).length} tag(s) added`);
  };

  const removeSelectedTags = (keys: string[]) => {
    OneSignal.User.removeTags(keys);
    const keySet = new Set(keys);
    setTagsList((prev) => prev.filter(([k]) => !keySet.has(k)));
    log.info(`${keys.length} tag(s) removed`);
  };

  const sendOutcome = (name: string) => {
    OneSignal.Session.addOutcome(name);
    log.info(`Outcome sent: ${name}`);
  };

  const sendUniqueOutcome = (name: string) => {
    OneSignal.Session.addUniqueOutcome(name);
    log.info(`Unique outcome sent: ${name}`);
  };

  const sendOutcomeWithValue = (name: string, value: number) => {
    OneSignal.Session.addOutcomeWithValue(name, value);
    log.info(`Outcome sent: ${name} = ${value}`);
  };

  const addTrigger = (key: string, value: string) => {
    OneSignal.InAppMessages.addTrigger(key, value);
    setTriggersList((prev) => mergePairs(prev, { [key]: value }));
    log.info(`Trigger added: ${key}`);
  };

  const addTriggers = (pairs: Record<string, string>) => {
    OneSignal.InAppMessages.addTriggers(pairs);
    setTriggersList((prev) => mergePairs(prev, pairs));
    log.info(`${Object.keys(pairs).length} trigger(s) added`);
  };

  const removeSelectedTriggers = (keys: string[]) => {
    OneSignal.InAppMessages.removeTriggers(keys);
    const keySet = new Set(keys);
    setTriggersList((prev) => prev.filter(([k]) => !keySet.has(k)));
    log.info(`${keys.length} trigger(s) removed`);
  };

  const clearTriggers = () => {
    OneSignal.InAppMessages.clearTriggers();
    setTriggersList([]);
    log.info('All triggers cleared');
  };

  const trackEvent = (name: string, properties?: Record<string, unknown>) => {
    OneSignal.User.trackEvent(name, properties);
    log.info(`Event tracked: ${name}`);
  };

  const setLocationShared = async (shared: boolean) => {
    setLocationSharedState(shared);
    OneSignal.Location.setShared(shared);
    await preferences.setLocationShared(shared);
    log.info(shared ? 'Location sharing enabled' : 'Location sharing disabled');
  };

  const checkLocationShared = async () => {
    const shared = await OneSignal.Location.isShared();
    log.info(`Location shared: ${shared}`);
    return shared;
  };

  const requestLocationPermission = () => {
    OneSignal.Location.requestPermission();
  };

  const startDefaultLiveActivity = (activityId: string, attributes: object, content: object) => {
    OneSignal.LiveActivities.startDefault(activityId, attributes, content);
    log.info(`Started Live Activity: ${activityId}`);
  };

  const updateLiveActivity = async (activityId: string, eventUpdates: Record<string, unknown>) => {
    const success = await apiService.updateLiveActivity(activityId, 'update', eventUpdates);
    log.info(success ? `Updated Live Activity: ${activityId}` : 'Failed to update Live Activity');
  };

  const endLiveActivity = async (activityId: string) => {
    const success = await apiService.updateLiveActivity(activityId, 'end', {
      message: 'Ended Live Activity',
    });
    log.info(success ? `Ended Live Activity: ${activityId}` : 'Failed to end Live Activity');
  };

  return {
    appId,
    consentRequired,
    privacyConsentGiven,
    externalUserId,
    oneSignalId,
    pushSubscriptionId,
    pushSubscriptionToken,
    isPushEnabled,
    hasNotificationPermission,
    inAppMessagesPaused,
    locationShared,
    language,
    aliasesList,
    emailsList,
    smsNumbersList,
    tagsList,
    triggersList,
    isLoading,
    isReady,
    loginUser,
    logoutUser,
    updateUserJwt,
    setLanguage,
    setConsentRequired,
    setConsentGiven,
    promptPush,
    setPushEnabled,
    sendNotification,
    sendCustomNotification,
    clearAllNotifications,
    setIamPaused,
    sendIamTrigger,
    addAlias,
    addAliases,
    addEmail,
    removeEmail,
    addSms,
    removeSms,
    addTag,
    addTags,
    removeSelectedTags,
    sendOutcome,
    sendUniqueOutcome,
    sendOutcomeWithValue,
    addTrigger,
    addTriggers,
    removeSelectedTriggers,
    clearTriggers,
    trackEvent,
    setLocationShared,
    checkLocationShared,
    requestLocationPermission,
    startDefaultLiveActivity,
    updateLiveActivity,
    endLiveActivity,
  };
}

const OneSignalContext = createContext<UseOneSignalReturn | null>(null);

interface ProviderProps {
  children: ReactNode;
}

export function OneSignalProvider({ children }: ProviderProps) {
  const value = useOneSignalState();
  return createElement(OneSignalContext.Provider, { value }, children);
}

export function useOneSignal(): UseOneSignalReturn {
  const ctx = useContext(OneSignalContext);
  if (!ctx) {
    throw new Error('useOneSignal must be used within <OneSignalProvider>');
  }
  return ctx;
}
