import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppHeader from './src/components/AppHeader';
import OneSignalIcon from './src/components/OneSignalIcon';
import { ToastProvider } from './src/components/ToastProvider';
import { OneSignalProvider } from './src/hooks/useOneSignal';
import HomeScreen from './src/screens/HomeScreen';
import SecondaryScreen from './src/screens/SecondaryScreen';
import TooltipHelper from './src/services/TooltipHelper';
import { AppTextStyles, font } from './src/theme';

const Stack = createNativeStackNavigator();

function App() {
  useEffect(() => {
    void TooltipHelper.getInstance().init();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <ToastProvider>
        <OneSignalProvider>
          <NavigationContainer>
            <Stack.Navigator
              screenOptions={{
                header: (props) => <AppHeader {...props} />,
              }}
            >
              <Stack.Screen
                name="Home"
                component={HomeScreen}
                options={{
                  headerTitle: () => (
                    <View style={headerStyles.container}>
                      <OneSignalIcon height={22} width={22} />
                      <Text
                        style={[AppTextStyles.headerTitle, font('semibold'), headerStyles.brand]}
                      >
                        OneSignal
                      </Text>
                      <Text style={[AppTextStyles.headerTitle, headerStyles.platform]}>
                        React Native
                      </Text>
                    </View>
                  ),
                }}
              />
              <Stack.Screen
                name="Secondary"
                component={SecondaryScreen}
                options={{ title: 'Secondary Screen' }}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </OneSignalProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}

const headerStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brand: {
    marginLeft: 5,
  },
  platform: {
    marginLeft: 8,
  },
});

export default App;
