import React, { useState, useRef, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import PagerView from 'react-native-pager-view';
import { useTheme } from '../../contexts/ThemeContext';
import BookingCard from '../../components/BookingComponents/BookingCard';
import BookingFilters from '../../components/BookingComponents/BookingFilters';
import { getUserBookings, cancelBooking } from '../../api/bookingService';
import { useAlert } from '../../hooks/useAlert';
import { getErrorMessage } from '../../utils/errors';
import { radius } from '../../theme/tokens';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import AppText from '../../components/ui/AppText';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { enableBoth } from '../../hooks/useUserType';

const FILTERS = [
  { key: 0, label: 'All', match: () => true, empty: "You have not booked anything yet" },
  { key: 1, label: 'Active', match: (b) => ['CONFIRMED', 'ACTIVE'].includes(b.status), empty: 'No trips in progress or coming up' },
  { key: 2, label: 'Pending', match: (b) => b.status === 'PENDING', empty: 'No requests waiting for an owner' },
  { key: 3, label: 'Completed', match: (b) => b.status === 'COMPLETED', empty: 'No finished trips yet' },
  { key: 4, label: 'Cancelled', match: (b) => ['CANCELLED', 'REJECTED'].includes(b.status), empty: 'No cancelled trips' },
];

function ListSkeleton() {
  const { colors } = useTheme();
  return (
    <View style={styles.list}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={[styles.skelCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.skelTop}>
            <Skeleton width={48} height={48} radius={14} />
            <View style={styles.skelLines}>
              <Skeleton width="55%" height={16} />
              <Skeleton width="30%" height={12} style={{ marginTop: 8 }} />
            </View>
          </View>
          <Skeleton height={40} style={{ marginTop: 16 }} />
        </View>
      ))}
    </View>
  );
}

export default function MyBookingsScreen({ navigation }) {
  const { colors } = useTheme();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [activeFilter, setActiveFilter] = useState(0);
  const pagerRef = useRef(null);
  const { alertConfig, visible, hideAlert, showWarning, showError, showSuccess } = useAlert();

  const fetchBookings = useCallback(async () => {
    try {
      const response = await getUserBookings();
      setBookings(response.bookings || []);
      setLoadError('');
    } catch (error) {
      console.error('Error fetching bookings:', error);
      setLoadError(getErrorMessage(error, 'We could not load your trips. Pull down to try again.'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh whenever the tab is shown (after paying, cancelling, etc.)
  useFocusEffect(
    useCallback(() => {
      fetchBookings();
    }, [fetchBookings])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBookings();
    setRefreshing(false);
  };

  const filters = FILTERS.map((f) => ({ ...f, count: f.key === 0 ? 0 : bookings.filter(f.match).length }));

  const handleFilterPress = (index) => {
    setActiveFilter(index);
    pagerRef.current?.setPage(index);
  };

  const handleCancelBooking = (booking) => {
    const bookingId = booking.booking_id || booking.id;
    const isPaid = booking.payment_status === 'PAID';
    showWarning(
      'Cancel this booking?',
      isPaid
        ? `₹${booking.total_amount} will be refunded to your original payment method.`
        : 'This cannot be undone.',
      [
        { text: 'Keep booking', style: 'cancel' },
        {
          text: 'Cancel booking',
          style: 'destructive',
          // wait for the confirm dialog to finish closing before showing the result
          onPress: () => setTimeout(() => confirmCancelBooking(bookingId, isPaid), 350),
        },
      ]
    );
  };

  const confirmCancelBooking = async (bookingId, wasPaid) => {
    try {
      await cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((b) => ((b.booking_id || b.id) === bookingId ? { ...b, status: 'CANCELLED', payment_status: wasPaid ? 'REFUNDED' : b.payment_status } : b))
      );
      showSuccess('Booking cancelled', wasPaid ? 'Your refund has been started. It can take a few days to reach you.' : 'Your booking has been cancelled.');
    } catch (error) {
      showError('Could not cancel', getErrorMessage(error, 'Try again in a moment.'));
    }
  };

  const renderPage = (filter) => {
    const items = bookings.filter(filter.match);
    return (
      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        {loadError && bookings.length === 0 ? (
          <EmptyState icon="cloud-offline" title="Could not load trips" message={loadError} actionLabel="Try again" onAction={() => { setLoading(true); fetchBookings(); }} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="car-outline"
            title={filter.empty}
            message={filter.key === 0 ? 'Find a vehicle and your trips will show up here.' : undefined}
            actionLabel={filter.key === 0 ? 'Find a ride' : undefined}
            onAction={filter.key === 0 ? async () => { try { await enableBoth(); } catch (e) { /* offline: the tab may not exist yet */ } navigation.navigate('Search'); } : undefined}
          />
        ) : (
          items.map((booking, index) => (
            <BookingCard
              key={booking.booking_id || booking.id || `booking-${index}`}
              booking={booking}
              onPress={() => navigation.navigate('BookingDetails', { booking })}
              onCancel={() => handleCancelBooking(booking)}
              onChat={() => navigation.navigate('Chat', { booking })}
              onPayment={() => navigation.navigate('Payment', { booking })}
            />
          ))
        )}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {alertConfig && (
        <CustomAlert visible={visible} title={alertConfig.title} message={alertConfig.message} buttons={alertConfig.buttons} type={alertConfig.type} onClose={hideAlert} />
      )}

      <View style={styles.header}>
        <AppText variant="display">Trips</AppText>
      </View>

      <BookingFilters filters={filters} activeFilter={activeFilter} onFilterChange={handleFilterPress} />

      {loading ? (
        <ListSkeleton />
      ) : (
        <PagerView ref={pagerRef} style={styles.pager} initialPage={0} onPageSelected={(e) => setActiveFilter(e.nativeEvent.position)}>
          {FILTERS.map((f) => (
            <View key={f.key}>{renderPage(f)}</View>
          ))}
        </PagerView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  pager: { flex: 1, marginTop: 8 },
  list: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 },
  skelCard: { borderRadius: radius.lg, borderWidth: 1, padding: 16, marginBottom: 14 },
  skelTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  skelLines: { flex: 1 },
});
