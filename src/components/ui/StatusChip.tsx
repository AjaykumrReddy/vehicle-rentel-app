import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import AppText from './AppText';
import { radius } from '../../theme/tokens';

export type Tone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

export default function StatusChip({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const { colors } = useTheme();
  const map: Record<Tone, { fg: string; bg: string }> = {
    info: { fg: colors.primary, bg: colors.primarySoft },
    success: { fg: colors.success, bg: colors.success + '1F' },
    warning: { fg: '#B86E00', bg: colors.accent + '33' },
    danger: { fg: colors.error, bg: colors.errorSoft },
    neutral: { fg: colors.textSecondary, bg: colors.border },
  };
  const { fg, bg } = map[tone];
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <AppText variant="caption" style={{ color: fg, fontWeight: '700' }}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
});
