import React, { useState } from 'react';
import { View, Pressable, StyleSheet, ScrollView, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { uploadVehiclePhotos } from '../../api/vehicleService';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import { useAlert } from '../../hooks/useAlert';
import { useTheme } from '../../contexts/ThemeContext';
import { getErrorMessage } from '../../utils/errors';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import BackButton from '../../components/ui/BackButton';
import { radius } from '../../theme/tokens';

const MAX_PHOTOS = 6;

export default function AddPhotosScreen({ navigation, route }: { navigation: any; route: any }) {
  const { colors } = useTheme();
  const { vehicleId } = route.params;
  const [images, setImages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { alertConfig, visible, hideAlert, showError, showSuccess } = useAlert();

  const next = () => navigation.navigate('VehicleDocuments', { vehicleId, fromSetup: true });
  const hasPlate = images.some((i) => i.shows_plate);

  const pickImage = async () => {
    if (images.length >= MAX_PHOTOS) {
      showError('Photo limit reached', `You can add up to ${MAX_PHOTOS} photos.`);
      return;
    }
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showError('Allow photo access', 'Turn on photo access in Settings to add pictures of your vehicle.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.8 });
      if (!result.canceled && result.assets[0]) {
        setImages((prev) => [...prev, { uri: result.assets[0].uri, type: 'image/jpeg', name: `vehicle_photo_${Date.now()}.jpg`, shows_plate: false }]);
      }
    } catch {
      showError('Could not open gallery', 'Please try again.');
    }
  };

  const handleUpload = async () => {
    setLoading(true);
    try {
      await uploadVehiclePhotos(vehicleId, images);
      showSuccess('Photos uploaded', 'Next, add your RC and insurance so we can verify the vehicle.', [{ text: 'Continue', onPress: next }]);
    } catch (error) {
      showError('Upload failed', getErrorMessage(error, 'Check your connection and try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <BackButton onPress={() => navigation.goBack()} />
          <Pressable onPress={next} hitSlop={10} accessibilityRole="button">
            <AppText variant="bodyStrong" color="primary">Skip for now</AppText>
          </Pressable>
        </View>

        <View style={styles.header}>
          <AppText variant="display">Add photos</AppText>
          <AppText color="textSecondary" style={styles.subtitle}>Step 2 of 4 · Add photos from the front, back and side. At least one must clearly show the number plate.</AppText>
        </View>

        <View style={styles.grid}>
          {images.map((image, index) => (
            <View key={image.uri} style={styles.tile}>
              <Image source={{ uri: image.uri }} style={styles.thumb} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove photo ${index + 1}`}
                onPress={() => setImages((prev) => prev.filter((_, i) => i !== index))}
                style={styles.remove}
              >
                <Ionicons name="close" size={16} color="#fff" />
              </Pressable>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: !!image.shows_plate }}
                onPress={() => setImages((prev) => prev.map((im, i) => (i === index ? { ...im, shows_plate: !im.shows_plate } : im)))}
                style={[styles.plateTag, { backgroundColor: image.shows_plate ? colors.success : 'rgba(0,0,0,0.6)' }]}
              >
                <Ionicons name={image.shows_plate ? 'checkmark-circle' : 'ellipse-outline'} size={14} color="#fff" />
                <AppText variant="caption" style={styles.plateTagText}>Shows plate</AppText>
              </Pressable>
              {index === 0 ? (
                <View style={[styles.cover, { backgroundColor: colors.primary }]}>
                  <AppText variant="caption" color="onPrimary">Cover</AppText>
                </View>
              ) : null}
            </View>
          ))}
          {images.length < MAX_PHOTOS ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add photo"
              onPress={pickImage}
              style={[styles.tile, styles.add, { borderColor: colors.border, backgroundColor: colors.surface }]}
            >
              <Ionicons name="camera-outline" size={26} color={colors.primary} />
              <AppText variant="caption" color="textSecondary" style={styles.addText}>{images.length}/{MAX_PHOTOS}</AppText>
            </Pressable>
          ) : null}
        </View>

        <Button
          title={images.length > 0 ? `Upload ${images.length} ${images.length === 1 ? 'photo' : 'photos'}` : 'Upload photos'}
          onPress={handleUpload}
          loading={loading}
          disabled={images.length === 0 || !hasPlate}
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
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  header: { marginTop: 24, marginBottom: 24 },
  subtitle: { marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '47.5%', aspectRatio: 4 / 3, borderRadius: radius.lg, overflow: 'hidden' },
  thumb: { width: '100%', height: '100%' },
  remove: { position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  plateTag: { position: 'absolute', left: 8, top: 8, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  plateTagText: { color: '#fff', marginLeft: 4, fontWeight: '700' },
  cover: { position: 'absolute', left: 8, bottom: 8, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  add: { borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addText: { marginTop: 4 },
  cta: { marginTop: 28 },
});
