import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBadge } from '@/components/StatusBadge';
import { useStore } from '@/context/StoreContext';
import { useAppTheme } from '@/context/ThemeContext';
import { formatINR } from '@/utils/formatters';

export default function OrderConfirmationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { orders } = useStore();
  const { colors } = useAppTheme();

  const order = orders.find((o) => o.id === id);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={[styles.successCircle, { backgroundColor: colors.successBg }]}>
          <Ionicons name="checkmark-circle" size={64} color={colors.success} />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>Order Confirmed!</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          Your order is saved in Firestore and synchronized live with the Califnco Admin Console.
        </Text>

        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.idLabel, { color: colors.textSecondary }]}>EXACT ORDER ID</Text>
          <Text style={[styles.orderId, { color: colors.primary }]}>{order?.orderNumber || id}</Text>

          {order && (
            <>
              <View style={styles.row}>
                <Text style={{ color: colors.textSecondary }}>Order Status</Text>
                <StatusBadge status={order.orderStatus} />
              </View>
              <View style={styles.row}>
                <Text style={{ color: colors.textSecondary }}>Payment Status</Text>
                <StatusBadge status={order.paymentStatus} />
              </View>
              <View style={styles.row}>
                <Text style={{ color: colors.textSecondary }}>Total Amount</Text>
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>
                  {formatINR(order.totalAmount)}
                </Text>
              </View>
              {order.razorpayPaymentId && (
                <View style={styles.row}>
                  <Text style={{ color: colors.textSecondary }}>Razorpay Payment ID</Text>
                  <Text style={{ color: colors.text, fontFamily: 'monospace', fontSize: 11 }}>
                    {order.razorpayPaymentId}
                  </Text>
                </View>
              )}
              <View style={{ marginTop: 6 }}>
                <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 2 }}>
                  Delivering To:
                </Text>
                <Text style={{ color: colors.text, fontSize: 12, fontWeight: '600' }}>
                  {order.deliveryAddress.formattedAddress}
                </Text>
              </View>
            </>
          )}
        </View>

        <Pressable
          onPress={() => router.replace({ pathname: '/order/[id]', params: { id: id || '' } })}
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.primaryBtnText}>Track Live Order Details</Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace('/(tabs)')}
          style={[styles.secondaryBtn, { borderColor: colors.border }]}
        >
          <Text style={{ color: colors.text, fontWeight: '700' }}>Continue Shopping</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { padding: 24, alignItems: 'center', gap: 14, paddingTop: 48 },
  successCircle: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800' },
  sub: { fontSize: 13, textAlign: 'center', lineHeight: 20, maxWidth: 320 },
  card: { width: '100%', borderRadius: 18, borderWidth: 1, padding: 18, gap: 10, marginTop: 8 },
  idLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  orderId: { fontSize: 18, fontWeight: '800', fontFamily: 'monospace', marginBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  primaryBtn: { width: '100%', borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  secondaryBtn: { width: '100%', borderRadius: 14, paddingVertical: 14, alignItems: 'center', borderWidth: 1 },
});
