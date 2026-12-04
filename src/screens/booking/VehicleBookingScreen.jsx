import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, Image, Pressable, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { getVehicleAvailabilitySlots } from '../../api/vehicleService';
import { getVehicleReviews } from '../../api/reviewService';
import StarRating from '../../components/ui/StarRating';
import { holdMinutes, formatHold } from '../../utils/holdPolicy';
import RatingBadge from '../../components/ui/RatingBadge';
import { createVehicleBooking } from '../../api/bookingService';
import { getErrorMessage } from '../../utils/errors';
import { getVehicleIconName } from '../../utils/vehicle';
import { formatINR, formatDateTime, formatDuration, hoursBetween, formatTime } from '../../utils/format';
import { radius } from '../../theme/tokens';
import { useAlert } from '../../hooks/useAlert';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import BackButton from '../../components/ui/BackButton';
import Skeleton from '../../components/ui/Skeleton';
import StatusChip from '../../components/ui/StatusChip';

const CAROUSEL_HEIGHT = 280;
// Must match the backend (routers/bookings.py): the server recalculates the real price.
const SECURITY_DEPOSIT = 50;
const PLATFORM_FEE_PERCENT = 10;

function calculatePrice(slot, start, end) {
  if (!slot || !start || !end) return null;
  const hours = hoursBetween(start, end);
  const fullDays = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  const hourlyRate = Number(slot.hourly_rate);
  const dailyRate = slot.daily_rate ? Number(slot.daily_rate) : null;
  const hourlyCost = hourlyRate * hours;
  const dailyCost = dailyRate
    ? fullDays > 0
      ? fullDays * dailyRate + remainingHours * hourlyRate
      : dailyRate
    : null;
  const usedDailyRate = dailyCost !== null && dailyCost < hourlyCost;
  const baseAmount = usedDailyRate ? dailyCost : hourlyCost;
  const platformFee = Math.round((baseAmount * PLATFORM_FEE_PERCENT) / 100);
  return {
    hours,
    baseAmount,
    savings: usedDailyRate ? hourlyCost - dailyCost : 0,
    securityDeposit: SECURITY_DEPOSIT,
    platformFee,
    total: baseAmount + SECURITY_DEPOSIT + platformFee,
  };
}

// Whole-hour marks inside a free window, e.g. 9:00, 10:00 ... 18:00
function hourMarks(win) {
  const marks = [];
  const t = new Date(win.start);
  if (t.getMinutes() || t.getSeconds() || t.getMilliseconds()) t.setHours(t.getHours() + 1, 0, 0, 0);
  const endMs = new Date(win.end).getTime();
  while (t.getTime() <= endMs) {
    marks.push(new Date(t));
    t.setHours(t.getHours() + 1);
  }
  return marks;
}

const shortTime = (d) => formatTime(d).replace(':00', '');

