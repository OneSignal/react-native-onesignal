import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  CONSENT_REQUIRED: 'onesignal_consent_required',
  PRIVACY_CONSENT: 'onesignal_privacy_consent',
  EXTERNAL_USER_ID: 'onesignal_external_user_id',
  JWT: 'onesignal_jwt',
  LOCATION_SHARED: 'onesignal_location_shared',
  IAM_PAUSED: 'onesignal_iam_paused',
  LANGUAGE: 'onesignal_language',
} as const;

class PreferencesService {
  private static _instance: PreferencesService;

  static getInstance(): PreferencesService {
    if (!PreferencesService._instance) {
      PreferencesService._instance = new PreferencesService();
    }
    return PreferencesService._instance;
  }

  async getConsentRequired(): Promise<boolean> {
    const value = await AsyncStorage.getItem(KEYS.CONSENT_REQUIRED);
    return value === 'true';
  }

  async setConsentRequired(required: boolean): Promise<void> {
    await AsyncStorage.setItem(KEYS.CONSENT_REQUIRED, String(required));
  }

  async getPrivacyConsent(): Promise<boolean> {
    const value = await AsyncStorage.getItem(KEYS.PRIVACY_CONSENT);
    return value === 'true';
  }

  async setPrivacyConsent(granted: boolean): Promise<void> {
    await AsyncStorage.setItem(KEYS.PRIVACY_CONSENT, String(granted));
  }

  async getExternalUserId(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.EXTERNAL_USER_ID);
  }

  async setExternalUserId(userId: string | null): Promise<void> {
    if (userId === null) {
      await AsyncStorage.removeItem(KEYS.EXTERNAL_USER_ID);
    } else {
      await AsyncStorage.setItem(KEYS.EXTERNAL_USER_ID, userId);
    }
  }

  async getJwt(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.JWT);
  }

  async setJwt(jwt: string | null): Promise<void> {
    if (jwt) {
      await AsyncStorage.setItem(KEYS.JWT, jwt);
    } else {
      await AsyncStorage.removeItem(KEYS.JWT);
    }
  }

  async getLocationShared(): Promise<boolean> {
    const value = await AsyncStorage.getItem(KEYS.LOCATION_SHARED);
    return value === 'true';
  }

  async setLocationShared(shared: boolean): Promise<void> {
    await AsyncStorage.setItem(KEYS.LOCATION_SHARED, String(shared));
  }

  async getIamPaused(): Promise<boolean> {
    const value = await AsyncStorage.getItem(KEYS.IAM_PAUSED);
    return value === 'true';
  }

  async setIamPaused(paused: boolean): Promise<void> {
    await AsyncStorage.setItem(KEYS.IAM_PAUSED, String(paused));
  }

  async getLanguage(): Promise<string> {
    return (await AsyncStorage.getItem(KEYS.LANGUAGE)) ?? '';
  }

  async setLanguage(language: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.LANGUAGE, language);
  }
}

export default PreferencesService;
