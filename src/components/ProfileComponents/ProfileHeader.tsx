import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import AppText from '../ui/AppText';
import RatingBadge from '../ui/RatingBadge';
import { fonts } from '../../theme/tokens';

interface Props {
  userData: any;
  vehicleCount: number;
  ratings?: { as_host: { average: number; count: number }; as_renter: { average: number; count: number } } | null;
}

const initials = (name?: string) =>
  name ? name.trim().split(/\s+/).slice(0, 2).map((n) => n[0]).join('').toUpperCase() : 'U';

export default function ProfileHeader({ userData, vehicleCount, ratings }: Props) {
  const { colors } = useTheme();
  const isOwner = userData.user_type === 'owner' || vehicleCount > 0;

  return (
    <View style={styles.wrap}>
      <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
        <AppText style={[styles.avatarText, { color: colors.onPrimary }]}>{initials(userData.full_name)}</AppText>
      </View>
      <View style={styles.info}>
        <AppText variant="title" numberOfLines={1}>{userData.full_name || 'Your profile'}</AppText>
        {userData.phone_number ? (
          <AppText color="textSecondary">+91 {userData.phone_number}</AppText>
        ) : null}
        {userData.email ? (
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>{userData.email}</AppText>
        ) : null}
        {ratings && (ratings.as_host.count > 0 || ratings.as_renter.count > 0) ? (
          <View style={styles.ratings}>
            {ratings.as_host.count > 0 ? (
              <View style={styles.ratingItem}>
                <AppText variant="caption" color="textSecondary">Host </AppText>
                <RatingBadge average={ratings.as_host.average} count={ratings.as_host.count} />
              </View>
            ) : null}
            {ratings.as_renter.count > 0 ? (
              <View style={styles.ratingItem}>
                <AppText variant="caption" color="textSecondary">Renter </AppText>
                <RatingBadge average={ratings.as_renter.average} count={ratings.as_renter.count} />
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
      {isOwner ? (
        <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
          <AppText variant="caption" color="primary" style={styles.badgeText}>Host</AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.bold, fontSize: 22 },
  info: { flex: 1, marginLeft: 16 },
  ratings: { flexDirection: 'row', marginTop: 4 },
  ratingItem: { flexDirection: 'row', alignItems: 'center', marginRight: 14 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontFamily: fonts.bold },
});
