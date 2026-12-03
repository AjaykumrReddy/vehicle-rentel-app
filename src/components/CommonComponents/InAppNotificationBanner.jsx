import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useInAppNotification } from '../../contexts/InAppNotificationContext';
import AppText from '../ui/AppText';
import { radius } from '../../theme/tokens';

export default function InAppNotificationBanner() {
  const { colors } = useTheme();
  const { currentNotification, dismissCurrentNotification } = useInAppNotification();

  if (!currentNotification) return null;

  const accent = currentNotification.type === 'booking_status' ? colors.success : colors.primary;

  return (
    <SafeAreaView edges={['top']} style={styles.container} pointerEvents="box-none">
      <Pressable
        accessibilityRole="alert"
        onPress={dismissCurrentNotification}
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <View style={[styles.icon, { backgroundColor: accent + '1F' }]}>
          <Ionicons name="notifications" size={18} color={accent} />
        </View>
        <View style={styles.content}>
          <AppText variant="bodyStrong" numberOfLines={1}>{currentNotification.title}</AppText>
          <AppText variant="caption" color="textSecondary" numberOfLines={2}>{currentNotification.body}</AppText>
        </View>
        <Pressable onPress={dismissCurrentNotification} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dismiss">
          <Ionicons name="close" size={20} color={colors.textSecondary} />
        </Pressable>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 0, left: 16, right: 16, zIndex: 1000 },
  card: { flexDirection: 'row', alignItems: 'center', padding: 12, marginTop: 8, borderRadius: radius.lg, borderWidth: 1, elevation: 6, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1, marginHorizontal: 12 },
});
