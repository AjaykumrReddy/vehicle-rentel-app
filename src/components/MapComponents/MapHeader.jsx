import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { radius } from '../../theme/tokens';
import AppText from '../ui/AppText';

// A search pill that opens the Home tab, where place and time are chosen.
export default function MapHeader({ navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { top: insets.top + 10 }]} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Search for a ride by place and time"
        onPress={() => navigation.navigate('Search')}
        style={({ pressed }) => [styles.pill, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.9 : 1 }]}
      >
        <Ionicons name="search" size={20} color={colors.primary} />
        <AppText color="textSecondary" style={styles.text}>Where do you want to go?</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, zIndex: 1000 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    shadowColor: '#0E1B33',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  text: { marginLeft: 12 },
});
