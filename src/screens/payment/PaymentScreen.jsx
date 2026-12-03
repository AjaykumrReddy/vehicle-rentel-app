import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { useTheme } from '../../contexts/ThemeContext';
import PaymentService from '../../services/paymentService';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import BackButton from '../../components/ui/BackButton';
import StatusChip from '../../components/ui/StatusChip';
import { formatDateTime, formatINR } from '../../utils/format';
import { getVehicleIconName } from '../../utils/vehicle';
import { radius } from '../../theme/tokens';

export default function PaymentScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { booking } = route.params;
  const [paymentStatus, setPaymentStatus] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        setPaymentStatus(await PaymentService.getPaymentStatus(booking.booking_id || booking.id));
      } catch {
        // Status is informational; the pay button still works without it.
      }
    })();
  }, []);

  const paid = paymentStatus?.status === 'PAID';
  const fees = [
    ['Rental', booking.base_amount],
    ['Security deposit', booking.security_deposit],
    ['Platform fee', booking.platform_fee],
  ].filter(([, v]) => v != null);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <AppText variant="title" style={styles.title}>Payment</AppText>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.vehicleRow}>
            <View style={[styles.vehicleIcon, { backgroundColor: colors.primarySoft }]}>
              <MaterialCommunityIcons name={getVehicleIconName(booking.vehicle?.vehicle_type)} size={26} color={colors.primary} />
            </View>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">{booking.vehicle?.brand} {booking.vehicle?.model}</AppText>
              <AppText variant="caption" color="textSecondary">{formatDateTime(booking.start_time)} → {formatDateTime(booking.end_time)}</AppText>
            </View>
            {paymentStatus ? <StatusChip label={paid ? 'Paid' : 'Unpaid'} tone={paid ? 'success' : 'warning'} /> : null}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText variant="heading" style={styles.cardTitle}>Price details</AppText>
          {fees.map(([label, value]) => (
            <View key={label} style={styles.row}>
              <AppText color="textSecondary">{label}</AppText>
              <AppText variant="bodyStrong">{formatINR(value)}</AppText>
            </View>
          ))}
          <View style={[styles.row, styles.total, { borderTopColor: colors.border }]}>
            <AppText variant="bodyStrong">Total</AppText>
            <AppText variant="heading" color="primary">{formatINR(booking.total_amount)}</AppText>
          </View>
        </View>

        <View style={styles.secure}>
          <Ionicons name="lock-closed" size={16} color={colors.textSecondary} />
          <AppText variant="caption" color="textSecondary" style={styles.secureText}>
            Secure payment by Cashfree. Pay with UPI, cards, wallets or net banking.
          </AppText>
        </View>
      </ScrollView>

      {!paid ? (
        <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
          <Button title={`Pay ${formatINR(booking.total_amount)}`} onPress={() => navigation.navigate('WebViewPayment', { booking })} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 12 },
  title: { marginTop: 16 },
  content: { padding: 20 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 16, marginBottom: 14 },
  cardTitle: { marginBottom: 10 },
  vehicleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  vehicleIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  total: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 8, paddingTop: 14 },
  secure: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
  secureText: { marginLeft: 8, flex: 1 },
  footer: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth },
});
