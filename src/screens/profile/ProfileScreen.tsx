import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { getUserData, clearAuthData, getAuthToken } from '../../utils/storage';
import { unregisterPush } from '../../services/push';
import { useNotifications } from '../../contexts/NotificationContext';
import { getUserVehicles } from '../../api/authService';
import { getMyRatings } from '../../api/reviewService';
import { deleteMyAccount } from '../../api/supportService';
import { getErrorMessage } from '../../utils/errors';
import api from '../../api/axios';
import ProfileHeader from '../../components/ProfileComponents/ProfileHeader';
import MyVehiclesSection from '../../components/ProfileComponents/MyVehiclesSection';
import ProfileMenu from '../../components/ProfileComponents/ProfileMenu';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import Skeleton from '../../components/ui/Skeleton';
import AppText from '../../components/ui/AppText';
import { useTheme } from '../../contexts/ThemeContext';
import { useAlert } from '../../hooks/useAlert';

export default function ProfileScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const { alertConfig, visible, hideAlert, showWarning, showError } = useAlert();
  const { clear: clearNotifications } = useNotifications();
  const [userData, setUserData] = useState<any>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [ratings, setRatings] = useState<any>(null);

  const load = useCallback(async () => {
    setUserData(await getUserData());
    try {
      const token = await getAuthToken();
      if (token) {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        setVehicles(await getUserVehicles());
        setRatings(await getMyRatings());
      }
    } catch {
      // Keep whatever we already have; the list is not critical for the profile.
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleLogout = () => {
    showWarning('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          await unregisterPush();
          await clearAuthData();
          clearNotifications();
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        },
      },
    ]);
  };

  const handleDeleteAccount = async () => {
    try {
      await deleteMyAccount();
      await unregisterPush().catch(() => {});
      await clearAuthData();
      clearNotifications();
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
    } catch (e) {
      showError('Could not delete your account', getErrorMessage(e, 'Try again in a moment.'));
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.top}>
        <AppText variant="title">Profile</AppText>
      </View>
      {!userData ? (
        <View style={styles.skeleton}>
          <Skeleton height={64} style={{ marginBottom: 16 }} />
          <Skeleton height={140} style={{ marginBottom: 16 }} />
          <Skeleton height={160} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        >
          <ProfileHeader userData={userData} vehicleCount={vehicles.length} ratings={ratings} />
          <MyVehiclesSection
            vehicles={vehicles}
            onAddVehicle={() => navigation.navigate('AddVehicle')}
            onVehicleDeleted={(id) => setVehicles((prev) => prev.filter((v) => v.id !== id))}
            navigation={navigation}
          />
          <ProfileMenu navigation={navigation} onLogout={handleLogout} onDeleteAccount={handleDeleteAccount} />
        </ScrollView>
      )}

      {alertConfig && (
        <CustomAlert
          visible={visible}
          title={alertConfig.title}
          message={alertConfig.message}
          buttons={alertConfig.buttons}
          type={alertConfig.type}
          onClose={hideAlert}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { paddingHorizontal: 20, paddingTop: 12 },
  skeleton: { padding: 20 },
});
