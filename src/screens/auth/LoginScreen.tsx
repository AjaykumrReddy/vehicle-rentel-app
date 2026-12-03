import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sendOTP } from '../../api/authService';
import { useTheme } from '../../contexts/ThemeContext';
import { getErrorMessage } from '../../utils/errors';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BrandMark from '../../components/ui/BrandMark';

const MOBILE_REGEX = /^[6-9]\d{9}$/;

export default function LoginScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (text: string) => {
    setMobile(text.replace(/\D/g, '').slice(0, 10));
    if (error) setError('');
  };

  const handleSendOTP = async () => {
    if (!MOBILE_REGEX.test(mobile)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await sendOTP(mobile);
      navigation.navigate('OTPVerification', { mobile: `+91${mobile}` });
    } catch (err: any) {
      setError(getErrorMessage(err, 'Could not send the code. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <BrandMark size={52} />

          <View style={styles.header}>
            <AppText variant="display">Log in</AppText>
            <AppText color="textSecondary" style={styles.subtitle}>
              Enter your mobile number and we will send you a one-time code.
            </AppText>
          </View>

          <TextField
            label="Mobile number"
            prefix="+91"
            placeholder="98765 43210"
            value={mobile}
            onChangeText={handleChange}
            keyboardType="phone-pad"
            maxLength={10}
            editable={!loading}
            error={error}
            returnKeyType="done"
            onSubmitEditing={handleSendOTP}
            autoFocus
          />

          <Button title="Get OTP" onPress={handleSendOTP} loading={loading} disabled={mobile.length < 10} />

          <View style={styles.footer}>
            <AppText color="textSecondary">New to Redi Rental? </AppText>
            <Pressable onPress={() => navigation.navigate('Signup')} hitSlop={10} accessibilityRole="link">
              <AppText variant="bodyStrong" color="primary">Create an account</AppText>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 40, paddingBottom: 24 },
  header: { marginTop: 32, marginBottom: 32 },
  subtitle: { marginTop: 10, maxWidth: 320 },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 28 },
});
