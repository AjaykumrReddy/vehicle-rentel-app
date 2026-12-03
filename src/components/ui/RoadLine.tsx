import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import { BRAND } from '../../theme/tokens';

interface Props {
  color?: string;
  dashWidth?: number;
  gap?: number;
  height?: number;
  animated?: boolean;
}

/** A road-marking dashed line. Slides slowly unless the user prefers reduced motion. */
export default function RoadLine({ color = BRAND.amber, dashWidth = 36, gap = 22, height = 6, animated = true }: Props) {
  const { width } = useWindowDimensions();
  const x = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);
  const step = dashWidth + gap;
  const count = Math.ceil(width / step) + 2;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  useEffect(() => {
    if (!animated || reduceMotion) return;
    const loop = Animated.loop(
      Animated.timing(x, { toValue: -step, duration: 900, easing: Easing.linear, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [animated, reduceMotion, step, x]);

  return (
    <View style={[styles.clip, { height }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.row, { transform: [{ translateX: x }] }]}>
        {Array.from({ length: count }).map((_, i) => (
          <View key={i} style={{ width: dashWidth, height, borderRadius: height / 2, backgroundColor: color, marginRight: gap }} />
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { width: '100%', overflow: 'hidden' },
  row: { flexDirection: 'row' },
});
