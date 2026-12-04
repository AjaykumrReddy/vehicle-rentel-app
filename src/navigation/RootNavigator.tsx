import React, { useRef } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../contexts/ThemeContext';
import { setNavigationRef } from '../services/authInterceptor';

// Common screens
import SplashScreen from '../screens/common/SplashScreen';
import OnboardingScreen from '../screens/common/OnboardingScreen';
import SearchScreen from '../screens/common/SearchScreen';
import VehicleResultsScreen from '../screens/common/VehicleResultsScreen';
import LocationPickerScreen from '../screens/common/LocationPickerScreen';
import BottomTabNavigator from './BottomTabNavigator';

// Auth screens
import { LoginScreen, OTPVerificationScreen, SignupScreen } from '../screens/auth';

// Booking screens
import { VehicleBookingScreen, MyBookingsScreen, BookingDetailsScreen, WriteReviewScreen } from '../screens/booking';

// Payment screens
import { PaymentScreen, WebViewPaymentScreen, PaymentSuccessScreen } from '../screens/payment';

// Individual screens
import ProfileScreen from '../screens/profile/ProfileScreen';
import AddVehicleScreen from '../screens/vehicle/AddVehicleScreen';
import AddPhotosScreen from '../screens/vehicle/AddPhotosScreen';
import UpdatePhotosScreen from '../screens/vehicle/UpdatePhotosScreen';
import AvailabilitySetupScreen from '../screens/vehicle/AvailabilitySetupScreen';
import SetVehicleAvailabilityScreen from '../screens/vehicle/SetVehicleAvailabilityScreen';
import OwnerDashboardScreen from '../screens/owner/OwnerDashboardScreen';
import ChatScreen from '../screens/chat/ChatScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import PayoutsScreen from '../screens/payouts/PayoutsScreen';
import PayoutsDueScreen from '../screens/payouts/PayoutsDueScreen';
import VehicleDocumentsScreen from '../screens/vehicle/VehicleDocumentsScreen';
import VehicleReviewScreen from '../screens/vehicle/VehicleReviewScreen';
import SupportScreen from '../screens/support/SupportScreen';
import ReportScreen from '../screens/support/ReportScreen';
import TripPhotosScreen from '../screens/support/TripPhotosScreen';
import ReportsReviewScreen from '../screens/support/ReportsReviewScreen';
import LegalScreen from '../screens/support/LegalScreen';
import LicenceScreen from '../screens/licence/LicenceScreen';
import LicenceReviewScreen from '../screens/licence/LicenceReviewScreen';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { isDarkMode, colors } = useTheme();
  const navigationRef = useRef<any>(null);
  
  const customTheme = {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };
  
  return (
    <NavigationContainer 
      ref={navigationRef}
      theme={customTheme}
      onReady={() => {
        setNavigationRef(navigationRef.current);
      }}
    >
      <Stack.Navigator initialRouteName="Splash">
        <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="OTPVerification" component={OTPVerificationScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Signup" component={SignupScreen} options={{ headerShown: false }} />
        <Stack.Screen name="MainTabs" component={BottomTabNavigator} options={{ headerShown: false }} />
        <Stack.Screen name="Search" component={SearchScreen} options={{ headerShown: false }} />
        <Stack.Screen name="VehicleResults" component={VehicleResultsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="LocationPicker" component={LocationPickerScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
        <Stack.Screen name="AddVehicle" component={AddVehicleScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ImageUpload" component={AddPhotosScreen} options={{ headerShown: false }} />
        <Stack.Screen name="updatePhotos" component={UpdatePhotosScreen} options={{ headerShown: false }} />
        <Stack.Screen name="AvailabilitySetup" component={AvailabilitySetupScreen} options={{ headerShown: false }} />
        <Stack.Screen name="SetVehicleAvailability" component={SetVehicleAvailabilityScreen} options={{ headerShown: false }} />
        <Stack.Screen name="VehicleBooking" component={VehicleBookingScreen} options={{ headerShown: false }} />
        <Stack.Screen name="MyBookings" component={MyBookingsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="BookingDetails" component={BookingDetailsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="WriteReview" component={WriteReviewScreen} options={{ headerShown: false }} />
        <Stack.Screen name="OwnerDashboard" component={OwnerDashboardScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Payouts" component={PayoutsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="PayoutsDue" component={PayoutsDueScreen} options={{ headerShown: false }} />
        <Stack.Screen name="VehicleDocuments" component={VehicleDocumentsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="VehicleReview" component={VehicleReviewScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Support" component={SupportScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Report" component={ReportScreen} options={{ headerShown: false }} />
        <Stack.Screen name="TripPhotos" component={TripPhotosScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ReportsReview" component={ReportsReviewScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Legal" component={LegalScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Licence" component={LicenceScreen} options={{ headerShown: false }} />
        <Stack.Screen name="LicenceReview" component={LicenceReviewScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Chat" component={ChatScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Payment" component={PaymentScreen} options={{ headerShown: false }} />
        <Stack.Screen name="WebViewPayment" component={WebViewPaymentScreen} options={{ headerShown: false }} />
        <Stack.Screen name="PaymentSuccess" component={PaymentSuccessScreen} options={{ headerShown: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
