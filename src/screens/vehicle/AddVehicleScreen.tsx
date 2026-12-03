import React, { useState, useEffect } from 'react';
import { View, Pressable, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import useLocation from '../../hooks/useLocation';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import { useAlert } from '../../hooks/useAlert';
import { useTokenExpiry } from '../../hooks/useTokenExpiry';
import { registerVehicle } from '../../api/vehicleService';
import { getUserData } from '../../utils/storage';
import { useTheme } from '../../contexts/ThemeContext';
import { getAddressFromCoords } from '../../utils/geocoding';
import { getErrorMessage } from '../../utils/errors';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import { radius } from '../../theme/tokens';

const VEHICLE_TYPES: { label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
  { label: 'Bike', icon: 'motorbike' },
  { label: 'Scooter', icon: 'moped' },
  { label: 'Car', icon: 'car-side' },
];

type FieldErrors = { type?: string; brand?: string; model?: string; plate?: string; year?: string; color?: string };

export default function AddVehicleScreen({ navigation, route }: { navigation: any; route: any }) {
  const { colors } = useTheme();
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [year, setYear] = useState('');
  const [color, setColor] = useState('');
  const [address, setAddress] = useState('');
  const [loadingAddress, setLoadingAddress] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [location, setLocation] = useState<any>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const { location: currentLocation, loading, errorMsg } = useLocation();
  const { alertConfig, visible, hideAlert, showError, showSuccess } = useAlert();
  const { checkTokenExpiry } = useTokenExpiry(navigation);

  useEffect(() => {
    if (currentLocation && !location) {
      setLocation(currentLocation);
      fetchAddress(currentLocation.latitude, currentLocation.longitude);
    }
  }, [currentLocation]);

  const fetchAddress = async (lat: number, lng: number) => {
    setLoadingAddress(true);
    setAddress(await getAddressFromCoords(lat, lng));
    setLoadingAddress(false);
  };

  useEffect(() => {
    if (route.params?.selectedLocation) {
      const selected = route.params.selectedLocation;
      setLocation({ latitude: selected.latitude, longitude: selected.longitude });
      setAddress(selected.name || '');
      navigation.setParams({ selectedLocation: null });
    }
  }, [route.params?.selectedLocation]);

  const clear = (key: keyof FieldErrors) => errors[key] && setErrors((e) => ({ ...e, [key]: undefined }));

  const validate = () => {
    const next: FieldErrors = {};
    const y = parseInt(year, 10);
    if (!vehicleType) next.type = 'Choose a vehicle type.';
    if (!brand.trim()) next.brand = 'Enter the brand.';
    if (!model.trim()) next.model = 'Enter the model.';
    if (!licensePlate.trim()) next.plate = 'Enter the licence plate.';
    if (!year || isNaN(y) || y < 1900 || y > new Date().getFullYear() + 1) next.year = 'Enter a valid year.';
    if (!color.trim()) next.color = 'Enter the colour.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (!location) {
      showError('Location needed', 'Allow location access, or choose where the vehicle is parked.');
      return;
    }
    setSubmitting(true);
    try {
      const userData = await getUserData();
      if (!userData?.id) {
        showError('Log in again', 'Your session has expired. Log in to register your vehicle.');
        return;
      }
      const response = await registerVehicle(
        {
          brand: brand.trim(),
          model: model.trim(),
          vehicle_type: vehicleType,
          license_plate: licensePlate.trim().toUpperCase(),
          year: parseInt(year, 10),
          color: color.trim(),
          latitude: location.latitude,
          longitude: location.longitude,
        },
        userData.id
      );
      showSuccess('Vehicle added', 'Next, add photos so renters can see it.', [
        { text: 'Add photos', onPress: () => navigation.navigate('ImageUpload', { vehicleId: response.vehicle_id }) },
        { text: 'Later', style: 'cancel', onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      if (checkTokenExpiry(error)) return;
      showError('Could not add vehicle', getErrorMessage(error, 'Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <BackButton onPress={() => navigation.goBack()} />
          <View style={styles.header}>
            <AppText variant="display">Add your vehicle</AppText>
            <AppText color="textSecondary" style={styles.subtitle}>Step 1 of 2 · Details. You will add photos next.</AppText>
          </View>

          <AppText variant="label" color="textSecondary" style={styles.groupLabel}>Vehicle type</AppText>
          <View style={styles.types}>
            {VEHICLE_TYPES.map((t) => {
              const selected = vehicleType === t.label;
              return (
                <Pressable
                  key={t.label}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => { setVehicleType(t.label); clear('type'); }}
                  style={[
                    styles.type,
                    { backgroundColor: selected ? colors.primarySoft : colors.surface, borderColor: selected ? colors.primary : colors.border, borderWidth: selected ? 1.5 : 1 },
                  ]}
                >
                  <MaterialCommunityIcons name={t.icon} size={28} color={selected ? colors.primary : colors.textSecondary} />
                  <AppText variant="bodyStrong" color={selected ? 'primary' : 'text'} style={styles.typeLabel}>{t.label}</AppText>
                </Pressable>
              );
            })}
          </View>
          {errors.type ? <AppText variant="caption" color="error" style={styles.typeError}>{errors.type}</AppText> : null}

          <TextField label="Brand" placeholder="Honda, Bajaj, Maruti" value={brand} onChangeText={(t) => { setBrand(t); clear('brand'); }} error={errors.brand} autoCapitalize="words" />
          <TextField label="Model" placeholder="Activa 125, Pulsar 150" value={model} onChangeText={(t) => { setModel(t); clear('model'); }} error={errors.model} autoCapitalize="words" />
          <TextField label="Licence plate" placeholder="KA 01 AB 1234" value={licensePlate} onChangeText={(t) => { setLicensePlate(t); clear('plate'); }} error={errors.plate} autoCapitalize="characters" autoCorrect={false} />
          <View style={styles.row}>
            <View style={styles.flex}>
              <TextField label="Year" placeholder="2023" value={year} onChangeText={(t) => { setYear(t.replace(/\D/g, '')); clear('year'); }} error={errors.year} keyboardType="number-pad" maxLength={4} />
            </View>
            <View style={styles.gap} />
            <View style={styles.flex}>
              <TextField label="Colour" placeholder="Black" value={color} onChangeText={(t) => { setColor(t); clear('color'); }} error={errors.color} autoCapitalize="words" />
            </View>
          </View>

          <View style={styles.locationHeader}>
            <AppText variant="label" color="textSecondary">Where it is parked</AppText>
            <Pressable onPress={() => navigation.navigate('LocationPicker', { returnScreen: 'AddVehicle' })} hitSlop={10} accessibilityRole="button">
              <AppText variant="bodyStrong" color="primary">{location ? 'Change' : 'Choose'}</AppText>
            </Pressable>
          </View>
          <View style={[styles.location, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="location" size={20} color={location ? colors.primary : colors.textSecondary} />
            <View style={styles.locationText}>
              {loading ? (
                <View style={styles.inline}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <AppText color="textSecondary" style={styles.gapLeft}>Finding your location…</AppText>
                </View>
              ) : location ? (
                <>
                  <AppText variant="bodyStrong" numberOfLines={2}>
                    {loadingAddress ? 'Loading address…' : address || `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`}
                  </AppText>
                  <AppText variant="caption" color="textSecondary">Renters pick the vehicle up here.</AppText>
                </>
              ) : (
                <>
                  <AppText variant="bodyStrong" color="error">No location yet</AppText>
                  <AppText variant="caption" color="textSecondary">{errorMsg || 'Choose where the vehicle is parked.'}</AppText>
                </>
              )}
            </View>
          </View>

          <Button title="Continue to photos" onPress={handleSubmit} loading={submitting} style={styles.cta} />
        </ScrollView>
      </KeyboardAvoidingView>

      {alertConfig && (
        <CustomAlert visible={visible} title={alertConfig.title} message={alertConfig.message} buttons={alertConfig.buttons} type={alertConfig.type} onClose={hideAlert} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32 },
  header: { marginTop: 24, marginBottom: 24 },
  subtitle: { marginTop: 8 },
  groupLabel: { marginBottom: 8 },
  types: { flexDirection: 'row', gap: 10 },
  type: { flex: 1, alignItems: 'center', paddingVertical: 16, borderRadius: radius.lg },
  typeLabel: { marginTop: 6 },
  typeError: { marginTop: 6 },
  row: { flexDirection: 'row', marginTop: 4 },
  gap: { width: 12 },
  gapLeft: { marginLeft: 8 },
  inline: { flexDirection: 'row', alignItems: 'center' },
  locationHeader: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, marginBottom: 8 },
  location: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: radius.md, borderWidth: 1 },
  locationText: { flex: 1, marginLeft: 12 },
  cta: { marginTop: 28 },
});
