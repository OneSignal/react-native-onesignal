import React, { useContext } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppColors, AppTextStyles } from '../theme';
import { ButtonGridContext } from './ButtonGrid';

interface Props {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
  icon?: React.ReactNode;
}

export default function ActionButton({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  testID,
  icon,
}: Props) {
  const inGrid = useContext(ButtonGridContext);
  const isDisabled = disabled || loading;
  const primary = variant === 'primary';
  const textColor = isDisabled ? AppColors.osGrey500 : primary ? AppColors.white : AppColors.osInk;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled }}
      // A black ripple keeps red buttons from flashing pink with the label color.
      android_ripple={{ color: AppColors.osPressedOverlay }}
      style={[
        styles.button,
        primary ? styles.primary : styles.secondary,
        primary && isDisabled && styles.primaryDisabled,
        inGrid && styles.gridCell,
      ]}
    >
      {({ pressed }) => (
        <>
          {pressed && Platform.OS === 'ios' && <View style={styles.pressedOverlay} />}
          {loading ? (
            <ActivityIndicator color={textColor} />
          ) : (
            <View style={styles.inner}>
              {icon && <View style={styles.icon}>{icon}</View>}
              <Text
                style={[AppTextStyles.button, styles.text, { color: textColor }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {label}
              </Text>
            </View>
          )}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    paddingHorizontal: 12,
    width: '100%',
    overflow: 'hidden',
  },
  primary: {
    backgroundColor: AppColors.osPrimary,
  },
  primaryDisabled: {
    backgroundColor: AppColors.osNeutralBackground,
  },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: AppColors.osControlBorder,
  },
  pressedOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: AppColors.osPressedOverlay,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flexShrink: 1,
    textAlign: 'center',
  },
  gridCell: {
    width: 'auto',
    flexGrow: 1,
    flexBasis: '40%',
  },
  icon: {
    marginRight: 8,
  },
});
