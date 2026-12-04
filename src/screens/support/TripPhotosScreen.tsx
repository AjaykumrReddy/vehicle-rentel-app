import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../contexts/ThemeContext';
import { addTripPhoto, getTripPhotos, TripPhotos } from '../../api/supportService';
import { getErrorMessage } from '../../utils/errors';
import { pickPhoto } from '../../utils/pickPhoto';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import BackButton from '../../components/ui/BackButton';
import { radius } from '../../theme/tokens';

export default function TripPhotosScreen({ navigation, route }: { navigation: any; route: any }) {
  const { colors } = useTheme();
  const bookingId: string = route.params.bookingId;
  const [photos, setPhotos] = useState<TripPhotos | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try { setPhotos(await getTripPhotos(bookingId)); } catch (e) { setError(getErrorMessage(e, 'Could not load the photos.')); }
  }, [bookingId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const add = async (stage: 'pickup' | 'return') => {
    setError('');
    try {
      const uri = await pickPhoto(true);
      if (!uri) return;
      setBusy(stage);
      await addTripPhoto(bookingId, stage, uri);
      await load();
    } catch (e: any) {
      setError(e?.response ? getErrorMessage(e, 'Could not save the photo.') : e.message);
    } finally { setBusy(null); }
  };

  const section = (stage: 'pickup' | 'return', title: string, hint: string) => (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <AppText variant="heading">{title}</AppText>
      <AppText variant="caption" color="textSecondary" style={styles.hint}>{hint}</AppText>
      <View style={styles.grid}>
        {(photos?.[stage] ?? []).map((p) => p.url ? <Image key={p.id} source={{ uri: p.url }} style={styles.thumb} /> : null)}
        {photos && photos[stage].length === 0 ? <AppText color="textSecondary">No photos yet.</AppText> : null}
      </View>
      <Button title="Take a photo" icon="camera-outline" variant="secondary" loading={busy === stage} onPress={() => add(stage)} />
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <BackButton onPress={() => navigation.goBack()} />
        <AppText variant="title" style={styles.title}>Trip photos</AppText>
        <AppText variant="caption" color="textSecondary">Both of you can add photos. They settle any disagreement about damage.</AppText>
      </View>
      {!photos && !error ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : (
        <ScrollView contentContainerStyle={styles.content}>
          {section('pickup', 'At pickup', 'Photograph all sides, the dashboard and any scratches before the trip starts.')}
          {section('return', 'At return', 'Take the same photos when the vehicle comes back.')}
          {error ? <AppText color="error">{error}</AppText> : null}
          <Button title="Report a problem" icon="flag-outline" variant="ghost" onPress={() => navigation.navigate('Report', { bookingId })} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { paddingHorizontal: 20, paddingTop: 8 },
  title: { marginTop: 12, marginBottom: 4 },
  content: { padding: 20, paddingBottom: 40 },
  card: { padding: 16, borderRadius: radius.lg, borderWidth: 1, marginBottom: 16 },
  hint: { marginTop: 2, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  thumb: { width: 88, height: 88, borderRadius: radius.md },
});
