import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { cancelBooking, getBookingDetails } from '../../api/bookingService';
import { getBookingReviewStatus } from '../../api/reviewService';
import StarRating from '../../components/ui/StarRating';
import { useAlert } from '../../hooks/useAlert';
import { getErrorMessage } from '../../utils/errors';
import { getBookingState } from '../../utils/bookingStatus';
import { getVehicleIconName } from '../../utils/vehicle';
import { formatINR, formatDateTime, formatDuration, hoursBetween, formatTime } from '../../utils/format';
import { radius } from '../../theme/tokens';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import BackButton from '../../components/ui/BackButton';
import StatusChip from '../../components/ui/StatusChip';

const formatStatus = (s) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : 'Pending');

function Line({ label, value, strong }) {
  return (
    <View style={styles.line}>
      <AppText color="textSecondary">{label}</AppText>
      <AppText variant={strong ? 'heading' : 'bodyStrong'}>{value}</AppText>
    </View>
  );
}

export default function BookingDetailsScreen({ route, navigation }) {
  const { booking: routeBooking } = route.params;
  const [detail, setDetail] = React.useState(null);
  const booking = { ...routeBooking, ...(detail || {}) };
  const { colors } = useTheme();
  const { alertConfig, visible, hideAlert, showWarning, showError, showSuccess } = useAlert();
  const [cancelling, setCancelling] = React.useState(false);
  const [review, setReview] = React.useState(null);

  // Fresh copy from the server: status, pickup code and deposit may have changed since the list loaded
  React.useEffect(() => {
    (async () => {
      try {
        const id = routeBooking.booking_id || routeBooking.id;
        const fresh = await getBookingDetails(id);
        setDetail(fresh);
        if ((fresh.status || '').toLowerCase() === 'completed') setReview(await getBookingReviewStatus(id));
      } catch {
        // The list copy is still shown
      }
    })();
  }, []);

  const vehicle = booking.vehicle || {};
  const state = getBookingState(booking);
  const bookingId = booking.booking_id || booking.id;
  const hours = hoursBetween(booking.start_time, booking.end_time);
  const isPaid = (booking.payment_status || '').toUpperCase() === 'PAID';

  const confirmCancel = () =>
    showWarning(
      'Cancel this booking?',
      isPaid ? `${formatINR(booking.total_amount)} will be refunded to your original payment method.` : 'This cannot be undone.',
      [
        { text: 'Keep booking', style: 'cancel' },
        { text: 'Cancel booking', style: 'destructive', onPress: () => setTimeout(doCancel, 350) },
      ]
    );

  const doCancel = async () => {
    setCancelling(true);
    try {
      await cancelBooking(bookingId);
      showSuccess('Booking cancelled', isPaid ? 'Your refund has been started. It can take a few days to reach you.' : 'Your booking has been cancelled.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      showError('Could not cancel', getErrorMessage(error, 'Try again in a moment.'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {alertConfig && (
        <CustomAlert visible={visible} title={alertConfig.title} message={alertConfig.message} buttons={alertConfig.buttons} type={alertConfig.type} onClose={hideAlert} />
      )}

      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <AppText variant="heading">Trip details</AppText>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.vehicleRow}>
            <View style={[styles.iconTile, { backgroundColor: colors.primarySoft }]}>
              <MaterialCommunityIcons name={getVehicleIconName(vehicle.vehicle_type)} size={30} color={colors.primary} />
            </View>
            <View style={styles.flex}>
              <AppText variant="title">{vehicle.brand} {vehicle.model}</AppText>
              <AppText variant="caption" color="textSecondary" style={styles.capital}>{vehicle.vehicle_type}</AppText>
            </View>
          </View>
          <View style={styles.statusRow}>
            <StatusChip label={state.label} tone={state.tone} />
          </View>
          {state.message ? <AppText color="textSecondary" style={styles.statusMsg}>{state.message}</AppText> : null}
          {booking.status?.toUpperCase() === 'CANCELLED' && booking.cancellation_reason ? (
            <AppText variant="caption" color="textSecondary" style={styles.statusMsg}>Reason: {booking.cancellation_reason}</AppText>
          ) : null}
        </View>

        {booking.pickup_code ? (
          <View style={[styles.card, styles.codeCard, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
            <AppText variant="label" color="primary">Pickup code</AppText>
            <AppText style={[styles.code, { color: colors.primary }]} accessibilityLabel={`Pickup code ${booking.pickup_code.split('').join(' ')}`}>
              {booking.pickup_code.split('').join(' ')}
            </AppText>
            <AppText variant="caption" color="textSecondary" style={styles.codeHint}>Tell the owner this code when you collect the vehicle. Do not share it before then.</AppText>
            {booking.hold_until ? (
              <AppText variant="caption" color="error" style={styles.codeHint}>
                Your pickup is held until {formatTime(booking.hold_until)}. If you have not collected the vehicle by then, the owner can mark you as a no-show and keep the rental amount.
              </AppText>
            ) : null}
          </View>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <AppText variant="label" color="textSecondary" style={styles.cardTitle}>Trip</AppText>
          <View style={styles.tripRow}>
            <Ionicons name="radio-button-on" size={18} color={colors.primary} />
            <View style={styles.tripText}>
              <AppText variant="caption" color="textSecondary">Pickup</AppText>
              <AppText variant="bodyStrong">{formatDateTime(booking.start_time)}</AppText>
            </View>
          </View>
          <View style={[styles.tripLine, { borderLeftColor: colors.border }]} />
          <View style={styles.tripRow}>
            <Ionicons name="flag" size={18} color={colors.accent} />
            <View style={styles.tripText}>
              <AppText variant="caption" color="textSecondary">Return</AppText>
              <AppText variant="bodyStrong">{formatDateTime(booking.end_time)}</AppText>
            </View>
            <StatusChip label={formatDuration(hours)} tone="info" />
          </View>
        </View>

        {review?.can_review ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <AppText variant="bodyStrong">How was your trip?</AppText>
            <AppText variant="caption" color="textSecondary" style={styles.rateHint}>Rate the vehicle and owner to help other renters.</AppText>
            <Button
              title="Rate this trip"
              icon="star-outline"
              onPress={() => navigation.navigate('WriteReview', { bookingId, role: 'renter', subject: `${vehicle.brand ?? ''} ${vehicle.model ?? ''}`.trim() })}
            />
          </View>
        ) : review?.my_review ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <AppText variant="label" color="textSecondary" style={styles.cardTitle}>Your rating</AppText>
            <StarRating value={review.my_review.rating} />
            {review.my_review.comment ? <AppText color="textSecondary" style={styles.rateHint}>{review.my_review.comment}</AppText> : null}
          </View>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <AppText variant="label" color="textSecondary" style={styles.cardTitle}>Payment</AppText>
          <Line label="Total" value={formatINR(booking.total_amount)} strong />
          <Line label="Status" value={formatStatus(booking.payment_status)} />
          {booking.status?.toUpperCase() === 'COMPLETED' && booking.deposit_status && booking.deposit_status !== 'none' ? (
            <Line
              label="Security deposit"
              value={booking.deposit_status === 'released' ? 'Refunded' : booking.deposit_status === 'withheld' ? 'Kept by owner' : 'Held'}
            />
          ) : null}
        </View>
      </ScrollView>

      {(state.needsPayment || state.canChat || state.canCancel || isPaid) && (
        <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
          {state.needsPayment ? <Button title={`Pay ${formatINR(booking.total_amount)}`} onPress={() => navigation.navigate('Payment', { booking })} /> : null}
          {state.canChat && !state.needsPayment ? <Button title="Chat with owner" icon="chatbubble-ellipses-outline" variant="secondary" onPress={() => navigation.navigate('Chat', { booking })} /> : null}
          {isPaid && booking.status?.toUpperCase() !== 'CANCELLED' ? <Button title="Trip photos" icon="camera-outline" variant="secondary" onPress={() => navigation.navigate('TripPhotos', { bookingId })} style={styles.cancel} /> : null}
          {isPaid && ['ACTIVE', 'COMPLETED'].includes(booking.status?.toUpperCase()) ? <Button title="Report a problem" icon="flag-outline" variant="ghost" onPress={() => navigation.navigate('Report', { bookingId })} style={styles.cancel} /> : null}
          {state.canCancel ? <Button title="Cancel booking" variant="danger" loading={cancelling} onPress={confirmCancel} style={styles.cancel} /> : null}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  capital: { textTransform: 'capitalize' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 12 },
  content: { padding: 20, paddingBottom: 24 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 16, marginBottom: 14 },
  cardTitle: { marginBottom: 14 },
  vehicleRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconTile: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  statusRow: { marginTop: 16 },
  statusMsg: { marginTop: 10 },
  tripRow: { flexDirection: 'row', alignItems: 'center' },
  tripText: { flex: 1, marginLeft: 12 },
  tripLine: { height: 18, marginLeft: 8, borderLeftWidth: 2, borderStyle: 'dotted' },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  footer: { padding: 16, gap: 8, borderTopWidth: 1 },
  cancel: { minHeight: 44 },
  rateHint: { marginTop: 6, marginBottom: 12 },
  codeCard: { alignItems: 'center', borderWidth: 1.5 },
  code: { fontSize: 40, lineHeight: 52, fontWeight: '800', letterSpacing: 6, marginVertical: 6 },
  codeHint: { textAlign: 'center' },
});
