import React, { useState, useEffect } from 'react';
import { View, KeyboardAvoidingView, TextInput, FlatList, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { Config } from '../../config';
import { EXTERNAL_APIS } from '../../config/externalApis';
import AppText from '../../components/ui/AppText';
import BackButton from '../../components/ui/BackButton';
import { fonts, radius } from '../../theme/tokens';

export default function LocationPickerScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { returnScreen = 'Search' } = route.params || {};
  const [searchText, setSearchText] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText.trim().length > 2) searchPlaces(searchText.trim());
      else setSuggestions([]);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const searchPlaces = async (query) => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch(
        `${EXTERNAL_APIS.GOOGLE_MAPS.PLACES_AUTOCOMPLETE}?input=${encodeURIComponent(query)}&key=${Config.GOOGLE_PLACES_API_KEY}&components=country:in`
      );
      const data = await response.json();
      setSuggestions(data.predictions || []);
    } catch (e) {
      setSuggestions([]);
      setError('Could not search places. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const selectLocation = async (place) => {
    try {
      const response = await fetch(
        `${EXTERNAL_APIS.GOOGLE_MAPS.PLACE_DETAILS}?place_id=${place.place_id}&key=${Config.GOOGLE_PLACES_API_KEY}&fields=geometry,formatted_address`
      );
      const details = (await response.json()).result;
      if (!details) throw new Error('no details');
      navigation.navigate(returnScreen, {
        selectedLocation: {
          name: place.description,
          latitude: details.geometry.location.lat,
          longitude: details.geometry.location.lng,
          placeId: place.place_id,
        },
      });
    } catch (e) {
      setError('Could not load that place. Try another.');
    }
  };

  const searched = searchText.trim().length > 2;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <AppText variant="title" style={styles.title}>Choose a location</AppText>
      </View>

      <View style={[styles.search, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
        <Ionicons name="search" size={20} color={colors.textSecondary} />
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder="Area, street or landmark"
          placeholderTextColor={colors.textSecondary}
          value={searchText}
          onChangeText={setSearchText}
          autoFocus
          returnKeyType="search"
          accessibilityLabel="Search for a location"
        />
        {loading ? <ActivityIndicator size="small" color={colors.primary} /> : null}
      </View>

      {error ? <AppText variant="caption" color="error" style={styles.error}>{error}</AppText> : null}

      <FlatList
        data={suggestions}
        keyExtractor={(item) => item.place_id}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.item, { borderBottomColor: colors.border }]}
            onPress={() => selectLocation(item)}
            accessibilityRole="button"
          >
            <View style={[styles.pin, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="location" size={18} color={colors.primary} />
            </View>
            <View style={styles.itemText}>
              <AppText variant="bodyStrong" numberOfLines={1}>{item.structured_formatting?.main_text || item.description}</AppText>
              <AppText variant="caption" color="textSecondary" numberOfLines={1}>{item.structured_formatting?.secondary_text || item.description}</AppText>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          !loading ? (
            <AppText color="textSecondary" style={styles.hint}>
              {searched ? 'No places found. Try a nearby landmark.' : 'Type at least 3 letters to search.'}
            </AppText>
          ) : null
        }
      />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 12 },
  title: { marginTop: 16 },
  search: { flexDirection: 'row', alignItems: 'center', margin: 20, paddingHorizontal: 14, height: 52, borderRadius: radius.md, borderWidth: 1 },
  input: { flex: 1, marginLeft: 10, fontFamily: fonts.regular, fontSize: 16 },
  error: { marginHorizontal: 20, marginBottom: 8 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 20, borderBottomWidth: StyleSheet.hairlineWidth },
  pin: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  itemText: { flex: 1, marginLeft: 12 },
  hint: { textAlign: 'center', marginTop: 24, paddingHorizontal: 20 },
});
