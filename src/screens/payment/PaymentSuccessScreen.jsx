import React from 'react';
import { View, StyleSheet, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import { formatDateTime, formatINR } from '../../utils/format';
import { radius } from '../../theme/tokens';

export default function PaymentSuccessScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { booking, paymentData } = route.params;

  useFocusEffect(
    React.useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
      return () => subscription.remove();
    }, [])
  );

  const rows = [
    ['Vehicle', `${booking.vehicle?.brand ?? ''} ${booking.vehicle?.model ?? ''}`.trim()],
    ['Pick-up', formatDateTime(booking.start_time)],
    ['Return', formatDateTime(booking.end_time)],
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={[styles.icon, { backgroundColor: colors.success + '1F' }]}>
          <Ionicons name="checkmark" size={44} color={colors.success} />
        </View>
        <AppText variant="title" style={styles.center}>Booking confirmed</AppText>
        <AppText color="textSecondary" style={[styles.center, styles.subtitle]}>
          Your payment went through. The owner has been notified.
        </AppText>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {rows.map(([label, value]) => (
            <View key={label} style={styles.row}>
              <AppText color="textSecondary">{label}</AppText>
              <AppText variant="bodyStrong" style={styles.value}>{value}</AppText>
            </View>
          ))}
          <View style={[styles.row, styles.total, { borderTopColor: colors.border }]}>
            <AppText variant="bodyStrong">Amount paid</AppText>
            <AppText variant="heading" color="primary">{formatINR(booking.total_amount)}</AppText>
          </View>
        </View>

        {paymentData?.cashfree_payment_id ? (
          <AppText variant="caption" color="textSecondary" style={styles.center}>
            Payment ID {paymentData.cashfree_payment_id}
          </AppText>
        ) : null}
      </View>

      <View style={styles.footer}>
        <Button
          title="View my trips"
          onPress={() => navigation.reset({ index: 1, routes: [{ name: 'MainTabs' }, { name: 'MyBookings' }] })}
        />
        <Button
          title="Back to home"
          variant="ghost"
          onPress={() => navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] })}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center' },
  icon: { width: 88, height: 88, borderRadius: 44, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  center: { textAlign: 'center' },
  subtitle: { marginTop: 8, marginBottom: 28 },
  card: { width: '100%', borderRadius: radius.lg, borderWidth: 1, padding: 16, marginBottom: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  value: { flex: 1, textAlign: 'right', marginLeft: 16 },
  total: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 8, paddingTop: 14 },
  footer: { padding: 20, gap: 4 },
});
