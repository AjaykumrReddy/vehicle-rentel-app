import React from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

function Fab({ icon, label, onPress }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.fab, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}
    >
      <Ionicons name={icon} size={22} color={colors.primary} />
    </Pressable>
  );
}

export default function FloatingButtons({ bottomSheetAnim, BOTTOM_SHEET_MIN_HEIGHT, BOTTOM_SHEET_MAX_HEIGHT, onLocationPress, onRefresh }) {
  return (
    <Animated.View
      style={[
        styles.container,
        {
          bottom: bottomSheetAnim.interpolate({
            inputRange: [BOTTOM_SHEET_MIN_HEIGHT, BOTTOM_SHEET_MAX_HEIGHT],
            outputRange: [BOTTOM_SHEET_MIN_HEIGHT + 64, BOTTOM_SHEET_MAX_HEIGHT + 64],
            extrapolate: 'clamp',
          }),
        },
      ]}
    >
      <Fab icon="locate" label="Centre map on my location" onPress={onLocationPress} />
      <Fab icon="refresh" label="Refresh vehicles" onPress={onRefresh} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', right: 16, zIndex: 1000 },
  fab: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#0E1B33',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
  },
});
