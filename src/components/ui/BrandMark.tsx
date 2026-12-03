import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BRAND, fonts } from '../../theme/tokens';
import AppText from './AppText';

/** Small app mark: white R on brand blue with the amber dashes underneath (matches the app icon). */
export default function BrandMark({ size = 48 }: { size?: number }) {
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.28 }]}>
      <AppText style={{ fontFamily: fonts.extrabold, fontSize: size * 0.5, lineHeight: size * 0.58, color: '#fff' }}>R</AppText>
      <View style={styles.dashes}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ width: size * 0.12, height: size * 0.05, borderRadius: size, backgroundColor: BRAND.amber }} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: BRAND.blue, alignItems: 'center', justifyContent: 'center' },
  dashes: { flexDirection: 'row', gap: 3, marginTop: 2 },
});
