import React, { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CustomAlert from '../CommonComponents/CustomAlert';
import AppText from '../ui/AppText';
import StatusChip from '../ui/StatusChip';
import { useAlert } from '../../hooks/useAlert';
import { deleteVehicle } from '../../api/vehicleService';
import { useTheme } from '../../contexts/ThemeContext';
import { getErrorMessage } from '../../utils/errors';
import { radius } from '../../theme/tokens';

interface Props {
  vehicles: any[];
  onAddVehicle: () => void;
  onVehicleDeleted: (vehicleId: string) => void;
  navigation?: any;
}

const primaryPhoto = (photos?: any[]) => {
  if (!photos || photos.length === 0) return null;
  return (photos.find((p) => p.is_primary) || photos[0]).photo_url;
};

export default function MyVehiclesSection({ vehicles, onAddVehicle, onVehicleDeleted, navigation }: Props) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<any>(null);
  const [showMenu, setShowMenu] = useState(false);
  const { alertConfig, visible, hideAlert, showError, showSuccess, showWarning } = useAlert();

  const go = (route: string) => {
    setShowMenu(false);
    navigation?.navigate(route, { selectedVehicle: selected });
  };

  const confirmDelete = () => {
    setShowMenu(false);
    showWarning('Delete vehicle', `Delete ${selected?.brand} ${selected?.model}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteVehicle(selected?.id);
            onVehicleDeleted(selected?.id);
            hideAlert();
            setTimeout(() => showSuccess('Vehicle deleted', 'Your vehicle has been removed.'), 400);
          } catch (error: any) {
            hideAlert();
            setTimeout(() => showError('Could not delete', getErrorMessage(error, 'Please try again.')), 400);
          }
        },
      },
    ]);
  };

  const notApproved = selected && selected.verification_status && selected.verification_status !== 'approved';
  const actions: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; danger?: boolean }[] = [
    ...(notApproved ? [{ icon: 'shield-checkmark-outline' as const, label: 'Documents and verification', onPress: () => { setShowMenu(false); navigation?.navigate('VehicleDocuments', { vehicleId: selected.id }); } }] : []),
    { icon: 'images-outline', label: 'Update photos', onPress: () => go('updatePhotos') },
    { icon: 'calendar-outline', label: 'Set availability', onPress: () => go('SetVehicleAvailability') },
    { icon: 'trash-outline', label: 'Delete vehicle', onPress: confirmDelete, danger: true },
  ];

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <AppText variant="heading">My vehicles</AppText>
        <Pressable onPress={onAddVehicle} hitSlop={10} accessibilityRole="button">
          <AppText variant="bodyStrong" color="primary">Add vehicle</AppText>
        </Pressable>
      </View>

      {vehicles.length === 0 ? (
        <Pressable
          onPress={onAddVehicle}
          style={[styles.empty, { borderColor: colors.border, backgroundColor: colors.surface }]}
          accessibilityRole="button"
        >
          <Ionicons name="add-circle-outline" size={28} color={colors.primary} />
          <AppText variant="bodyStrong" style={styles.emptyTitle}>List your first vehicle</AppText>
          <AppText variant="caption" color="textSecondary">Earn from it whenever you are not using it.</AppText>
        </Pressable>
      ) : (
        vehicles.map((v) => {
          const photo = primaryPhoto(v.photos);
          return (
            <View key={v.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.image} />
              ) : (
                <View style={[styles.image, styles.imageFallback, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="car-sport" size={24} color={colors.primary} />
                </View>
              )}
              <View style={styles.details}>
                <AppText variant="bodyStrong" numberOfLines={1}>{v.brand} {v.model}</AppText>
                <View style={styles.chip}>
                  {v.verification_status === 'draft' ? <StatusChip label="Add documents to go live" tone="warning" />
                    : v.verification_status === 'pending' ? <StatusChip label="Being checked" tone="info" />
                    : v.verification_status === 'rejected' ? <StatusChip label="Needs changes" tone="danger" />
                    : <StatusChip label={v.available ? 'Available' : 'Unavailable'} tone={v.available ? 'success' : 'neutral'} />}
                </View>
              </View>
              <Pressable
                onPress={() => { setSelected(v); setShowMenu(true); }}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={`Options for ${v.brand} ${v.model}`}
              >
                <Ionicons name="ellipsis-vertical" size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
          );
        })
      )}

      <Modal visible={showMenu} transparent animationType="fade" onRequestClose={() => setShowMenu(false)}>
        <Pressable style={styles.overlay} onPress={() => setShowMenu(false)}>
          <View style={[styles.menu, { backgroundColor: colors.surface }]}>
            {actions.map((a, i) => (
              <Pressable
                key={a.label}
                onPress={a.onPress}
                style={[styles.menuItem, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}
              >
                <Ionicons name={a.icon} size={20} color={a.danger ? colors.error : colors.text} />
                <AppText variant="bodyStrong" color={a.danger ? 'error' : 'text'} style={styles.menuText}>{a.label}</AppText>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>

      {alertConfig && (
        <CustomAlert
          visible={visible}
          title={alertConfig.title}
          message={alertConfig.message}
          buttons={alertConfig.buttons}
          type={alertConfig.type}
          onClose={hideAlert}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, paddingTop: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  empty: { alignItems: 'center', padding: 24, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed' },
  emptyTitle: { marginTop: 8 },
  card: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.lg, borderWidth: 1, marginBottom: 10 },
  image: { width: 60, height: 60, borderRadius: 14 },
  imageFallback: { alignItems: 'center', justifyContent: 'center' },
  details: { flex: 1, marginLeft: 12 },
  chip: { marginTop: 6 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' },
  menu: { borderRadius: radius.lg, minWidth: 240, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16 },
  menuText: { marginLeft: 12 },
});
