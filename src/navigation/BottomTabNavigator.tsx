import React from 'react';
import { View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';
import { fonts } from '../theme/tokens';
import SearchScreen from '../screens/common/SearchScreen';
import MyBookingsScreen from '../screens/booking/MyBookingsScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import OwnerDashboardScreen from '../screens/owner/OwnerDashboardScreen';
import { useUserType } from '../hooks/useUserType';

const Tab = createBottomTabNavigator();

type IconName = keyof typeof Ionicons.glyphMap;

// Route names stay the same (other screens navigate to them by name); labels and icons are what people see.
const ALL_TABS: { name: string; label: string; icon: IconName; iconActive: IconName; component: React.ComponentType<any> }[] = [
  { name: 'Search', label: 'Home', icon: 'search-outline', iconActive: 'search', component: SearchScreen },
  { name: 'Host', label: 'Host', icon: 'speedometer-outline', iconActive: 'speedometer', component: OwnerDashboardScreen },
  { name: 'MyBookings', label: 'Trips', icon: 'car-sport-outline', iconActive: 'car-sport', component: MyBookingsScreen },
  { name: 'Profile', label: 'Profile', icon: 'person-outline', iconActive: 'person', component: ProfileScreen },
];

// Renters see Home, owners see Host, people who do both see both. Everyone has Trips (what they rent) and Profile.
const tabsFor = (type: string) => ALL_TABS.filter((t) => (t.name === 'Search' ? type !== 'owner' : t.name === 'Host' ? type !== 'rider' : true));

export default function BottomTabNavigator() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { type, refresh } = useUserType();
  if (!type) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  const TABS = tabsFor(type);

  return (
    <Tab.Navigator
      key={type}
      screenListeners={{ focus: () => { refresh(); } }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 8),
          height: 56 + Math.max(insets.bottom, 8),
        },
        tabBarLabelStyle: { fontSize: 12, fontFamily: fonts.semibold },
      }}
    >
      {TABS.map((t) => (
        <Tab.Screen
          key={t.name}
          name={t.name}
          component={t.component}
          options={{
            tabBarLabel: t.label,
            tabBarIcon: ({ focused, color }) => <Ionicons name={focused ? t.iconActive : t.icon} size={23} color={color} />,
          }}
        />
      ))}
    </Tab.Navigator>
  );
}
