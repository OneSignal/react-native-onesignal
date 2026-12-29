import React, { useEffect, useState } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppHeader from './src/components/AppHeader';
import OneSignalLogo from './src/components/OneSignalLogo';
import { ToastProvider } from './src/components/ToastProvider';
import { OneSignalProvider } from './src/hooks/useOneSignal';
import HomeScreen from './src/screens/HomeScreen';
import SecondaryScreen from './src/screens/SecondaryScreen';
import TooltipHelper from './src/services/TooltipHelper';
import { AppColors, AppTextStyles } from './src/theme';

function App() {
  // The provider lives only on the home screen, so opening the secondary screen unmounts useOneSignal.
  const [showSecondary, setShowSecondary] = useState(false);

  useEffect(() => {
    void TooltipHelper.getInstance().init();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <ToastProvider>
        {showSecondary ? (
          <SecondaryScreen onBack={() => setShowSecondary(false)} />
        ) : (
          <OneSignalProvider>
            <AppHeader
              title={
                <View style={headerStyles.container}>
                  <OneSignalLogo height={22} width={99} style={headerStyles.logo} />
                  <Text style={headerStyles.subtitle}>React Native</Text>
                </View>
              }
            />
            <HomeScreen onNextScreen={() => setShowSecondary(true)} />
          </OneSignalProvider>
        )}
      </ToastProvider>
    </SafeAreaProvider>
  );
}

const headerStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    marginRight: 8,
  },
  subtitle: {
    ...AppTextStyles.bodyLarge,
    color: AppColors.white,
  },
});

export default App;
