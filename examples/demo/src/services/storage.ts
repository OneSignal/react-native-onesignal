import { Platform, Settings } from 'react-native';

import NativeDemoStorage from '../specs/NativeDemoStorage.android';

/** Persistent strings: `NSUserDefaults` through React Native's `Settings` on iOS, `SharedPreferences` on Android. */
export function getString(key: string): string | null {
  if (Platform.OS === 'ios') {
    return Settings.get(key) ?? null;
  }
  return androidStorage().getString(key);
}

export function setString(key: string, value: string): void {
  if (Platform.OS === 'ios') {
    Settings.set({ [key]: value });
  } else {
    androidStorage().setString(key, value);
  }
}

function androidStorage() {
  if (!NativeDemoStorage) {
    throw new Error('DemoStorage native module is missing. Rebuild the Android app.');
  }
  return NativeDemoStorage;
}
