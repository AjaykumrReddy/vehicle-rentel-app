import api from './axios';

export type VehicleVerificationState = 'draft' | 'pending' | 'approved' | 'rejected';

export type VerificationStatus = {
  status: VehicleVerificationState;
  rejection_reason: string | null;
  has_plate_photo: boolean;
  has_rc: boolean;
  has_insurance: boolean;
  insurance_expiry: string | null;
};

export type PlateCheck = { status: 'match' | 'close' | 'mismatch' | 'unreadable'; read: string[] };

export type PendingVehicle = {
  vehicle_id: string;
  name: string;
  license_plate: string;
  owner_name: string;
  owner_phone: string;
  insurance_expiry: string | null;
  ocr: { ocr?: boolean; photo?: PlateCheck; rc?: PlateCheck };
  plate_photos: string[];
  rc_url: string | null;
  insurance_url: string | null;
};

const file = (uri: string, name: string) => ({ uri, type: 'image/jpeg', name } as any);
const multipart = { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 };

export const getVerificationStatus = async (vehicleId: string): Promise<VerificationStatus> =>
  (await api.get(`/vehicle-verification/${vehicleId}/status`)).data;

export const uploadVehicleDocuments = async (vehicleId: string, docs: { rcUri?: string; insuranceUri?: string; insuranceExpiry?: string }) => {
  const form = new FormData();
  if (docs.rcUri) form.append('rc', file(docs.rcUri, 'rc.jpg'));
  if (docs.insuranceUri) form.append('insurance', file(docs.insuranceUri, 'insurance.jpg'));
  if (docs.insuranceExpiry) form.append('insurance_expiry', docs.insuranceExpiry);
  return (await api.post(`/vehicle-verification/${vehicleId}/documents`, form, multipart)).data;
};

export const submitVehicleForReview = async (vehicleId: string): Promise<{ status: string; hints: string[] }> =>
  (await api.post(`/vehicle-verification/${vehicleId}/submit`, null, { timeout: 90000 })).data;

export const getPendingVehicles = async (): Promise<PendingVehicle[]> => (await api.get('/vehicle-verification/admin/pending')).data.items;

export const reviewVehicle = async (vehicleId: string, approve: boolean, reason?: string) =>
  (await api.post(`/vehicle-verification/admin/${vehicleId}/review`, { approve, reason })).data;
