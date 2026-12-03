import React from 'react';
import { Animated, View, Pressable, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../ui/AppText';
import VehicleCard from './VehicleCard';
import { useTheme } from '../../contexts/ThemeContext';

export default function VehicleBottomSheet({ 
  bottomSheetAnim, 
  panResponder, 
  vehicles, 
  refreshing, 
  onRefresh, 
  onVehiclePress,
  lastGesture,
  BOTTOM_SHEET_MIN_HEIGHT,
  BOTTOM_SHEET_MAX_HEIGHT,
  userLocation,
  navigation
}) {
  const { colors } = useTheme();
  
  const expandBottomSheet = () => {
    lastGesture.current = BOTTOM_SHEET_MAX_HEIGHT;
    Animated.spring(bottomSheetAnim, {
      toValue: BOTTOM_SHEET_MAX_HEIGHT,
      useNativeDriver: false,
      tension: 100,
      friction: 8,
    }).start();
  };

  const collapseBottomSheet = () => {
    lastGesture.current = BOTTOM_SHEET_MIN_HEIGHT;
    Animated.spring(bottomSheetAnim, {
      toValue: BOTTOM_SHEET_MIN_HEIGHT,
      useNativeDriver: false,
      tension: 100,
      friction: 8,
    }).start();
  };

  return (
    <Animated.View style={[styles.bottomSheet, { height: bottomSheetAnim, backgroundColor: colors.surface }]}>
      <View style={[styles.bottomSheetHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]} {...panResponder.panHandlers}>
        <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
        <AppText variant="heading" style={styles.vehicleCount}>{vehicles.length} {vehicles.length === 1 ? 'vehicle' : 'vehicles'} nearby</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel="Expand or collapse the list" hitSlop={10} onPress={() => {
          if (lastGesture.current === BOTTOM_SHEET_MIN_HEIGHT) {
            expandBottomSheet();
          } else {
            collapseBottomSheet();
          }
        }}>
          <Animated.View style={{
            transform: [{
              rotate: bottomSheetAnim.interpolate({
                inputRange: [BOTTOM_SHEET_MIN_HEIGHT, BOTTOM_SHEET_MAX_HEIGHT],
                outputRange: ['0deg', '180deg'],
                extrapolate: 'clamp',
              })
            }]
          }}>
            <Ionicons name="chevron-up" size={22} color={colors.textSecondary} />
          </Animated.View>
        </Pressable>
      </View>
      
      <ScrollView
        style={styles.vehicleList}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {vehicles.length === 0 ? (
          <View style={styles.empty}>
            <AppText variant="bodyStrong">No vehicles in this area</AppText>
            <AppText variant="caption" color="textSecondary" style={styles.emptyText}>Try another vehicle type, or pull down to refresh.</AppText>
          </View>
        ) : null}
        {vehicles.map((vehicle) => (
          <VehicleCard 
            key={vehicle.id} 
            vehicle={vehicle} 
            onPress={() => onVehiclePress(vehicle)}
            userLocation={userLocation}
            navigation={navigation}
          />
        ))}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    backgroundColor: '#fff',
  },
  dragHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#ddd',
    borderRadius: 2,
    alignSelf: 'center',
  },
  vehicleCount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  collapseIcon: {
    fontSize: 16,
    color: '#666',
  },
  vehicleList: {
    flex: 1,
  },
  empty: { alignItems: 'center', padding: 32 },
  emptyText: { marginTop: 6, textAlign: 'center' },
});