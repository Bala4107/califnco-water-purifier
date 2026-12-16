import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ImageZoomModal } from '@/components/ImageZoomModal';
import { resolveProductImageSource } from '@/constants/catalog';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { useAppTheme } from '@/context/ThemeContext';
import { formatINR } from '@/utils/formatters';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isApprovedDealer } = useAuth();
  const { addToCart } = useCart();
  const { products } = useStore();
  const { colors } = useAppTheme();

  const product = products.find((p) => p.id === id);
  const [qty, setQty] = useState(() => (isApprovedDealer && product ? product.minBulkQty : 1));
  const [zoomVisible, setZoomVisible] = useState(false);

  if (!product) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <View style={styles.notFound}>
          <Text style={[styles.notFoundText, { color: colors.text }]}>Product not found.</Text>
          <Pressable onPress={() => router.back()} style={[styles.backPill, { backgroundColor: colors.primary }]}>
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const imgSource = resolveProductImageSource(product);
  const activePrice = isApprovedDealer ? product.wholesalePrice : product.retailPrice;
  const outOfStock = product.stockQuantity <= 0 || product.status === 'out_of_stock';
  const savings = product.retailPrice - product.wholesalePrice;

  function handleAdd(goToCart: boolean) {
    if (!product) return;
    addToCart(product, qty);
    if (goToCart) {
      router.push('/(tabs)/cart');
    } else {
      router.back();
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          {product.category}
        </Text>
        <Pressable onPress={() => router.push('/(tabs)/cart')} style={styles.iconBtn}>
          <Ionicons name="cart-outline" size={22} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Tappable Image with Zoom Trigger */}
        <Pressable onPress={() => setZoomVisible(true)} style={styles.imageCard}>
          <Image source={imgSource} style={styles.heroImage} contentFit="contain" />
          <View style={styles.zoomHint}>
            <Ionicons name="search-outline" size={14} color="#FFFFFF" />
            <Text style={styles.zoomHintText}>Tap to Zoom</Text>
          </View>
        </Pressable>

        {/* Product Meta */}
        <View style={styles.metaBlock}>
          <View style={styles.skuRow}>
            <Text style={[styles.skuPill, { color: colors.primary, backgroundColor: colors.primaryLight }]}>
              {product.sku}
            </Text>
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={14} color="#F59E0B" />
              <Text style={[styles.ratingText, { color: colors.text }]}>{product.rating.toFixed(1)}</Text>
            </View>
            <Text style={{ color: outOfStock ? colors.danger : colors.success, fontSize: 12, fontWeight: '700' }}>
              {outOfStock ? 'Out of Stock' : `In Stock (${product.stockQuantity})`}
            </Text>
          </View>

          <Text style={[styles.name, { color: colors.text }]}>{product.name}</Text>
          <Text style={[styles.desc, { color: colors.textSecondary }]}>{product.description}</Text>

          {/* Price Card */}
          <View
            style={[
              styles.priceCard,
              {
                backgroundColor: isApprovedDealer ? colors.dealerBg : colors.backgroundElement,
                borderColor: isApprovedDealer ? colors.dealerAccent : colors.border,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
              <Text style={[styles.priceMain, { color: colors.text }]}>{formatINR(activePrice)}</Text>
              {isApprovedDealer && (
                <Text style={[styles.mrpStrike, { color: colors.textSecondary }]}>
                  MRP {formatINR(product.retailPrice)}
                </Text>
              )}
            </View>
            <Text style={{ color: isApprovedDealer ? colors.dealerAccent : colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
              {isApprovedDealer
                ? `Approved Dealer Wholesale Rate (Save ${formatINR(savings)}/unit • Min Bulk Qty: ${product.minBulkQty})`
                : `Inclusive of quality inspection • ${product.warrantyMonths > 0 ? `${product.warrantyMonths} Months Warranty` : 'Genuine Consumable'}`}
            </Text>
          </View>

          {/* Specifications */}
          <View style={[styles.specsCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            <Text style={[styles.specsTitle, { color: colors.text }]}>Technical Specifications</Text>
            {Object.entries(product.specs || {}).map(([k, v]) => (
              <View key={k} style={[styles.specRow, { borderBottomColor: colors.border }]}>
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{k}</Text>
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>{v}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={[styles.footer, { backgroundColor: colors.backgroundElement, borderTopColor: colors.border }]}>
        <View style={[styles.qtyBox, { borderColor: colors.border }]}>
          <Pressable
            onPress={() =>
              setQty((q) => Math.max(isApprovedDealer ? product.minBulkQty : 1, q - 1))
            }
            style={styles.qtyBtn}
          >
            <Ionicons name="remove" size={18} color={colors.text} />
          </Pressable>
          <Text style={[styles.qtyVal, { color: colors.text }]}>{qty}</Text>
          <Pressable onPress={() => setQty((q) => q + 1)} style={styles.qtyBtn}>
            <Ionicons name="add" size={18} color={colors.text} />
          </Pressable>
        </View>

        <Pressable
          disabled={outOfStock}
          onPress={() => handleAdd(false)}
          style={[
            styles.addBtn,
            {
              backgroundColor: outOfStock
                ? colors.border
                : isApprovedDealer
                  ? colors.dealerAccent
                  : colors.primary,
            },
          ]}
        >
          <Ionicons name="cart-outline" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>
            {isApprovedDealer ? `Add Bulk (${qty})` : `Add to Cart • ${formatINR(activePrice * qty)}`}
          </Text>
        </Pressable>
      </View>

      <ImageZoomModal
        visible={zoomVisible}
        source={imgSource}
        title={product.name}
        onClose={() => setZoomVisible(false)}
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
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  iconBtn: { padding: 6 },
  headerTitle: { fontSize: 15, fontWeight: '700', flex: 1, textAlign: 'center' },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  imageCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    height: 280,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    position: 'relative',
  },
  heroImage: { width: '100%', height: '100%' },
  zoomHint: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  zoomHintText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  metaBlock: { gap: 12 },
  skuRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  skuPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, fontSize: 11, fontWeight: '800' },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 13, fontWeight: '700' },
  name: { fontSize: 21, fontWeight: '800', lineHeight: 28 },
  desc: { fontSize: 14, lineHeight: 21 },
  priceCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 4 },
  priceMain: { fontSize: 24, fontWeight: '800' },
  mrpStrike: { fontSize: 14, textDecorationLine: 'line-through' },
  specsCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  specsTitle: { fontSize: 15, fontWeight: '800', marginBottom: 4 },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderTopWidth: 1,
  },
  qtyBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12 },
  qtyBtn: { paddingHorizontal: 12, paddingVertical: 10 },
  qtyVal: { fontSize: 15, fontWeight: '800', minWidth: 26, textAlign: 'center' },
  addBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  notFoundText: { fontSize: 16, fontWeight: '700' },
  backPill: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
});
