import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBadge } from '@/components/StatusBadge';
import { useStore } from '@/context/StoreContext';
import { useAppTheme } from '@/context/ThemeContext';
import { formatDateTime, formatINR } from '@/utils/formatters';

export default function OrdersScreen() {
  const router = useRouter();
  const { orders } = useStore();
  const { colors } = useAppTheme();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>My Orders</Text>
        <View style={[styles.syncBadge, { backgroundColor: colors.successBg }]}>
          <Text style={[styles.syncText, { color: colors.success }]}>LIVE SYNC</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {orders.map((order) => (
          <Pressable
            key={order.id}
            onPress={() => router.push({ pathname: '/order/[id]', params: { id: order.id } })}
            style={[
              styles.card,
              { backgroundColor: colors.backgroundElement, borderColor: colors.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.orderId, { color: colors.primary }]}>
                {order.orderNumber || order.id}
              </Text>
              <StatusBadge status={order.orderStatus} />
            </View>

            <Text style={[styles.meta, { color: colors.textSecondary }]}>
              {order.items.reduce((s, i) => s + i.quantity, 0)} items &bull;{' '}
              {order.orderType.toUpperCase()} &bull; {formatDateTime(order.createdAt)}
            </Text>

            <View style={styles.divider} />

            <View style={styles.rowBetween}>
              <View style={styles.payRow}>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Payment:</Text>
                <StatusBadge status={order.paymentStatus} />
              </View>
              <Text style={[styles.total, { color: colors.text }]}>{formatINR(order.totalAmount)}</Text>
            </View>
          </Pressable>
        ))}

        {orders.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={44} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No Orders Yet</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: 'center' }}>
              Orders placed from checkout will appear here and sync automatically with Califnco Admin.
            </Text>
          </View>
        )}
      </ScrollView>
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
  },
  title: { fontSize: 22, fontWeight: '800' },
  syncBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  syncText: { fontSize: 10, fontWeight: '800' },
  list: { padding: 16, gap: 12, paddingBottom: 32 },
  card: { borderRadius: 16, borderWidth: 1, padding: 15, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 14, fontWeight: '800', fontFamily: 'monospace' },
  meta: { fontSize: 12 },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 2 },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  total: { fontSize: 16, fontWeight: '800' },
  empty: { alignItems: 'center', paddingVertical: 70, gap: 8, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700' },
});
