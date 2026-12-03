import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, Pressable, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../../contexts/ThemeContext';
import useLocation from '../../hooks/useLocation';
import { getAddressFromCoords } from '../../utils/geocoding';
import { formatDateShort, formatHour, formatDuration } from '../../utils/format';
import { radius } from '../../theme/tokens';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';

const toLocalISO = (date, hour) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const h = String(hour).padStart(2, '0');
  return `${y}-${m}-${d}T${h}:00:00`;
};

const WINDOWS = [
  { key: 'any', label: 'Any time', from: 0, to: 24 },
  { key: 'morning', label: 'Morning', sub: '6 AM–12 PM', from: 6, to: 12 },
  { key: 'afternoon', label: 'Afternoon', sub: '12–6 PM', from: 12, to: 18 },
  { key: 'evening', label: 'Evening', sub: '6 PM–12 AM', from: 18, to: 24 },
];

const withHour = (date, hour) => {
  const d = new Date(date);
  d.setHours(hour, 0, 0, 0);
  return d;
};

// Default trip: starts at the next full hour, returns the next day at the same hour.
const defaultTrip = () => {
  const now = new Date();
  const next = new Date(now);
  next.setMinutes(0, 0, 0);
  next.setHours(now.getHours() + 1);
  const end = new Date(next.getTime() + 24 * 60 * 60 * 1000);
  return { start: next, startHour: next.getHours(), end, endHour: end.getHours() };
};