function TimeChips({ label, marks, selected, onSelect, isDisabled }) {
  const { colors } = useTheme();
  return (
    <View style={styles.chipGroup}>
      <AppText variant="caption" color="textSecondary" style={styles.chipLabel}>{label}</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {marks.map((m) => {
          const active = selected && m.getTime() === selected.getTime();
          const disabled = isDisabled ? isDisabled(m) : false;
          return (
            <Pressable
              key={m.getTime()}
              disabled={disabled}
              onPress={() => onSelect(m)}
              accessibilityRole="button"
              accessibilityState={{ selected: !!active, disabled }}
              style={[styles.timeChip, { backgroundColor: active ? colors.primary : colors.background, borderColor: active ? colors.primary : colors.border, opacity: disabled ? 0.35 : 1 }]}
            >
              <AppText variant="label" style={{ color: active ? colors.onPrimary : colors.text }}>{shortTime(m)}</AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function PriceRow({ label, value, strong, sub }) {
  return (
    <View style={styles.priceRow}>
      <View style={styles.flex}>
        <AppText variant={strong ? 'heading' : 'body'} color={strong ? 'text' : 'textSecondary'}>{label}</AppText>
        {sub ? <AppText variant="caption" color="success">{sub}</AppText> : null}
      </View>
      <AppText variant={strong ? 'heading' : 'bodyStrong'} color={strong ? 'primary' : 'text'}>{value}</AppText>
    </View>
  );
}

export default function VehicleBookingScreen({ route, navigation }) {
  const { vehicle, startDate: paramStartDate, endDate: paramEndDate, windows } = route.params;
  const flexible = Array.isArray(windows) && windows.length > 0;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { alertConfig, visible, hideAlert, showError, showWarning } = useAlert();

  const [winIndex, setWinIndex] = useState(0);
  const [pickup, setPickup] = useState(null);
  const [dropoff, setDropoff] = useState(null);
  const win = flexible ? windows[winIndex] : null;
  const marks = useMemo(() => (win ? hourMarks(win) : []), [win]);
  const minHours = win?.min_rental_hours || 1;
  const maxHours = win?.max_rental_hours || 24 * 30;
  const hoursOf = (a, b) => Math.round((b.getTime() - a.getTime()) / 3600000);

  // Choose sensible defaults whenever the window changes
  useEffect(() => {
    if (!win || marks.length < 2) { setPickup(null); setDropoff(null); return; }
    const first = marks[0];
    const target = marks.find((m) => hoursOf(first, m) >= Math.max(minHours, 2)) || marks.find((m) => hoursOf(first, m) >= minHours) || null;
    setPickup(first);
    setDropoff(target);
  }, [winIndex]);

  const pickPickup = (m) => {
    setPickup(m);
    if (!dropoff || hoursOf(m, dropoff) < minHours || hoursOf(m, dropoff) > maxHours) {
      setDropoff(marks.find((x) => hoursOf(m, x) >= Math.max(minHours, 2) && hoursOf(m, x) <= maxHours) || marks.find((x) => hoursOf(m, x) >= minHours && hoursOf(m, x) <= maxHours) || null);
    }
  };

  const start = useMemo(() => (flexible ? pickup : paramStartDate ? new Date(paramStartDate) : null), [flexible, pickup, paramStartDate]);
  const end = useMemo(() => (flexible ? dropoff : paramEndDate ? new Date(paramEndDate) : null), [flexible, dropoff, paramEndDate]);

  const [fetchedSlot, setSelectedSlot] = useState(null);
  const selectedSlot = flexible && win ? { id: win.slot_id, hourly_rate: win.hourly_rate, daily_rate: win.daily_rate } : fetchedSlot;
  const [fetchingSlots, setFetchingSlots] = useState(!flexible);
  const [reviews, setReviews] = useState(null);

  useEffect(() => {
    getVehicleReviews(vehicle.id, 3).then(setReviews).catch(() => {});
  }, []);
  const [booking, setBooking] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  const photos = vehicle.photos?.length ? vehicle.photos : null;

  useEffect(() => {
    if (flexible) return;
    (async () => {
      try {
        const slots = await getVehicleAvailabilitySlots(vehicle.id);
        const active = slots.filter((s) => s.is_active);
        if (start && end) {
          // The slot must fully contain the requested period (the server checks the same)
          const match = active.find((s) => new Date(s.start_datetime) <= start && end <= new Date(s.end_datetime));
          if (match) setSelectedSlot(match);
        }
      } catch (err) {
        showError('Could not load availability', getErrorMessage(err, 'Check your connection and try again.'));
      } finally {
        setFetchingSlots(false);
      }
    })();
  }, []);

  const price = calculatePrice(selectedSlot, start, end);

  const handleBook = async () => {
    if (!price) return;
    setBooking(true);
    try {
      const created = await createVehicleBooking({
        vehicle_id: vehicle.id,
        availability_slot_id: selectedSlot.id,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        base_amount: price.baseAmount,
        security_deposit: price.securityDeposit,
        platform_fee: price.platformFee,
        total_amount: price.total,
      });
      // Pay the amount the server calculated, not the on-screen estimate
      navigation.navigate('WebViewPayment', {
        booking: { ...created, vehicle, total_amount: Number(created.total_amount ?? price.total) },
      });
    } catch (err) {
      if (err?.response?.status === 403) {
        // The only 403 here is the licence check; the server's message says which case it is
        showWarning('Driving licence needed', getErrorMessage(err, 'Add your driving licence to book.'), [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open licence', onPress: () => navigation.navigate('Licence') },
        ]);
      } else {
        showError('Booking failed', getErrorMessage(err, 'We could not create your booking. Try again.'));
      }
    } finally {
      setBooking(false);
    }
  };

  const specs = [vehicle.vehicle_type, vehicle.year || null, vehicle.color].filter(Boolean);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {alertConfig && (
        <CustomAlert visible={visible} title={alertConfig.title} message={alertConfig.message} buttons={alertConfig.buttons} onClose={hideAlert} type={alertConfig.type} />
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 130 + insets.bottom }}>
        <View style={{ height: CAROUSEL_HEIGHT }}>
          {photos ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={(e) => setActiveSlide(Math.round(e.nativeEvent.contentOffset.x / width))}
              scrollEventThrottle={16}
            >
              {photos.map((p, i) => (
                <Image key={p.id || i} source={{ uri: p.photo_url }} style={{ width, height: CAROUSEL_HEIGHT }} resizeMode="cover" />
              ))}
            </ScrollView>
          ) : (
            <View style={[styles.noPhoto, { backgroundColor: colors.primarySoft }]}>
              <MaterialCommunityIcons name={getVehicleIconName(vehicle.vehicle_type)} size={96} color={colors.primary} />
            </View>
          )}
          <View style={[styles.back, { top: insets.top + 8 }]}>
            <BackButton onPress={() => navigation.goBack()} />
          </View>
          {photos && photos.length > 1 ? (
            <View style={styles.dots}>
              {photos.map((_, i) => (
                <View key={i} style={[styles.dot, { backgroundColor: i === activeSlide ? '#fff' : 'rgba(255,255,255,0.5)', width: i === activeSlide ? 18 : 6 }]} />
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <AppText variant="title">{vehicle.brand} {vehicle.model}</AppText>
          {specs.length > 0 ? (
            <View style={styles.specs}>
              {specs.map((s) => (
                <View key={String(s)} style={{ marginRight: 8, marginTop: 8 }}>
                  <StatusChip label={String(s)} tone="neutral" />
                </View>
              ))}
            </View>
          ) : null}

          {flexible ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <AppText variant="label" color="textSecondary" style={styles.cardTitle}>Choose your times</AppText>
              {windows.length > 1 ? (
                <View style={styles.chipGroup}>
                  <AppText variant="caption" color="textSecondary" style={styles.chipLabel}>Free on this day</AppText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {windows.map((w, i) => {
                      const active = i === winIndex;
                      return (
                        <Pressable
                          key={w.start}
                          onPress={() => setWinIndex(i)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={[styles.timeChip, { backgroundColor: active ? colors.primarySoft : colors.background, borderColor: active ? colors.primary : colors.border }]}
                        >
                          <AppText variant="label" color={active ? 'primary' : 'text'}>{shortTime(w.start)} – {shortTime(w.end)}</AppText>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              ) : (
                <AppText variant="caption" color="success" style={styles.chipLabel}>Free {shortTime(win.start)} – {shortTime(win.end)}</AppText>
              )}
              {marks.length >= 2 ? (
                <>
                  <TimeChips label="Pickup" marks={marks.slice(0, -1)} selected={pickup} onSelect={pickPickup} />
                  <TimeChips
                    label="Return"
                    marks={pickup ? marks.filter((m) => m > pickup) : marks.slice(1)}
                    selected={dropoff}
                    onSelect={setDropoff}
                    isDisabled={(m) => !pickup || hoursOf(pickup, m) < minHours || hoursOf(pickup, m) > maxHours}
                  />
                  {minHours > 1 || win.max_rental_hours ? (
                    <AppText variant="caption" color="textSecondary">
                      {minHours > 1 ? `Minimum ${minHours} hours` : ''}{minHours > 1 && win.max_rental_hours ? ' · ' : ''}{win.max_rental_hours ? `Maximum ${win.max_rental_hours} hours` : ''}
                    </AppText>
                  ) : null}
                </>
              ) : (
                <AppText variant="caption" color="error">This window is too short to book. Pick another window or day.</AppText>
              )}
            </View>
          ) : null}

          {reviews ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.reviewHead}>
                <AppText variant="label" color="textSecondary">Reviews</AppText>
                <RatingBadge average={reviews.average} count={reviews.count} />
              </View>
              {reviews.reviews.length === 0 ? (
                <AppText color="textSecondary">No reviews yet. Be the first to ride and rate it.</AppText>
              ) : (
                reviews.reviews.map((r, i) => (
                  <View key={r.id} style={[styles.review, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
                    <View style={styles.reviewHead}>
                      <AppText variant="bodyStrong">{r.reviewer_name?.split(' ')[0] || 'Renter'}</AppText>
                      <StarRating value={r.rating} size={14} />
                    </View>
                    {r.comment ? <AppText color="textSecondary">{r.comment}</AppText> : null}
                  </View>
                ))
              )}
            </View>
          ) : null}

          {/* Trip */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <AppText variant="label" color="textSecondary" style={styles.cardTitle}>Your trip</AppText>
            <View style={styles.tripRow}>
              <Ionicons name="radio-button-on" size={18} color={colors.primary} />
              <View style={styles.tripText}>
                <AppText variant="caption" color="textSecondary">Pickup</AppText>
                <AppText variant="bodyStrong">{start ? formatDateTime(start) : '-'}</AppText>
              </View>
            </View>
            <View style={[styles.tripLine, { borderLeftColor: colors.border }]} />
            <View style={styles.tripRow}>
              <Ionicons name="flag" size={18} color={colors.accent} />
              <View style={styles.tripText}>
                <AppText variant="caption" color="textSecondary">Return</AppText>
                <AppText variant="bodyStrong">{end ? formatDateTime(end) : '-'}</AppText>
              </View>
              {price ? <StatusChip label={formatDuration(price.hours)} tone="info" /> : null}
            </View>
          </View>

          {/* Price */}
          {fetchingSlots ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Skeleton width="40%" height={14} />
              <Skeleton height={16} style={{ marginTop: 16 }} />
              <Skeleton height={16} style={{ marginTop: 12 }} />
              <Skeleton height={16} style={{ marginTop: 12 }} />
            </View>
          ) : price ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <AppText variant="label" color="textSecondary" style={styles.cardTitle}>Price</AppText>
              <PriceRow
                label={`Rental (${formatDuration(price.hours)})`}
                value={formatINR(price.baseAmount)}
                sub={price.savings > 0 ? `Daily rate applied, you save ${formatINR(price.savings)}` : null}
              />
              <PriceRow label="Security deposit" value={formatINR(price.securityDeposit)} />
              <PriceRow label={`Service fee (${PLATFORM_FEE_PERCENT}%)`} value={formatINR(price.platformFee)} />
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <PriceRow label="Total" value={formatINR(price.total)} strong />
            </View>
          ) : (
            <View style={[styles.card, styles.unavailable, { backgroundColor: colors.errorSoft, borderColor: colors.errorSoft }]}>
              <Ionicons name="alert-circle" size={22} color={colors.error} />
              <View style={styles.tripText}>
                <AppText variant="bodyStrong" color="error">Not available for these times</AppText>
                <AppText variant="caption" color="error">Go back and pick different times to see what is free.</AppText>
              </View>
            </View>
          )}

          {price ? (
            <View style={styles.note}>
              <Ionicons name="shield-checkmark" size={18} color={colors.success} />
              <AppText variant="caption" color="textSecondary" style={styles.noteText}>
                Pay securely in the app. Cancel before pickup for a full refund.
              </AppText>
            </View>
          ) : null}
          {price && start && end ? (
            <View style={[styles.note, styles.warnNote]}>
              <Ionicons name="time" size={18} color={colors.accent} />
              <AppText variant="caption" color="textSecondary" style={styles.noteText}>
                Arrive within {formatHold(holdMinutes(start, end))} of pickup time. After that the owner can mark a no-show and keep the rental amount; your deposit is refunded.
              </AppText>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
        <View style={styles.footerInner}>
          <View>
            <AppText variant="caption" color="textSecondary">Total</AppText>
            <AppText variant="title">{price ? formatINR(price.total) : '-'}</AppText>
          </View>
          {price ? (
            <Button title={`Pay ${formatINR(price.total)}`} onPress={handleBook} loading={booking} style={styles.payBtn} />
          ) : (
            <Button title="Change dates" variant="secondary" onPress={() => navigation.goBack()} style={styles.payBtn} />
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  noPhoto: { width: '100%', height: CAROUSEL_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', left: 16 },
  dots: { position: 'absolute', bottom: 14, alignSelf: 'center', flexDirection: 'row', gap: 5 },
  dot: { height: 6, borderRadius: 3 },
  body: { padding: 20 },
  specs: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  reviewHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  review: { paddingVertical: 10 },
  chipGroup: { marginBottom: 14 },
  chipLabel: { marginBottom: 8 },
  timeChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, marginRight: 8 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 16, marginTop: 16 },
  cardTitle: { marginBottom: 14 },
  tripRow: { flexDirection: 'row', alignItems: 'center' },
  tripText: { flex: 1, marginLeft: 12 },
  tripLine: { height: 18, marginLeft: 8, borderLeftWidth: 2, borderStyle: 'dotted' },
  priceRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  divider: { height: 1, marginBottom: 12 },
  unavailable: { flexDirection: 'row', alignItems: 'center' },
  note: { flexDirection: 'row', alignItems: 'center', marginTop: 16, paddingHorizontal: 4 },
  noteText: { marginLeft: 8, flex: 1 },
  warnNote: { marginTop: 8 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1 },
  footerInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  payBtn: { minWidth: 170 },
});
