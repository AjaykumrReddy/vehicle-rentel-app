import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, Modal, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PagerView from 'react-native-pager-view';
import { useTheme } from '../../contexts/ThemeContext';
import OwnerService from '../../services/ownerService';
import BookingRequestCard from '../../components/OwnerDashboardComponents/BookingRequestCard';
import ActiveBookingCard from '../../components/OwnerDashboardComponents/ActiveBookingCard';
import VehicleCard from '../../components/OwnerDashboardComponents/VehicleCard';
import EarningsOverview from '../../components/OwnerDashboardComponents/EarningsOverview';
import DashboardTabBar from '../../components/OwnerDashboardComponents/DashboardTabBar';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import AppText from '../../components/ui/AppText';
import BackButton from '../../components/ui/BackButton';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import { useAlert } from '../../hooks/useAlert';
import { formatINR } from '../../utils/format';
import { radius } from '../../theme/tokens';

const EMPTY = {
  0: { icon: 'mail-open-outline', title: 'No requests right now', message: 'New booking requests for your vehicles will appear here.' },
  1: { icon: 'car-outline', title: 'No active bookings', message: 'Confirmed bookings will appear here.' },
  2: { icon: 'add-circle-outline', title: 'No vehicles listed', message: 'Add a vehicle from your profile to start earning.' },
};

