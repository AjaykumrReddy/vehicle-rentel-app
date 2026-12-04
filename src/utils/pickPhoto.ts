import * as ImagePicker from 'expo-image-picker';

/** Opens the camera or gallery. Returns the photo URI, null if cancelled, or throws an Error with a user-facing message. */
export async function pickPhoto(camera: boolean): Promise<string | null> {
  const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error(camera ? 'Allow camera access to take a photo.' : 'Allow photo access to choose a photo.');
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
  const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  return !res.canceled && res.assets?.[0] ? res.assets[0].uri : null;
}
