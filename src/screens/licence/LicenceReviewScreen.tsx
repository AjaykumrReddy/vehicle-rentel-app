import React, { useCallback, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Image, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../contexts/ThemeContext';
import { getPendingLicences, reviewLicence, PendingLicence } from '../../api/licenceService';
import { getErrorMessage } from '../../utils/errors';
import { useAlert } from '../../hooks/useAlert';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import { radius } from '../../theme/tokens';

export default function LicenceReviewScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const { alertConfig, visible, hideAlert, showError } = useAlert();
  const [items, setItems] = useState<PendingLicence[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await getPendingLicences());
    } catch (e) {
      setItems([]);
      showError('Could not load', getErrorMessage(e, 'Only admin accounts can review licences.'));
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const decide = async (item: PendingLicence, approve: boolean) => {
    if (!approve && !reason.trim()) return showError('Add a reason', 'Tell the renter what to fix, for example "Photo is blurry".');
    setBusy(item.user_id);
    try {
      await reviewLicence(item.user_id, approve, reason.trim());
      setItems((prev) => (prev || []).filter((i) => i.user_id !== item.user_id));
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
        <AppText variant="title" style={styles.title}>Licences to review</AppText>
      </View>
      {items === null ? (
        <View style={styles.list}><Skeleton height={260} /></View>
      ) : (
        <FlatList
          keyboardShouldPersistTaps="handled"
          data={items}
          keyExtractor={(i) => i.user_id}
          contentContainerStyle={items.length ? styles.list : styles.emptyWrap}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="checkmark-done-outline" title="All caught up" message="No licences are waiting for a check." />}
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {item.photo_url ? <Image source={{ uri: item.photo_url }} style={styles.photo} resizeMode="contain" /> : (
                <View style={[styles.photo, styles.noPhoto]}><AppText color="textSecondary">Photo unavailable</AppText></View>
              )}
              <AppText variant="bodyStrong">{item.name}</AppText>
              <AppText variant="caption" color="textSecondary">{item.phone}</AppText>
              <AppText style={styles.number}>{item.licence_number}</AppText>
              <AppText variant="caption" color="textSecondary">Valid until {item.expiry_date}. Check that the number and date match the photo.</AppText>

              {rejecting === item.user_id ? (
                <View style={styles.reject}>
                  <TextField label="Reason" placeholder="Photo is blurry" value={reason} onChangeText={setReason} />
                  <View style={styles.row}>
                    <Button title="Back" variant="ghost" onPress={() => { setRejecting(null); setReason(''); }} style={styles.half} />
                    <Button title="Reject" onPress={() => decide(item, false)} loading={busy === item.user_id} style={styles.half} />
                  </View>
                </View>
              ) : (
                <View style={styles.row}>
                  <Button title="Reject" variant="secondary" onPress={() => setRejecting(item.user_id)} style={styles.half} />
                  <Button title="Approve" onPress={() => decide(item, true)} loading={busy === item.user_id} style={styles.half} />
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
  photo: { width: '100%', height: 220, borderRadius: radius.md, marginBottom: 12, backgroundColor: '#00000010' },
  noPhoto: { alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 20, fontWeight: '700', letterSpacing: 1, marginVertical: 8 },
  row: { flexDirection: 'row', gap: 12, marginTop: 14 },
  half: { flex: 1 },
  reject: { marginTop: 12 },
});
