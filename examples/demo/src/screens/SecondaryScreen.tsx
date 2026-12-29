import React, { useEffect } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';

import AppHeader from '../components/AppHeader';
import { AppColors, AppTextStyles } from '../theme';

interface Props {
  onBack: () => void;
}

export default function SecondaryScreen({ onBack }: Props) {
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]);

  return (
    <>
      <AppHeader title="Secondary Screen" onBack={onBack} />
      <View style={styles.container}>
        <Text style={AppTextStyles.headline}>Secondary Screen</Text>
      </View>
    </>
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
