import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { getBookingState } from '../../utils/bookingStatus';
import { getVehicleIconName } from '../../utils/vehicle';
import { formatINR, formatDateTime, formatDuration, hoursBetween } from '../../utils/format';
import { fonts, radius } from '../../theme/tokens';
import AppText from '../ui/AppText';
import StatusChip from '../ui/StatusChip';

function SmallButton({ title, onPress, tone = 'primary', icon }) {
  const { colors } = useTheme();
  const palette = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
    outline: { bg: 'transparent', fg: colors.primary, border: colors.primary },
    danger: { bg: 'transparent', fg: colors.error, border: colors.border },
  }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.smallBtn, { backgroundColor: palette.bg, borderColor: palette.border, opacity: pressed ? 0.8 : 1 }]}
    >
      {icon ? <Ionicons name={icon} size={15} color={palette.fg} style={{ marginRight: 5 }} /> : null}
      <AppText style={{ fontFamily: fonts.bold, fontSize: 13, color: palette.fg }}>{title}</AppText>
    </Pressable>
  );
}

export default function BookingCard({ booking, onPress, onCancel, onChat, onPayment }) {
  const { colors } = useTheme();
  const state = getBookingState(booking);
  const vehicle = booking.vehicle || {};
  const hours = hoursBetween(booking.start_time, booking.end_time);
  const paid = (booking.payment_status || '').toUpperCase() === 'PAID';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${vehicle.brand} ${vehicle.model}, ${state.label}`}
      style={({ pressed }) => [styles.card, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.93 : 1 }]}
    >
      <View style={styles.top}>
        <View style={[styles.iconTile, { backgroundColor: colors.primarySoft }]}>
          <MaterialCommunityIcons name={getVehicleIconName(vehicle.vehicle_type)} size={26} color={colors.primary} />
        </View>
        <View style={styles.flex}>
          <AppText variant="heading" numberOfLines={1}>{vehicle.brand} {vehicle.model}</AppText>
          <AppText variant="caption" color="textSecondary" style={styles.capital}>{vehicle.vehicle_type}</AppText>
        </View>
        <StatusChip label={state.label} tone={state.tone} />
      </View>

      <View style={[styles.trip, { borderColor: colors.border }]}>
        <View style={styles.flex}>
          <AppText variant="caption" color="textSecondary">Pickup</AppText>
          <AppText variant="bodyStrong">{formatDateTime(booking.start_time)}</AppText>
        </View>
        <View style={styles.arrow}>
          <Ionicons name="arrow-forward" size={16} color={colors.textSecondary} />
          <AppText variant="caption" color="textSecondary">{formatDuration(hours)}</AppText>
        </View>
        <View style={[styles.flex, styles.right]}>
          <AppText variant="caption" color="textSecondary">Return</AppText>
          <AppText variant="bodyStrong">{formatDateTime(booking.end_time)}</AppText>
        </View>
      </View>

      {state.message ? <AppText variant="caption" color="textSecondary" style={styles.message}>{state.message}</AppText> : null}

      <View style={styles.footer}>
        <View>
          <AppText variant="heading">{formatINR(booking.total_amount)}</AppText>
          <AppText variant="caption" color={paid ? 'success' : 'textSecondary'}>{paid ? 'Paid' : 'Total'}</AppText>
        </View>
        <View style={styles.actions}>
          {state.canCancel ? <SmallButton title="Cancel" tone="danger" onPress={onCancel} /> : null}
          {state.canChat && !state.needsPayment ? <SmallButton title="Chat" tone="outline" icon="chatbubble-ellipses-outline" onPress={onChat} /> : null}
          {state.needsPayment ? <SmallButton title={`Pay ${formatINR(booking.total_amount)}`} onPress={onPayment} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 16, marginBottom: 14 },
  flex: { flex: 1 },
  right: { alignItems: 'flex-end' },
  capital: { textTransform: 'capitalize' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconTile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  trip: { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingTop: 14, borderTopWidth: 1 },
  arrow: { alignItems: 'center', paddingHorizontal: 8 },
  message: { marginTop: 12 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  actions: { flexDirection: 'row', gap: 8 },
  smallBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, height: 38, borderRadius: radius.md, borderWidth: 1 },
});
