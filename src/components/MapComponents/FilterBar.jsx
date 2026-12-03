import React from 'react';
import { Animated, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { radius } from '../../theme/tokens';
import AppText from '../ui/AppText';

const TYPES = ['All', 'Bikes', 'Scooters', 'Cars'];

export default function FilterBar({ bottomSheetAnim, BOTTOM_SHEET_MIN_HEIGHT, BOTTOM_SHEET_MAX_HEIGHT, filterType, setFilterType }) {
  const { colors } = useTheme();
  return (
    <Animated.View
      style={[
        styles.filterBar,
        {
          bottom: bottomSheetAnim.interpolate({
            inputRange: [BOTTOM_SHEET_MIN_HEIGHT, BOTTOM_SHEET_MAX_HEIGHT],
            outputRange: [BOTTOM_SHEET_MIN_HEIGHT + 12, BOTTOM_SHEET_MAX_HEIGHT + 12],
            extrapolate: 'clamp',
          }),
        },
      ]}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {TYPES.map((type) => {
          const active = filterType === type;
          return (
            <Pressable
              key={type}
              onPress={() => setFilterType(type)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.chip, { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border }]}
            >
              <AppText variant="label" style={{ color: active ? colors.onPrimary : colors.text }}>{type}</AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  filterBar: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 16, zIndex: 1000 },
  chip: {
    paddingHorizontal: 16,
    height: 38,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    marginRight: 8,
    shadowColor: '#0E1B33',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
});
