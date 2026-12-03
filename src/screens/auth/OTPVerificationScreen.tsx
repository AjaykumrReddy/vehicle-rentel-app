import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sendOTP, verifyOTP } from '../../api/authService';
import { storeAuthData } from '../../utils/storage';
import { useTheme } from '../../contexts/ThemeContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { getErrorMessage } from '../../utils/errors';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import BackButton from '../../components/ui/BackButton';
import { fonts, radius } from '../../theme/tokens';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

const formatPhone = (phone: string): string => {
  if (phone.startsWith('+91') && phone.length >= 13) {
    const n = phone.slice(3);
    return `+91 ${n.slice(0, 5)} ${n.slice(5)}`;
  }
  return phone;
};

export default function OTPVerificationScreen({ navigation, route }: { navigation: any; route: any }) {
  const { colors } = useTheme();
  const { onLoggedIn } = useNotifications();
  const { mobile = '', phoneNumber = '' } = route.params || {};
  const phone: string = mobile || phoneNumber;

  const [otp, setOtp] = useState('');
  const [timer, setTimer] = useState(RESEND_SECONDS);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    const id = setInterval(() => setTimer((t) => (t > 0 ? t - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  const verify = async (code: string) => {
    if (code.length !== OTP_LENGTH || loading) return;
    setLoading(true);
    setError('');
    try {
      const digits = phone.replace('+91', '').replace(/\D/g, '');
      const authResponse = await verifyOTP(digits, code);
      await storeAuthData(authResponse);
      onLoggedIn();
      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    } catch (err: any) {
      setError(getErrorMessage(err, 'That code did not work. Try again.'));
      setOtp('');
      inputRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (text: string) => {
    const code = text.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setOtp(code);
    if (error) setError('');
    if (notice) setNotice('');
    if (code.length === OTP_LENGTH) {
      Keyboard.dismiss();
      verify(code);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setError('');
    try {
      await sendOTP(phone.replace('+91', '').replace(/\D/g, ''));
      setTimer(RESEND_SECONDS);
      setNotice('New code sent.');
    } catch (err: any) {
      setError(getErrorMessage(err, 'Could not resend the code. Try again.'));
    } finally {
      setResending(false);
    }
  };

  const boxes = Array.from({ length: OTP_LENGTH });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <BackButton onPress={() => navigation.goBack()} />

        <View style={styles.header}>
          <AppText variant="display">Enter the code</AppText>
          <AppText color="textSecondary" style={styles.subtitle}>
            We sent a 6-digit code to{' '}
            <AppText variant="bodyStrong">{formatPhone(phone)}</AppText>
          </AppText>
          <Pressable onPress={() => navigation.goBack()} hitSlop={10} accessibilityRole="link">
            <AppText variant="bodyStrong" color="primary" style={styles.change}>Change number</AppText>
          </Pressable>
        </View>

        {/* Six visible boxes; one hidden input captures the digits (also supports SMS autofill) */}
        <Pressable onPress={() => inputRef.current?.focus()} accessibilityLabel="One-time code">
          <View style={styles.boxes}>
            {boxes.map((_, i) => {
              const filled = i < otp.length;
              const active = i === Math.min(otp.length, OTP_LENGTH - 1) && !loading;
              return (
                <View
                  key={i}
                  style={[
                    styles.box,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: error ? colors.error : active ? colors.primary : colors.border,
                      borderWidth: active || error ? 1.5 : 1,
                    },
                  ]}
                >
                  <AppText style={styles.digit}>{filled ? otp[i] : ''}</AppText>
                </View>
              );
            })}
          </View>
          <TextInput
            ref={inputRef}
            value={otp}
            onChangeText={handleChange}
            keyboardType="number-pad"
            maxLength={OTP_LENGTH}
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            editable={!loading}
            autoFocus
            caretHidden
            style={styles.hiddenInput}
          />
        </Pressable>

        {error ? <AppText variant="caption" color="error" style={styles.message}>{error}</AppText> : null}
        {notice && !error ? <AppText variant="caption" color="success" style={styles.message}>{notice}</AppText> : null}

        <Button title="Verify" onPress={() => verify(otp)} loading={loading} disabled={otp.length !== OTP_LENGTH} style={styles.verify} />

        <View style={styles.resend}>
          {timer > 0 ? (
            <AppText color="textSecondary">Resend code in 0:{String(timer).padStart(2, '0')}</AppText>
          ) : (
            <Button title="Resend code" variant="ghost" onPress={handleResend} loading={resending} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 16, paddingBottom: 24 },
  header: { marginTop: 28, marginBottom: 32 },
  subtitle: { marginTop: 10 },
  change: { marginTop: 6 },
  boxes: { flexDirection: 'row', justifyContent: 'space-between' },
  box: { width: 48, height: 58, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  digit: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30 },
  hiddenInput: { position: 'absolute', opacity: 0, width: '100%', height: '100%' },
  message: { marginTop: 12 },
  verify: { marginTop: 24 },
  resend: { alignItems: 'center', marginTop: 20 },
});
