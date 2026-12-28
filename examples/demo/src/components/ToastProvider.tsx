import type { FC, ReactNode } from 'react';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, useAnimatedValue } from 'react-native';

import { AppColors, font } from '../theme';

const TOAST_DURATION_MS = 3000;
const FADE_DURATION_MS = 200;

type ShowSnackbar = (message: string) => void;

const ToastContext = createContext<ShowSnackbar | null>(null);

interface ToastProviderProps {
  children: ReactNode;
}

export const ToastProvider: FC<ToastProviderProps> = ({ children }) => {
  // A new object per call restarts the timer even when the text repeats.
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const showSnackbar = useCallback<ShowSnackbar>((message) => setToast({ message }), []);
  const visibility = useAnimatedValue(0);

  useEffect(() => {
    if (!toast) return;

    const fadeTo = (toValue: number) =>
      Animated.timing(visibility, { toValue, duration: FADE_DURATION_MS, useNativeDriver: true });

    visibility.setValue(0);
    fadeTo(1).start();
    const timer = setTimeout(() => {
      fadeTo(0).start(({ finished }) => {
        if (finished) setToast(null);
      });
    }, TOAST_DURATION_MS);

    return () => {
      clearTimeout(timer);
      visibility.stopAnimation();
    };
  }, [toast, visibility]);

  const translateY = visibility.interpolate({ inputRange: [0, 1], outputRange: [20, 0] });

  return (
    <ToastContext.Provider value={showSnackbar}>
      {children}
      {toast && (
        <Animated.View
          style={[styles.snackbar, { opacity: visibility, transform: [{ translateY }] }]}
          pointerEvents="none"
          accessibilityLiveRegion="polite"
        >
          <Text style={styles.text}>{toast.message}</Text>
        </Animated.View>
      )}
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
    position: 'absolute',
    bottom: 20,
    left: '4%',
    right: '4%',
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
