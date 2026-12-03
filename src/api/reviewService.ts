import api from './axios';

export type Review = { id: string; rating: number; comment: string | null; reviewer_name: string; created_at: string };
export type VehicleReviews = { average: number; count: number; reviews: Review[] };

export const createReview = async (bookingId: string, rating: number, comment?: string) =>
  (await api.post('/reviews/', { booking_id: bookingId, rating, comment: comment?.trim() || null })).data;

export const getBookingReviewStatus = async (bookingId: string): Promise<{ can_review: boolean; my_review: { rating: number; comment: string | null } | null }> =>
  (await api.get(`/reviews/booking/${bookingId}`)).data;

export const getVehicleReviews = async (vehicleId: string, limit = 5): Promise<VehicleReviews> =>
  (await api.get(`/reviews/vehicle/${vehicleId}`, { params: { limit } })).data;

export const getMyRatings = async (): Promise<{ as_host: { average: number; count: number }; as_renter: { average: number; count: number } }> =>
  (await api.get('/reviews/me')).data;
