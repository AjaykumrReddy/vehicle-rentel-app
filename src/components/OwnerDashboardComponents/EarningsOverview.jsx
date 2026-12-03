import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import AppText from '../ui/AppText';
import EmptyState from '../ui/EmptyState';
import { formatINR } from '../../utils/format';
import { radius } from '../../theme/tokens';

export default function EarningsOverview({ earnings }) {
  const { colors } = useTheme();

  if (!earnings) {
    return <EmptyState icon="wallet-outline" title="No earnings yet" message="Earnings from completed bookings will show up here." />;
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.hero, { backgroundColor: colors.primary }]}>
        <AppText variant="caption" color="onPrimary" style={styles.heroLabel}>Last 30 days</AppText>
        <AppText variant="display" color="onPrimary">{formatINR(earnings.thisMonth)}</AppText>
        <AppText variant="caption" color="onPrimary" style={styles.heroLabel}>
          {earnings.trips || 0} completed {earnings.trips === 1 ? 'trip' : 'trips'} in the last 30 days
        </AppText>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="caption" color="textSecondary">Today · completed trips only</AppText>
        <AppText variant="title">{formatINR(earnings.today)}</AppText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16 },
  hero: { borderRadius: radius.xl, padding: 24, marginBottom: 14 },
  heroLabel: { opacity: 0.85, marginBottom: 4 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 18 },
});
