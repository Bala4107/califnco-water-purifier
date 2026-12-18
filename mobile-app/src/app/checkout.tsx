import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RazorpayCheckoutModal } from '@/components/RazorpayCheckoutModal';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { useAppTheme } from '@/context/ThemeContext';
import {
  buildRazorpayCheckoutUrl,
  createRazorpayOrder,
  getPaymentGatewayStatus,
  verifyRazorpayPayment,
} from '@/services/paymentService';
import type { Order } from '@/types/models';
import { formatINR, generateOrderId } from '@/utils/formatters';

type PaymentChoice = 'razorpay' | 'cod';

export default function CheckoutScreen() {
  const router = useRouter();
  const { user, isApprovedDealer } = useAuth();
  const {
    items,
    selectedAddress,
    getUnitPrice,
    subtotal,
    taxAmount,
    deliveryFee,
    totalAmount,
    clearCart,
  } = useCart();
  const { placeOrder } = useStore();
  const { colors } = useAppTheme();

  const [paymentChoice, setPaymentChoice] = useState<PaymentChoice>('razorpay');
  const [gatewayLive, setGatewayLive] = useState(false);
  const [checkingGateway, setCheckingGateway] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [rzpModalVisible, setRzpModalVisible] = useState(false);
  const [rzpCheckoutUrl, setRzpCheckoutUrl] = useState('');
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);

  useEffect(() => {
    getPaymentGatewayStatus()
      .then((res) => setGatewayLive(res.razorpayTestMode))
      .finally(() => setCheckingGateway(false));
  }, []);

  function buildOrderRecord(
    orderId: string,
    opts: {
      paymentMethod: Order['paymentMethod'];
      paymentStatus: Order['paymentStatus'];
      razorpayOrderId?: string;
      razorpayPaymentId?: string;
      razorpaySignature?: string;
      razorpayVerified?: boolean;
      note: string;
    }
  ): Order {
    const now = new Date().toISOString();
    return {
      id: orderId,
      orderNumber: orderId,
      userId: user?.uid || 'guest',
      userName: user?.name || 'Customer',
      userEmail: user?.email || '',
      userPhone: selectedAddress?.phone || user?.phone || '',
      customerType: isApprovedDealer ? 'dealer' : 'customer',
      orderType: isApprovedDealer ? 'bulk' : 'retail',
      items: items.map(({ product, quantity }) => {
        const unitPrice = getUnitPrice(product);
        return {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          category: product.category,
          imageKey: product.imageKey,
          imageUrl: product.imageUrl,
          quantity,
          unitPrice,
          lineTotal: unitPrice * quantity,
          isWholesale: isApprovedDealer,
        };
      }),
      subtotal,
      taxAmount,
      deliveryFee,
      totalAmount,
      currency: 'INR',
      deliveryAddress: selectedAddress!,
      paymentMethod: opts.paymentMethod,
paymentStatus: opts.paymentStatus,

...(opts.razorpayOrderId !== undefined && {
  razorpayOrderId: opts.razorpayOrderId,
}),

...(opts.razorpayPaymentId !== undefined && {
  razorpayPaymentId: opts.razorpayPaymentId,
}),

...(opts.razorpaySignature !== undefined && {
  razorpaySignature: opts.razorpaySignature,
}),

...(opts.razorpayVerified !== undefined && {
  razorpayVerified: opts.razorpayVerified,
}),
      orderStatus: 'placed',
      statusHistory: [
        {
          status: 'placed',
          timestamp: now,
          note: opts.note,
          updatedBy: user?.email || 'mobile-app',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
  }

  async function finalizeOrder(order: Order) {
    await placeOrder(order);
    clearCart();
    router.replace({ pathname: '/order-confirmation/[id]', params: { id: order.id } });
  }

  async function handlePlaceOrder() {
    setError(null);
    if (items.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    if (!selectedAddress) {
      setError('Please pick a delivery address on OpenStreetMap before placing order.');
      return;
    }

    const orderId = generateOrderId(isApprovedDealer);
    setProcessing(true);

    try {
      if (paymentChoice === 'cod') {
        const order = buildOrderRecord(orderId, {
          paymentMethod: 'cod',
          paymentStatus: 'pending',
          note: 'Order placed with Cash on Delivery',
        });
        await finalizeOrder(order);
        return;
      }

      // Live Razorpay Test Mode path
      if (gatewayLive) {
        const rzpOrder = await createRazorpayOrder(totalAmount, orderId, {
          califncoOrderId: orderId,
          customerType: isApprovedDealer ? 'dealer' : 'customer',
        });

        if (!rzpOrder.configured || !rzpOrder.orderId || !rzpOrder.keyId) {
          throw new Error(rzpOrder.error || 'Could not create Razorpay order.');
        }

        const url = buildRazorpayCheckoutUrl({
          keyId: rzpOrder.keyId,
          orderId: rzpOrder.orderId,
          amount: rzpOrder.amount || Math.round(totalAmount * 100),
          name: user?.name || 'Califnco Customer',
          email: user?.email || '',
          phone: selectedAddress.phone || user?.phone || '',
          description: `Order ${orderId}`,
        });

        setPendingOrderId(orderId);
        setRzpCheckoutUrl(url);
        setRzpModalVisible(true);
        setProcessing(false);
        return;
      }

      // Explicit Offline Fallback ONLY when Razorpay backend keys aren't configured
      const fallbackOrder = buildOrderRecord(orderId, {
        paymentMethod: 'demo_fallback',
        paymentStatus: 'paid',
        razorpayVerified: false,
        note: 'Offline Razorpay Test Simulation (Server keys pending configuration)',
      });
      await finalizeOrder(fallbackOrder);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
      setProcessing(false);
    }
  }

  async function handleRazorpaySuccess(payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) {
    setRzpModalVisible(false);
    setProcessing(true);
    setError(null);
    try {
      const orderId = pendingOrderId || generateOrderId(isApprovedDealer);
      const verification = await verifyRazorpayPayment({
        ...payload,
        firestoreOrderId: orderId,
      });
      if (!verification.verified) {
        throw new Error(verification.error || 'Razorpay signature verification failed.');
      }

      const order = buildOrderRecord(orderId, {
        paymentMethod: 'razorpay',
        paymentStatus: 'paid',
        razorpayOrderId: payload.razorpay_order_id,
        razorpayPaymentId: payload.razorpay_payment_id,
        razorpaySignature: payload.razorpay_signature,
        razorpayVerified: true,
        note: `Paid & HMAC-verified via Razorpay Test Mode (${payload.razorpay_payment_id})`,
      });
      await finalizeOrder(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment verification failed.');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {isApprovedDealer ? 'Dealer Bulk Checkout' : 'Secure Checkout'}
        </Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {error && (
          <View style={[styles.errBox, { backgroundColor: colors.dangerBg, borderColor: colors.danger }]}>
            <Ionicons name="alert-circle" size={18} color={colors.danger} />
            <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '600', flex: 1 }}>{error}</Text>
          </View>
        )}

        {/* Delivery Address */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Delivery Address</Text>
            <Pressable onPress={() => router.push('/address/picker')}>
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                {selectedAddress ? 'Change / Map' : 'Select on Map'}
              </Text>
            </Pressable>
          </View>

          {selectedAddress ? (
            <View style={{ gap: 4 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                {selectedAddress.label} &bull; {selectedAddress.recipientName}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 18 }}>
                {selectedAddress.formattedAddress}
              </Text>
              <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '600' }}>
                OSM Coords: {selectedAddress.latitude.toFixed(5)}, {selectedAddress.longitude.toFixed(5)} &bull;{' '}
                {selectedAddress.phone}
              </Text>
            </View>
          ) : (
            <Pressable
              onPress={() => router.push('/address/picker')}
              style={[styles.pickMapBtn, { borderColor: colors.primary, backgroundColor: colors.primaryLight }]}
            >
              <Ionicons name="location-outline" size={18} color={colors.primary} />
              <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>
                Select Delivery Location on OpenStreetMap
              </Text>
            </Pressable>
          )}
        </View>

        {/* Payment Method */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Payment Method</Text>

          <Pressable
            onPress={() => setPaymentChoice('razorpay')}
            style={[
              styles.payOption,
              {
                borderColor: paymentChoice === 'razorpay' ? colors.primary : colors.border,
                backgroundColor: paymentChoice === 'razorpay' ? colors.primaryLight : colors.background,
              },
            ]}
          >
            <Ionicons
              name={paymentChoice === 'razorpay' ? 'radio-button-on' : 'radio-button-off'}
              size={20}
              color={paymentChoice === 'razorpay' ? colors.primary : colors.textSecondary}
            />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                Razorpay Online (UPI / Cards / Netbanking)
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
                {checkingGateway
                  ? 'Checking live Razorpay server status...'
                  : gatewayLive
                    ? 'Live Razorpay Test Mode Active (Server HMAC Verified)'
                    : 'Razorpay Server Keys Pending — Uses Offline Test Simulation'}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => setPaymentChoice('cod')}
            style={[
              styles.payOption,
              {
                borderColor: paymentChoice === 'cod' ? colors.primary : colors.border,
                backgroundColor: paymentChoice === 'cod' ? colors.primaryLight : colors.background,
              },
            ]}
          >
            <Ionicons
              name={paymentChoice === 'cod' ? 'radio-button-on' : 'radio-button-off'}
              size={20}
              color={paymentChoice === 'cod' ? colors.primary : colors.textSecondary}
            />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                Pay on Delivery (COD / B2B Invoice)
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
                Order creates with pending payment status until collected.
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Order Totals */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Order Summary ({items.length} SKUs)
          </Text>
          {items.map(({ product, quantity }) => (
            <View key={product.id} style={styles.rowBetween}>
              <Text style={{ color: colors.textSecondary, fontSize: 12, flex: 1 }} numberOfLines={1}>
                {quantity}x {product.name}
              </Text>
              <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>
                {formatINR(getUnitPrice(product) * quantity)}
              </Text>
            </View>
          ))}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.rowBetween}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Subtotal + GST (18%) + Delivery</Text>
            <Text style={{ color: colors.primary, fontSize: 18, fontWeight: '800' }}>
              {formatINR(totalAmount)}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.backgroundElement, borderTopColor: colors.border }]}>
        <Pressable
          disabled={processing}
          onPress={handlePlaceOrder}
          style={[
            styles.payBtn,
            {
              backgroundColor: isApprovedDealer ? colors.dealerAccent : colors.primary,
              opacity: processing ? 0.7 : 1,
            },
          ]}
        >
          {processing ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.payBtnText}>
              {paymentChoice === 'razorpay'
                ? gatewayLive
                  ? `Pay ${formatINR(totalAmount)} via Razorpay Test`
                  : `Place Test Order • ${formatINR(totalAmount)}`
                : `Confirm COD Order • ${formatINR(totalAmount)}`}
            </Text>
          )}
        </Pressable>
      </View>

      <RazorpayCheckoutModal
        visible={rzpModalVisible}
        checkoutUrl={rzpCheckoutUrl}
        onSuccess={handleRazorpaySuccess}
        onFailure={(msg) => {
          setRzpModalVisible(false);
          setError(msg);
        }}
        onDismiss={() => {
          setRzpModalVisible(false);
          setError('Payment window dismissed before completion.');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  errBox: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  pickMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  divider: { height: 1, marginVertical: 4 },
  footer: { padding: 16, borderTopWidth: 1 },
  payBtn: { borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  payBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
