import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppColors, AppTextStyles } from '../theme';

export default function SecondaryScreen() {
  return (
    <View style={styles.container}>
      <Text style={AppTextStyles.headline}>Secondary Screen</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AppColors.osLightBackground,
  },
});
