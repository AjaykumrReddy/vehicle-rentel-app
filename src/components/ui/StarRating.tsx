import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

interface Props {
  value: number;
  onChange?: (value: number) => void; // makes it tappable
  size?: number;
}

/** Five stars. Read-only unless onChange is given. */
export default function StarRating({ value, onChange, size = 18 }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.row} accessibilityLabel={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = <Ionicons name={n <= Math.round(value) ? 'star' : 'star-outline'} size={size} color={colors.accent} />;
        return onChange ? (
          <Pressable key={n} onPress={() => onChange(n)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${n} ${n === 1 ? 'star' : 'stars'}`} style={styles.star}>
            {icon}
          </Pressable>
        ) : (
          <View key={n} style={styles.star}>{icon}</View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  star: { marginRight: 2 },
});
