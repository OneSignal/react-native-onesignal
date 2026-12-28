import { useNavigation } from '@react-navigation/native';
import type { NativeStackHeaderProps } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@react-native-vector-icons/material-icons/static';

import { AppColors, AppTextStyles } from '../theme';

export default function AppHeader({ options, back }: NativeStackHeaderProps) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const titleNode =
    typeof options.headerTitle === 'function' ? (
      options.headerTitle({ children: options.title ?? '', tintColor: AppColors.white })
    ) : (
      <Text style={styles.title}>{options.headerTitle ?? options.title ?? ''}</Text>
    );

  return (
    <View style={[styles.wrap, { paddingTop: insets.top }]}>
      <View style={styles.bar}>
        <View style={styles.side}>
          {back ? (
            <Pressable
              onPress={navigation.goBack}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel="Back"
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            >
              <Icon name="arrow-back" size={24} color={AppColors.white} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.center}>{titleNode}</View>
        <View style={styles.side} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: AppColors.osPrimary,
  },
  bar: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  side: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  pressed: {
    opacity: 0.6,
  },
  title: {
    ...AppTextStyles.bodyLarge,
    color: AppColors.white,
  },
});
