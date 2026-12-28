import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from '@react-native-vector-icons/material-icons/static';

import { AppColors, AppSpacing, AppTextStyles } from '../theme';

interface Props {
  title: string;
  children?: React.ReactNode;
  onInfoTap?: () => void;
  sectionKey?: string;
}

const INFO_ICON_SIZE = 18;
const MIN_TOUCH_TARGET = 48;

/** Section header plus its children, spaced by the shared gap. */
export default function SectionCard({ title, children, onInfoTap, sectionKey }: Props) {
  return (
    <View style={styles.wrapper} testID={sectionKey ? `${sectionKey}_section` : undefined}>
      <View style={styles.header}>
        <Text style={AppTextStyles.sectionHeader}>{title}</Text>
        {onInfoTap && (
          <TouchableOpacity
            onPress={onInfoTap}
            style={styles.infoButton}
            accessibilityRole="button"
            accessibilityLabel={`${title} info`}
            testID={sectionKey ? `${sectionKey}_info_icon` : undefined}
          >
            <Icon name="info-outline" size={INFO_ICON_SIZE} color={AppColors.osGrey600} />
          </TouchableOpacity>
        )}
      </View>
      {children}
    </View>
  );
}

// Negative margins keep the 48 target from making the 24 header taller, and line the glyph
// up with the card's right edge.
const INFO_INSET = (MIN_TOUCH_TARGET - INFO_ICON_SIZE) / 2;
const HEADER_HEIGHT = 24;

const styles = StyleSheet.create({
  wrapper: {
    gap: AppSpacing.gap,
  },
  header: {
    height: HEADER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -INFO_INSET,
    marginVertical: -(MIN_TOUCH_TARGET - HEADER_HEIGHT) / 2,
  },
});
