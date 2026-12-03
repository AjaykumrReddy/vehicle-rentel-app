import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';
import { fonts } from '../theme/tokens';
import SearchScreen from '../screens/common/SearchScreen';
import MyBookingsScreen from '../screens/booking/MyBookingsScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import MapScreen from '../screens/common/MapScreen';

const Tab = createBottomTabNavigator();

type IconName = keyof typeof Ionicons.glyphMap;

// Route names stay the same (other screens navigate to them by name); labels and icons are what people see.
const TABS: { name: string; label: string; icon: IconName; iconActive: IconName; component: React.ComponentType<any> }[] = [
  { name: 'Search', label: 'Home', icon: 'search-outline', iconActive: 'search', component: SearchScreen },
  { name: 'Map', label: 'Map', icon: 'map-outline', iconActive: 'map', component: MapScreen },
  { name: 'MyBookings', label: 'Trips', icon: 'car-sport-outline', iconActive: 'car-sport', component: MyBookingsScreen },
  { name: 'Profile', label: 'Profile', icon: 'person-outline', iconActive: 'person', component: ProfileScreen },
];

export default function BottomTabNavigator() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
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
