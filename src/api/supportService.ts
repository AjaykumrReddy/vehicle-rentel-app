import api from './axios';

export type SupportInfo = { email: string | null; phone: string | null; hours: string | null };
export type Report = { id: string; category: string; message: string; status: 'open' | 'resolved'; admin_note: string | null; created_at: string; resolved_at: string | null };
export type TripPhoto = { id: string; url: string | null; mine: boolean };
export type TripPhotos = { pickup: TripPhoto[]; return: TripPhoto[] };
export type OpenReport = {
  id: string; category: string; message: string; reporter: string; phone: string; created_at: string; photos: string[];
  booking: { vehicle: string; status: string; deposit: string | null; renter: string; owner: string; photos: TripPhotos } | null;
};

export const CATEGORIES: { key: string; label: string }[] = [
  { key: 'damage', label: 'Damage to a vehicle' },
  { key: 'vehicle_problem', label: 'Vehicle problem' },
  { key: 'payment', label: 'Payment or refund' },
  { key: 'owner_behaviour', label: 'Problem with the owner' },
  { key: 'renter_behaviour', label: 'Problem with the renter' },
  { key: 'safety', label: 'Safety concern' },
  { key: 'other', label: 'Something else' },
];

const photoPart = (uri: string, name: string) => ({ uri, type: 'image/jpeg', name } as any);

export const getSupportInfo = async (): Promise<SupportInfo> => (await api.get('/support/info')).data;
export const getMyReports = async (): Promise<Report[]> => (await api.get('/support/reports/me')).data.items;

export const createReport = async (category: string, message: string, bookingId: string | null, photos: string[]) => {
  const form = new FormData();
  form.append('category', category);
  form.append('message', message);
  if (bookingId) form.append('booking_id', bookingId);
  photos.forEach((uri, i) => form.append('photos', photoPart(uri, `report${i}.jpg`)));
  return (await api.post('/support/reports', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 })).data;
};

export const getTripPhotos = async (bookingId: string): Promise<TripPhotos> => (await api.get(`/support/bookings/${bookingId}/condition-photos`)).data;
export const addTripPhoto = async (bookingId: string, stage: 'pickup' | 'return', uri: string) => {
  const form = new FormData();
  form.append('stage', stage);
  form.append('photo', photoPart(uri, 'trip.jpg'));
  return (await api.post(`/support/bookings/${bookingId}/condition-photos`, form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 })).data;
};

export const getOpenReports = async (): Promise<OpenReport[]> => (await api.get('/support/admin/open')).data.items;
export const resolveReport = async (id: string, note: string) => (await api.post(`/support/admin/${id}/resolve`, { note })).data;

export const deleteMyAccount = async () => (await api.delete('/account/me')).data;
