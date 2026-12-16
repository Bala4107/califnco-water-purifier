import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { resolveProductImageSource } from '@/constants/catalog';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useAppTheme } from '@/context/ThemeContext';
import { formatINR } from '@/utils/formatters';

export default function CartScreen() {
  const router = useRouter();
  const { isApprovedDealer } = useAuth();
  const {
    items,
    updateQuantity,
    removeFromCart,
    getUnitPrice,
    subtotal,
    taxAmount,
    deliveryFee,
    totalAmount,
    bulkMinimumIssues,
  } = useCart();
  const { colors } = useAppTheme();

  if (items.length === 0) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
        <View style={styles.emptyWrap}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.primaryLight }]}>
            <Ionicons name="cart-outline" size={44} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Your Cart is Empty</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            Browse 55+ Califnco RO purifiers, water dispensers, pumps, and genuine filter cartridges.
          </Text>
          <Pressable
            onPress={() => router.push('/(tabs)/catalog')}
            style={[styles.browseBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.browseBtnText}>Explore Catalog</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          {isApprovedDealer ? 'Dealer Bulk Order Cart' : 'Shopping Cart'}
        </Text>
        <Text style={[styles.itemCount, { color: colors.textSecondary }]}>{items.length} SKUs</Text>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {isApprovedDealer && bulkMinimumIssues.length > 0 && (
          <View style={[styles.warnBox, { backgroundColor: colors.warningBg, borderColor: colors.warning }]}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.warning} />
            <Text style={[styles.warnText, { color: colors.warning }]}>
              Some items are below their wholesale minimum bulk quantity. Tap &ldquo;Match Min&rdquo; below to qualify for B2B bulk checkout.
            </Text>
          </View>
        )}

        {items.map(({ product, quantity }) => {
          const unitPrice = getUnitPrice(product);
          const belowMin = isApprovedDealer && quantity < product.minBulkQty;
          return (
            <View
              key={product.id}
              style={[
                styles.itemCard,
                { backgroundColor: colors.backgroundElement, borderColor: colors.border },
              ]}
            >
              <View style={styles.thumbWrap}>
                <Image
                  source={resolveProductImageSource(product)}
                  style={styles.thumb}
                  contentFit="contain"
                />
              </View>

              <View style={styles.infoCol}>
                <Text style={[styles.itemName, { color: colors.text }]} numberOfLines={2}>
                  {product.name}
                </Text>
                <Text style={[styles.skuText, { color: colors.textSecondary }]}>
                  {product.sku} &bull; {formatINR(unitPrice)} / unit
                  {isApprovedDealer ? ' (Wholesale)' : ''}
                </Text>

                {belowMin && (
                  <Pressable
                    onPress={() => updateQuantity(product.id, product.minBulkQty)}
                    style={[styles.minBtn, { backgroundColor: colors.dealerBg }]}
                  >
                    <Text style={[styles.minBtnText, { color: colors.dealerAccent }]}>
                      Min Bulk Qty: {product.minBulkQty} (Tap to set)
                    </Text>
                  </Pressable>
                )}

                <View style={styles.actionsRow}>
                  <View style={[styles.qtyBox, { borderColor: colors.border }]}>
                    <Pressable
                      onPress={() => updateQuantity(product.id, quantity - 1)}
                      style={styles.qtyBtn}
                    >
                      <Ionicons name="remove" size={16} color={colors.text} />
                    </Pressable>
                    <Text style={[styles.qtyText, { color: colors.text }]}>{quantity}</Text>
                    <Pressable
                      onPress={() => updateQuantity(product.id, quantity + 1)}
                      style={styles.qtyBtn}
                    >
                      <Ionicons name="add" size={16} color={colors.text} />
                    </Pressable>
                  </View>

                  <Text style={[styles.lineTotal, { color: colors.text }]}>
                    {formatINR(unitPrice * quantity)}
                  </Text>

                  <Pressable onPress={() => removeFromCart(product.id)} style={styles.removeBtn}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            </View>
          );
        })}

        {/* Summary Card */}
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: colors.backgroundElement, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.summaryTitle, { color: colors.text }]}>Price Breakdown</Text>
          <View style={styles.sumRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Subtotal</Text>
            <Text style={{ color: colors.text, fontWeight: '600' }}>{formatINR(subtotal)}</Text>
          </View>
          <View style={styles.sumRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>GST (18%)</Text>
            <Text style={{ color: colors.text, fontWeight: '600' }}>{formatINR(taxAmount)}</Text>
          </View>
          <View style={styles.sumRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Delivery Fee</Text>
            <Text style={{ color: deliveryFee === 0 ? colors.success : colors.text, fontWeight: '600' }}>
              {deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}
            </Text>
          </View>
          <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.totalLabel, { color: colors.text }]}>Total Payable</Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>{formatINR(totalAmount)}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.backgroundElement, borderTopColor: colors.border }]}>
        <Pressable
          disabled={bulkMinimumIssues.length > 0}
          onPress={() => router.push('/checkout')}
          style={[
            styles.checkoutBtn,
            {
              backgroundColor:
                bulkMinimumIssues.length > 0
                  ? colors.border
                  : isApprovedDealer
                    ? colors.dealerAccent
                    : colors.primary,
            },
          ]}
        >
          <Text style={styles.checkoutBtnText}>
            {bulkMinimumIssues.length > 0
              ? 'Meet Bulk Minimums to Checkout'
              : `Proceed to Checkout • ${formatINR(totalAmount)}`}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: { fontSize: 22, fontWeight: '800' },
  itemCount: { fontSize: 12, fontWeight: '600' },
  list: { padding: 16, gap: 12, paddingBottom: 32 },
  warnBox: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  warnText: { fontSize: 12, flex: 1, fontWeight: '600' },
  itemCard: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 12,
  },
  thumbWrap: {
    width: 78,
    height: 78,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    padding: 6,
  },
  thumb: { width: '100%', height: '100%' },
  infoCol: { flex: 1, gap: 4 },
  itemName: { fontSize: 14, fontWeight: '700' },
  skuText: { fontSize: 11 },
  minBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 2,
  },
  minBtnText: { fontSize: 11, fontWeight: '700' },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
  },
  qtyBtn: { paddingHorizontal: 10, paddingVertical: 5 },
  qtyText: { fontSize: 13, fontWeight: '700', minWidth: 22, textAlign: 'center' },
  lineTotal: { fontSize: 15, fontWeight: '800' },
  removeBtn: { padding: 6 },
  summaryCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8, marginTop: 4 },
  summaryTitle: { fontSize: 15, fontWeight: '800', marginBottom: 4 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    marginTop: 4,
    borderTopWidth: 1,
  },
  totalLabel: { fontSize: 15, fontWeight: '800' },
  totalValue: { fontSize: 18, fontWeight: '800' },
  footer: { padding: 16, borderTopWidth: 1 },
  checkoutBtn: { borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  checkoutBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  emptyIcon: { width: 88, height: 88, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 20, fontWeight: '800' },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 20 },
  browseBtn: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 13, borderRadius: 14 },
  browseBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
