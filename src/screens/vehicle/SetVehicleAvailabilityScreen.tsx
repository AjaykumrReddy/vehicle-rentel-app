import React, { useState, useEffect } from 'react';
import { View, Pressable, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

import { setVehicleAvailabilitySlots, getVehicleAvailabilitySlots, deleteVehicleAvailabilitySlot } from '../../api/vehicleService';
import { useAlert } from '../../hooks/useAlert';
import CustomAlert from '../../components/CommonComponents/CustomAlert';
import { useTheme } from '../../contexts/ThemeContext';
import { getErrorMessage } from '../../utils/errors';
import { formatDateTime, formatHour } from '../../utils/format';
import AppText from '../../components/ui/AppText';
import Button from '../../components/ui/Button';
import TextField from '../../components/ui/TextField';
import BackButton from '../../components/ui/BackButton';
import EmptyState from '../../components/ui/EmptyState';
import StatusChip from '../../components/ui/StatusChip';
import Skeleton from '../../components/ui/Skeleton';
import { radius } from '../../theme/tokens';

interface TimeSlot {
  id?: string;
  start_datetime: string;
  end_datetime: string;
  hourly_rate: number;
  daily_rate: number;
  min_rental_hours: number;
  max_rental_hours: number;
  is_active?: boolean;
  weekly_rate?: number | null;
}

/** Date + whole hour in the phone's local time, as an ISO string. */
const toIso = (date: Date, hour: number) => {
  const d = new Date(date);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

export default function SetVehicleAvailabilityScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const { selectedVehicle } = route.params;
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [originalSlots, setOriginalSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingSlotId, setDeletingSlotId] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showHourPicker, setShowHourPicker] = useState(false);
  const [selectedHour, setSelectedHour] = useState(9);
  const [pickerMode, setPickerMode] = useState<'start' | 'end'>('start');
  const [currentSlotIndex, setCurrentSlotIndex] = useState(0);
  const [tempDate, setTempDate] = useState(new Date());
  const { alertConfig, visible, hideAlert, showError, showSuccess, showWarning } = useAlert();

  const hasChanges = JSON.stringify(slots) !== JSON.stringify(originalSlots);

  useEffect(() => {
    (async () => {
      try {
        const response: any = await getVehicleAvailabilitySlots(selectedVehicle.id);
        const list = Array.isArray(response) ? response : Array.isArray(response?.data) ? response.data : [];
        setSlots(list);
        setOriginalSlots(JSON.parse(JSON.stringify(list)));
      } catch (error) {
        showError('Could not load availability', getErrorMessage(error, 'Go back and try again.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const addNewSlot = () => {
    const now = new Date();
    const start = Math.min(now.getHours() + 1, 22);
    setSlots((prev) => [
      ...prev,
      {
        start_datetime: toIso(now, start),
        end_datetime: toIso(now, Math.min(start + 8, 23)),
        hourly_rate: 25,
        daily_rate: 200,
        min_rental_hours: 2,
        max_rental_hours: 24,
      },
    ]);
  };

  const updateSlot = (index: number, field: keyof TimeSlot, value: any) =>
    setSlots((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)));

  const removeSlot = (index: number) => setSlots((prev) => prev.filter((_, i) => i !== index));

  const deleteExistingSlot = (slotId: string, index: number) => {
    showWarning('Delete this slot?', 'Renters will no longer be able to book this time.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            setDeletingSlotId(slotId);
            await deleteVehicleAvailabilitySlot(selectedVehicle.id, slotId);
            setSlots((prev) => prev.filter((_, i) => i !== index));
            setOriginalSlots((prev) => prev.filter((s) => s.id !== slotId));
            setTimeout(() => showSuccess('Slot deleted', 'The availability slot was removed.'), 400);
          } catch (error) {
            setTimeout(() => showError('Could not delete', getErrorMessage(error, 'Slots with active bookings cannot be deleted.')), 400);
          } finally {
            setDeletingSlotId(null);
          }
        },
      },
    ]);
  };

  const openPicker = (slotIndex: number, mode: 'start' | 'end') => {
    const slot = slots[slotIndex];
    const current = new Date(mode === 'start' ? slot.start_datetime : slot.end_datetime);
    setCurrentSlotIndex(slotIndex);
    setPickerMode(mode);
    setTempDate(current);
    setSelectedHour(current.getHours());
    setShowDatePicker(true);
  };

  const handleDateChange = (_: any, date?: Date) => {
    setShowDatePicker(false);
    if (date) {
      setTempDate(date);
      setShowHourPicker(true);
    }
  };

  const confirmHour = () => {
    updateSlot(currentSlotIndex, pickerMode === 'start' ? 'start_datetime' : 'end_datetime', toIso(tempDate, selectedHour));
    setShowHourPicker(false);
  };

  const hourOptions = () => {
    const now = new Date();
    const isToday = tempDate.toDateString() === now.toDateString();
    return Array.from({ length: 24 }, (_, i) => i).filter((h) => !isToday || h > now.getHours());
  };

  const saveAvailability = async () => {
    if (slots.length === 0) {
      showWarning('Add a slot first', 'Add at least one time slot to make your vehicle bookable.', [{ text: 'OK' }]);
      return;
    }
    for (let i = 0; i < slots.length; i++) {
      const a = slots[i];
      if (new Date(a.start_datetime) >= new Date(a.end_datetime)) {
        showWarning('Check the times', `Slot ${i + 1}: the end must be after the start.`, [{ text: 'OK' }]);
        return;
      }
      if (!(a.hourly_rate > 0) || !(a.daily_rate > 0)) {
        showWarning('Check the rates', `Slot ${i + 1}: enter rates greater than zero.`, [{ text: 'OK' }]);
        return;
      }
      for (let j = i + 1; j < slots.length; j++) {
        const b = slots[j];
        if (new Date(a.start_datetime) < new Date(b.end_datetime) && new Date(a.end_datetime) > new Date(b.start_datetime)) {
          showWarning('Slots overlap', `Slots ${i + 1} and ${j + 1} overlap. Adjust their times.`, [{ text: 'OK' }]);
          return;
        }
      }
    }
    try {
      setSaving(true);
      await setVehicleAvailabilitySlots(selectedVehicle.id, { slots: slots.filter((s) => !s.id) });
      showSuccess('Availability saved', 'Renters can now book your vehicle in these slots.', [{ text: 'Done', onPress: () => navigation.goBack() }]);
    } catch (error: any) {
      showError('Could not save', getErrorMessage(error, 'Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const numField = (index: number, field: keyof TimeSlot, label: string, locked: boolean, integer = false) => (
    <View style={styles.flex}>
      <TextField
        label={label}
        value={String(slots[index][field] ?? '')}
        editable={!locked}
        keyboardType="numeric"
        onChangeText={(t) => {
          const n = integer ? parseInt(t, 10) : parseFloat(t);
          updateSlot(index, field, isNaN(n) ? 0 : n);
        }}
      />
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <BackButton onPress={() => navigation.goBack()} />
          <View style={styles.header}>
            <AppText variant="display">Availability</AppText>
            <AppText color="textSecondary" style={styles.subtitle}>
              {selectedVehicle.brand ? `${selectedVehicle.brand} ${selectedVehicle.model} · ` : ''}Choose when renters can book.
            </AppText>
          </View>

          {loading ? (
            <>
              <Skeleton height={220} radius={20} style={styles.skel} />
              <Skeleton height={220} radius={20} />
            </>
          ) : slots.length === 0 ? (
            <EmptyState icon="calendar-outline" title="No availability yet" message="Add a time slot to make this vehicle bookable." actionLabel="Add time slot" onAction={addNewSlot} />
          ) : (
            slots.map((slot, index) => {
              const saved = !!slot.id;
              return (
                <View key={slot.id ?? `new-${index}`} style={[styles.card, { backgroundColor: colors.surface, borderColor: saved ? colors.border : colors.primary }]}>
                  <View style={styles.cardHeader}>
                    <View style={styles.cardTitle}>
                      <AppText variant="bodyStrong">Slot {index + 1}</AppText>
                      <View style={styles.chip}><StatusChip label={saved ? 'Saved' : 'New'} tone={saved ? 'success' : 'info'} /></View>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={saved ? 'Delete slot' : 'Remove slot'}
                      hitSlop={10}
                      disabled={deletingSlotId === slot.id}
                      onPress={() => (saved ? deleteExistingSlot(slot.id!, index) : removeSlot(index))}
                    >
                      <Ionicons name={saved ? 'trash-outline' : 'close'} size={22} color={saved ? colors.error : colors.textSecondary} />
                    </Pressable>
                  </View>

                  <View style={styles.times}>
                    {(['start', 'end'] as const).map((mode) => (
                      <Pressable
                        key={mode}
                        disabled={saved}
                        onPress={() => openPicker(index, mode)}
                        accessibilityRole="button"
                        style={[styles.time, { backgroundColor: colors.inputBg, borderColor: colors.border, opacity: saved ? 0.7 : 1 }]}
                      >
                        <AppText variant="caption" color="textSecondary">{mode === 'start' ? 'Available from' : 'Until'}</AppText>
                        <AppText variant="label">{formatDateTime(mode === 'start' ? slot.start_datetime : slot.end_datetime)}</AppText>
                      </Pressable>
                    ))}
                  </View>

                  <View style={styles.row}>
                    {numField(index, 'hourly_rate', 'Per hour (₹)', saved)}
                    <View style={styles.gap} />
                    {numField(index, 'daily_rate', 'Per day (₹)', saved)}
                  </View>
                  <View style={styles.row}>
                    {numField(index, 'min_rental_hours', 'Min hours', saved, true)}
                    <View style={styles.gap} />
                    {numField(index, 'max_rental_hours', 'Max hours', saved, true)}
                  </View>
                </View>
              );
            })
          )}

          {!loading && slots.length > 0 ? (
            <>
              <Button title="Add another slot" variant="secondary" icon="add" onPress={addNewSlot} style={styles.add} />
              <Button title="Save availability" onPress={saveAvailability} loading={saving} disabled={!hasChanges} style={styles.save} />
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {showDatePicker && <DateTimePicker value={tempDate} mode="date" display="default" onChange={handleDateChange} minimumDate={new Date()} />}

      <Modal visible={showHourPicker} transparent animationType="fade" onRequestClose={() => setShowHourPicker(false)}>
        <Pressable style={styles.overlay} onPress={() => setShowHourPicker(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: colors.surface }]} onPress={() => {}}>
            <AppText variant="heading" style={styles.sheetTitle}>Choose the hour</AppText>
            <ScrollView style={styles.hours} showsVerticalScrollIndicator={false}>
              {hourOptions().map((h) => {
                const on = selectedHour === h;
                return (
                  <Pressable
                    key={h}
                    onPress={() => setSelectedHour(h)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    style={[styles.hour, { backgroundColor: on ? colors.primary : colors.inputBg }]}
                  >
                    <AppText variant="bodyStrong" color={on ? 'onPrimary' : 'text'}>{formatHour(h)}</AppText>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.sheetButtons}>
              <Button title="Cancel" variant="secondary" onPress={() => setShowHourPicker(false)} style={styles.flex} />
              <Button title="Select" onPress={confirmHour} style={styles.flex} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {alertConfig && (
        <CustomAlert visible={visible} title={alertConfig.title} message={alertConfig.message} buttons={alertConfig.buttons} type={alertConfig.type} onClose={hideAlert} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32 },
  header: { marginTop: 24, marginBottom: 24 },
  subtitle: { marginTop: 8 },
  skel: { marginBottom: 14 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 16, marginBottom: 14 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { flexDirection: 'row', alignItems: 'center' },
  chip: { marginLeft: 10 },
  times: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  time: { flex: 1, padding: 12, borderRadius: radius.md, borderWidth: 1 },
  row: { flexDirection: 'row' },
  gap: { width: 12 },
  add: { marginTop: 4 },
  save: { marginTop: 12 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  sheet: { borderRadius: radius.xl, padding: 20, maxHeight: '75%' },
  sheetTitle: { marginBottom: 12 },
  hours: { marginBottom: 14 },
  hour: { height: 46, borderRadius: radius.md, justifyContent: 'center', paddingHorizontal: 16, marginBottom: 8 },
  sheetButtons: { flexDirection: 'row', gap: 12 },
});
