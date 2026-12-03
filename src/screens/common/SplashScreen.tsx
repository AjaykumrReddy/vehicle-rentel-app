import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAuthToken, hasSeenOnboarding } from '../../utils/storage';
import AppText from '../../components/ui/AppText';
import RoadLine from '../../components/ui/RoadLine';
import { BRAND, fonts } from '../../theme/tokens';

const MIN_SPLASH_MS = 1400;

export default function SplashScreen({ navigation }: { navigation: any }) {
  useEffect(() => {
    let cancelled = false;

    const route = async () => {
      const started = Date.now();
      let next = 'Onboarding';
      try {
        const [token, seen] = await Promise.all([getAuthToken(), hasSeenOnboarding()]);
        next = token ? 'MainTabs' : seen ? 'Login' : 'Onboarding';
      } catch (error) {
        console.error('Error checking auth status:', error);
      }
      const wait = Math.max(0, MIN_SPLASH_MS - (Date.now() - started));
      setTimeout(() => { if (!cancelled) navigation.replace(next); }, wait);
    };

    route();
    return () => { cancelled = true; };
  }, [navigation]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={BRAND.blue} />
      <SafeAreaView style={styles.safe}>
        <View style={styles.top}>
          <AppText style={styles.wordmark}>Redi{'\n'}Rental</AppText>
          <AppText style={styles.tagline}>Rent a ride. Rent out yours.</AppText>
        </View>
        <RoadLine />
        <View style={styles.bottom} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BRAND.blue },
  safe: { flex: 1, justifyContent: 'center' },
  top: { paddingHorizontal: 32, marginBottom: 40 },
  wordmark: { fontFamily: fonts.extrabold, fontSize: 56, lineHeight: 58, letterSpacing: -1.5, color: '#FFFFFF' },
  tagline: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: 'rgba(255,255,255,0.8)', marginTop: 14 },
  bottom: { height: 80 },
});