export default function OwnerDashboardScreen({ navigation, route }) {
  const isTab = route?.name === 'Host';
  const { colors } = useTheme();
  const { alertConfig, visible, hideAlert, showError, showSuccess, showWarning } = useAlert();
  const [activeTab, setActiveTab] = useState(0);
  const pagerRef = useRef(null);
  const [bookingRequests, setBookingRequests] = useState([]);
  const [activeBookings, setActiveBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editVehicleModal, setEditVehicleModal] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [editRates, setEditRates] = useState({ hourly: '', daily: '' });
  const [rateError, setRateError] = useState('');
  const [startFor, setStartFor] = useState(null);
  const [cancelFor, setCancelFor] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [pickupCode, setPickupCode] = useState('');
  const [startError, setStartError] = useState('');
  const [completeFor, setCompleteFor] = useState(null);
  const [keepDeposit, setKeepDeposit] = useState(false);
  const [depositNote, setDepositNote] = useState('');
  const [completeError, setCompleteError] = useState('');
  const [tripBusy, setTripBusy] = useState(false);

  const tabs = [
    { id: 0, title: 'Requests', count: bookingRequests.length },
    { id: 1, title: 'Active', count: activeBookings.length },
    { id: 2, title: 'Vehicles', count: vehicles.length },
    { id: 3, title: 'Earnings', count: 0 },
  ];

  const loadDashboardData = useCallback(async () => {
    try {
      const result = await OwnerService.getDashboardData();
      if (result.success) {
        setBookingRequests(result.data.pendingBookings);
        setActiveBookings(result.data.activeBookings);
        setVehicles(result.data.vehicles);
        setEarnings(result.data.earnings);
      } else {
        showError('Could not load dashboard', result.error || 'Pull down to try again.');
      }
    } catch (error) {
      showError('Could not load dashboard', 'Check your connection and pull down to try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadDashboardData(); }, [loadDashboardData]);

  const handleBookingAction = async (bookingId, action) => {
    try {
      const result = await OwnerService.handleBookingAction(bookingId, action);
      if (result.success) {
        setBookingRequests((prev) => prev.filter((req) => req.booking_id !== bookingId));
        if (action === 'accept') {
          const booking = bookingRequests.find((req) => req.booking_id === bookingId);
          if (booking) setActiveBookings((prev) => [...prev, { ...booking, status: 'CONFIRMED' }]);
        }
        showSuccess(action === 'accept' ? 'Booking accepted' : 'Booking rejected', 'The renter has been notified.');
      } else {
        showError('Could not update booking', result.error || 'Please try again.');
      }
    } catch (error) {
      showError('Could not update booking', 'Please try again.');
    }
  };

  const toggleVehicleAvailability = async (vehicleId) => {
    const vehicle = vehicles.find((v) => v.vehicle_id === vehicleId);
    if (!vehicle) return;
    try {
      const result = await OwnerService.toggleVehicleAvailability(vehicleId, !vehicle.is_available);
      if (result.success) {
        setVehicles((prev) => prev.map((v) => (v.vehicle_id === vehicleId ? { ...v, is_available: !v.is_available } : v)));
      } else {
        showError('Could not update vehicle', result.error || 'Please try again.');
      }
    } catch (error) {
      showError('Could not update vehicle', 'Please try again.');
    }
  };

  const handleEditVehicle = (vehicle) => {
    setSelectedVehicle(vehicle);
    setEditRates({ hourly: vehicle.hourly_rate?.toString() || '', daily: vehicle.daily_rate?.toString() || '' });
    setRateError('');
    setEditVehicleModal(true);
  };

  const handleSaveVehicleRates = async () => {
    if (!selectedVehicle) return;
    const hourlyRate = parseFloat(editRates.hourly);
    const dailyRate = parseFloat(editRates.daily);
    if (isNaN(hourlyRate) || isNaN(dailyRate) || hourlyRate <= 0 || dailyRate <= 0) {
      setRateError('Enter both rates as amounts greater than zero.');
      return;
    }
    try {
      const result = await OwnerService.updateVehicleRates(selectedVehicle.vehicle_id, hourlyRate, dailyRate);
      if (result.success) {
        setVehicles((prev) => prev.map((v) => (v.vehicle_id === selectedVehicle.vehicle_id ? { ...v, hourly_rate: hourlyRate, daily_rate: dailyRate } : v)));
        setEditVehicleModal(false);
        showSuccess('Rates updated', 'New bookings will use the new rates.');
      } else {
        setRateError(result.error || 'Could not update rates. Try again.');
      }
    } catch (error) {
      setRateError('Could not update rates. Try again.');
    }
  };

  const extendWait = async (booking) => {
    const result = await OwnerService.extendWait(booking.id);
    if (!result.success) { showError('Could not extend', result.error); return; }
    setActiveBookings((prev) => prev.map((b) => (b.id === booking.id ? { ...b, hold_until: result.data.hold_until, can_extend: result.data.can_extend } : b)));
    showSuccess('Wait extended', 'The pickup is held for one more hour. Let the renter know in chat.');
  };

  const confirmNoShow = (booking) =>
    showWarning(
      'Mark as no-show?',
      `The renter will not get the rental amount back. You earn ${formatINR(booking.base_amount)}, and their security deposit is refunded. This cannot be undone.`,
      [
        { text: 'Not yet', style: 'cancel' },
        {
          text: 'Mark no-show',
          style: 'destructive',
          onPress: async () => {
            const result = await OwnerService.markNoShow(booking.id);
            setTimeout(() => {
              if (!result.success) { showError('Could not mark no-show', result.error); return; }
              setActiveBookings((prev) => prev.filter((b) => b.id !== booking.id));
              loadDashboardData();
              showSuccess('Marked as no-show', `${formatINR(result.data.owner_amount)} is added to your earnings.`);
            }, 350);
          },
        },
      ]
    );

  const openCancel = (booking) => { setCancelFor(booking); setCancelReason(''); setCancelError(''); };

  const submitCancel = async () => {
    if (cancelReason.trim().length < 3) { setCancelError('Tell the renter why, for example "Vehicle broke down".'); return; }
    setTripBusy(true);
    const result = await OwnerService.cancelBooking(cancelFor.id, cancelReason.trim());
    setTripBusy(false);
    if (!result.success) { setCancelError(result.error); return; }
    const cancelled = cancelFor;
    setActiveBookings((prev) => prev.filter((b) => b.id !== cancelled.id));
    setCancelFor(null);
    loadDashboardData();
    showSuccess('Booking cancelled', 'The renter is being refunded in full and has been told. Repeated cancellations can lead to your listings being reviewed.');
  };

  const openStart = (booking) => { setStartFor(booking); setPickupCode(''); setStartError(''); };
  const openComplete = (booking) => { setCompleteFor(booking); setKeepDeposit(false); setDepositNote(''); setCompleteError(''); };

  const submitStart = async () => {
    if (pickupCode.length !== 4) { setStartError('Enter the 4-digit code from the renter.'); return; }
    setTripBusy(true);
    const result = await OwnerService.startTrip(startFor.id, pickupCode);
    setTripBusy(false);
    if (!result.success) { setStartError(result.error); return; }
    setActiveBookings((prev) => prev.map((b) => (b.id === startFor.id ? { ...b, status: 'ACTIVE' } : b)));
    setStartFor(null);
    showSuccess('Trip started', 'The renter can now take the vehicle.');
  };

  const submitComplete = async () => {
    setTripBusy(true);
    const result = await OwnerService.completeTrip(completeFor.id, !keepDeposit, depositNote);
    setTripBusy(false);
    if (!result.success) { setCompleteError(result.error); return; }
    const { deposit_status: deposit, late_minutes: late } = result.data || {};
    const finished = completeFor;
    setActiveBookings((prev) => prev.filter((b) => b.id !== finished.id));
    setCompleteFor(null);
    loadDashboardData();
    showSuccess(
      'Trip completed',
      [
        deposit === 'released' ? 'The security deposit is being refunded to the renter.' : deposit === 'withheld' ? 'You kept the security deposit.' : '',
        late > 0 ? `The vehicle came back ${late >= 60 ? `${Math.floor(late / 60)}h ${late % 60}m` : `${late} min`} late.` : '',
      ].filter(Boolean).join(' ') || 'Thanks for hosting.',
      [
        { text: 'Rate renter', onPress: () => navigation.navigate('WriteReview', { bookingId: finished.id, role: 'owner', subject: finished.customer?.name }) },
        { text: 'Not now', style: 'cancel' },
      ]
    );
  };

  const handleTabPress = (i) => { setActiveTab(i); pagerRef.current?.setPage(i); };
  const handleChatPress = (booking) => navigation.navigate('Chat', { booking });

  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => { setRefreshing(true); loadDashboardData(); }}
      colors={[colors.primary]}
      tintColor={colors.primary}
    />
  );

  const renderTab = (i) => {
    if (loading) {
      return (
        <View style={styles.listContainer}>
          {[0, 1, 2].map((k) => <Skeleton key={k} height={150} radius={20} style={{ marginBottom: 14 }} />)}
        </View>
      );
    }
    if (i === 3) return <EarningsOverview earnings={earnings} />;

    const data = i === 0 ? bookingRequests : i === 1 ? activeBookings : vehicles;
    const renderItem = ({ item }) => {
      if (i === 0) {
        return (
          <BookingRequestCard
            item={item}
            onAccept={(id) => handleBookingAction(id, 'accept')}
            onReject={(id) => handleBookingAction(id, 'reject')}
            onChat={handleChatPress}
          />
        );
      }
      if (i === 1) return <ActiveBookingCard item={item} onChat={handleChatPress} onStart={openStart} onComplete={openComplete} onExtend={extendWait} onNoShow={confirmNoShow} onCancel={openCancel} onPhotos={(b) => navigation.navigate('TripPhotos', { bookingId: b.booking_id || b.id })} />;
      return <VehicleCard item={item} onToggleAvailability={toggleVehicleAvailability} onEditRates={handleEditVehicle} />;
    };

    return (
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={(item, index) => (item.booking_id || item.vehicle_id || `item-${index}`).toString()}
        contentContainerStyle={styles.listContainer}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState {...EMPTY[i]} />}
      />
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        {isTab ? null : <BackButton onPress={() => navigation.goBack()} />}
        <View style={styles.headerText}>
          <AppText variant="title">Host dashboard</AppText>
          <AppText color="textSecondary">Requests, vehicles and earnings</AppText>
        </View>
      </View>

      <DashboardTabBar tabs={tabs} activeTab={activeTab} onTabPress={handleTabPress} />

      <PagerView ref={pagerRef} style={styles.pagerView} initialPage={0} onPageSelected={(e) => setActiveTab(e.nativeEvent.position)}>
        {tabs.map((tab) => (
          <View key={tab.id} style={styles.pagerView}>{renderTab(tab.id)}</View>
        ))}
      </PagerView>

      <Modal visible={editVehicleModal} animationType="fade" transparent onRequestClose={() => setEditVehicleModal(false)}>
        <KeyboardAvoidingView behavior={'padding'} style={styles.flex}>
          <Pressable style={styles.overlay} onPress={() => setEditVehicleModal(false)}>
            <Pressable style={[styles.sheet, { backgroundColor: colors.surface }]} onPress={() => {}}>
              <AppText variant="heading" style={styles.sheetTitle}>
                Change rates{selectedVehicle ? ` · ${selectedVehicle.brand} ${selectedVehicle.model}` : ''}
              </AppText>
              <TextField label="Hourly rate (₹)" value={editRates.hourly} keyboardType="numeric" onChangeText={(t) => { setEditRates((p) => ({ ...p, hourly: t.replace(/[^0-9.]/g, '') })); setRateError(''); }} />
              <TextField label="Daily rate (₹)" value={editRates.daily} keyboardType="numeric" onChangeText={(t) => { setEditRates((p) => ({ ...p, daily: t.replace(/[^0-9.]/g, '') })); setRateError(''); }} error={rateError} />
              <View style={styles.sheetButtons}>
                <Button title="Cancel" variant="secondary" onPress={() => setEditVehicleModal(false)} style={styles.flex} />
                <Button title="Save rates" onPress={handleSaveVehicleRates} style={styles.flex} />
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!cancelFor} animationType="fade" transparent onRequestClose={() => setCancelFor(null)}>
        <KeyboardAvoidingView behavior={'padding'} style={styles.flex}>
          <Pressable style={styles.overlay} onPress={() => setCancelFor(null)}>
            <Pressable style={[styles.sheet, { backgroundColor: colors.surface }]} onPress={() => {}}>
              <AppText variant="heading" style={styles.sheetTitle}>Cancel this booking?</AppText>
              <AppText color="textSecondary" style={styles.sheetText}>
                The renter gets a full refund and is told right away. This counts against your cancellation record, and repeated cancellations can lead to your listings being reviewed.
              </AppText>
              <TextField label="Reason for the renter" value={cancelReason} placeholder="Vehicle broke down" onChangeText={(t) => { setCancelReason(t); setCancelError(''); }} error={cancelError} />
              <View style={styles.sheetButtons}>
                <Button title="Keep booking" variant="secondary" onPress={() => setCancelFor(null)} style={styles.flex} />
                <Button title="Cancel booking" variant="danger" onPress={submitCancel} loading={tripBusy} style={styles.flex} />
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!startFor} animationType="fade" transparent onRequestClose={() => setStartFor(null)}>
        <KeyboardAvoidingView behavior={'padding'} style={styles.flex}>
          <Pressable style={styles.overlay} onPress={() => setStartFor(null)}>
            <Pressable style={[styles.sheet, { backgroundColor: colors.surface }]} onPress={() => {}}>
              <AppText variant="heading" style={styles.sheetTitle}>Start trip</AppText>
              <AppText color="textSecondary" style={styles.sheetText}>
                Ask the renter for the 4-digit pickup code shown in their booking, then hand over the vehicle.
              </AppText>
              <TextField
                label="Pickup code"
                value={pickupCode}
                keyboardType="number-pad"
                maxLength={4}
                placeholder="0000"
                onChangeText={(t) => { setPickupCode(t.replace(/\D/g, '')); setStartError(''); }}
                error={startError}
              />
              <View style={styles.sheetButtons}>
                <Button title="Cancel" variant="secondary" onPress={() => setStartFor(null)} style={styles.flex} />
                <Button title="Start trip" onPress={submitStart} loading={tripBusy} style={styles.flex} />
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!completeFor} animationType="fade" transparent onRequestClose={() => setCompleteFor(null)}>
        <KeyboardAvoidingView behavior={'padding'} style={styles.flex}>
          <Pressable style={styles.overlay} onPress={() => setCompleteFor(null)}>
            <Pressable style={[styles.sheet, { backgroundColor: colors.surface }]} onPress={() => {}}>
              <AppText variant="heading" style={styles.sheetTitle}>Complete trip</AppText>
              <AppText color="textSecondary" style={styles.sheetText}>
                Check the vehicle is back and in good condition.
                {completeFor && Number(completeFor.security_deposit) > 0 ? ` The renter paid a ${formatINR(completeFor.security_deposit)} security deposit.` : ''}
              </AppText>
              {completeFor && Number(completeFor.security_deposit) > 0 ? (
                <>
                  {[{ keep: false, title: 'Release the deposit', sub: 'Refund it to the renter' }, { keep: true, title: 'Keep the deposit', sub: 'For damage or a problem. You must explain why.' }].map((o) => {
                    const on = keepDeposit === o.keep;
                    return (
                      <Pressable
                        key={o.title}
                        onPress={() => { setKeepDeposit(o.keep); setCompleteError(''); }}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: on }}
                        style={[styles.option, { borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primarySoft : colors.surface }]}
                      >
                        <AppText variant="bodyStrong">{o.title}</AppText>
                        <AppText variant="caption" color="textSecondary">{o.sub}</AppText>
                      </Pressable>
                    );
                  })}
                  {keepDeposit ? (
                    <TextField label="Reason" value={depositNote} onChangeText={(t) => { setDepositNote(t); setCompleteError(''); }} placeholder="What happened?" multiline />
                  ) : null}
                </>
              ) : null}
              {completeError ? <AppText variant="caption" color="error" style={styles.sheetText}>{completeError}</AppText> : null}
              <View style={styles.sheetButtons}>
                <Button title="Cancel" variant="secondary" onPress={() => setCompleteFor(null)} style={styles.flex} />
                <Button title="Complete" onPress={submitComplete} loading={tripBusy} style={styles.flex} />
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {alertConfig && (
        <CustomAlert visible={visible} title={alertConfig.title} message={alertConfig.message} buttons={alertConfig.buttons} type={alertConfig.type} onClose={hideAlert} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 12 },
  headerText: { marginTop: 16 },
  pagerView: { flex: 1 },
  listContainer: { padding: 16, paddingTop: 4 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  sheet: { borderRadius: radius.xl, padding: 20 },
  sheetTitle: { marginBottom: 8 },
  sheetText: { marginBottom: 14 },
  option: { borderWidth: 1.5, borderRadius: radius.md, padding: 12, marginBottom: 10 },
  sheetButtons: { flexDirection: 'row', gap: 12, marginTop: 4 },
});
