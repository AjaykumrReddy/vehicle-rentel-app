import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { AppNotification, getNotifications, markNotificationsRead } from '../../api/notificationService';
import AppText from '../../components/ui/AppText';
import BackButton from '../../components/ui/BackButton';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { radius } from '../../theme/tokens';

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  paid: 'card-outline',
  trip_started: 'car-sport-outline',
  trip_completed: 'checkmark-circle-outline',
  wait_extended: 'time-outline',
  no_show: 'close-circle-outline',
  cancelled_by_renter: 'close-circle-outline',
  auto_refunded: 'cash-outline',
  unpaid_expired: 'hourglass-outline',
  pickup_reminder: 'alarm-outline',
  return_overdue: 'alert-circle-outline',
  rating_received: 'star-outline',
};

const ago = (iso: string) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

export default function NotificationsScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const { openFromData, refreshUnread } = useNotifications();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await getNotifications();
      setItems(res.items);
      if (res.unread > 0) {
        await markNotificationsRead();
        refreshUnread();
      }
    } catch {
      setItems((prev) => prev ?? []);
    }
  }, [refreshUnread]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.top}>
        <BackButton onPress={() => navigation.goBack()} />
        <AppText variant="title" style={styles.title}>Notifications</AppText>
      </View>
      {items === null ? (
        <View style={styles.list}>
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} height={72} style={{ marginBottom: 12 }} />)}
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(n) => n.id}
          contentContainerStyle={items.length ? styles.list : styles.emptyWrap}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          ListEmptyComponent={<EmptyState icon="notifications-outline" title="Nothing yet" message="Updates about your trips and requests will show up here." />}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => openFromData(item.data)}
              style={[styles.card, { backgroundColor: colors.surface, borderColor: item.read ? colors.border : colors.primary }]}
            >
              <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name={ICONS[item.data?.type ?? ''] ?? 'notifications-outline'} size={20} color={colors.primary} />
              </View>
              <View style={styles.text}>
                <AppText variant="bodyStrong">{item.title}</AppText>
                <AppText variant="caption" color="textSecondary" style={styles.body}>{item.body}</AppText>
                <AppText variant="caption" color="textSecondary">{ago(item.created_at)}</AppText>
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { paddingHorizontal: 20, paddingTop: 8 },
  title: { marginTop: 12, marginBottom: 12 },
  list: { paddingHorizontal: 20, paddingBottom: 24 },
  emptyWrap: { flexGrow: 1, justifyContent: 'center' },
  card: { flexDirection: 'row', padding: 14, borderRadius: radius.lg, borderWidth: 1, marginBottom: 12 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, marginLeft: 14 },
  body: { marginTop: 2, marginBottom: 6 },
});
