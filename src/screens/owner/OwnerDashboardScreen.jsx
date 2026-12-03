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
import { radius } from '../../theme/tokens';

const EMPTY = {
  0: { icon: 'mail-open-outline', title: 'No requests right now', message: 'New booking requests for your vehicles will appear here.' },
  1: { icon: 'car-outline', title: 'No active bookings', message: 'Confirmed bookings will appear here.' },
  2: { icon: 'add-circle-outline', title: 'No vehicles listed', message: 'Add a vehicle from your profile to start earning.' },
};

export default function OwnerDashboardScreen({ navigation }) {
  const { colors } = useTheme();
  const { alertConfig, visible, hideAlert, showError, showSuccess } = useAlert();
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
      if (i === 1) return <ActiveBookingCard item={item} onChat={handleChatPress} />;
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
        <BackButton onPress={() => navigation.goBack()} />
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
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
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
  sheetTitle: { marginBottom: 16 },
  sheetButtons: { flexDirection: 'row', gap: 12, marginTop: 4 },
});
