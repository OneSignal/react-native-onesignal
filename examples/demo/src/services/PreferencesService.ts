import { getString, setString } from './storage';

const KEYS = {
  CONSENT_REQUIRED: 'onesignal_consent_required',
  PRIVACY_CONSENT: 'onesignal_privacy_consent',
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
    const value = getString(KEYS.CONSENT_REQUIRED);
    return value === 'true';
  }

  async setConsentRequired(required: boolean): Promise<void> {
    setString(KEYS.CONSENT_REQUIRED, String(required));
  }

  async getPrivacyConsent(): Promise<boolean> {
    const value = getString(KEYS.PRIVACY_CONSENT);
    return value === 'true';
  }

  async setPrivacyConsent(granted: boolean): Promise<void> {
    setString(KEYS.PRIVACY_CONSENT, String(granted));
  }

  async getIamPaused(): Promise<boolean> {
    const value = getString(KEYS.IAM_PAUSED);
    return value === 'true';
  }

  async setIamPaused(paused: boolean): Promise<void> {
    setString(KEYS.IAM_PAUSED, String(paused));
  }

  async getLanguage(): Promise<string> {
    return getString(KEYS.LANGUAGE) ?? '';
  }

  async setLanguage(language: string): Promise<void> {
    setString(KEYS.LANGUAGE, language);
  }
}

export default PreferencesService;
