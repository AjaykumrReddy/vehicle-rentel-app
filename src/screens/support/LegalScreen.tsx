import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Config } from '../../config';
import { useTheme } from '../../contexts/ThemeContext';
import AppText from '../../components/ui/AppText';
import BackButton from '../../components/ui/BackButton';

export const LEGAL_PAGES = {
  privacy: { title: 'Privacy policy', path: '/legal/privacy' },
  terms: { title: 'Terms of use', path: '/legal/terms' },
} as const;

export default function LegalScreen({ navigation, route }: { navigation: any; route: any }) {
  const { colors } = useTheme();
  const page = LEGAL_PAGES[route.params?.page as keyof typeof LEGAL_PAGES] ?? LEGAL_PAGES.privacy;
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <BackButton onPress={() => navigation.goBack()} />
        <AppText variant="title" style={styles.title}>{page.title}</AppText>
      </View>
      <WebView
        source={{ uri: `${Config.API_BASE_URL}${page.path}` }}
        startInLoadingState
        renderLoading={() => <ActivityIndicator color={colors.primary} style={StyleSheet.absoluteFill} />}
        style={{ flex: 1, backgroundColor: colors.background }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 },
  title: { marginTop: 12 },
});
