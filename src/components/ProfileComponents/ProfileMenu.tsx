import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getMyLicence, MyLicence } from '../../api/licenceService';
import { Alert, Pressable, StyleSheet, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { enableBoth, useUserType } from '../../hooks/useUserType';
import AppText from '../ui/AppText';
import { radius } from '../../theme/tokens';

interface Props {
  navigation: any;
  onLogout: () => void;
  onDeleteAccount: () => void;
}

type Row = { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle: string; onPress: () => void; badge?: number };

export default function ProfileMenu({ navigation, onLogout, onDeleteAccount }: Props) {
  const { colors, isDarkMode, toggleTheme } = useTheme();
  const { unread } = useNotifications();
  const [licence, setLicence] = useState<MyLicence | null>(null);
  const { type } = useUserType();
  useFocusEffect(useCallback(() => { getMyLicence().then(setLicence).catch(() => {}); }, []));
  const licenceText: Record<string, string> = { none: 'Needed to book a vehicle', pending: 'Being checked', approved: 'Approved', rejected: 'Not accepted. Add it again', expired: 'Expired. Add your renewed licence' };

  const rows: Row[] = [
    { icon: 'card-outline', title: 'Driving licence', subtitle: licenceText[licence?.status ?? 'none'], onPress: () => navigation.navigate('Licence'), badge: licence && ['none', 'rejected', 'expired'].includes(licence.status) ? 1 : 0 },
    { icon: 'notifications-outline', title: 'Notifications', subtitle: unread ? `${unread} new` : 'Updates about your trips', onPress: () => navigation.navigate('Notifications'), badge: unread },
    { icon: 'receipt-outline', title: 'My trips', subtitle: 'Bookings you have made', onPress: () => navigation.navigate('MyBookings') },
    ...(type === 'rider' ? [{ icon: 'add-circle-outline' as const, title: 'Rent out your vehicle', subtitle: 'List a bike, scooter or car and earn', onPress: () => navigation.navigate('AddVehicle') }] : []),
    ...(type === 'owner' ? [{ icon: 'search-outline' as const, title: 'Rent a vehicle', subtitle: 'Also book rides with this account', onPress: async () => { try { await enableBoth(); navigation.navigate('Search'); } catch { Alert.alert('Could not switch', 'Check your connection and try again.'); } } }] : []),
    ...(licence?.is_admin ? [
      { icon: 'shield-checkmark-outline' as const, title: 'Review licences', subtitle: 'Approve renters', onPress: () => navigation.navigate('LicenceReview') },
      { icon: 'cash-outline' as const, title: 'Payouts due', subtitle: 'Pay owners and record it', onPress: () => navigation.navigate('PayoutsDue') },
      { icon: 'car-sport-outline' as const, title: 'Review vehicles', subtitle: 'Check documents and plates', onPress: () => navigation.navigate('VehicleReview') },
      { icon: 'flag-outline' as const, title: 'Review reports', subtitle: 'Problems reported by users', onPress: () => navigation.navigate('ReportsReview') },
    ] : []),
    ...(type !== 'rider' ? [{ icon: 'wallet-outline' as const, title: 'Payouts', subtitle: 'Your earnings and where we pay you', onPress: () => navigation.navigate('Payouts') }] : []),
    ...(type !== 'rider' ? [{ icon: 'speedometer-outline' as const, title: 'Host dashboard', subtitle: 'Requests and earnings from your vehicles', onPress: () => navigation.navigate('Host') }] : []),
    { icon: 'help-buoy-outline', title: 'Help and support', subtitle: 'Report a problem or contact us', onPress: () => navigation.navigate('Support') },
  ];

  const confirmDelete = () => Alert.alert(
    'Delete your account?',
    'Your name, phone number, licence, payout details and vehicles are removed. This cannot be undone. Booking and payment records stay, without your name.',
    [{ text: 'Keep account', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onDeleteAccount }],
  );

  return (
    <View style={styles.wrap}>
      <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {rows.map((row, i) => (
          <Pressable
            key={row.title}
            accessibilityRole="button"
            onPress={row.onPress}
            style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}
          >
            <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name={row.icon} size={20} color={colors.primary} />
            </View>
            <View style={styles.text}>
              <AppText variant="bodyStrong">{row.title}</AppText>
              <AppText variant="caption" color="textSecondary">{row.subtitle}</AppText>
            </View>
            {row.badge ? <View style={[styles.dot, { backgroundColor: colors.error }]} /> : null}
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </Pressable>
        ))}
        <View style={[styles.row, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="moon-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.text}>
            <AppText variant="bodyStrong">Dark mode</AppText>
          </View>
          <Switch
            value={isDarkMode}
            onValueChange={toggleTheme}
            trackColor={{ false: colors.border, true: colors.primary }}
            accessibilityLabel="Dark mode"
          />
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onLogout}
        style={[styles.logout, { backgroundColor: colors.errorSoft }]}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.error} />
        <AppText variant="bodyStrong" color="error" style={styles.logoutText}>Log out</AppText>
      </Pressable>

      <View style={styles.legal}>
        <Pressable onPress={() => navigation.navigate('Legal', { page: 'terms' })} hitSlop={8}><AppText variant="caption" color="primary">Terms of use</AppText></Pressable>
        <Pressable onPress={() => navigation.navigate('Legal', { page: 'privacy' })} hitSlop={8}><AppText variant="caption" color="primary">Privacy policy</AppText></Pressable>
        <Pressable onPress={confirmDelete} hitSlop={8}><AppText variant="caption" color="error">Delete account</AppText></Pressable>
      </View>

      <AppText variant="caption" color="textSecondary" style={styles.version}>Vaahi · Version 1.0.0</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 },
  group: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, marginLeft: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 52, borderRadius: radius.md, marginTop: 20 },
  logoutText: { marginLeft: 8 },
  legal: { flexDirection: 'row', justifyContent: 'center', gap: 22, marginTop: 20 },
  version: { textAlign: 'center', marginTop: 20 },
});
