import api from './axios';

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  data: { type?: string; bookingId?: string; role?: 'owner' | 'renter' } | null;
  read: boolean;
  created_at: string;
};

export const registerPushToken = async (token: string, platform: string) =>
  (await api.post('/notifications/token', { token, platform })).data;

export const removePushToken = async (token: string) =>
  (await api.delete('/notifications/token', { data: { token } })).data;

export const getNotifications = async (): Promise<{ unread: number; items: AppNotification[] }> =>
  (await api.get('/notifications/')).data;

export const markNotificationsRead = async (ids?: string[]) =>
  (await api.post('/notifications/read', { ids: ids ?? null })).data;
