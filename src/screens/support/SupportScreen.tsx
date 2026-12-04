import React, { useCallback, useState } from 'react';
import { Linking, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../contexts/ThemeContext';
import { getMyReports, getSupportInfo, Report, SupportInfo, CATEGORIES } from '../../api/supportService';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import BackButton from '../../components/ui/BackButton';
import { radius } from '../../theme/tokens';

export default function SupportScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const [info, setInfo] = useState<SupportInfo | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [i, r] = await Promise.allSettled([getSupportInfo(), getMyReports()]);
    if (i.status === 'fulfilled') setInfo(i.value);
    if (r.status === 'fulfilled') setReports(r.value);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const label = (k: string) => CATEGORIES.find((c) => c.key === k)?.label ?? k;
  const when = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <BackButton onPress={() => navigation.goBack()} />
        <AppText variant="title" style={styles.title}>Help and support</AppText>
      </View>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.primary} />}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText variant="heading">Had a problem with a trip?</AppText>
          <AppText color="textSecondary" style={styles.gap}>Tell us what happened and add photos. We review the booking, chat and trip photos, then reply here.</AppText>
          <Button title="Report a problem" icon="flag-outline" onPress={() => navigation.navigate('Report', {})} />
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText variant="heading">Contact us</AppText>
          {info?.email || info?.phone ? (
            <>
              {info.hours ? <AppText color="textSecondary" style={styles.gap}>{info.hours}</AppText> : null}
              {info.email ? <Button title={info.email} icon="mail-outline" variant="secondary" onPress={() => Linking.openURL(`mailto:${info.email}?subject=Vaahi%20support`)} style={styles.gap} /> : null}
              {info.phone ? <Button title={info.phone} icon="call-outline" variant="secondary" onPress={() => Linking.openURL(`tel:${info.phone}`)} style={styles.gap} /> : null}
            </>
          ) : (
            <AppText color="textSecondary" style={styles.gap}>Use Report a problem above and we will get back to you here.</AppText>
          )}
        </View>

        <AppText variant="heading" style={styles.section}>Your reports</AppText>
        {reports.length === 0 ? <AppText color="textSecondary">You have not sent any reports.</AppText> : reports.map((r) => (
          <View key={r.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.row}>
              <AppText variant="bodyStrong" style={{ flex: 1 }}>{label(r.category)}</AppText>
              <AppText variant="caption" color={r.status === 'resolved' ? 'success' : 'textSecondary'}>{r.status === 'resolved' ? 'Reviewed' : 'In review'}</AppText>
            </View>
            <AppText variant="caption" color="textSecondary">{when(r.created_at)}</AppText>
            <AppText style={styles.gap}>{r.message}</AppText>
            {r.admin_note ? <View style={[styles.note, { backgroundColor: colors.primarySoft }]}><AppText variant="caption" color="textSecondary">Our reply</AppText><AppText>{r.admin_note}</AppText></View> : null}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { paddingHorizontal: 20, paddingTop: 8 },
  title: { marginTop: 12, marginBottom: 4 },
  content: { padding: 20, paddingBottom: 40 },
  card: { padding: 16, borderRadius: radius.lg, borderWidth: 1, marginBottom: 16 },
  gap: { marginTop: 8, marginBottom: 12 },
  section: { marginTop: 8, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center' },
  note: { padding: 12, borderRadius: radius.md },
});
