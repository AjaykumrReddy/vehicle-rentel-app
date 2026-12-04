import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  ACCESS_TOKEN: 'access_token',
  USER_DATA: 'user_data',
};

export const storeAuthData = async (authResponse) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, authResponse.access_token);
    await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(authResponse.user));
  } catch (error) {
    console.error('Error storing auth data:', error);
  }
};

export const getAuthToken = async () => {
  try {
    return await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
};

export const getUserData = async () => {
  try {
    const userData = await AsyncStorage.getItem(STORAGE_KEYS.USER_DATA);
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error('Error getting user data:', error);
    return null;
  }
};

export const clearAuthData = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    await AsyncStorage.removeItem(STORAGE_KEYS.USER_DATA);
  } catch (error) {
    console.error('Error clearing auth data:', error);
  }
};

const ONBOARDING_KEY = 'has_seen_onboarding';

export const hasSeenOnboarding = async () => {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_KEY)) === 'true';
  } catch (error) {
    return false;
  }
};

export const markOnboardingSeen = async () => {
  try {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
  } catch (error) {
    console.error('Error saving onboarding flag:', error);
  }
};

// ---- who the user is: rider, owner or both (one account can do both) ----
const INTENT_KEY = 'signup_intent';
const typeListeners = new Set();

export const setSignupIntent = async (intent) => {
  try { await AsyncStorage.setItem(INTENT_KEY, intent); } catch (e) { /* optional */ }
};
export const getSignupIntent = async () => {
  try { return await AsyncStorage.getItem(INTENT_KEY); } catch (e) { return null; }
};

export const onUserTypeChange = (fn) => { typeListeners.add(fn); return () => typeListeners.delete(fn); };

/** Saves the user's type locally and tells the tab bar to update. */
export const saveUserType = async (userType) => {
  const user = await getUserData();
  if (!user || user.user_type === userType) return;
  await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify({ ...user, user_type: userType }));
  typeListeners.forEach((fn) => fn(userType));
};
