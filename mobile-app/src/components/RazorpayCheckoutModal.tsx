import { Ionicons } from '@expo/vector-icons';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

interface RazorpaySuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutModalProps {
  visible: boolean;
  checkoutUrl: string;
  onSuccess: (payload: RazorpaySuccessPayload) => void;
  onFailure: (errorMessage: string) => void;
  onDismiss: () => void;
}

export function RazorpayCheckoutModal({
  visible,
  checkoutUrl,
  onSuccess,
  onFailure,
  onDismiss,
}: RazorpayCheckoutModalProps) {
  function handleMessage(event: WebViewMessageEvent) {
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        event?: 'success' | 'failed' | 'dismissed';
        payload?: RazorpaySuccessPayload;
        error?: string;
      };
      if (msg.event === 'success' && msg.payload) {
        onSuccess(msg.payload);
      } else if (msg.event === 'failed') {
        onFailure(msg.error || 'Razorpay payment failed.');
      } else if (msg.event === 'dismissed') {
        onDismiss();
      }
    } catch {
      onFailure('Unexpected payment gateway response.');
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onDismiss}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={styles.title}>Razorpay Test Checkout</Text>
          <Pressable onPress={onDismiss} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color="#0F172A" />
          </Pressable>
        </View>
        {Platform.OS === 'web' ? (
          <iframe
            title="Razorpay Checkout"
            src={checkoutUrl}
            style={{ width: '100%', height: '100%', border: 'none' }}
          />
        ) : (
          <WebView
            source={{ uri: checkoutUrl }}
            onMessage={handleMessage}
            javaScriptEnabled
            domStorageEnabled
            style={styles.webview}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeBtn: {
    padding: 6,
  },
  webview: {
    flex: 1,
  },
});
