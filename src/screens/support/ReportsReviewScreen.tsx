import React, { useCallback, useState } from 'react';
import { FlatList, Image, KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../contexts/ThemeContext';
import { CATEGORIES, getOpenReports, OpenReport, resolveReport } from '../../api/supportService';
import { getErrorMessage } from '../../utils/errors';
import { useAlert } from '../../hooks/useAlert';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import EmptyState from '../../components/ui/EmptyState';
import { radius } from '../../theme/tokens';

export default function ReportsReviewScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const { alertConfig, visible, hideAlert, showError } = useAlert();
  const [items, setItems] = useState<OpenReport[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setItems(await getOpenReports()); } catch (e) { setItems([]); showError('Could not load', getErrorMessage(e, 'Only admin accounts can see reports.')); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const resolve = async (id: string) => {
    setBusy(true);
    try { await resolveReport(id, note.trim()); setOpen(null); setNote(''); await load(); }
    catch (e) { showError('Could not save', getErrorMessage(e, 'Try again.')); }
    finally { setBusy(false); }
  };

  const strip = (urls: (string | null)[]) => (
    <ScrollView horizontal style={styles.strip}>{urls.filter(Boolean).map((u) => <Image key={u!} source={{ uri: u! }} style={styles.thumb} />)}</ScrollView>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={styles.top}>
          <BackButton onPress={() => navigation.goBack()} />
          <AppText variant="title" style={styles.title}>Reports</AppText>
        </View>
        <FlatList
          keyboardShouldPersistTaps="handled"
          data={items ?? []}
          keyExtractor={(r) => r.id}
          contentContainerStyle={items?.length ? styles.list : styles.emptyWrap}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.primary} />}
          ListEmptyComponent={items ? <EmptyState icon="flag-outline" title="No open reports" message="New problem reports from users show up here." /> : null}
          renderItem={({ item: r }) => (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <AppText variant="heading">{CATEGORIES.find((c) => c.key === r.category)?.label ?? r.category}</AppText>
              <AppText variant="caption" color="textSecondary">{r.reporter} · {r.phone}</AppText>
              <AppText style={styles.msg}>{r.message}</AppText>
              {r.photos.length ? strip(r.photos) : null}
              {r.booking ? (
                <View style={[styles.box, { backgroundColor: colors.inputBg }]}>
                  <AppText variant="bodyStrong">{r.booking.vehicle}</AppText>
                  <AppText variant="caption" color="textSecondary">Renter {r.booking.renter} · Owner {r.booking.owner} · {r.booking.status}{r.booking.deposit ? ` · deposit ${r.booking.deposit}` : ''}</AppText>
                  {r.booking.photos.pickup.length ? <><AppText variant="caption" style={styles.cap}>Pickup photos</AppText>{strip(r.booking.photos.pickup.map((p) => p.url))}</> : null}
                  {r.booking.photos.return.length ? <><AppText variant="caption" style={styles.cap}>Return photos</AppText>{strip(r.booking.photos.return.map((p) => p.url))}</> : null}
                </View>
              ) : null}
              {open === r.id ? (
                <View style={{ marginTop: 12 }}>
                  <TextField label="Reply to the reporter" placeholder="What you decided or did" value={note} onChangeText={setNote} multiline maxLength={500} />
                  <View style={styles.row}>
                    <Button title="Back" variant="ghost" onPress={() => { setOpen(null); setNote(''); }} style={styles.half} />
                    <Button title="Mark reviewed" onPress={() => resolve(r.id)} loading={busy} disabled={note.trim().length < 3} style={styles.half} />
                  </View>
                </View>
              ) : <Button title="Reply and close" variant="secondary" onPress={() => setOpen(r.id)} style={styles.btn} />}
            </View>
          )}
        />
        {alertConfig && <CustomAlert visible={visible} title={alertConfig.title} message={alertConfig.message} buttons={alertConfig.buttons} type={alertConfig.type} onClose={hideAlert} />}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { paddingHorizontal: 20, paddingTop: 8 },
  title: { marginTop: 12, marginBottom: 4 },
  list: { padding: 20, paddingBottom: 40 },
  emptyWrap: { flexGrow: 1, justifyContent: 'center' },
  card: { padding: 14, borderRadius: radius.lg, borderWidth: 1, marginBottom: 16 },
  msg: { marginTop: 8 },
  strip: { marginTop: 10, flexGrow: 0 },
  thumb: { width: 84, height: 84, borderRadius: radius.md, marginRight: 8 },
  box: { padding: 12, borderRadius: radius.md, marginTop: 12 },
  cap: { marginTop: 8 },
  btn: { marginTop: 14 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
});
