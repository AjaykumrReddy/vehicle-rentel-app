import React from 'react';
import { Pressable, View, StyleSheet, Linking, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { calculateDistance, parsePoint } from '../../utils/mapUtils';
import { getVehicleIconName } from '../../utils/vehicle';
import { useTheme } from '../../contexts/ThemeContext';
import { radius } from '../../theme/tokens';
import AppText from '../ui/AppText';
import RatingBadge from '../ui/RatingBadge';
import Button from '../ui/Button';

const formatWalk = (meters) => {
  const minutes = Math.ceil(meters / (5000 / 60)); // ~5 km/h
  if (minutes < 60) return `${minutes} min walk`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min walk`;
};

export default function VehicleCard({ vehicle, onPress, userLocation, navigation }) {
  const { colors } = useTheme();
  const coords = vehicle.location ? parsePoint(vehicle.location) : null;

  let distanceText = '';
  if (userLocation && coords) {
    const meters = Number(calculateDistance(userLocation.latitude, userLocation.longitude, coords.latitude, coords.longitude));
    const d = meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
    distanceText = `${d} away  ·  ${formatWalk(meters)}`;
  }

  const openDirections = async () => {
    if (!coords) return;
    const { latitude, longitude } = coords;
    const web = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
    const native = Platform.OS === 'android'
      ? `geo:${latitude},${longitude}?q=${latitude},${longitude}(${encodeURIComponent(`${vehicle.brand} ${vehicle.model}`)})`
      : `http://maps.apple.com/?daddr=${latitude},${longitude}`;
    try {
      await Linking.openURL((await Linking.canOpenURL(native)) ? native : web);
    } catch (e) {
      Linking.openURL(web).catch(() => {});
    }
  };

  // Times decide availability and price, so the booking flow starts from Home with this vehicle's area.
  const checkTimes = () => {
    if (!coords) {
      navigation.navigate('Search');
      return;
    }
    navigation.navigate('Search', {
      selectedLocation: { latitude: coords.latitude, longitude: coords.longitude, name: `${vehicle.brand} ${vehicle.model}` },
    });
  };

  return (
    <View style={[styles.card, { borderBottomColor: colors.border }]}>
      <Pressable onPress={onPress} style={styles.main} accessibilityRole="button" accessibilityLabel={`${vehicle.brand} ${vehicle.model}, show on map`}>
        <View style={[styles.iconTile, { backgroundColor: colors.primarySoft }]}>
          <MaterialCommunityIcons name={getVehicleIconName(vehicle.vehicle_type)} size={26} color={colors.primary} />
        </View>
        <View style={styles.info}>
          <AppText variant="heading" numberOfLines={1}>{vehicle.brand} {vehicle.model}</AppText>
          {distanceText ? <AppText variant="caption" color="textSecondary">{distanceText}</AppText> : null}
          <RatingBadge average={vehicle.avg_rating} count={vehicle.review_count} />
          <View style={styles.statusRow}>
            <View style={[styles.dot, { backgroundColor: vehicle.available ? colors.success : colors.error }]} />
            <AppText variant="caption" color="textSecondary">{vehicle.available ? 'Available' : 'Not available'}</AppText>
            {vehicle.owner_name ? <AppText variant="caption" color="textSecondary">{'  ·  '}{vehicle.owner_name}</AppText> : null}
          </View>
        </View>
      </Pressable>

      <View style={styles.actions}>
        <Button title="Directions" variant="secondary" icon="navigate" onPress={openDirections} style={styles.btn} />
        <Button title="Check times" onPress={checkTimes} style={styles.btn} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  main: { flexDirection: 'row', alignItems: 'center' },
  iconTile: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  info: { flex: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: { flex: 1, minHeight: 44, borderRadius: radius.md },
});
