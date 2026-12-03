import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Dimensions,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { getVehicleAvailabilitySlots } from '../../api/vehicleService';
import { createVehicleBooking } from '../../api/bookingService';
import { useAlert } from '../../hooks/useAlert';
import CustomAlert from '../../components/CommonComponents/CustomAlert';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CAROUSEL_HEIGHT = 280;

export default function VehicleBookingScreen({ route, navigation }) {
  const { vehicle, startDate: paramStartDate, endDate: paramEndDate } = route.params;
  const { colors } = useTheme();

  const parsedStart = paramStartDate ? new Date(paramStartDate) : null;
  const parsedEnd = paramEndDate ? new Date(paramEndDate) : null;

  const [availabilitySlots, setAvailabilitySlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchingSlots, setFetchingSlots] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);
  const { alertConfig, visible, hideAlert, showError } = useAlert();

  const photos = vehicle.photos?.length ? vehicle.photos : null;

  useEffect(() => {
    fetchAvailabilitySlots();
  }, []);

  const fetchAvailabilitySlots = async () => {
    try {
      setFetchingSlots(true);
      const slots = await getVehicleAvailabilitySlots(vehicle.id);
      const activeSlots = slots.filter(slot => slot.is_active);
      setAvailabilitySlots(activeSlots);

      if (parsedStart && parsedEnd) {
        const matchingSlot = activeSlots.find(slot => {
          const slotStart = new Date(slot.start_datetime);
          const slotEnd = new Date(slot.end_datetime);
          const slotStartDay = new Date(slotStart.getFullYear(), slotStart.getMonth(), slotStart.getDate());
          const slotEndDay = new Date(slotEnd.getFullYear(), slotEnd.getMonth(), slotEnd.getDate());
          const bookingStartDay = new Date(parsedStart.getFullYear(), parsedStart.getMonth(), parsedStart.getDate());
          const bookingEndDay = new Date(parsedEnd.getFullYear(), parsedEnd.getMonth(), parsedEnd.getDate());
          return bookingStartDay >= slotStartDay && bookingEndDay <= slotEndDay;
        });
        if (matchingSlot) setSelectedSlot(matchingSlot);
      }
    } catch (error) {
      console.error('Error fetching availability slots:', error);
      showError('Error', 'Failed to load availability slots');
    } finally {
      setFetchingSlots(false);
    }
  };

  const isValidBooking = () => !!selectedSlot;

  const getBookingValidationError = () => {
    if (!selectedSlot) return 'Vehicle not available for selected dates';
    return null;
  };

  const formatTime = (hour) => {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:00 ${period}`;
  };

  const formatDate = (date) => {
    if (!date) return '';
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const calculatePrice = () => {
    if (!selectedSlot || !parsedStart || !parsedEnd)
      return { baseAmount: 0, securityDeposit: 0, platformFee: 0, total: 0, hours: 0, days: 0, remainingHours: 0, hourlyCost: 0, dailyCost: 0, usedDailyRate: false };

    const hours = Math.ceil((parsedEnd - parsedStart) / (1000 * 60 * 60));
    const fullDays = Math.floor(hours / 24);
    const remainingHours = hours % 24;

    const hourlyCost = selectedSlot.hourly_rate * hours;
    const dailyCost = selectedSlot.daily_rate
      ? (fullDays > 0
          ? fullDays * selectedSlot.daily_rate + remainingHours * selectedSlot.hourly_rate
          : selectedSlot.daily_rate) // even < 24h, cap at daily rate
      : null;

    // Pick best (lowest) rate
    let baseAmount = hourlyCost;
    let usedDailyRate = false;
    if (dailyCost !== null && dailyCost < hourlyCost) {
      baseAmount = dailyCost;
      usedDailyRate = true;
    }

    const securityDeposit = 50;
    const platformFee = Math.round(baseAmount * 0.1);
    const total = baseAmount + securityDeposit + platformFee;
    return { baseAmount, securityDeposit, platformFee, total, hours, fullDays, remainingHours, hourlyCost, dailyCost, usedDailyRate };
  };

  const { baseAmount, securityDeposit, platformFee, total, hours, fullDays, remainingHours, hourlyCost, dailyCost, usedDailyRate } = calculatePrice();

  const getVehicleIcon = (v) => {
    const type = v.vehicle_type.toLowerCase();
    if (type.includes('bike')) return '🏍️';
    if (type.includes('scooter')) return '🛵';
    if (type.includes('car')) return '🚗';
    return '🛺';
  };

  const handleBooking = async () => {
    if (!isValidBooking()) {
      showError('Not Available', 'Vehicle is not available for the selected dates.');
      return;
    }

    setLoading(true);
    try {
      const bookingData = {
        vehicle_id: vehicle.id,
        availability_slot_id: selectedSlot.id,
        start_time: parsedStart.toISOString(),
        end_time: parsedEnd.toISOString(),
        base_amount: baseAmount,
        security_deposit: securityDeposit,
        platform_fee: platformFee,
        total_amount: total,
      };

      const booking = await createVehicleBooking(bookingData);
      navigation.navigate('WebViewPayment', {
        booking: { ...booking, vehicle, total_amount: total },
      });
    } catch (error) {
      const message = error.response?.data?.detail ||
        (!error.response ? 'Please check your internet connection.' : 'Failed to create booking. Please try again.');
      showError('Booking Failed', message);
    } finally {
      setLoading(false);
    }
  };

  if (fetchingSlots) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.text }]}>Loading availability...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {alertConfig && (
        <CustomAlert
          visible={visible}
          title={alertConfig.title}
          message={alertConfig.message}
          buttons={alertConfig.buttons}
          onClose={hideAlert}
          type={alertConfig.type}
        />
      )}

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image Carousel */}
        <View style={styles.carouselContainer}>
          {photos ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={(e) => setActiveSlide(Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH))}
                scrollEventThrottle={16}
              >
                {photos.map((photo, index) => (
                  <Image key={index} source={{ uri: photo.photo_url }} style={styles.carouselImage} resizeMode="cover" />
                ))}
              </ScrollView>
              {photos.length > 1 && (
                <View style={styles.dotsContainer}>
                  {photos.map((_, index) => (
                    <View key={index} style={[styles.dot, index === activeSlide ? styles.dotActive : styles.dotInactive]} />
                  ))}
                </View>
              )}
            </>
          ) : (
            <View style={[styles.carouselPlaceholder, { backgroundColor: colors.card }]}>
              <Text style={styles.carouselPlaceholderIcon}>{getVehicleIcon(vehicle)}</Text>
            </View>
          )}
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backButtonText}>‹</Text>
          </TouchableOpacity>
          <View style={styles.carouselOverlay}>
            <Text style={styles.carouselVehicleName}>{vehicle.brand} {vehicle.model}</Text>
            <Text style={styles.carouselVehicleType}>{vehicle.vehicle_type}</Text>
          </View>
        </View>

          {/* Booking Period */}
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Booking Period</Text>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>From</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>
                {parsedStart?.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>To</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>
                {parsedEnd?.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          </View>

          {/* Price Breakdown */}
          {isValidBooking() && (
            <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Price Breakdown</Text>

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Duration</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>
                  {fullDays > 0 ? `${fullDays}d ${remainingHours > 0 ? `${remainingHours}h` : ''}` : `${hours}h`}
                </Text>
              </View>

              {/* Hourly Rate Row */}
              <View style={[styles.rateRow, usedDailyRate && styles.struckRow]}>
                <View style={styles.rateRowLeft}>
                  <Text style={[styles.summaryLabel, { color: usedDailyRate ? colors.textSecondary : colors.text }]}>
                    {hours}h × ₹{selectedSlot?.hourly_rate}
                  </Text>
                  {!usedDailyRate && (
                    <View style={[styles.bestBadge, { backgroundColor: colors.primary }]}>
                      <Text style={styles.bestBadgeText}>BEST</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.summaryValue, { color: usedDailyRate ? colors.textSecondary : colors.text, textDecorationLine: usedDailyRate ? 'line-through' : 'none' }]}>
                  ₹{hourlyCost}
                </Text>
              </View>

              {/* Daily Rate Row */}
              {dailyCost !== null && (
                <View style={[styles.rateRow, !usedDailyRate && styles.struckRow]}>
                  <View style={styles.rateRowLeft}>
                    <Text style={[styles.summaryLabel, { color: usedDailyRate ? colors.text : colors.textSecondary }]}>
                      {fullDays > 0 ? `${fullDays}d × ₹${selectedSlot?.daily_rate}${remainingHours > 0 ? ` + ${remainingHours}h × ₹${selectedSlot?.hourly_rate}` : ''}` : `Daily rate ₹${selectedSlot?.daily_rate}`}
                    </Text>
                    {usedDailyRate && (
                      <View style={[styles.bestBadge, { backgroundColor: colors.primary }]}>
                        <Text style={styles.bestBadgeText}>BEST</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.summaryValue, { color: usedDailyRate ? colors.text : colors.textSecondary, textDecorationLine: !usedDailyRate ? 'line-through' : 'none' }]}>
                    ₹{dailyCost}
                  </Text>
                </View>
              )}

              <View style={[styles.divider, { borderTopColor: colors.border }]} />

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Base Amount</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>₹{baseAmount}</Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Security Deposit</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>₹{securityDeposit}</Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Platform Fee (10%)</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>₹{platformFee}</Text>
              </View>

              <View style={[styles.summaryRow, styles.totalRow, { borderTopColor: colors.border }]}>
                <Text style={[styles.totalLabel, { color: colors.text }]}>Total</Text>
                <Text style={[styles.totalValue, { color: colors.primary }]}>₹{total}</Text>
              </View>
            </View>
          )}

          {!isValidBooking() && (
            <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.warningText, { color: colors.textSecondary }]}>
                ⚠️ {getBookingValidationError()}
              </Text>
            </View>
          )}

        </ScrollView>

      {/* Book Now → Payment */}
      <View style={[styles.footer, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.bookButton, { backgroundColor: isValidBooking() ? colors.primary : colors.border }]}
          onPress={handleBooking}
          disabled={loading || !isValidBooking()}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.bookButtonText}>
              {isValidBooking() ? `Pay ₹${total} & Confirm` : 'Not Available'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 16 },

  // Carousel
  carouselContainer: {
    width: SCREEN_WIDTH,
    height: CAROUSEL_HEIGHT,
    position: 'relative',
  },
  carouselImage: { width: SCREEN_WIDTH, height: CAROUSEL_HEIGHT },
  carouselPlaceholder: {
    width: SCREEN_WIDTH,
    height: CAROUSEL_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  carouselPlaceholderIcon: { fontSize: 80 },
  dotsContainer: {
    position: 'absolute',
    bottom: 40,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotActive: { backgroundColor: '#fff', width: 18 },
  dotInactive: { backgroundColor: 'rgba(255,255,255,0.5)' },
  carouselOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  carouselVehicleName: { color: '#fff', fontSize: 18, fontWeight: '700' },
  carouselVehicleType: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },

  backButton: {
    position: 'absolute',
    top: 44,
    left: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: { color: '#fff', fontSize: 24, lineHeight: 28 },

  // Content sheet
  section: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  summaryLabel: { fontSize: 14 },
  summaryValue: { fontSize: 14, fontWeight: '500' },
  totalRow: { borderTopWidth: 1, paddingTop: 12, marginTop: 4, marginBottom: 0 },
  totalLabel: { fontSize: 16, fontWeight: '600' },
  totalValue: { fontSize: 16, fontWeight: '700' },
  warningText: { fontSize: 14, textAlign: 'center', paddingVertical: 8 },
  rateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  rateRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  struckRow: { opacity: 0.5 },
  bestBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  bestBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  divider: { borderTopWidth: 1, marginVertical: 10 },

  // Footer
  footer: { padding: 16, borderTopWidth: 1 },
  bookButton: { padding: 16, borderRadius: 12, alignItems: 'center' },
  bookButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
