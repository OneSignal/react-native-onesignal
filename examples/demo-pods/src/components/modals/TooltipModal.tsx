import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TooltipData } from '../../services/TooltipHelper';
import { AppColors, AppTextStyles } from '../../theme';
import Dialog from './Dialog';

interface Props {
  visible: boolean;
  tooltip: TooltipData | null;
  onClose: () => void;
}

export default function TooltipModal({ visible, tooltip, onClose }: Props) {
  if (!tooltip) {
    return null;
  }
  return (
    <Dialog
      visible={visible}
      title={tooltip.title}
      titleTestID="tooltip_title"
      onClose={onClose}
      scrollable
      actions={[{ label: 'OK', onPress: onClose, testID: 'tooltip_ok_button' }]}
    >
      <Text style={styles.description} testID="tooltip_description">
        {tooltip.description}
      </Text>
      {tooltip.options?.map((opt) => (
        <View key={opt.name} style={styles.optionRow}>
          <Text style={AppTextStyles.rowLabel}>{opt.name}</Text>
          <Text style={styles.optionDescription}>{opt.description}</Text>
        </View>
      ))}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  description: {
    ...AppTextStyles.bodyMedium,
    color: AppColors.osGrey600,
    lineHeight: 20,
    marginBottom: 12,
  },
  optionRow: { marginBottom: 10, gap: 2 },
  optionDescription: { ...AppTextStyles.bodySmall, fontSize: 13 },
});
