import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../../contexts/ThemeContext';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import { useAlert } from '../../hooks/useAlert';
import OwnerService from '../../services/ownerService';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import { radius } from '../../theme/tokens';

export default function AvailabilitySetupScreen({ navigation, route }: { navigation: any; route: any }) {
  const { colors } = useTheme();
  const vehicleId = route?.params?.vehicleId;
  const [hourlyRate, setHourlyRate] = useState('');
  const [dailyRate, setDailyRate] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { alertConfig, visible, hideAlert, showError, showSuccess, showWarning } = useAlert();

  const goToAvailability = () =>
    navigation.navigate('SetVehicleAvailability', { selectedVehicle: { id: vehicleId } });
  const finish = () => navigation.reset({ index: 0, routes: [{ name: 'MainTabs', params: { screen: 'Profile' } }] });

  const handleSubmit = async () => {
    const hourly = parseFloat(hourlyRate);
    const daily = parseFloat(dailyRate);
    if (!(hourly > 0) || !(daily > 0)) {
      setError('Enter both rates as amounts greater than zero.');
      return;
    }
    setLoading(true);
    try {
      const result = await OwnerService.updateVehicleRates(vehicleId, hourly, daily);
      if (!result.success) {
        showError('Could not save rates', result.error || 'Please try again.');
        return;
      }
      showSuccess('Rates saved', 'One more step: choose the days and times your vehicle can be rented. Renters can only book vehicles with open slots.', [
        { text: 'Set availability', onPress: goToAvailability },
        { text: 'Later', style: 'cancel', onPress: finish },
      ]);
    } catch {
      showError('Could not save rates', 'Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () =>
    showWarning('Skip pricing?', 'Renters cannot book your vehicle until you set rates and availability. You can do this later from your profile.', [
      { text: 'Go back', style: 'cancel' },
      { text: 'Skip', onPress: finish },
    ]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <BackButton onPress={() => navigation.goBack()} />
          <View style={styles.header}>
            <AppText variant="display">Set your rates</AppText>
            <AppText color="textSecondary" style={styles.subtitle}>Step 4 of 4 · You can change these any time.</AppText>
          </View>

          <TextField
            label="Per hour (₹)"
            placeholder="50"
            value={hourlyRate}
            onChangeText={(t) => { setHourlyRate(t.replace(/[^0-9.]/g, '')); setError(''); }}
            keyboardType="numeric"
          />
          <AppText variant="caption" color="textSecondary" style={styles.hint}>Most scooters and bikes are listed at ₹30–80 an hour.</AppText>

          <TextField
            label="Per day (₹)"
            placeholder="500"
            value={dailyRate}
            onChangeText={(t) => { setDailyRate(t.replace(/[^0-9.]/g, '')); setError(''); }}
            keyboardType="numeric"
            error={error}
          />
          <AppText variant="caption" color="textSecondary" style={styles.hint}>Daily rates are usually ₹400–1,200.</AppText>

          <View style={[styles.info, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="information-circle" size={20} color={colors.primary} />
            <AppText variant="caption" style={styles.infoText}>
              After this, set the days and times your vehicle is free. Renters see your vehicle once it has open slots.
            </AppText>
          </View>

          <Button title="Save rates" onPress={handleSubmit} loading={loading} style={styles.cta} />
          <Button title="Skip for now" variant="ghost" onPress={handleSkip} />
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
  hint: { marginTop: -8, marginBottom: 16 },
  info: { flexDirection: 'row', padding: 14, borderRadius: radius.md, marginTop: 8 },
  infoText: { flex: 1, marginLeft: 10 },
  cta: { marginTop: 24 },
});
