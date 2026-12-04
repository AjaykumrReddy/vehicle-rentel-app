import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { CATEGORIES, createReport } from '../../api/supportService';
import { getErrorMessage } from '../../utils/errors';
import { pickPhoto } from '../../utils/pickPhoto';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import { radius } from '../../theme/tokens';

export default function ReportScreen({ navigation, route }: { navigation: any; route: any }) {
  const { colors } = useTheme();
  const bookingId: string | null = route.params?.bookingId ?? null;
  const [category, setCategory] = useState<string | null>(route.params?.category ?? null);
  const [message, setMessage] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const add = async (camera: boolean) => {
    try {
      const uri = await pickPhoto(camera);
      if (uri) setPhotos((p) => [...p, uri].slice(0, 4));
      setError('');
    } catch (e: any) { setError(e.message); }
  };

  const send = async () => {
    if (!category) return setError('Choose what the problem is about.');
    if (message.trim().length < 10) return setError('Describe what happened in a few words (at least 10 characters).');
    setSending(true);
    setError('');
    try {
      await createReport(category, message.trim(), bookingId, photos);
      setSent(true);
    } catch (e) {
      setError(getErrorMessage(e, 'Could not send your report. Check your connection and try again.'));
    } finally { setSending(false); }
  };

  if (sent) {
    return (
      <SafeAreaView style={[styles.container, styles.center, { backgroundColor: colors.background }]}>
        <Ionicons name="checkmark-circle" size={64} color={colors.success} />
        <AppText variant="title" style={styles.doneTitle}>Report sent</AppText>
        <AppText color="textSecondary" style={styles.doneText}>We will review it and reply in Help and support. You will get a notification.</AppText>
        <Button title="Done" onPress={() => navigation.goBack()} style={{ alignSelf: 'stretch' }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <View style={styles.top}>
          <BackButton onPress={() => navigation.goBack()} />
          <AppText variant="title" style={styles.title}>Report a problem</AppText>
          {bookingId ? <AppText variant="caption" color="textSecondary">About a booking you are part of. We will look at its chat and trip photos.</AppText> : null}
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <AppText variant="bodyStrong" style={styles.label}>What is it about?</AppText>
          <View style={styles.chips}>
            {CATEGORIES.map((c) => {
              const on = category === c.key;
              return (
                <Pressable key={c.key} onPress={() => setCategory(c.key)} accessibilityRole="button" accessibilityState={{ selected: on }}
                  style={[styles.chip, { backgroundColor: on ? colors.primary : colors.surface, borderColor: on ? colors.primary : colors.border }]}>
                  <AppText variant="caption" style={{ color: on ? colors.onPrimary : colors.text }}>{c.label}</AppText>
                </Pressable>
              );
            })}
          </View>

          <TextField label="What happened?" placeholder="Say what happened, when, and what you want us to do" value={message} onChangeText={setMessage} multiline numberOfLines={5} maxLength={1500} style={{ minHeight: 120, textAlignVertical: 'top' }} />

          <AppText variant="bodyStrong" style={styles.label}>Photos (up to 4)</AppText>
          <View style={styles.photos}>
            {photos.map((u, i) => (
              <Pressable key={u} onPress={() => setPhotos((p) => p.filter((_, j) => j !== i))} accessibilityLabel="Remove photo">
                <Image source={{ uri: u }} style={styles.thumb} />
                <View style={[styles.x, { backgroundColor: colors.error }]}><Ionicons name="close" size={12} color="#fff" /></View>
              </Pressable>
            ))}
          </View>
          {photos.length < 4 ? (
            <View style={styles.row}>
              <Button title="Take photo" icon="camera-outline" variant="secondary" onPress={() => add(true)} style={styles.half} />
              <Button title="Choose" icon="images-outline" variant="secondary" onPress={() => add(false)} style={styles.half} />
            </View>
          ) : null}

          {error ? <AppText color="error" style={styles.err}>{error}</AppText> : null}
          <Button title="Send report" onPress={send} loading={sending} style={styles.send} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  top: { paddingHorizontal: 20, paddingTop: 8 },
  title: { marginTop: 12, marginBottom: 4 },
  content: { padding: 20, paddingBottom: 40 },
  label: { marginBottom: 10, marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  thumb: { width: 76, height: 76, borderRadius: radius.md },
  x: { position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  err: { marginTop: 14 },
  send: { marginTop: 20 },
  doneTitle: { marginTop: 16 },
  doneText: { textAlign: 'center', marginVertical: 12 },
});
