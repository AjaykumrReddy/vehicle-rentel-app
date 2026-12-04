import api from './axios';

export type PayoutAccount = { method: 'upi' | 'bank'; label: string; holder: string | null };

export type MyPayouts = {
  account: PayoutAccount | null;
  available: number;
  on_hold: number;
  paid_total: number;
  hold_hours: number;
  trips: { booking_id: string; vehicle: string; status: string; amount: number; done_at: string; released: boolean }[];
  history: { id: string; amount: number; destination: string; reference: string; trips: number; paid_at: string }[];
};

export type DueOwner = {
  owner_id: string;
  name: string;
  phone: string;
  trips: number;
  amount: number;
  account: { method: 'upi' | 'bank'; upi_id: string | null; holder: string | null; account_number: string | null; ifsc: string | null } | null;
};

export type AccountInput =
  | { method: 'upi'; upi_id: string }
  | { method: 'bank'; account_holder: string; account_number: string; ifsc: string };

export const getMyPayouts = async (): Promise<MyPayouts> => (await api.get('/payouts/me')).data;
export const savePayoutAccount = async (body: AccountInput) => (await api.put('/payouts/account', body)).data;
export const getPayoutsDue = async (): Promise<DueOwner[]> => (await api.get('/payouts/admin/due')).data.items;
export const markPayoutPaid = async (ownerId: string, reference: string, expectedAmount: number) =>
  (await api.post(`/payouts/admin/${ownerId}/mark-paid`, { reference, expected_amount: expectedAmount })).data;
