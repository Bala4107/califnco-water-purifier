import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBadge } from '@/components/StatusBadge';
import { isFirebaseConfigured } from '@/config/firebase';
import { PRODUCT_LOCAL_IMAGES } from '@/constants/catalog';
import { useStore } from '@/context/StoreContext';
import { useAppTheme } from '@/context/ThemeContext';
import { subscribeSingleOrder } from '@/services/firestoreService';
import type { Order } from '@/types/models';
import { formatDateTime, formatINR } from '@/utils/formatters';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { orders, cancelOrder } = useStore();
  const { colors } = useAppTheme();

  const fromStore = orders.find((o) => o.id === id);
  const [liveOrder, setLiveOrder] = useState<Order | null>(fromStore || null);

  useEffect(() => {
    if (fromStore) setLiveOrder(fromStore);
  }, [fromStore]);

  useEffect(() => {
    if (!isFirebaseConfigured || !id) return;
    return subscribeSingleOrder(id, (next) => {
      if (next) setLiveOrder(next);
    });
  }, [id]);

  if (!liveOrder) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>Order not found: {id}</Text>
          <Pressable onPress={() => router.back()}>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{liveOrder.orderNumber}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {/* Status Summary */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Order Status</Text>
            <StatusBadge status={liveOrder.orderStatus} />
          </View>
          <View style={styles.rowBetween}>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Payment Status</Text>
            <StatusBadge status={liveOrder.paymentStatus} />
          </View>
          <View style={styles.rowBetween}>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Placed At</Text>
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: '600' }}>
              {formatDateTime(liveOrder.createdAt)}
            </Text>
          </View>
        </View>

        {/* Timeline */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Live Order Timeline</Text>
          {(liveOrder.statusHistory || []).map((step, i) => (
            <View key={i} style={styles.timelineRow}>
              <View style={[styles.dot, { backgroundColor: colors.primary }]} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>
                  {step.status.toUpperCase()} &bull; {formatDateTime(step.timestamp)}
                </Text>
                {step.note ? (
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{step.note}</Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>

        {/* Items */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Items ({liveOrder.items.length})</Text>
          {liveOrder.items.map((item) => (
            <View key={item.productId} style={styles.itemRow}>
              <Image
                source={PRODUCT_LOCAL_IMAGES[item.imageKey]}
                style={styles.thumb}
                contentFit="contain"
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700' }} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
                  {item.quantity} &times; {formatINR(item.unitPrice)}
                </Text>
              </View>
              <Text style={{ color: colors.text, fontWeight: '800' }}>{formatINR(item.lineTotal)}</Text>
            </View>
          ))}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.rowBetween}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>Total Paid / Payable</Text>
            <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 17 }}>
              {formatINR(liveOrder.totalAmount)}
            </Text>
          </View>
        </View>

        {/* Delivery Address */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Delivery Address</Text>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>
            {liveOrder.deliveryAddress.recipientName} ({liveOrder.deliveryAddress.phone})
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
            {liveOrder.deliveryAddress.formattedAddress}
          </Text>
          <Text style={{ color: colors.primary, fontSize: 11 }}>
            Coords: {liveOrder.deliveryAddress.latitude.toFixed(5)}, {liveOrder.deliveryAddress.longitude.toFixed(5)}
          </Text>
        </View>

        {liveOrder.orderStatus === 'placed' && (
          <Pressable
            onPress={() => {
              Alert.alert('Cancel Order', 'Do you want to cancel this order?', [
                { text: 'No', style: 'cancel' },
                { text: 'Yes, Cancel', style: 'destructive', onPress: () => cancelOrder(liveOrder.id) },
              ]);
            }}
            style={[styles.cancelBtn, { borderColor: colors.danger, backgroundColor: colors.dangerBg }]}
          >
            <Text style={{ color: colors.danger, fontWeight: '700' }}>Cancel Order</Text>
          </Pressable>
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
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 15, fontWeight: '800', fontFamily: 'monospace' },
  container: { padding: 16, gap: 14, paddingBottom: 36 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timelineRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 48, height: 48, backgroundColor: '#FFFFFF', borderRadius: 8 },
  divider: { height: 1, marginVertical: 4 },
  cancelBtn: { borderWidth: 1, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
});
