import { MaterialCommunityIcons } from '@expo/vector-icons';

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

/** Icon for a vehicle_type string coming from the API (bike, scooter, car, ...). */
export const getVehicleIconName = (type?: string | null): IconName => {
  const t = (type || '').toLowerCase();
  if (t.includes('scooter') || t.includes('moped')) return 'moped';
  if (t.includes('bike') || t.includes('motor')) return 'motorbike';
  if (t.includes('car') || t.includes('suv') || t.includes('sedan') || t.includes('hatch')) return 'car-side';
  if (t.includes('auto') || t.includes('rickshaw')) return 'rickshaw';
  return 'car-side';
};
