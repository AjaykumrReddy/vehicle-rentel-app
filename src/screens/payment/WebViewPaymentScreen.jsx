import React, { useState, useRef } from 'react';
import {
  Linking,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { paymentAPI } from '../../api/paymentAPI';
import { useAlert } from '../../hooks/useAlert';
import CustomAlert from '../../components/CommonComponents/CustomAlert';

// Must match the host/path of CASHFREE_RETURN_URL on the backend
const RETURN_URL_MARKER = 'payment-return';

export default function WebViewPaymentScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { booking } = route.params;
  const [loading, setLoading] = useState(true);
  const [paymentHtml, setPaymentHtml] = useState(null);
  const [orderId, setOrderId] = useState(null);
  const [isVerifying, setVerifying] = useState(false);
  const verifying = useRef(false);
  const webViewRef = useRef(null);
  const { alertConfig, visible, hideAlert, showError, showWarning } = useAlert();

  React.useEffect(() => {
    initializePayment();
  }, []);

  const initializePayment = async () => {
    try {
      const response = await paymentAPI.createOrder(
        booking.booking_id || booking.id,
        booking.total_amount
      );

      if (response.success) {
        const { order_id, payment_session_id, environment } = response.data;
        setOrderId(order_id);
        setPaymentHtml(generatePaymentHTML(payment_session_id, environment));
      } else {
        const detail = response.error?.detail || 'Failed to initialize payment';
        showError('Error', detail, [{ text: 'OK', onPress: () => navigation.goBack() }]);
      }
    } catch (error) {
      showError('Error', 'Payment initialization failed', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } finally {
      setLoading(false);
    }
  };

  // Opens the Cashfree hosted checkout. When the payment finishes Cashfree redirects
  // to the return_url, which we intercept in handleShouldStartLoad.
  const generatePaymentHTML = (paymentSessionId, environment) => `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
    </head>
    <body style="font-family: sans-serif; text-align: center; padding-top: 40px;">
      <p>Opening secure checkout...</p>
      <script>
        window.onload = function () {
          var cashfree = Cashfree({ mode: '${environment === 'production' ? 'production' : 'sandbox'}' });
          cashfree.checkout({
            paymentSessionId: '${paymentSessionId}',
            redirectTarget: '_self'
          });
        };
      </script>
    </body>
    </html>
  `;

  const handleShouldStartLoad = (request) => {
    const url = request.url || '';

    if (url.includes(RETURN_URL_MARKER)) {
      if (!verifying.current) {
        verifying.current = true;
        verifyPayment();
      }
      return false;
    }

    // UPI apps / intents etc. must be opened outside the WebView
    if (!/^(https?:|about:|data:)/i.test(url)) {
      Linking.openURL(url).catch(() => {
        showWarning('App not found', 'Could not open the selected payment app.');
      });
      return false;
    }
    return true;
  };

  const verifyPayment = async () => {
    setVerifying(true);
    try {
      const response = await paymentAPI.verifyPayment({ order_id: orderId });

      if (response.success) {
        navigation.replace('PaymentSuccess', {
          booking,
          paymentData: response.data
        });
      } else {
        const detail = response.error?.detail || 'Payment was not completed.';
        showError('Payment Failed', detail, [{ text: 'OK', onPress: () => navigation.goBack() }]);
      }
    } catch (error) {
      showError('Error', 'Payment verification failed', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } finally {
      setVerifying(false);
      verifying.current = false;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {alertConfig && (
        <CustomAlert
          visible={visible}
          title={alertConfig.title}
          message={alertConfig.message}
          buttons={alertConfig.buttons}
          type={alertConfig.type}
          onClose={hideAlert}
        />
      )}

      {loading || isVerifying ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.text }]}>
            {isVerifying ? 'Confirming payment...' : 'Initializing payment...'}
          </Text>
        </View>
      ) : (
        paymentHtml && (
          <WebView
            ref={webViewRef}
            source={{ html: paymentHtml, baseUrl: 'https://sdk.cashfree.com' }}
            style={styles.webview}
            originWhitelist={['*']}
            onShouldStartLoadWithRequest={handleShouldStartLoad}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            startInLoadingState={true}
            scalesPageToFit={true}
          />
        )
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    padding: 16,
    borderBottomWidth: 1 
  },
  backButton: { fontSize: 24 },
  headerTitle: { fontSize: 18, fontWeight: '600' },
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  loadingText: { 
    marginTop: 16, 
    fontSize: 16 
  },
  webview: { flex: 1 },
});