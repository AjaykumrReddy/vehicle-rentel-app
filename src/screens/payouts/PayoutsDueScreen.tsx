import React, { useCallback, useState } from 'react';
import { FlatList, KeyboardAvoidingView, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../contexts/ThemeContext';
import { DueOwner, getPayoutsDue, markPayoutPaid } from '../../api/payoutService';
import { getErrorMessage } from '../../utils/errors';
import { formatINR } from '../../utils/format';
import { useAlert } from '../../hooks/useAlert';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton from '../../components/ui/Skeleton';
import { radius } from '../../theme/tokens';

export default function PayoutsDueScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const { alertConfig, visible, hideAlert, showError, showSuccess } = useAlert();
  const [items, setItems] = useState<DueOwner[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [paying, setPaying] = useState<string | null>(null);
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await getPayoutsDue());
    } catch (e) {
      setItems([]);
      showError('Could not load', getErrorMessage(e, 'Only admin accounts can see payouts.'));
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const confirm = async (o: DueOwner) => {
    setBusy(true);
    try {
      await markPayoutPaid(o.owner_id, reference.trim(), o.amount);
      setPaying(null);
      setReference('');
      showSuccess('Recorded', `${formatINR(o.amount)} marked as paid to ${o.name}. They have been notified.`);
      await load();
    } catch (e) {
      showError('Could not record', getErrorMessage(e, 'Try again.'));
      await load();
    } finally {
      setBusy(false);
    }
  };

  const destination = (o: DueOwner) => {
    const a = o.account;
    if (!a) return null;
    return a.method === 'upi' ? `UPI: ${a.upi_id}` : `${a.holder}\nA/c ${a.account_number}\nIFSC ${a.ifsc}`;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <View style={styles.top}>
        <BackButton onPress={() => navigation.goBack()} />
        <AppText variant="title" style={styles.title}>Payouts due</AppText>
        <AppText variant="caption" color="textSecondary">Pay each owner from your bank or UPI app, then record the transfer here.</AppText>
      </View>
      {items === null ? (
        <View style={styles.list}><Skeleton height={200} /></View>
      ) : (
        <FlatList
          keyboardShouldPersistTaps="handled"
          data={items}
          keyExtractor={(i) => i.owner_id}
          contentContainerStyle={items.length ? styles.list : styles.emptyWrap}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="wallet-outline" title="Nothing to pay" message="Owners appear here once their finished trips pass the waiting period." />}
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <AppText variant="heading">{item.name}</AppText>
              <AppText variant="caption" color="textSecondary">{item.phone} · {item.trips} {item.trips === 1 ? 'trip' : 'trips'}</AppText>
              <AppText variant="display" style={styles.amount}>{formatINR(item.amount)}</AppText>

              {item.account ? (
                <AppText selectable style={[styles.dest, { backgroundColor: colors.inputBg }]}>{destination(item)}</AppText>
              ) : (
                <AppText variant="caption" color="error">This owner has not added payout details. They cannot be paid yet.</AppText>
              )}

              {item.account && paying === item.owner_id ? (
                <View style={styles.pay}>
                  <TextField label="UPI reference or UTR" placeholder="From your payment confirmation" value={reference} onChangeText={setReference} autoCapitalize="characters" autoCorrect={false} />
                  <View style={styles.row}>
                    <Button title="Back" variant="ghost" onPress={() => { setPaying(null); setReference(''); }} style={styles.half} />
                    <Button title="Mark as paid" onPress={() => confirm(item)} loading={busy} disabled={reference.trim().length < 4} style={styles.half} />
                  </View>
                </View>
              ) : item.account ? (
                <Button title="I have paid this" variant="secondary" onPress={() => setPaying(item.owner_id)} style={styles.btn} />
              ) : null}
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
  title: { marginTop: 12, marginBottom: 4 },
  list: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 },
  emptyWrap: { flexGrow: 1, justifyContent: 'center' },
  card: { padding: 14, borderRadius: radius.lg, borderWidth: 1, marginBottom: 16 },
  amount: { marginVertical: 8 },
  dest: { padding: 12, borderRadius: radius.md, lineHeight: 22 },
  btn: { marginTop: 14 },
  pay: { marginTop: 14 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
});
