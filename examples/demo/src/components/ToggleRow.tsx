import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { AppColors, AppTextStyles } from '../theme';

interface Props {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  testID?: string;
}

export default function ToggleRow({
  label,
  description,
  value,
  onValueChange,
  disabled = false,
  testID,
}: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.textContainer}>
        <Text style={[AppTextStyles.rowLabel, disabled && styles.labelDisabled]}>{label}</Text>
        {description && (
          <Text style={[AppTextStyles.bodySmall, disabled && styles.descriptionDisabled]}>
            {description}
          </Text>
        )}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: AppColors.osSwitchTrack, true: AppColors.osPrimary }}
        ios_backgroundColor={AppColors.osSwitchTrack}
        thumbColor={AppColors.white}
        style={disabled && !value ? styles.switchDisabled : undefined}
        testID={testID}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    gap: 12,
  },
  textContainer: {
    flex: 1,
    gap: 2,
  },
  labelDisabled: { opacity: 0.45 },
  descriptionDisabled: { opacity: 0.55 },
  switchDisabled: { opacity: 0.5 },
});
