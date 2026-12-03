import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, Pressable, Image, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { searchVehicles, searchVehicleAvailability } from '../../api/vehicleService';
import { getErrorMessage } from '../../utils/errors';
import { getVehicleIconName } from '../../utils/vehicle';
import { formatINR, formatDistance, formatDateShort, formatHour, formatTime } from '../../utils/format';
import { radius } from '../../theme/tokens';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import BackButton from '../../components/ui/BackButton';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import RatingBadge from '../../components/ui/RatingBadge';

const parseLocal = (iso) => new Date(iso);

// "9 AM–12 PM, 2–6 PM" from a vehicle's free windows
const describeWindows = (windows = []) => {
  const fmt = (iso) => formatTime(iso).replace(':00', '');
  const parts = windows.slice(0, 2).map((w) => `${fmt(w.start)} – ${fmt(w.end)}`);
  const more = windows.length > 2 ? ` +${windows.length - 2} more` : '';
  return parts.join(', ') + more;
};

function VehicleResultCard({ item, onPress }) {
  const { colors } = useTheme();
  const photo = item.photos?.find((p) => p.is_primary) || item.photos?.[0];
  const distance = formatDistance(item.distance_meters);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.brand} ${item.model}, ${formatINR(item.hourly_rate)} per hour`}
      style={({ pressed }) => [styles.card, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.92 : 1 }]}
    >
      {photo ? (
        <Image source={{ uri: photo.photo_url }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.noImage, { backgroundColor: colors.primarySoft }]}>
          <MaterialCommunityIcons name={getVehicleIconName(item.vehicle_type)} size={64} color={colors.primary} />
        </View>
      )}
      <View style={styles.cardBody}>
        <View style={styles.cardInfo}>
          <AppText variant="heading" numberOfLines={1}>{item.brand} {item.model}</AppText>
          <View style={styles.meta}>
            <MaterialCommunityIcons name={getVehicleIconName(item.vehicle_type)} size={16} color={colors.textSecondary} />
            <AppText variant="caption" color="textSecondary" style={styles.metaText}>
              {[item.vehicle_type, distance].filter(Boolean).join('  ·  ')}
            </AppText>
          </View>
          <View style={styles.rating}><RatingBadge average={item.avg_rating} count={item.review_count} /></View>
        </View>
        <View style={styles.price}>
          <AppText variant="heading" color="primary">{formatINR(item.hourly_rate)}<AppText variant="caption" color="textSecondary">/hr</AppText></AppText>
          {item.daily_rate ? (
            <AppText variant="caption" color="textSecondary">{formatINR(item.daily_rate)}/day</AppText>
          ) : null}
        </View>
      </View>
      {item.free_windows?.length ? (
        <View style={[styles.windows, { borderTopColor: colors.border }]}>
          <Ionicons name="time-outline" size={16} color={colors.success} />
          <AppText variant="caption" color="success" style={styles.windowsText} numberOfLines={1}>
            Free {describeWindows(item.free_windows)}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

function ResultsSkeleton() {
  const { colors } = useTheme();
  return (
    <View style={styles.list}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Skeleton height={170} radius={0} />
          <View style={styles.cardBody}>
            <View style={styles.cardInfo}>
              <Skeleton width="60%" height={18} />
              <Skeleton width="40%" height={13} style={{ marginTop: 10 }} />
            </View>
            <Skeleton width={70} height={34} />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function VehicleResultsScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { location, startDate, endDate, radiusKm, mode, date, fromHour, toHour, windowLabel } = route.params;
  const dayMode = mode === 'day';
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchVehicles = useCallback(async () => {
    try {
      setError('');
      const data = dayMode
        ? await searchVehicleAvailability(location.latitude, location.longitude, date, fromHour, toHour, radiusKm)
        : await searchVehicles(location.latitude, location.longitude, new Date(startDate).toISOString(), new Date(endDate).toISOString(), radiusKm);
      setVehicles(data);
    } catch (err) {
      setVehicles([]);
      setError(getErrorMessage(err, 'We could not load vehicles. Try again.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [location.latitude, location.longitude, startDate, endDate, radiusKm, dayMode, date, fromHour, toHour]);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchVehicles();
  };

  const start = dayMode ? null : parseLocal(startDate);
  const end = dayMode ? null : parseLocal(endDate);
  const place = location.name?.split(',')[0] || 'Selected location';

  const header = (
    <View style={styles.header}>
      <BackButton onPress={() => navigation.goBack()} />
      <View style={styles.headerText}>
        <AppText variant="heading" numberOfLines={1}>{place}</AppText>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {dayMode
            ? `${formatDateShort(new Date(`${date}T12:00:00`))}  ·  ${windowLabel}`
            : `${formatDateShort(start)}, ${formatHour(start.getHours())}  →  ${formatDateShort(end)}, ${formatHour(end.getHours())}`}
        </AppText>
      </View>
    </View>
  );

  let body;
  if (loading) {
    body = <ResultsSkeleton />;
  } else if (error) {
    body = (
      <EmptyState icon="cloud-offline" title="Could not load vehicles" message={error} actionLabel="Try again" onAction={() => { setLoading(true); fetchVehicles(); }} />
    );
  } else {
    body = (
      <FlatList
        data={vehicles}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
        ListHeaderComponent={
          vehicles.length > 0 ? (
            <AppText variant="label" color="textSecondary" style={styles.count}>
              {vehicles.length} {vehicles.length === 1 ? 'vehicle' : 'vehicles'} available
            </AppText>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            icon="car-outline"
            title={dayMode ? 'No vehicles free that day' : 'No vehicles free then'}
            message={dayMode ? 'Try another date or time of day.' : 'Try a different time or a wider area, and we will check again.'}
            actionLabel="Change search"
            onAction={() => navigation.goBack()}
          />
        }
        renderItem={({ item }) => (
          <VehicleResultCard item={item} onPress={() => navigation.navigate('VehicleBooking', dayMode ? { vehicle: item, windows: item.free_windows } : { vehicle: item, startDate, endDate })} />
        )}
      />
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {header}
      {body}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, gap: 14 },
  headerText: { flex: 1 },
  list: { paddingHorizontal: 20, paddingBottom: 32 },
  count: { marginBottom: 12, marginLeft: 2 },
  card: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  image: { width: '100%', height: 170 },
  noImage: { alignItems: 'center', justifyContent: 'center' },
  cardBody: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  cardInfo: { flex: 1, paddingRight: 12 },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  metaText: { marginLeft: 6, textTransform: 'capitalize' },
  price: { alignItems: 'flex-end' },
  rating: { marginTop: 6 },
  windows: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  windowsText: { marginLeft: 6, flex: 1 },
});
