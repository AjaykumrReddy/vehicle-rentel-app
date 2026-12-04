import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PagerView from 'react-native-pager-view';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { markOnboardingSeen, setSignupIntent } from '../../utils/storage';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import RoadLine from '../../components/ui/RoadLine';
import { radius } from '../../theme/tokens';

type Slide = { icon: keyof typeof Ionicons.glyphMap; title: string; body: string };
type Intent = 'rider' | 'owner';

const SLIDES: Record<Intent, Slide[]> = {
  rider: [
    { icon: 'location', title: 'Find a ride nearby', body: 'Browse bikes, scooters and cars around you and pick the one that fits your day.' },
    { icon: 'calendar', title: 'Book for the hours you need', body: 'Choose your pickup and return time, pay securely in the app, and head out.' },
    { icon: 'shield-checkmark', title: 'Verified owners and vehicles', body: 'Every vehicle is checked before it is listed. Add your licence once and book freely.' },
  ],
  owner: [
    { icon: 'camera', title: 'List your vehicle in minutes', body: 'Add photos and your RC and insurance. We check them before your vehicle goes live.' },
    { icon: 'options', title: 'You stay in control', body: 'Set your price and the hours it is free. Every renter has a verified licence.' },
    { icon: 'wallet', title: 'Get paid for every trip', body: 'Earnings go to your UPI or bank account after each finished trip.' },
  ],
};

const CHOICES: { intent: Intent; icon: keyof typeof Ionicons.glyphMap; title: string; desc: string }[] = [
  { intent: 'rider', icon: 'car-sport', title: 'I want to rent a vehicle', desc: 'Bikes, scooters and cars near me' },
  { intent: 'owner', icon: 'cash', title: 'I want to rent out mine', desc: 'Earn from a vehicle I own' },
];

export default function OnboardingScreen({ navigation }: any) {
  const { colors } = useTheme();
  const pager = useRef<PagerView>(null);
  const [page, setPage] = useState(0);
  const [intent, setIntent] = useState<Intent | null>(null);
  const slides = SLIDES[intent ?? 'rider'];
  const last = page === slides.length - 1;

  const finish = async () => {
    await markOnboardingSeen();
    navigation.replace('Login');
  };

  const choose = async (i: Intent) => {
    setIntent(i);
    setPage(0);
    await setSignupIntent(i);
  };

  const next = () => (last ? finish() : pager.current?.setPage(page + 1));

  if (!intent) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.choose}>
          <AppText variant="display">What brings you to Vaahi?</AppText>
          <AppText color="textSecondary" style={styles.chooseHint}>You can do both later with the same account.</AppText>
          {CHOICES.map((c) => (
            <Pressable key={c.intent} onPress={() => choose(c.intent)} accessibilityRole="button" style={[styles.choice, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.choiceIcon, { backgroundColor: colors.primarySoft }]}><Ionicons name={c.icon} size={26} color={colors.primary} /></View>
              <View style={{ flex: 1 }}>
                <AppText variant="heading">{c.title}</AppText>
                <AppText variant="caption" color="textSecondary">{c.desc}</AppText>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </Pressable>
          ))}
          <Pressable onPress={finish} hitSlop={12} style={styles.skipChoose} accessibilityRole="button"><AppText variant="bodyStrong" color="textSecondary">Skip</AppText></Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topBar}>
        {!last ? (
          <Pressable onPress={finish} hitSlop={12} accessibilityRole="button" accessibilityLabel="Skip introduction">
            <AppText variant="bodyStrong" color="textSecondary">Skip</AppText>
          </Pressable>
        ) : null}
      </View>

      <PagerView key={intent} ref={pager} style={styles.pager} initialPage={0} onPageSelected={(e) => setPage(e.nativeEvent.position)}>
        {slides.map((s) => (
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
        <View style={styles.dots} accessibilityLabel={`Page ${page + 1} of ${slides.length}`}>
          {slides.map((_, i) => (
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
  choose: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  chooseHint: { marginTop: 8, marginBottom: 28 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.lg, borderWidth: 1, marginBottom: 14 },
  choiceIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  skipChoose: { alignSelf: 'center', marginTop: 18 },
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
