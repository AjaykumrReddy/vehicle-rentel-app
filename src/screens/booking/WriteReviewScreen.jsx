import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { createReview } from '../../api/reviewService';
import { getErrorMessage } from '../../utils/errors';
import { useAlert } from '../../hooks/useAlert';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import StarRating from '../../components/ui/StarRating';

const LABELS = ['', 'Poor', 'Below average', 'Okay', 'Good', 'Excellent'];

/** route.params: { bookingId, role: 'renter' | 'owner', subject } — subject is the vehicle name or the renter's name. */
export default function WriteReviewScreen({ route, navigation }) {
  const { bookingId, role, subject } = route.params;
  const { colors } = useTheme();
  const { alertConfig, visible, hideAlert, showError, showSuccess } = useAlert();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const asRenter = role === 'renter';

  const submit = async () => {
    if (!rating) { showError('Choose a rating', 'Tap the stars to rate this trip.'); return; }
    setSaving(true);
    try {
      await createReview(bookingId, rating, comment);
      showSuccess('Thanks for your feedback', asRenter ? 'Your rating helps other renters choose.' : 'Your rating helps other owners decide.', [
        { text: 'Done', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      showError('Could not save rating', getErrorMessage(error, 'Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <BackButton onPress={() => navigation.goBack()} />
          <View style={styles.header}>
            <AppText variant="display">Rate your trip</AppText>
            <AppText color="textSecondary" style={styles.subtitle}>
              {asRenter ? `How was ${subject || 'the vehicle'} and its owner?` : `How was ${subject || 'the renter'}? Consider care of the vehicle and on-time return.`}
            </AppText>
          </View>

          <View style={styles.stars}>
            <StarRating value={rating} onChange={setRating} size={44} />
            <AppText variant="bodyStrong" color={rating ? 'text' : 'textSecondary'} style={styles.label}>{LABELS[rating] || 'Tap a star'}</AppText>
          </View>

          <TextField
            label="Comment"
            optional
            placeholder={asRenter ? 'Condition of the vehicle, pickup, communication…' : 'How the trip went…'}
            value={comment}
            onChangeText={setComment}
            multiline
            maxLength={500}
          />

          <Button title="Submit rating" onPress={submit} loading={saving} disabled={!rating} style={styles.cta} />
        </ScrollView>
      </KeyboardAvoidingView>

      {alertConfig && (
        <CustomAlert visible={visible} title={alertConfig.title} message={alertConfig.message} buttons={alertConfig.buttons} type={alertConfig.type} onClose={hideAlert} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32 },
  header: { marginTop: 24, marginBottom: 28 },
  subtitle: { marginTop: 8 },
  stars: { alignItems: 'center', marginBottom: 28 },
  label: { marginTop: 10 },
  cta: { marginTop: 24 },
});
