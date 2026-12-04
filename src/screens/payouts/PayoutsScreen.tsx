import React, { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { getMyPayouts, MyPayouts, savePayoutAccount } from '../../api/payoutService';
import { getErrorMessage } from '../../utils/errors';
import { formatINR } from '../../utils/format';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import Skeleton from '../../components/ui/Skeleton';
import { radius } from '../../theme/tokens';

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function PayoutsScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const [data, setData] = useState<MyPayouts | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [method, setMethod] = useState<'upi' | 'bank'>('upi');
  const [upi, setUpi] = useState('');
  const [holder, setHolder] = useState('');
  const [acct, setAcct] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await getMyPayouts());
    } catch (e) {
      setError(getErrorMessage(e, 'Could not load your payouts. Pull down to try again.'));
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await savePayoutAccount(method === 'upi' ? { method, upi_id: upi.trim() } : { method, account_holder: holder.trim(), account_number: acct, ifsc: ifsc.trim().toUpperCase() });
      setEditing(false);
      setUpi(''); setHolder(''); setAcct(''); setIfsc('');
      await load();
    } catch (e) {
      setError(getErrorMessage(e, 'Could not save these details. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  const showForm = editing || (data && !data.account);

  const Stat = ({ label, value, tone }: { label: string; value: number; tone?: string }) => (
    <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <AppText variant="caption" color="textSecondary">{label}</AppText>
      <AppText variant="title" style={tone ? { color: tone } : undefined}>{formatINR(value)}</AppText>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.primary} />}
        >
          <BackButton onPress={() => navigation.goBack()} />
          <AppText variant="display" style={styles.title}>Payouts</AppText>
          <AppText color="textSecondary" style={styles.sub}>
            Your share of each finished trip is paid {data ? `${data.hold_hours} hours` : 'a day'} after the trip ends, to the account below.
          </AppText>

          {!data && !error ? <Skeleton height={120} /> : null}

          {data ? (
            <>
              <View style={styles.stats}>
                <Stat label="Ready to be paid" value={data.available} tone={data.available > 0 ? colors.success : undefined} />
                <Stat label="Waiting period" value={data.on_hold} />
              </View>
              <AppText variant="caption" color="textSecondary" style={styles.paid}>Paid so far: {formatINR(data.paid_total)}</AppText>

              <AppText variant="heading" style={styles.h}>Where we pay you</AppText>
              {data.account && !editing ? (
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Ionicons name={data.account.method === 'upi' ? 'phone-portrait-outline' : 'business-outline'} size={22} color={colors.primary} />
                  <View style={styles.cardText}>
                    <AppText variant="bodyStrong">{data.account.method === 'upi' ? 'UPI' : 'Bank account'}</AppText>
                    <AppText color="textSecondary">{data.account.label}</AppText>
                    {data.account.holder ? <AppText variant="caption" color="textSecondary">{data.account.holder}</AppText> : null}
                  </View>
                  <Pressable onPress={() => setEditing(true)} hitSlop={10} accessibilityRole="button">
                    <AppText variant="bodyStrong" color="primary">Change</AppText>
                  </Pressable>
                </View>
              ) : null}

              {showForm ? (
                <View style={[styles.card, styles.form, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.tabs}>
                    {(['upi', 'bank'] as const).map((m) => (
                      <Pressable
                        key={m}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: method === m }}
                        onPress={() => { setMethod(m); setError(''); }}
                        style={[styles.tab, { backgroundColor: method === m ? colors.primary : colors.inputBg }]}
                      >
                        <AppText variant="bodyStrong" color={method === m ? 'onPrimary' : 'text'}>{m === 'upi' ? 'UPI' : 'Bank account'}</AppText>
                      </Pressable>
                    ))}
                  </View>
                  {method === 'upi' ? (
                    <TextField label="UPI ID" placeholder="name@bank" value={upi} onChangeText={setUpi} autoCapitalize="none" autoCorrect={false} />
                  ) : (
                    <>
                      <TextField label="Account holder name" placeholder="As on the bank account" value={holder} onChangeText={setHolder} autoCapitalize="words" />
                      <TextField label="Account number" value={acct} onChangeText={(t) => setAcct(t.replace(/\D/g, '').slice(0, 18))} keyboardType="number-pad" />
                      <TextField label="IFSC code" placeholder="HDFC0001234" value={ifsc} onChangeText={(t) => setIfsc(t.toUpperCase().slice(0, 11))} autoCapitalize="characters" autoCorrect={false} />
                    </>
                  )}
                  {error ? <AppText variant="caption" color="error">{error}</AppText> : null}
                  <Button title="Save details" onPress={save} loading={saving} style={styles.save} />
                  {editing && data.account ? <Button title="Cancel" variant="ghost" onPress={() => { setEditing(false); setError(''); }} /> : null}
                </View>
              ) : null}

              {!showForm && error ? <AppText variant="caption" color="error" style={styles.err}>{error}</AppText> : null}

              <AppText variant="heading" style={styles.h}>Recent trips</AppText>
              {data.trips.length === 0 ? (
                <AppText color="textSecondary">Finished trips will show up here with what you earn.</AppText>
              ) : data.trips.map((t) => (
                <View key={t.booking_id} style={[styles.row, { borderBottomColor: colors.border }]}>
                  <View style={styles.rowText}>
                    <AppText variant="bodyStrong">{t.vehicle}</AppText>
                    <AppText variant="caption" color="textSecondary">
                      {day(t.done_at)}{t.status === 'no_show' ? ' · Renter did not show up' : ''} · {t.released ? 'Ready to be paid' : 'In waiting period'}
                    </AppText>
                  </View>
                  <AppText variant="bodyStrong">{formatINR(t.amount)}</AppText>
                </View>
              ))}

              {data.history.length > 0 ? (
                <>
                  <AppText variant="heading" style={styles.h}>Payments to you</AppText>
                  {data.history.map((p) => (
                    <View key={p.id} style={[styles.row, { borderBottomColor: colors.border }]}>
                      <View style={styles.rowText}>
                        <AppText variant="bodyStrong">{formatINR(p.amount)}</AppText>
                        <AppText variant="caption" color="textSecondary">{day(p.paid_at)} · {p.trips} {p.trips === 1 ? 'trip' : 'trips'} · {p.destination}</AppText>
                        <AppText variant="caption" color="textSecondary">Reference {p.reference}</AppText>
                      </View>
                    </View>
                  ))}
                </>
              ) : null}
            </>
          ) : error ? <AppText variant="caption" color="error">{error}</AppText> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40 },
  title: { marginTop: 20 },
  sub: { marginTop: 8, marginBottom: 20 },
  stats: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, padding: 14, borderRadius: radius.lg, borderWidth: 1 },
  paid: { marginTop: 10 },
  h: { marginTop: 28, marginBottom: 12 },
  card: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: radius.lg, borderWidth: 1 },
  cardText: { flex: 1, marginLeft: 12 },
  form: { flexDirection: 'column', alignItems: 'stretch' },
  tabs: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  tab: { flex: 1, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  save: { marginTop: 12 },
  err: { marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  rowText: { flex: 1, paddingRight: 12 },
});
