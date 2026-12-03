import { apiClient } from './client';

export const paymentAPI = {
  createOrder: (bookingId, amount) =>
    apiClient.post('/payments/create-order', {
      booking_id: bookingId,
      amount: amount
    }),

  verifyPayment: ({ order_id }) =>
    apiClient.post('/payments/verify', { order_id }),

  getPaymentStatus: (bookingId) =>
    apiClient.get(`/payments/status/${bookingId}`)
};