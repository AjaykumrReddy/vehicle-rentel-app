import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import AppText from './AppText';

/** "★ 4.8 (12)", or "New" when nobody has rated yet. */
export default function RatingBadge({ average, count }: { average?: number | string | null; count?: number | string | null }) {
  const { colors } = useTheme();
  const n = Number(count || 0);
  if (!n) {
    return <AppText variant="caption" color="textSecondary">New</AppText>;
  }
  return (
    <View style={styles.row}>
      <Ionicons name="star" size={13} color={colors.accent} />
      <AppText variant="caption" style={styles.text}>{Number(average).toFixed(1)}</AppText>
      <AppText variant="caption" color="textSecondary"> ({n})</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { marginLeft: 3, fontWeight: '700' },
});
