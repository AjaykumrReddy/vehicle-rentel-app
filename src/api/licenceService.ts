import api from './axios';

export type LicenceState = 'none' | 'pending' | 'approved' | 'rejected' | 'expired';

export type MyLicence = {
  status: LicenceState;
  number: string | null;
  expiry_date: string | null;
  rejection_reason: string | null;
  is_admin: boolean;
};

export type PendingLicence = {
  user_id: string;
  name: string;
  phone: string;
  licence_number: string;
  expiry_date: string;
  submitted_at: string;
  photo_url: string | null;
};

export const getMyLicence = async (): Promise<MyLicence> => (await api.get('/licence/me')).data;

export const submitLicence = async (licenceNumber: string, expiryDate: string, photoUri: string) => {
  const form = new FormData();
  form.append('licence_number', licenceNumber);
  form.append('expiry_date', expiryDate);
  form.append('photo', { uri: photoUri, type: 'image/jpeg', name: 'licence.jpg' } as any);
  return (await api.post('/licence/me', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 45000 })).data;
};

export const getPendingLicences = async (): Promise<PendingLicence[]> => (await api.get('/licence/admin/pending')).data.items;

export const reviewLicence = async (userId: string, approve: boolean, reason?: string) =>
  (await api.post(`/licence/admin/${userId}/review`, { approve, reason })).data;
