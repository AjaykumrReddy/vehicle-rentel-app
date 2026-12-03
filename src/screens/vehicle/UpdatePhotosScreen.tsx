import React, { useState, useEffect } from 'react';
import { View, Pressable, StyleSheet, ScrollView, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { uploadVehiclePhotos, getVehiclePhotos } from '../../api/vehicleService';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import { useAlert } from '../../hooks/useAlert';
import { useTheme } from '../../contexts/ThemeContext';
import { getErrorMessage } from '../../utils/errors';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import BackButton from '../../components/ui/BackButton';
import Skeleton from '../../components/ui/Skeleton';
import { radius } from '../../theme/tokens';

const MAX_PHOTOS = 6;

export default function UpdatePhotosScreen({ navigation, route }: { navigation: any; route: any }) {
  const { colors } = useTheme();
  const { selectedVehicle } = route.params;
  const [images, setImages] = useState<any[]>([]);
  const [existingPhotos, setExistingPhotos] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingPhotos, setLoadingPhotos] = useState(true);
  const { alertConfig, visible, hideAlert, showError, showSuccess } = useAlert();

  useEffect(() => {
    (async () => {
      try {
        setExistingPhotos((await getVehiclePhotos(selectedVehicle.id)) || []);
      } catch (error) {
        showError('Could not load photos', getErrorMessage(error, 'Pull back and try again.'));
      } finally {
        setLoadingPhotos(false);
      }
    })();
  }, []);

  const totalPhotos = existingPhotos.length + images.length;

  const pickImage = async () => {
    if (totalPhotos >= MAX_PHOTOS) {
      showError('Photo limit reached', `A vehicle can have up to ${MAX_PHOTOS} photos.`);
      return;
    }
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showError('Allow photo access', 'Turn on photo access in Settings to add pictures.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.8 });
      if (!result.canceled && result.assets[0]) {
        setImages((prev) => [...prev, { uri: result.assets[0].uri, type: 'image/jpeg', name: `vehicle_photo_${Date.now()}.jpg` }]);
      }
    } catch {
      showError('Could not open gallery', 'Please try again.');
    }
  };

  const handleUpload = async () => {
    setLoading(true);
    try {
      await uploadVehiclePhotos(selectedVehicle.id, images);
      showSuccess('Photos updated', 'Your vehicle photos have been saved.', [{ text: 'Done', onPress: () => navigation.goBack() }]);
    } catch (error) {
      showError('Upload failed', getErrorMessage(error, 'Check your connection and try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <BackButton onPress={() => navigation.goBack()} />
        <View style={styles.header}>
          <AppText variant="display">Photos</AppText>
          <AppText color="textSecondary" style={styles.subtitle}>
            {selectedVehicle.brand} {selectedVehicle.model} · {selectedVehicle.license_plate}
          </AppText>
        </View>

        {loadingPhotos ? (
          <View style={styles.grid}>
            <Skeleton height={110} radius={20} style={styles.tile} />
            <Skeleton height={110} radius={20} style={styles.tile} />
          </View>
        ) : (
          <View style={styles.grid}>
            {existingPhotos.map((photo, index) => (
              <View key={photo.id || index} style={styles.tile}>
                <Image source={{ uri: photo.photo_url }} style={styles.thumb} />
                {photo.is_primary ? (
                  <View style={[styles.cover, { backgroundColor: colors.primary }]}>
                    <AppText variant="caption" color="onPrimary">Cover</AppText>
                  </View>
                ) : null}
              </View>
            ))}
            {images.map((image, index) => (
              <View key={image.uri} style={styles.tile}>
                <Image source={{ uri: image.uri }} style={styles.thumb} />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove new photo"
                  onPress={() => setImages((prev) => prev.filter((_, i) => i !== index))}
                  style={styles.remove}
                >
                  <Ionicons name="close" size={16} color="#fff" />
                </Pressable>
                <View style={[styles.cover, { backgroundColor: colors.success }]}>
                  <AppText variant="caption" color="onPrimary">New</AppText>
                </View>
              </View>
            ))}
            {totalPhotos < MAX_PHOTOS ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add photo"
                onPress={pickImage}
                style={[styles.tile, styles.add, { borderColor: colors.border, backgroundColor: colors.surface }]}
              >
                <Ionicons name="camera-outline" size={26} color={colors.primary} />
                <AppText variant="caption" color="textSecondary" style={styles.addText}>{totalPhotos}/{MAX_PHOTOS}</AppText>
              </Pressable>
            ) : null}
          </View>
        )}

        <Button
          title={images.length > 0 ? `Upload ${images.length} new ${images.length === 1 ? 'photo' : 'photos'}` : 'Upload new photos'}
          onPress={handleUpload}
          loading={loading}
          disabled={images.length === 0}
          style={styles.cta}
        />
      </ScrollView>

      {alertConfig && (
        <CustomAlert visible={visible} title={alertConfig.title} message={alertConfig.message} buttons={alertConfig.buttons} type={alertConfig.type} onClose={hideAlert} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32 },
  header: { marginTop: 24, marginBottom: 24 },
  subtitle: { marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '47.5%', aspectRatio: 4 / 3, borderRadius: radius.lg, overflow: 'hidden' },
  thumb: { width: '100%', height: '100%' },
  remove: { position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  cover: { position: 'absolute', left: 8, bottom: 8, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  add: { borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addText: { marginTop: 4 },
  cta: { marginTop: 28 },
});
