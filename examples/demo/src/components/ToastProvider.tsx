import type { FC, ReactNode } from 'react';
import { createContext, useCallback, useContext } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Toast, { type ToastConfig } from 'react-native-toast-message';

import { AppColors, font } from '../theme';

const TOAST_DURATION_MS = 3000;

type ShowSnackbar = (message: string) => void;

const toastConfig: ToastConfig = {
  info: ({ text1 }) => (
    <View style={styles.snackbar}>
      <Text style={styles.text}>{text1}</Text>
    </View>
  ),
};

const ToastContext = createContext<ShowSnackbar | null>(null);

interface ToastProviderProps {
  children: ReactNode;
}

export const ToastProvider: FC<ToastProviderProps> = ({ children }) => {
  const showSnackbar = useCallback<ShowSnackbar>((message) => {
    // Hide first so a new message replaces any in-flight toast and restarts
    // the visibility timer instead of queuing behind it.
    Toast.hide();
    Toast.show({ type: 'info', text1: message, visibilityTime: TOAST_DURATION_MS });
  }, []);

  return (
    <ToastContext.Provider value={showSnackbar}>
      {children}
      <Toast config={toastConfig} position="bottom" bottomOffset={20} />
    </ToastContext.Provider>
  );
};

export function useSnackbar(): ShowSnackbar {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useSnackbar must be used within ToastProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  snackbar: {
    width: '92%',
    backgroundColor: AppColors.osInk,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  text: {
    ...font(),
    color: AppColors.white,
    fontSize: 14,
  },
});
