import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { registerPushToken, removePushToken } from '../api/notificationService';

const TOKEN_KEY = 'expo_push_token';

// We draw our own banner while the app is open, so the system one stays hidden
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Ask for permission and tell the server which device to notify. Never throws: push is optional. */
export async function registerForPush(): Promise<string | null> {
  try {
    if (!Device.isDevice) return null;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Trips and messages',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
      });
    }
    const current = await Notifications.getPermissionsAsync();
    let status = current.status;
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return null;

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? (Constants as any).easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    await registerPushToken(token, Platform.OS);
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return token;
  } catch (e) {
    // Most often Firebase is not set up for this build yet
    console.log('Push registration skipped:', (e as Error)?.message);
    return null;
  }
}

/** Call before clearing the login, so the next person on this phone does not get your alerts. */
export async function unregisterPush(): Promise<void> {
  try {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    if (token) {
      await removePushToken(token);
      await AsyncStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Logging out must not fail because of this
  }
}

type PushData = { type?: string; bookingId?: string; role?: 'owner' | 'renter' } | null | undefined;

/** Where a tapped notification should take the user. */
export function routeForNotification(data: PushData): { name: string; params?: any } | null {
  if (!data) return null;
  if (data.type === 'rating_received') return { name: 'Profile' };
  if (data.type === 'licence_reviewed') return { name: 'Licence' };
  if (data.type === 'vehicle_reviewed') return { name: 'Profile' };
  if (data.type === 'payout_paid') return { name: 'Payouts' };
  if (data.type === 'vehicle_submitted') return { name: 'VehicleReview' };
  if (data.type === 'licence_submitted') return { name: 'LicenceReview' };
  if (data.type === 'report_resolved') return { name: 'Support' };
  if (data.type === 'report_submitted') return { name: 'ReportsReview' };
  if (data.role === 'owner' && data.type !== 'chat_message') return { name: 'OwnerDashboard' };
  if (data.bookingId) return { name: 'BookingDetails', params: { booking: { id: data.bookingId } } };
  return null;
}
