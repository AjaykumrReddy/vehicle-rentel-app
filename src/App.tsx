import React from 'react';
import { View } from 'react-native';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { BRAND } from './theme/tokens';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import RootNavigator from './navigation/RootNavigator';
import { ThemeProvider } from './contexts/ThemeContext';
import { NotificationProvider } from './contexts/NotificationContext';
import InAppNotificationBanner from './components/CommonComponents/InAppNotificationBanner';
import { WebSocketProvider } from './contexts/WebSocketContext';
import { installCrashReporting } from './services/crashReporting';

installCrashReporting();

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  // Brand-blue blank while the fonts load (a few ms), so the splash never flashes system text
  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: BRAND.blue }} />;

  return (
    <WebSocketProvider>
    <ThemeProvider>
      <NotificationProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <RootNavigator />
          <InAppNotificationBanner />
        </GestureHandlerRootView>
      </NotificationProvider>
    </ThemeProvider>
    </WebSocketProvider>
  );
}
