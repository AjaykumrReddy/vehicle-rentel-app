import React from 'react';
import { View, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { radius } from '../../theme/tokens';
import AppText from '../ui/AppText';

export default function BookingFilters({ filters, activeFilter, onFilterChange }) {
  const { colors } = useTheme();

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {filters.map((f) => {
          const active = activeFilter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => onFilterChange(f.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.chip, { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border }]}
            >
              <AppText variant="label" style={{ color: active ? colors.onPrimary : colors.text }}>{f.label}</AppText>
              {f.count > 0 ? (
                <View style={[styles.count, { backgroundColor: active ? 'rgba(255,255,255,0.25)' : colors.primarySoft }]}>
                  <AppText variant="caption" style={{ color: active ? colors.onPrimary : colors.primary, fontWeight: '700' }}>{f.count}</AppText>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 20, paddingVertical: 4, gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, height: 38, borderRadius: radius.pill, borderWidth: 1 },
  count: { marginLeft: 8, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
});
