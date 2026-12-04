import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import AppText from '../ui/AppText';
import Button from '../ui/Button';
import StatusChip from '../ui/StatusChip';
import VehicleThumb from './VehicleThumb';
import { formatDateTime, formatDuration, formatINR, hoursBetween, formatTime } from '../../utils/format';
import { radius } from '../../theme/tokens';

/** Used for both pending requests (with Accept/Reject) and confirmed bookings (chat only). */
export default function BookingRequestCard({ item, onAccept, onReject, onChat, onStart, onComplete, onExtend, onNoShow, onCancel, onPhotos, active = false }) {
  const { colors } = useTheme();
  const status = (item.status || '').toUpperCase();
  const inProgress = status === 'ACTIVE';
  const overdue = inProgress && item.end_time && new Date(item.end_time) < new Date();
  const paid = (item.payment_status || '').toUpperCase() === 'PAID';
  const holdOver = !!item.hold_until && new Date(item.hold_until) <= new Date();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.header}>
        <VehicleThumb type={item.vehicle?.vehicle_type} />
        <View style={styles.headerText}>
          <AppText variant="bodyStrong" numberOfLines={1}>{item.vehicle?.brand} {item.vehicle?.model}</AppText>
          <AppText variant="caption" color="textSecondary">
            {item.vehicle?.license_plate ? `${item.vehicle.license_plate} · ` : ''}{item.customer?.name || 'Renter'}
          </AppText>
        </View>
        <StatusChip label={overdue ? 'Overdue' : inProgress ? 'In progress' : active ? 'Confirmed' : 'Needs reply'} tone={overdue ? 'danger' : inProgress ? 'info' : active ? 'success' : 'warning'} />
      </View>

      <View style={[styles.times, { backgroundColor: colors.inputBg }]}>
        <View style={styles.timeCol}>
          <AppText variant="caption" color="textSecondary">Pick-up</AppText>
          <AppText variant="label">{formatDateTime(item.start_time)}</AppText>
        </View>
        <Ionicons name="arrow-forward" size={16} color={colors.textSecondary} />
        <View style={styles.timeCol}>
          <AppText variant="caption" color="textSecondary">Return</AppText>
          <AppText variant="label">{formatDateTime(item.end_time)}</AppText>
        </View>
      </View>

      <View style={styles.meta}>
        <AppText variant="caption" color="textSecondary">{formatDuration(hoursBetween(item.start_time, item.end_time))} · you earn</AppText>
        <AppText variant="heading">{formatINR(item.total_amount)}</AppText>
      </View>

      {active && !inProgress && paid && item.hold_until ? (
        <View style={styles.hold}>
          <AppText variant="caption" color={holdOver ? 'error' : 'textSecondary'}>
            {holdOver ? `Pickup hold ended at ${formatTime(item.hold_until)}. The renter has not collected the vehicle.` : `Pickup held until ${formatTime(item.hold_until)}`}
          </AppText>
          <View style={styles.holdActions}>
            {item.can_extend ? <Button title="Wait 1 more hour" variant="ghost" onPress={() => onExtend && onExtend(item)} style={styles.holdBtn} /> : null}
            {holdOver ? <Button title="Renter didn't show" variant="danger" onPress={() => onNoShow && onNoShow(item)} style={styles.holdBtn} /> : null}
          </View>
        </View>
      ) : null}

      {active && !inProgress && paid && onCancel ? (
        <Pressable onPress={() => onCancel(item)} hitSlop={8} accessibilityRole="button" style={styles.cancelLink}>
          <AppText variant="caption" color="error">Cannot hand over? Cancel and refund the renter</AppText>
        </Pressable>
      ) : null}

      {active && paid && onPhotos ? (
        <Pressable onPress={() => onPhotos(item)} hitSlop={8} accessibilityRole="button" style={styles.cancelLink}>
          <AppText variant="caption" color="primary">Trip photos and report a problem</AppText>
        </Pressable>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          onPress={() => onChat && onChat(item)}
          accessibilityRole="button"
          accessibilityLabel="Chat with renter"
          style={[styles.chat, { borderColor: colors.border }]}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.primary} />
        </Pressable>
        {active && inProgress ? (
          <Button title="Complete trip" onPress={() => onComplete && onComplete(item)} style={styles.btn} />
        ) : null}
        {active && !inProgress && paid ? (
          <Button title="Start trip" onPress={() => onStart && onStart(item)} style={styles.btn} />
        ) : null}
        {!active ? (
          <>
            <Button title="Reject" variant="secondary" onPress={() => onReject(item.booking_id)} style={styles.btn} />
            <Button title="Accept" onPress={() => onAccept(item.booking_id)} style={styles.btn} />
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 14, marginBottom: 14 },
  header: { flexDirection: 'row', alignItems: 'center' },
  headerText: { flex: 1, marginHorizontal: 12 },
  times: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: radius.md, marginTop: 14 },
  timeCol: { flex: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  hold: { marginTop: 12 },
  cancelLink: { marginTop: 12, alignSelf: 'flex-start' },
  holdActions: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 2 },
  holdBtn: { minHeight: 40, paddingHorizontal: 4, marginRight: 8 },
  actions: { flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 10 },
  chat: { width: 48, height: 48, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  btn: { flex: 1 },
});
