import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PagerView from 'react-native-pager-view';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { markOnboardingSeen } from '../../utils/storage';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import RoadLine from '../../components/ui/RoadLine';
import { radius } from '../../theme/tokens';

const SLIDES: { icon: keyof typeof Ionicons.glyphMap; title: string; body: string }[] = [
  { icon: 'location', title: 'Find a ride nearby', body: 'Browse bikes, scooters and cars around you and pick the one that fits your day.' },
  { icon: 'calendar', title: 'Book for the hours you need', body: 'Choose your pickup and return time, pay securely in the app, and head out.' },
  { icon: 'wallet', title: 'Earn from your own vehicle', body: 'List it once, set when it is free, and get paid for every trip.' },
];

export default function OnboardingScreen({ navigation }: any) {
  const { colors } = useTheme();
  const pager = useRef<PagerView>(null);
  const [page, setPage] = useState(0);
  const last = page === SLIDES.length - 1;

  const finish = async () => {
    await markOnboardingSeen();
    navigation.replace('Login');
  };

  const next = () => (last ? finish() : pager.current?.setPage(page + 1));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topBar}>
        {!last ? (
          <Pressable onPress={finish} hitSlop={12} accessibilityRole="button" accessibilityLabel="Skip introduction">
            <AppText variant="bodyStrong" color="textSecondary">Skip</AppText>
          </Pressable>
        ) : null}
      </View>

      <PagerView ref={pager} style={styles.pager} initialPage={0} onPageSelected={(e) => setPage(e.nativeEvent.position)}>
        {SLIDES.map((s) => (
          <View key={s.title} style={styles.slide}>
            <View style={[styles.hero, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name={s.icon} size={96} color={colors.primary} />
              <View style={styles.heroRoad}>
                <RoadLine animated={false} dashWidth={28} gap={18} height={5} color={colors.accent} />
              </View>
            </View>
            <AppText variant="display" style={styles.title}>{s.title}</AppText>
            <AppText color="textSecondary" style={styles.body}>{s.body}</AppText>
          </View>
        ))}
      </PagerView>

      <View style={styles.footer}>
        <View style={styles.dots} accessibilityLabel={`Page ${page + 1} of ${SLIDES.length}`}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                { backgroundColor: i === page ? colors.primary : colors.border, width: i === page ? 24 : 8 },
              ]}
            />
          ))}
        </View>
        <Button title={last ? 'Get started' : 'Next'} onPress={next} style={styles.cta} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { height: 44, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 24 },
  pager: { flex: 1 },
  slide: { flex: 1, paddingHorizontal: 24, paddingTop: 12 },
  hero: {
    height: 300,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 36,
  },
  heroRoad: { position: 'absolute', bottom: 36, left: 0, right: 0 },
  title: { marginBottom: 12 },
  body: { maxWidth: 340 },
  footer: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8 },
  dots: { flexDirection: 'row', gap: 6, marginBottom: 20 },
  dot: { height: 8, borderRadius: 4 },
  cta: { alignSelf: 'stretch' },
});
