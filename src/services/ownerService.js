import { ownerAPI } from '../api/ownerAPI';
import { getErrorMessage } from '../utils/errors';

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Wraps an API call into { success, data } / { success: false, error } with the server's message.
const run = async (call, fallback) => {
  try {
    const response = await call();
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: getErrorMessage(error, fallback) };
  }
};

class OwnerService {
  async getDashboardData() {
    try {
      const [pendingRes, activeRes, vehiclesRes, earningsRes] = await Promise.all([
        ownerAPI.getPendingBookings(),
        ownerAPI.getActiveBookings(),
        ownerAPI.getVehicles(),
        ownerAPI.getEarnings(),
      ]);
      const earned = earningsRes.data || {};
      const today = (earned.daily_breakdown || []).find((d) => d.date === todayKey());
      return {
        success: true,
        data: {
          pendingBookings: pendingRes.data?.data || pendingRes.data || [],
          activeBookings: activeRes.data?.data || activeRes.data || [],
          vehicles: vehiclesRes.data?.data || vehiclesRes.data || [],
          earnings: {
            today: today ? today.earnings : 0,
            thisMonth: earned.total_earnings || 0,
            trips: earned.total_bookings || 0,
          },
        },
      };
    } catch (error) {
      return { success: false, error: getErrorMessage(error, 'Failed to load dashboard data') };
    }
  }

  handleBookingAction(bookingId, action) {
    return run(() => ownerAPI.updateBookingStatus(bookingId, action), 'Failed to update booking status');
  }

  startTrip(bookingId, pickupCode) {
    return run(() => ownerAPI.startTrip(bookingId, pickupCode), 'Could not start the trip');
  }

  extendWait(bookingId) {
    return run(() => ownerAPI.extendWait(bookingId), 'Could not extend the wait');
  }

  cancelBooking(bookingId, reason) {
    return run(() => ownerAPI.cancelBooking(bookingId, reason), 'Could not cancel the booking');
  }

  markNoShow(bookingId) {
    return run(() => ownerAPI.markNoShow(bookingId), 'Could not mark a no-show');
  }

  completeTrip(bookingId, releaseDeposit, note) {
    return run(() => ownerAPI.completeTrip(bookingId, releaseDeposit, note), 'Could not complete the trip');
  }

  toggleVehicleAvailability(vehicleId, isAvailable) {
    return run(() => ownerAPI.updateVehicleAvailability(vehicleId, isAvailable), 'Failed to update vehicle availability');
  }

  updateVehicleRates(vehicleId, hourlyRate, dailyRate) {
    return run(() => ownerAPI.updateVehicleRates(vehicleId, hourlyRate, dailyRate), 'Failed to update vehicle rates');
  }
}

export default new OwnerService();
