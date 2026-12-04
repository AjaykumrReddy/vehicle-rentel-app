import React, { useCallback, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { uploadVehiclePhotos } from '../../api/vehicleService';
import { getVerificationStatus, submitVehicleForReview, uploadVehicleDocuments, VerificationStatus } from '../../api/verificationService';
import { getErrorMessage } from '../../utils/errors';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import BackButton from '../../components/ui/BackButton';
import Skeleton from '../../components/ui/Skeleton';
import { radius } from '../../theme/tokens';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nice = (s: string) => new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function VehicleDocumentsScreen({ navigation, route }: { navigation: any; route: any }) {
  const { colors } = useTheme();
  const { vehicleId, fromSetup } = route.params;
  const [info, setInfo] = useState<VerificationStatus | null>(null);
  const [rc, setRc] = useState<string | null>(null);
  const [insurance, setInsurance] = useState<string | null>(null);
  const [expiry, setExpiry] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [hints, setHints] = useState<string[]>([]);

  const load = useCallback(async () => {
    try {
      setInfo(await getVerificationStatus(vehicleId));
    } catch (e) {
      setError(getErrorMessage(e, 'Could not load this vehicle. Go back and try again.'));
    }
  }, [vehicleId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const pick = async (camera: boolean): Promise<string | null> => {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError(camera ? 'Allow camera access to take the photo.' : 'Allow photo access to choose the photo.');
      return null;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.85 };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    setError('');
    return !res.canceled && res.assets?.[0] ? res.assets[0].uri : null;
  };

  const addPlatePhoto = async (camera: boolean) => {
    const uri = await pick(camera);
    if (!uri) return;
    setBusy(true);
    try {
      await uploadVehiclePhotos(vehicleId, [{ uri, type: 'image/jpeg', name: `plate_${Date.now()}.jpg`, shows_plate: true }]);
      await load();
    } catch (e) {
      setError(getErrorMessage(e, 'Could not upload the photo. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const status = info?.status ?? 'draft';
  const haveRc = !!rc || !!info?.has_rc;
  const haveIns = !!insurance || !!info?.has_insurance;
  const haveExpiry = !!expiry || !!info?.insurance_expiry;
  const ready = !!info?.has_plate_photo && haveRc && haveIns && haveExpiry;
  const locked = status === 'pending' || status === 'approved';

  const send = async () => {
    if (!ready) return setError('Complete every item in the list first.');
    setBusy(true);
    setError('');
    try {
      if (rc || insurance || expiry) {
        await uploadVehicleDocuments(vehicleId, { rcUri: rc ?? undefined, insuranceUri: insurance ?? undefined, insuranceExpiry: expiry ? iso(expiry) : undefined });
      }
      const res = await submitVehicleForReview(vehicleId);
      setHints(res.hints);
      setRc(null); setInsurance(null); setExpiry(null);
      await load();
    } catch (e) {
      setError(getErrorMessage(e, 'Could not send your documents. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const tomorrow = new Date(Date.now() + 86400000);

  const Row = ({ done, title, hint, children }: { done: boolean; title: string; hint?: string; children?: React.ReactNode }) => (
    <View style={[styles.item, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.itemHead}>
        <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={done ? colors.success : colors.textSecondary} />
        <View style={styles.itemText}>
          <AppText variant="bodyStrong">{title}</AppText>
          {hint ? <AppText variant="caption" color="textSecondary">{hint}</AppText> : null}
        </View>
      </View>
      {!locked ? children : null}
    </View>
  );

  const buttons = (onPick: (camera: boolean) => void, label: string) => (
    <View style={styles.btnRow}>
      <Button title={`Take ${label}`} icon="camera" variant="secondary" onPress={() => onPick(true)} style={styles.half} />
      <Button title="Choose" icon="images" variant="secondary" onPress={() => onPick(false)} style={styles.half} />
    </View>
  );

  const banner = {
    pending: { icon: 'time-outline', color: colors.primary, title: 'Being checked', text: 'We are checking your documents. This usually takes a few hours, and we will notify you. Your vehicle goes live once approved.' },
    approved: { icon: 'checkmark-circle', color: colors.success, title: 'Approved', text: 'Your vehicle is live for renters.' },
    rejected: { icon: 'close-circle', color: colors.error, title: 'Needs changes', text: info?.rejection_reason || 'Fix the items below and send it again.' },
  } as const;
  const b = status !== 'draft' ? banner[status] : null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <BackButton onPress={() => navigation.goBack()} />
          {fromSetup ? (
            <Pressable onPress={() => navigation.navigate('AvailabilitySetup', { vehicleId })} hitSlop={10} accessibilityRole="button">
              <AppText variant="bodyStrong" color="primary">{locked ? 'Next' : 'Do this later'}</AppText>
            </Pressable>
          ) : null}
        </View>
        <AppText variant="display" style={styles.title}>Verify your vehicle</AppText>
        <AppText color="textSecondary" style={styles.sub}>
          {fromSetup ? 'Step 3 of 4 · ' : ''}Renters only see vehicles we have checked. Your documents stay private and are seen only by our review team.
        </AppText>

        {!info && !error ? <Skeleton height={120} /> : null}

        {b ? (
          <View style={[styles.banner, { backgroundColor: colors.surface, borderColor: b.color }]}>
            <Ionicons name={b.icon as any} size={26} color={b.color} />
            <View style={styles.itemText}>
              <AppText variant="bodyStrong">{b.title}</AppText>
              <AppText variant="caption" color="textSecondary">{b.text}</AppText>
            </View>
          </View>
        ) : null}

        {hints.map((h) => (
          <AppText key={h} variant="caption" color="textSecondary" style={styles.hint}>{h}</AppText>
        ))}

        {info ? (
          <View style={styles.list}>
            <Row done={info.has_plate_photo} title="Photo showing the number plate" hint="Stand straight in front or behind the vehicle so the plate is sharp and readable.">
              {buttons(addPlatePhoto, 'photo')}
            </Row>

            <Row done={haveRc} title="RC (registration certificate)" hint="Front side, the whole card in the frame, number readable.">
              {rc ? <Image source={{ uri: rc }} style={[styles.preview, { borderColor: colors.border }]} /> : null}
              {buttons(async (cam) => { const u = await pick(cam); if (u) setRc(u); }, 'photo')}
            </Row>

            <Row done={haveIns && haveExpiry} title="Insurance copy" hint="The policy page that shows the dates.">
              {insurance ? <Image source={{ uri: insurance }} style={[styles.preview, { borderColor: colors.border }]} /> : null}
              {buttons(async (cam) => { const u = await pick(cam); if (u) setInsurance(u); }, 'photo')}
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowPicker(true)}
                style={[styles.dateBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
              >
                <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
                <AppText style={styles.dateText} color={expiry || info.insurance_expiry ? 'text' : 'textSecondary'}>
                  {expiry ? `Valid until ${nice(iso(expiry))}` : info.insurance_expiry ? `Valid until ${nice(info.insurance_expiry)}` : 'Insurance valid until'}
                </AppText>
              </Pressable>
              {showPicker ? (
                <DateTimePicker
                  value={expiry ?? tomorrow}
                  mode="date"
                  minimumDate={tomorrow}
                  onChange={(_, d) => { setShowPicker(Platform.OS === 'ios'); if (d) setExpiry(d); }}
                />
              ) : null}
            </Row>
          </View>
        ) : null}

        {error ? <AppText variant="caption" color="error" style={styles.hint}>{error}</AppText> : null}

        {info && !locked ? (
          <Button title={status === 'rejected' ? 'Send again' : 'Send for checking'} onPress={send} loading={busy} disabled={!ready} style={styles.cta} />
        ) : null}
        {info && locked && !fromSetup ? <Button title="Back to profile" variant="secondary" onPress={() => navigation.goBack()} style={styles.cta} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { marginTop: 20 },
  sub: { marginTop: 8, marginBottom: 20 },
  banner: { flexDirection: 'row', padding: 16, borderRadius: radius.lg, borderWidth: 1.5, alignItems: 'flex-start', marginBottom: 16 },
  list: { gap: 12 },
  item: { padding: 14, borderRadius: radius.lg, borderWidth: 1 },
  itemHead: { flexDirection: 'row', alignItems: 'flex-start' },
  itemText: { flex: 1, marginLeft: 12 },
  btnRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  half: { flex: 1 },
  preview: { height: 150, borderRadius: radius.md, borderWidth: 1, marginTop: 12 },
  dateBtn: { flexDirection: 'row', alignItems: 'center', height: 50, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, marginTop: 12 },
  dateText: { marginLeft: 10 },
  hint: { marginTop: 12 },
  cta: { marginTop: 20 },
});
