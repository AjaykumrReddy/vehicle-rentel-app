import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import AppText from '../ui/AppText';
import { radius } from '../../theme/tokens';

export default function DashboardTabBar({ tabs, activeTab, onTabPress }) {
  const { colors } = useTheme();
  return (
    <View style={styles.bar}>
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onTabPress(tab.id)}
            style={[styles.tab, { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border }]}
          >
            <AppText variant="label" color={active ? 'onPrimary' : 'textSecondary'}>
              {tab.title}{tab.count ? ` ${tab.count}` : ''}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  tab: { paddingHorizontal: 14, height: 36, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
