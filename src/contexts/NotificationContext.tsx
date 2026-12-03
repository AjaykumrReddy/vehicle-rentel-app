import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getAuthToken } from '../utils/storage';
import { getNotifications } from '../api/notificationService';
import { getNavigationRef } from '../services/authInterceptor';
import { registerForPush, routeForNotification } from '../services/push';

type Banner = { title: string; body: string; data: any } | null;

type Ctx = {
  unread: number;
  banner: Banner;
  dismissBanner: () => void;
  openBanner: () => void;
  openFromData: (data: any) => void;
  refreshUnread: () => Promise<void>;
  /** Call right after a successful login. */
  onLoggedIn: () => Promise<void>;
  clear: () => void;
};

const NotificationContext = createContext<Ctx | null>(null);

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
};

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [unread, setUnread] = useState(0);
  const [banner, setBanner] = useState<Banner>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshUnread = useCallback(async () => {
    if (!(await getAuthToken())) return setUnread(0);
    try {
      setUnread((await getNotifications()).unread);
    } catch {
      // Badge is a nicety
    }
  }, []);

  const dismissBanner = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setBanner(null);
  }, []);

  const openFromData = useCallback((data: any) => {
    const target = routeForNotification(data);
    const nav = getNavigationRef();
    if (target && nav) (nav as any).navigate(target.name, target.params);
  }, []);

  const openBanner = useCallback(() => {
    if (banner) openFromData(banner.data);
    dismissBanner();
  }, [banner, openFromData, dismissBanner]);

  const onLoggedIn = useCallback(async () => {
    await registerForPush();
    await refreshUnread();
  }, [refreshUnread]);

  const clear = useCallback(() => {
    setUnread(0);
    dismissBanner();
  }, [dismissBanner]);

  useEffect(() => {
    // Returning users: make sure this device is still registered
    (async () => {
      if (await getAuthToken()) onLoggedIn();
    })();

    const received = Notifications.addNotificationReceivedListener((n) => {
      const { title, body, data } = n.request.content;
      setBanner({ title: title ?? '', body: body ?? '', data });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setBanner(null), 5000);
      refreshUnread();
    });

    const tapped = Notifications.addNotificationResponseReceivedListener((r) => {
      openFromData(r.notification.request.content.data);
    });

    // App opened by tapping a notification while it was closed. The navigator needs a moment to mount.
    Notifications.getLastNotificationResponseAsync().then((r) => {
      if (r) setTimeout(() => openFromData(r.notification.request.content.data), 1200);
    });

    const appState = AppState.addEventListener('change', (s) => s === 'active' && refreshUnread());

    return () => {
      received.remove();
      tapped.remove();
      appState.remove();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [onLoggedIn, refreshUnread, openFromData]);

  return (
    <NotificationContext.Provider value={{ unread, banner, dismissBanner, openBanner, openFromData, refreshUnread, onLoggedIn, clear }}>
      {children}
    </NotificationContext.Provider>
  );
}
