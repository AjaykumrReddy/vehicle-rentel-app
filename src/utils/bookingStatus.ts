import { Tone } from '../components/ui/StatusChip';

export interface BookingLike {
  status?: string;
  payment_status?: string;
  start_time?: string;
  end_time?: string;
}

export interface BookingState {
  label: string;
  tone: Tone;
  message: string;
  needsPayment: boolean;
  canCancel: boolean;
  canChat: boolean;
}

/** One place that turns API status + payment status into what the renter sees and can do. */
export function getBookingState(b: BookingLike): BookingState {
  const status = (b.status || '').toUpperCase();
  const paid = (b.payment_status || '').toUpperCase() === 'PAID';
  const refunded = (b.payment_status || '').toUpperCase() === 'REFUNDED';
  const notStarted = b.start_time ? new Date(b.start_time) > new Date() : false;

  const base = { needsPayment: false, canCancel: false, canChat: false };

  switch (status) {
    case 'PENDING':
      return { ...base, label: 'Awaiting owner', tone: 'warning', message: 'Waiting for the owner to accept your request.', canCancel: true };
    case 'CONFIRMED':
      if (paid) {
        return { ...base, label: 'Confirmed', tone: 'success', message: 'You are all set. Show your pickup code to the owner when you collect the vehicle.', canChat: true, canCancel: notStarted };
      }
      return { ...base, label: 'Pay to confirm', tone: 'warning', message: 'The owner accepted. Pay now to lock in your trip.', needsPayment: true, canCancel: true };
    case 'ACTIVE':
      if (b.end_time && new Date(b.end_time) < new Date()) {
        return { ...base, label: 'Overdue', tone: 'danger', message: 'Your return time has passed. Return the vehicle to the owner now.', canChat: true };
      }
      return { ...base, label: 'In progress', tone: 'info', message: 'Your trip is under way. Return the vehicle on time.', canChat: true };
    case 'COMPLETED':
      return { ...base, label: 'Completed', tone: 'neutral', message: 'This trip is finished. Thanks for riding with Redi Rental.', canChat: true };
    case 'NO_SHOW':
      return { ...base, label: 'No-show', tone: 'danger', message: 'The vehicle was not collected in time. The owner kept the rental amount and your security deposit was refunded.' };
    case 'CANCELLED':
      return { ...base, label: 'Cancelled', tone: 'danger', message: refunded ? 'Cancelled. Your refund has been started.' : 'This booking was cancelled.' };
    case 'REJECTED':
      return { ...base, label: 'Declined', tone: 'danger', message: 'The owner could not accept this request.' };
    default:
      return { ...base, label: status ? status[0] + status.slice(1).toLowerCase() : 'Unknown', tone: 'neutral', message: '' };
  }
}