function Row({ icon, label, children, onPress, last }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, !last && { borderBottomWidth: 1, borderBottomColor: colors.border }, pressed && { opacity: 0.7 }]}
    >
      <View style={[styles.rowIcon, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={styles.rowBody}>
        <AppText variant="caption" color="textSecondary">{label}</AppText>
        {children}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

export default function SearchScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { location: currentLocation, loading: locationLoading } = useLocation();
  const trip = useMemo(defaultTrip, []);

  const [selectedLocation, setSelectedLocation] = useState(null);
  const [currentAddress, setCurrentAddress] = useState('');
  const [addressLoading, setAddressLoading] = useState(false);
  const [startDate, setStartDate] = useState(trip.start);
  const [endDate, setEndDate] = useState(trip.end);
  const [pickupHour, setPickupHour] = useState(trip.startHour);
  const [dropoffHour, setDropoffHour] = useState(trip.endHour);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('flex'); // 'flex' = pick a day, 'exact' = pick pickup/return times
  const [windowKey, setWindowKey] = useState('any');

  // Date -> hour two-step picker
  const [pickerStep, setPickerStep] = useState('start'); // 'start' | 'end'
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showHourPicker, setShowHourPicker] = useState(false);
  const [tempDate, setTempDate] = useState(new Date());
  const [selectedHour, setSelectedHour] = useState(9);

  useEffect(() => {
    if (currentLocation && !locationLoading) {
      (async () => {
        setAddressLoading(true);
        const address = await getAddressFromCoords(currentLocation.latitude, currentLocation.longitude);
        setCurrentAddress(address);
        setAddressLoading(false);
      })();
    }
  }, [currentLocation, locationLoading]);

  // Location chosen on the LocationPicker screen
  useEffect(() => {
    if (route.params?.selectedLocation) {
      setSelectedLocation(route.params.selectedLocation);
      navigation.setParams({ selectedLocation: null });
    }
  }, [route.params?.selectedLocation]);

  const startDT = withHour(startDate, pickupHour);
  const endDT = withHour(endDate, dropoffHour);
  const tripHours = Math.max(0, Math.round((endDT - startDT) / 3600000));

  const pickupLabel = selectedLocation?.name || currentAddress;
  const pickupLoading = !selectedLocation && (locationLoading || addressLoading);

  const openDatePicker = (step) => {
    setPickerStep(step);
    setShowDatePicker(true);
  };

  const onDateChosen = (event, picked) => {
    setShowDatePicker(false);
    if (event.type === 'set' && picked) {
      setTempDate(picked);
      setSelectedHour(pickerStep === 'start' ? pickupHour : dropoffHour);
      setShowHourPicker(true);
    }
  };

  const confirmHour = () => {
    if (pickerStep === 'start') {
      setPickupHour(selectedHour);
      setStartDate(tempDate);
    } else {
      setDropoffHour(selectedHour);
      setEndDate(tempDate);
    }
    setError('');
    setShowHourPicker(false);
  };

  const [showDayPicker, setShowDayPicker] = useState(false);

  const handleSearch = () => {
    const searchLocation = selectedLocation || {
      latitude: currentLocation?.latitude,
      longitude: currentLocation?.longitude,
      name: currentAddress || 'Current location',
    };

    if (!searchLocation.latitude || !searchLocation.longitude) {
      setError('We could not find your location. Turn on location or choose a pickup place.');
      return;
    }
    if (mode === 'flex') {
      const day = new Date(startDate);
      const endOfDay = withHour(day, 23);
      if (endOfDay < new Date()) {
        setError('That day has passed. Choose today or a later date.');
        return;
      }
      const w = WINDOWS.find((x) => x.key === windowKey);
      setError('');
      navigation.navigate('VehicleResults', {
        location: searchLocation,
        mode: 'day',
        date: toLocalISO(day, 0).slice(0, 10),
        fromHour: w.from,
        toHour: w.to,
        windowLabel: w.key === 'any' ? 'Any time' : `${w.label} ${w.sub}`,
        radiusKm: 10,
      });
      return;
    }
    if (endDT <= startDT) {
      setError('Return time must be after pickup time.');
      return;
    }
    if (startDT < new Date()) {
      setError('Pickup time is in the past. Choose a later time.');
      return;
    }
    setError('');
    navigation.navigate('VehicleResults', {
      location: searchLocation,
      startDate: toLocalISO(startDate, pickupHour),
      endDate: toLocalISO(endDate, dropoffHour),
      radiusKm: 10,
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <AppText variant="display" style={styles.title}>Find a ride</AppText>
        <AppText color="textSecondary" style={styles.subtitle}>Pick a place and time, and we will show what is free.</AppText>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Row icon="location" label="Pickup location" onPress={() => navigation.navigate('LocationPicker')}>
            {pickupLoading ? (
              <Skeleton width="70%" height={16} style={styles.skel} />
            ) : (
              <AppText variant="bodyStrong" numberOfLines={1} color={pickupLabel ? 'text' : 'textSecondary'}>
                {pickupLabel || 'Choose a pickup place'}
              </AppText>
            )}
          </Row>
          {mode === 'flex' ? (
            <Row icon="calendar" label="Date" onPress={() => setShowDayPicker(true)} last>
              <AppText variant="bodyStrong">{formatDateShort(startDate)}</AppText>
            </Row>
          ) : (
            <>
              <Row icon="calendar" label="Pickup" onPress={() => openDatePicker('start')}>
                <AppText variant="bodyStrong">{formatDateShort(startDate)}, {formatHour(pickupHour)}</AppText>
              </Row>
              <Row icon="calendar-outline" label="Return" onPress={() => openDatePicker('end')} last>
                <AppText variant="bodyStrong">{formatDateShort(endDate)}, {formatHour(dropoffHour)}</AppText>
              </Row>
            </>
          )}
        </View>

        {mode === 'flex' ? (
          <>
            <AppText variant="label" color="textSecondary" style={styles.windowLabel}>When during the day?</AppText>
            <View style={styles.windows}>
              {WINDOWS.map((w) => {
                const active = w.key === windowKey;
                return (
                  <Pressable
                    key={w.key}
                    onPress={() => setWindowKey(w.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.windowChip, { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border }]}
                  >
                    <AppText variant="label" style={{ color: active ? colors.onPrimary : colors.text }}>{w.label}</AppText>
                    {w.sub ? <AppText variant="caption" style={{ color: active ? colors.onPrimary : colors.textSecondary }}>{w.sub}</AppText> : null}
                  </Pressable>
                );
              })}
            </View>
            <AppText variant="caption" color="textSecondary" style={styles.duration}>You will choose exact pickup and return times after picking a vehicle.</AppText>
          </>
        ) : null}

        <Pressable
          onPress={() => { setMode(mode === 'flex' ? 'exact' : 'flex'); setError(''); }}
          accessibilityRole="button"
          hitSlop={8}
          style={styles.modeLink}
        >
          <AppText variant="bodyStrong" color="primary">{mode === 'flex' ? 'I know my exact times' : 'Search the whole day instead'}</AppText>
        </Pressable>

        {mode === 'exact' && tripHours > 0 ? (
          <AppText variant="caption" color="textSecondary" style={styles.duration}>Trip length: {formatDuration(tripHours)}</AppText>
        ) : null}

        {error ? (
          <View style={[styles.error, { backgroundColor: colors.errorSoft }]}>
            <Ionicons name="alert-circle" size={18} color={colors.error} />
            <AppText variant="caption" color="error" style={styles.errorText}>{error}</AppText>
          </View>
        ) : null}

        <Button title="Search vehicles" icon="search" onPress={handleSearch} style={styles.cta} />

        <Pressable
          onPress={() => navigation.navigate('Map')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.mapCard, { backgroundColor: colors.primarySoft, opacity: pressed ? 0.85 : 1 }]}
        >
          <View style={[styles.mapIcon, { backgroundColor: colors.primary }]}>
            <Ionicons name="map" size={22} color={colors.onPrimary} />
          </View>
          <View style={styles.rowBody}>
            <AppText variant="bodyStrong">Browse on the map</AppText>
            <AppText variant="caption" color="textSecondary">See every vehicle near you</AppText>
          </View>
          <Ionicons name="arrow-forward" size={20} color={colors.primary} />
        </Pressable>
      </ScrollView>

      {showDayPicker && (
        <DateTimePicker
          value={startDate}
          mode="date"
          display="default"
          minimumDate={new Date()}
          onChange={(event, picked) => {
            setShowDayPicker(false);
            if (event.type === 'set' && picked) { setStartDate(picked); setError(''); }
          }}
        />
      )}

      {showDatePicker && (
        <DateTimePicker
          value={pickerStep === 'start' ? startDate : endDate}
          mode="date"
          display="default"
          minimumDate={pickerStep === 'start' ? new Date() : startDate}
          onChange={onDateChosen}
        />
      )}

      <Modal visible={showHourPicker} transparent animationType="slide" onRequestClose={() => setShowHourPicker(false)}>
        <Pressable style={styles.backdrop} onPress={() => setShowHourPicker(false)} />
        <View style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={[styles.grabber, { backgroundColor: colors.border }]} />
          <AppText variant="heading">{pickerStep === 'start' ? 'Pickup time' : 'Return time'}</AppText>
          <AppText variant="caption" color="textSecondary" style={styles.sheetSub}>{formatDateShort(tempDate)}</AppText>
          <View style={styles.hours}>
            {Array.from({ length: 24 }, (_, h) => {
              const active = h === selectedHour;
              return (
                <Pressable
                  key={h}
                  onPress={() => setSelectedHour(h)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[styles.hourChip, { backgroundColor: active ? colors.primary : colors.background, borderColor: active ? colors.primary : colors.border }]}
                >
                  <AppText variant="label" style={{ color: active ? colors.onPrimary : colors.text }}>{formatHour(h)}</AppText>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.sheetActions}>
            <Button title="Cancel" variant="secondary" onPress={() => setShowHourPicker(false)} style={styles.flex} />
            <Button title="Set time" onPress={confirmHour} style={styles.flex} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24, paddingTop: 20 },
  title: { marginBottom: 8 },
  subtitle: { marginBottom: 24, maxWidth: 320 },
  card: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  rowBody: { flex: 1 },
  skel: { marginTop: 4 },
  windowLabel: { marginTop: 20, marginBottom: 10 },
  windows: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  windowChip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.md, borderWidth: 1, minWidth: '47%' },
  modeLink: { alignSelf: 'flex-start', marginTop: 16 },
  duration: { marginTop: 12, marginLeft: 4 },
  error: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.md, marginTop: 12 },
  errorText: { marginLeft: 8, flex: 1 },
  cta: { marginTop: 20 },
  mapCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: radius.lg, marginTop: 24 },
  mapIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,16,36,0.45)' },
  sheet: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: 24, paddingBottom: 32 },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 16 },
  sheetSub: { marginTop: 2, marginBottom: 16 },
  hours: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hourChip: { width: '23%', paddingVertical: 11, borderRadius: radius.sm, borderWidth: 1, alignItems: 'center' },
  sheetActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  flex: { flex: 1 },
});
