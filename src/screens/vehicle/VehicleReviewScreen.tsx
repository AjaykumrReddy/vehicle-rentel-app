import React, { useCallback, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../contexts/ThemeContext';
import { getPendingVehicles, reviewVehicle, PendingVehicle, PlateCheck } from '../../api/verificationService';
import { getErrorMessage } from '../../utils/errors';
import { useAlert } from '../../hooks/useAlert';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import StatusChip, { Tone } from '../../components/ui/StatusChip';
import { radius } from '../../theme/tokens';

const CHECK: Record<string, { label: string; tone: Tone }> = {
  match: { label: 'matches', tone: 'success' },
  close: { label: 'one character off', tone: 'warning' },
  mismatch: { label: 'does not match', tone: 'danger' },
  unreadable: { label: 'not readable', tone: 'neutral' },
};

function Check({ title, check }: { title: string; check?: PlateCheck }) {
  const c = CHECK[check?.status ?? 'unreadable'];
  return (
    <View style={styles.checkRow}>
      <AppText variant="caption" style={styles.checkTitle}>{title}</AppText>
      <StatusChip label={c.label} tone={c.tone} />
      {check?.read?.length ? <AppText variant="caption" color="textSecondary" style={styles.read}>read: {check.read.join(', ')}</AppText> : null}
    </View>
  );
}

const Pic = ({ uri, label }: { uri: string | null; label: string }) => (
  <Pressable onPress={() => uri && Linking.openURL(uri)} style={styles.picWrap} accessibilityRole="imagebutton" accessibilityLabel={`Open ${label}`}>
    {uri ? <Image source={{ uri }} style={styles.pic} resizeMode="cover" /> : <View style={[styles.pic, styles.noPic]}><AppText variant="caption" color="textSecondary">Unavailable</AppText></View>}
    <AppText variant="caption" color="textSecondary">{label}</AppText>
  </Pressable>
);

export default function VehicleReviewScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const { alertConfig, visible, hideAlert, showError } = useAlert();
  const [items, setItems] = useState<PendingVehicle[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await getPendingVehicles());
    } catch (e) {
      setItems([]);
      showError('Could not load', getErrorMessage(e, 'Only admin accounts can review vehicles.'));
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const decide = async (item: PendingVehicle, approve: boolean) => {
    if (!approve && !reason.trim()) return showError('Add a reason', 'Tell the owner what to fix, for example "RC photo is cut off".');
    setBusy(item.vehicle_id);
    try {
      await reviewVehicle(item.vehicle_id, approve, reason.trim());
      setItems((prev) => (prev || []).filter((i) => i.vehicle_id !== item.vehicle_id));
      setRejecting(null);
      setReason('');
    } catch (e) {
      showError('Could not save', getErrorMessage(e, 'Try again.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <View style={styles.top}>
        <BackButton onPress={() => navigation.goBack()} />
        <AppText variant="title" style={styles.title}>Vehicles to review</AppText>
      </View>
      {items === null ? (
        <View style={styles.list}><Skeleton height={300} /></View>
      ) : (
        <FlatList
          keyboardShouldPersistTaps="handled"
          data={items}
          keyExtractor={(i) => i.vehicle_id}
          contentContainerStyle={items.length ? styles.list : styles.emptyWrap}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="checkmark-done-outline" title="All caught up" message="No vehicles are waiting for a check." />}
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <AppText variant="heading">{item.name}</AppText>
              <AppText style={styles.plate}>{item.license_plate}</AppText>
              <AppText variant="caption" color="textSecondary">Owner: {item.owner_name}, {item.owner_phone}</AppText>
              <AppText variant="caption" color="textSecondary">Insurance valid until {item.insurance_expiry ?? 'not given'}</AppText>

              <View style={styles.checks}>
                <Check title="Plate in photos" check={item.ocr?.photo} />
                <Check title="Plate on RC" check={item.ocr?.rc} />
                {item.ocr?.ocr === false ? <AppText variant="caption" color="textSecondary">Automatic reading is off. Compare by eye.</AppText> : null}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pics}>
                {item.plate_photos.map((u, i) => <Pic key={u} uri={u} label={`Plate photo ${i + 1}`} />)}
                <Pic uri={item.rc_url} label="RC" />
                <Pic uri={item.insurance_url} label="Insurance" />
              </ScrollView>
              <AppText variant="caption" color="textSecondary">Tap a picture to open it full size.</AppText>

              {rejecting === item.vehicle_id ? (
                <View style={styles.reject}>
                  <TextField label="Reason" placeholder="RC photo is cut off" value={reason} onChangeText={setReason} />
                  <View style={styles.row}>
                    <Button title="Back" variant="ghost" onPress={() => { setRejecting(null); setReason(''); }} style={styles.half} />
                    <Button title="Reject" onPress={() => decide(item, false)} loading={busy === item.vehicle_id} style={styles.half} />
                  </View>
                </View>
              ) : (
                <View style={styles.row}>
                  <Button title="Reject" variant="secondary" onPress={() => setRejecting(item.vehicle_id)} style={styles.half} />
                  <Button title="Approve" onPress={() => decide(item, true)} loading={busy === item.vehicle_id} style={styles.half} />
                </View>
              )}
            </View>
          )}
        />
      )}
      {alertConfig && <CustomAlert visible={visible} title={alertConfig.title} message={alertConfig.message} buttons={alertConfig.buttons} type={alertConfig.type} onClose={hideAlert} />}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { paddingHorizontal: 20, paddingTop: 8 },
  title: { marginTop: 12, marginBottom: 12 },
  list: { paddingHorizontal: 20, paddingBottom: 24 },
  emptyWrap: { flexGrow: 1, justifyContent: 'center' },
  card: { padding: 14, borderRadius: radius.lg, borderWidth: 1, marginBottom: 16 },
  plate: { fontSize: 22, fontWeight: '700', letterSpacing: 1.5, marginVertical: 6 },
  checks: { marginTop: 12, gap: 8 },
  checkRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  checkTitle: { width: 100 },
  read: { flexBasis: '100%' },
  pics: { gap: 12, paddingVertical: 12 },
  picWrap: { width: 150 },
  pic: { width: 150, height: 110, borderRadius: radius.md, marginBottom: 4 },
  noPic: { backgroundColor: '#00000010', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 12, marginTop: 14 },
  half: { flex: 1 },
  reject: { marginTop: 12 },
});
