import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getSignupIntent } from '../../utils/storage';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { sendOTP, registerUser } from '../../api/authService';
import { getErrorMessage } from '../../utils/errors';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import { radius } from '../../theme/tokens';

type UserType = 'rider' | 'owner';

const ROLES: { type: UserType; icon: keyof typeof Ionicons.glyphMap; title: string; desc: string }[] = [
  { type: 'rider', icon: 'car-sport', title: 'Rent a vehicle', desc: 'Book bikes, scooters and cars' },
  { type: 'owner', icon: 'cash', title: 'Rent out mine', desc: 'Earn from your own vehicle' },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignupScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const [userType, setUserType] = useState<UserType | null>(null);
  useEffect(() => { getSignupIntent().then((i) => { if (i === 'rider' || i === 'owner') setUserType((cur) => cur ?? i); }); }, []);
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; email?: string; form?: string }>({});

  const validate = () => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Enter your full name.';
    if (!/^[6-9]\d{9}$/.test(phoneNumber)) next.phone = 'Enter a valid 10-digit mobile number.';
    if (email && !EMAIL_REGEX.test(email)) next.email = 'Enter a valid email address.';
    if (!userType) next.form = 'Choose how you want to use the app.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSignup = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      // Step 1: create the (unverified) user
      const registerData = await registerUser({
        phone_number: phoneNumber,
        full_name: name.trim(),
        email: email.trim() || null,
        user_type: userType as UserType,
      });
      // Step 2: send the one-time code
      await sendOTP(phoneNumber);
      // Step 3: verify it
      navigation.navigate('OTPVerification', {
        mobile: `+91${phoneNumber}`,
        phoneNumber,
        userId: registerData.id,
        name: name.trim(),
        email: email.trim(),
        userType,
        isSignup: true,
      });
    } catch (err: any) {
      setErrors({ form: getErrorMessage(err, 'Could not create your account. Try again.') });
    } finally {
      setLoading(false);
    }
  };

  const clear = (key: keyof typeof errors) => errors[key] && setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={'padding'} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <BackButton onPress={() => navigation.goBack()} />

          <View style={styles.header}>
            <AppText variant="display">Create your account</AppText>
            <AppText color="textSecondary" style={styles.subtitle}>You can change how you use the app later.</AppText>
          </View>

          <View style={styles.roles}>
            {ROLES.map((r) => {
              const selected = userType === r.type;
              return (
                <Pressable
                  key={r.type}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => { setUserType(r.type); clear('form'); }}
                  style={[
                    styles.role,
                    {
                      backgroundColor: selected ? colors.primarySoft : colors.surface,
                      borderColor: selected ? colors.primary : colors.border,
                      borderWidth: selected ? 1.5 : 1,
                    },
                  ]}
                >
                  <View style={[styles.roleIcon, { backgroundColor: selected ? colors.primary : colors.primarySoft }]}>
                    <Ionicons name={r.icon} size={20} color={selected ? colors.onPrimary : colors.primary} />
                  </View>
                  <AppText variant="bodyStrong" style={styles.roleTitle}>{r.title}</AppText>
                  <AppText variant="caption" color="textSecondary">{r.desc}</AppText>
                </Pressable>
              );
            })}
          </View>

          <TextField
            label="Full name"
            placeholder="As on your driving licence"
            value={name}
            onChangeText={(t) => { setName(t); clear('name'); }}
            autoCapitalize="words"
            textContentType="name"
            error={errors.name}
          />
          <TextField
            label="Mobile number"
            prefix="+91"
            placeholder="98765 43210"
            value={phoneNumber}
            onChangeText={(t) => { setPhoneNumber(t.replace(/\D/g, '').slice(0, 10)); clear('phone'); }}
            keyboardType="phone-pad"
            maxLength={10}
            error={errors.phone}
          />
          <TextField
            label="Email"
            optional
            placeholder="you@example.com"
            value={email}
            onChangeText={(t) => { setEmail(t); clear('email'); }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={errors.email}
          />

          {errors.form ? (
            <View style={[styles.formError, { backgroundColor: colors.errorSoft }]}>
              <Ionicons name="alert-circle" size={18} color={colors.error} />
              <AppText variant="caption" color="error" style={styles.formErrorText}>{errors.form}</AppText>
            </View>
          ) : null}

          <Button title="Continue" onPress={handleSignup} loading={loading} style={styles.cta} />

          <View style={styles.footer}>
            <AppText color="textSecondary">Already have an account? </AppText>
            <Pressable onPress={() => navigation.navigate('Login')} hitSlop={10} accessibilityRole="link">
              <AppText variant="bodyStrong" color="primary">Log in</AppText>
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
  content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32 },
  header: { marginTop: 24, marginBottom: 24 },
  subtitle: { marginTop: 8 },
  roles: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  role: { flex: 1, borderRadius: radius.lg, padding: 14 },
  roleIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  roleTitle: { marginBottom: 2 },
  formError: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.md, marginBottom: 8 },
  formErrorText: { marginLeft: 8, flex: 1 },
  cta: { marginTop: 8 },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 24 },
});
