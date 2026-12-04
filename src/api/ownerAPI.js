import api from './axios';

// Uses the shared axios instance so failed requests throw (and carry the server's error message).
export const ownerAPI = {
  getPendingBookings: () => api.get('/owner/bookings/pending'),
  getActiveBookings: () => api.get('/owner/bookings/active'),
  getVehicles: () => api.get('/owner/vehicles'),
  getEarnings: () => api.get('/owner/earnings', { params: { period: 'month' } }),
  updateBookingStatus: (bookingId, action) => {
    const status = action === 'accept' ? 'CONFIRMED' : 'REJECTED';
    return api.put(`/owner/bookings/${bookingId}/status`, { status });
  },
  startTrip: (bookingId, pickupCode) =>
    api.patch(`/owner/bookings/${bookingId}/start`, { pickup_code: pickupCode }),
  extendWait: (bookingId) => api.patch(`/owner/bookings/${bookingId}/extend-wait`),
  cancelBooking: (bookingId, reason) => api.patch(`/owner/bookings/${bookingId}/cancel`, null, { params: { reason } }),
  markNoShow: (bookingId) => api.patch(`/owner/bookings/${bookingId}/no-show`),
  completeTrip: (bookingId, releaseDeposit, note) =>
    api.patch(`/owner/bookings/${bookingId}/complete`, { release_deposit: releaseDeposit, note: note || null }),
  updateVehicleAvailability: (vehicleId, isAvailable) =>
    api.put(`/owner/vehicles/${vehicleId}/availability`, { is_available: isAvailable }),
  updateVehicleRates: (vehicleId, hourlyRate, dailyRate) =>
    api.put(`/owner/vehicles/${vehicleId}/rates`, { hourly_rate: hourlyRate, daily_rate: dailyRate }),
};
