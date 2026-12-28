import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from '@react-native-vector-icons/material-icons/static';

import { copyToClipboard } from '../services/Clipboard';
import { AppColors, AppTextStyles } from '../theme';
import { useSnackbar } from './ToastProvider';

export const EMPTY_VALUE = '—';

interface Props {
  label: string;
  value?: string | null;
  valueTestID?: string;
  copyable?: boolean;
}

const ROW_HEIGHT = 24;
const COPY_ICON_SIZE = 14;
const COPY_GAP = 8;
const MIN_TOUCH_TARGET = 48;

/** Read-only card row: label left, value right ("—" when unset), optional copy button. */
export default function CardKvRow({ label, value, valueTestID, copyable }: Props) {
  const showSnackbar = useSnackbar();
  const hasValue = !!value;

  const handleCopy = () => {
    if (!value) {
      return;
    }
    copyToClipboard(value);
    // Android 13+ shows its own clipboard confirmation, which a snackbar would cover.
    const osConfirms = Platform.OS === 'android' && Platform.Version >= 33;
    if (!osConfirms) {
      showSnackbar(`Copied ${label}`);
    }
  };

  return (
    <View style={styles.row}>
      <Text style={AppTextStyles.rowLabel}>{label}</Text>
      <Text
        style={[AppTextStyles.rowValue, styles.value, !hasValue && styles.empty]}
        numberOfLines={1}
        testID={valueTestID}
      >
        {value || EMPTY_VALUE}
      </Text>
      {copyable && hasValue && (
        <TouchableOpacity
          onPress={handleCopy}
          style={styles.copyButton}
          accessibilityRole="button"
          accessibilityLabel={`Copy ${label}`}
        >
          <Icon name="content-copy" size={COPY_ICON_SIZE} color={AppColors.osGrey600} />
        </TouchableOpacity>
      )}
    </View>
  );
}

// Negative margins shrink the 48 target's layout size to the 14 glyph, so the row stays
// 24 tall and the glyph lines up with the card's right padding.
const H_INSET = (MIN_TOUCH_TARGET - COPY_ICON_SIZE) / 2;
const V_INSET = (MIN_TOUCH_TARGET - ROW_HEIGHT) / 2;

const styles = StyleSheet.create({
  row: {
    minHeight: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
  },
  value: {
    flex: 1,
    textAlign: 'right',
    marginLeft: 12,
  },
  empty: {
    color: AppColors.osGrey500,
  },
  copyButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: COPY_GAP - H_INSET,
    marginRight: -H_INSET,
    marginVertical: -V_INSET,
  },
});
