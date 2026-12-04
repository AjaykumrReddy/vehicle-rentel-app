import api from './axios';
import { getAuthToken } from '../utils/storage';

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  location: string;
  available: boolean;
}

interface VehicleData {
  brand: string;
  model: string;
  vehicle_type: string;
  license_plate: string;
  year: number;
  color: string;
  latitude: number;
  longitude: number;
  available?: boolean;
}

export async function getNearbyVehicles(
  lat: number,
  lng: number,
  radius_km = 10
): Promise<Vehicle[]> {
  try {
    const token = await getAuthToken();
    const response = await api.get('/vehicles/nearby', {
      params: { lat, lng, radius_km },
      headers: { 'Authorization': `Bearer ${token}` },
    });
    return response.data;
  } catch (error) {
    console.error('Get nearby vehicles error:', error);
    throw error;
  }
}

export const registerVehicle = async (vehicleData: VehicleData, ownerId: string) => {
  try {
    const token = await getAuthToken();
    const response = await api.post(`/vehicles/register?owner_id=${ownerId}`, {
      ...vehicleData,
      available: true,
    }, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    return response.data;
  } catch (error: any) {
    console.error('Vehicle registration error:', {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
      code: error.code
    });
    
    // Preserve the original error structure for better error handling
    throw error;
  }
};

export const uploadVehiclePhotos = async (vehicleId: string, files: any[]) => {
  try {
    
    const token = await getAuthToken();
    
    const formData = new FormData();
    
    if (files.some((f) => f.shows_plate)) formData.append('plate_flags', files.map((f) => (f.shows_plate ? '1' : '0')).join(','));
    files.forEach((file, index) => {
      formData.append('files', {
        uri: file.uri,
        type: file.type || 'image/jpeg',
        name: file.name || `photo_${index}.jpg`,
      } as any);
    });

    const uploadUrl = `/vehicles/${vehicleId}/upload_photos`;

    const response = await api.post(uploadUrl, formData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
      },
      timeout: 30000, // 30 seconds timeout
    });
    
    return response.data;
  } catch (error: any) {
    console.error('Photo upload error details:', {
      message: error.message,
      code: error.code,
      response: error.response?.data,
      status: error.response?.status,
      url: error.config?.url,
    });
    throw error;
  }
};

// Delete a vehicle
export const deleteVehicle = async (vehicleId: string) => {
  try {
    const token = await getAuthToken();
    const response = await api.delete(`/vehicles/${vehicleId}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    return response.data;
  } catch (error) {
    console.error('Delete vehicle error:', error);
    throw error;
  }
};

// Set Vehicle Avilability slots
export const setVehicleAvailabilitySlots = async (vehicleId: string,payload: any ) => {
  try {
    const token = await getAuthToken();
    const response = await api.post(`/vehicles/${vehicleId}/availability_slots`, payload, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    return response.data;
  } catch (error) {
    console.error('Set vehicle availability slots error:', error);
    throw error;
  }
}

// Get Vehicle Availability Slots

export const getVehicleAvailabilitySlots = async (vehicleId: string) => {
  try{
    const response = await api.get(`/vehicles/${vehicleId}/availability_slots`);
    return response.data;
  }catch(error){
    console.error('Get vehicle availability slots error:', error);
    throw error;
  }
}

// Delete Vehicle Availability Slot
export const deleteVehicleAvailabilitySlot = async (vehicleId: string, slotId: string) => {
  try{
    const token = await getAuthToken();
    const response = await api.delete(`/vehicles/${vehicleId}/availability_slots/${slotId}`,{
      headers: { 'Authorization': `Bearer ${token}` },
    });
    return response.data;
  }catch(error){
    console.error('Delete vehicle availability slot error:', error);
    throw error;
  }
}

// Search Vehicles
export const searchVehicles = async (latitude: number, longitude: number, startDateTime: string, endDateTime: string, radiusKm: number = 10) => {
  try {
    const response = await api.get('/vehicles/search', {
      params: {
        lat: latitude,
        lng: longitude,
        start_datetime: startDateTime,
        end_datetime: endDateTime,
        radius_km: radiusKm
      }
    });
    return response.data;
  } catch (error) {
    console.error('Vehicle search error:', error);
    throw error;
  }
}

// Get Vehicle Photos
export const getVehiclePhotos = async (vehicleId: string) => {
  try {
    const token = await getAuthToken();
    const response = await api.get(`/vehicles/${vehicleId}/photos`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    return response.data;
  } catch (error) {
    console.error('Get vehicle photos error:', error);
    throw error;
  }
};

export type FreeWindow = {
  slot_id: string;
  start: string; // ISO, UTC
  end: string;
  hourly_rate: number;
  daily_rate: number | null;
  min_rental_hours: number | null;
  max_rental_hours: number | null;
};

// Day-first search: vehicles with free time on a local date, each with its free windows
export const searchVehicleAvailability = async (
  latitude: number,
  longitude: number,
  date: string, // YYYY-MM-DD, local
  fromHour: number = 0,
  toHour: number = 24,
  radiusKm: number = 10
) => {
  const response = await api.get('/vehicles/search/availability', {
    params: {
      lat: latitude,
      lng: longitude,
      date,
      from_hour: fromHour,
      to_hour: toHour,
      tz_offset_minutes: -new Date().getTimezoneOffset(),
      radius_km: radiusKm,
    },
  });
  return response.data;
};
