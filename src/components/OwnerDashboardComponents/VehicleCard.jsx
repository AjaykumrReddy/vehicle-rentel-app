import React from 'react';
import { View, Switch, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import AppText from '../ui/AppText';
import Button from '../ui/Button';
import VehicleThumb from './VehicleThumb';
import { formatINR } from '../../utils/format';
import { radius } from '../../theme/tokens';

export default function VehicleCard({ item, onToggleAvailability, onEditRates }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.header}>
        <VehicleThumb type={item.vehicle_type} />
        <View style={styles.headerText}>
          <AppText variant="bodyStrong" numberOfLines={1}>{item.brand} {item.model}</AppText>
          <AppText variant="caption" color="textSecondary">{item.registration_number}</AppText>
        </View>
        <View style={styles.switchWrap}>
          <AppText variant="caption" color="textSecondary">{item.is_available ? 'Listed' : 'Paused'}</AppText>
          <Switch
            value={!!item.is_available}
            onValueChange={() => onToggleAvailability(item.vehicle_id)}
            trackColor={{ false: colors.border, true: colors.primary }}
            accessibilityLabel="Listed for rent"
          />
        </View>
      </View>
      <View style={[styles.stats, { backgroundColor: colors.inputBg }]}>
        <View style={styles.stat}>
          <AppText variant="heading">{formatINR(item.hourly_rate)}</AppText>
          <AppText variant="caption" color="textSecondary">per hour</AppText>
        </View>
        <View style={styles.stat}>
          <AppText variant="heading">{formatINR(item.daily_rate)}</AppText>
          <AppText variant="caption" color="textSecondary">per day</AppText>
        </View>
        <View style={styles.stat}>
          <AppText variant="heading">{item.total_bookings || 0}</AppText>
          <AppText variant="caption" color="textSecondary">bookings</AppText>
        </View>
      </View>
      <Button title="Change rates" variant="secondary" onPress={() => onEditRates(item)} style={styles.edit} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 14, marginBottom: 14 },
  header: { flexDirection: 'row', alignItems: 'center' },
  headerText: { flex: 1, marginHorizontal: 12 },
  switchWrap: { alignItems: 'center' },
  stats: { flexDirection: 'row', justifyContent: 'space-around', padding: 12, borderRadius: radius.md, marginTop: 14 },
  stat: { alignItems: 'center' },
  edit: { marginTop: 12, height: 44 },
});
