
import { paymentAPI } from '../api/paymentAPI';

class PaymentService {
  // Verification is now handled in WebView screen

  static async getPaymentStatus(bookingId) {
    try {
      const response = await paymentAPI.getPaymentStatus(bookingId);
      return response.success ? response.data : null;
    } catch (error) {
      console.error('Error fetching payment status:', error);
      return null;
    }
  }
}

export default PaymentService;