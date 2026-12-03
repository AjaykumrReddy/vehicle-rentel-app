import React from 'react';
import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { getVehicleIconName } from '../../utils/vehicle';

export default function VehicleThumb({ type, size = 48 }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
      <MaterialCommunityIcons name={getVehicleIconName(type)} size={size * 0.55} color={colors.primary} />
    </View>
  );
}
