import React, { useCallback, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { getMyLicence, submitLicence, MyLicence } from '../../api/licenceService';
import { getErrorMessage } from '../../utils/errors';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import Skeleton from '../../components/ui/Skeleton';
import { radius } from '../../theme/tokens';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nice = (s: string) => new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function LicenceScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const [info, setInfo] = useState<MyLicence | null>(null);
  const [editing, setEditing] = useState(false);
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setInfo(await getMyLicence());
    } catch (e) {
      setError(getErrorMessage(e, 'Could not load your licence. Pull back and try again.'));
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const pick = async (camera: boolean) => {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError(camera ? 'Allow camera access to take a photo of your licence.' : 'Allow photo access to choose your licence.');
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets?.[0]) {
      setPhoto(res.assets[0].uri);
      setError('');
    }
  };

  const submit = async () => {
    if (number.trim().length < 7) return setError('Enter your licence number as printed on the card.');
    if (!expiry) return setError('Choose the expiry date shown on your licence.');
    if (!photo) return setError('Add a clear photo of the front of your licence.');
    setSaving(true);
    setError('');
    try {
      await submitLicence(number.trim(), iso(expiry), photo);
      setEditing(false);
      setPhoto(null);
      setNumber('');
      setExpiry(null);
      await load();
    } catch (e) {
      setError(getErrorMessage(e, 'Could not send your licence. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  const tomorrow = new Date(Date.now() + 86400000);
  const state = info?.status ?? 'none';
  const showForm = editing || state === 'none' || state === 'rejected' || state === 'expired';

  const banner = {
    pending: { icon: 'time-outline', tone: 'primary', title: 'Being checked', text: 'We are checking your licence. This usually takes a few hours. We will notify you.' },
    approved: { icon: 'checkmark-circle', tone: 'success', title: 'Approved', text: 'You can book any vehicle.' },
    rejected: { icon: 'close-circle', tone: 'error', title: 'Not accepted', text: info?.rejection_reason || 'Add a clearer photo of your licence.' },
    expired: { icon: 'alert-circle', tone: 'error', title: 'Expired', text: 'Add your renewed licence to keep booking.' },
  } as const;
  const b = state !== 'none' ? banner[state] : null;
  const toneColor = b ? (colors as any)[b.tone] : colors.primary;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <BackButton onPress={() => navigation.goBack()} />
          <AppText variant="display" style={styles.title}>Driving licence</AppText>
          <AppText color="textSecondary" style={styles.sub}>
            Owners hand over their vehicle only to licensed riders. We check your licence once, and keep the photo private.
          </AppText>

          {!info && !error ? <Skeleton height={110} /> : null}

          {b ? (
            <View style={[styles.banner, { backgroundColor: colors.surface, borderColor: toneColor }]}>
              <Ionicons name={b.icon as any} size={26} color={toneColor} />
              <View style={styles.bannerText}>
                <AppText variant="bodyStrong">{b.title}</AppText>
                <AppText variant="caption" color="textSecondary">{b.text}</AppText>
                {info?.number ? (
                  <AppText variant="caption" color="textSecondary" style={styles.meta}>
                    {info.number}{info.expiry_date ? `  ·  Valid until ${nice(info.expiry_date)}` : ''}
                  </AppText>
                ) : null}
              </View>
            </View>
          ) : null}

          {info && !showForm ? (
            <Button title="Add a different licence" variant="secondary" onPress={() => setEditing(true)} style={styles.again} />
          ) : null}

          {info && showForm ? (
            <View style={styles.form}>
              <TextField
                label="Licence number"
                placeholder="KA01 20190012345"
                value={number}
                onChangeText={(t) => { setNumber(t.toUpperCase()); setError(''); }}
                autoCapitalize="characters"
                autoCorrect={false}
              />

              <AppText variant="label" color="textSecondary" style={styles.label}>Expiry date</AppText>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowPicker(true)}
                style={[styles.dateBtn, { backgroundColor: colors.inputBg, borderColor: colors.border }]}
              >
                <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
                <AppText style={styles.dateText} color={expiry ? 'text' : 'textSecondary'}>{expiry ? nice(iso(expiry)) : 'Choose date'}</AppText>
              </Pressable>
              {showPicker ? (
                <DateTimePicker
                  value={expiry ?? tomorrow}
                  mode="date"
                  minimumDate={tomorrow}
                  onChange={(_, d) => { setShowPicker(Platform.OS === 'ios'); if (d) { setExpiry(d); setError(''); } }}
                />
              ) : null}

              <AppText variant="label" color="textSecondary" style={styles.label}>Photo of the front</AppText>
              {photo ? (
                <Image source={{ uri: photo }} style={[styles.preview, { borderColor: colors.border }]} resizeMode="cover" />
              ) : (
                <View style={[styles.placeholder, { borderColor: colors.border, backgroundColor: colors.inputBg }]}>
                  <Ionicons name="card-outline" size={34} color={colors.textSecondary} />
                  <AppText variant="caption" color="textSecondary" style={styles.tip}>Lay the card flat. Make sure the number and date are readable.</AppText>
                </View>
              )}
              <View style={styles.photoBtns}>
                <Button title="Take photo" icon="camera" variant="secondary" onPress={() => pick(true)} style={styles.half} />
                <Button title="Choose photo" icon="images" variant="secondary" onPress={() => pick(false)} style={styles.half} />
              </View>

              {error ? <AppText variant="caption" color="error" style={styles.error}>{error}</AppText> : null}
              <Button title="Send for checking" onPress={submit} loading={saving} style={styles.cta} />
              {editing ? <Button title="Cancel" variant="ghost" onPress={() => { setEditing(false); setError(''); }} /> : null}
            </View>
          ) : error ? <AppText variant="caption" color="error" style={styles.error}>{error}</AppText> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40 },
  title: { marginTop: 20 },
  sub: { marginTop: 8, marginBottom: 20 },
  banner: { flexDirection: 'row', padding: 16, borderRadius: radius.lg, borderWidth: 1.5, alignItems: 'flex-start' },
  bannerText: { flex: 1, marginLeft: 12 },
  meta: { marginTop: 6 },
  again: { marginTop: 16 },
  form: { marginTop: 20 },
  label: { marginBottom: 6, marginTop: 4 },
  dateBtn: { flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1, marginBottom: 12 },
  dateText: { marginLeft: 10 },
  preview: { height: 190, borderRadius: radius.lg, borderWidth: 1 },
  placeholder: { height: 150, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  tip: { textAlign: 'center', marginTop: 8 },
  photoBtns: { flexDirection: 'row', gap: 12, marginTop: 12 },
  half: { flex: 1 },
  error: { marginTop: 12 },
  cta: { marginTop: 20 },
});
