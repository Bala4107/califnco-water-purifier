import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { resolveProductImageSource } from '@/constants/catalog';
import { useAppTheme } from '@/context/ThemeContext';
import type { Product } from '@/types/models';
import { formatINR } from '@/utils/formatters';

interface ProductCardProps {
  product: Product;
  isApprovedDealer: boolean;
  onPress: () => void;
  onAddToCart: () => void;
}

export function ProductCard({ product, isApprovedDealer, onPress, onAddToCart }: ProductCardProps) {
  const { colors } = useAppTheme();
  const displayPrice = isApprovedDealer ? product.wholesalePrice : product.retailPrice;
  const outOfStock = product.stockQuantity <= 0 || product.status === 'out_of_stock';
  const savingsPct = Math.round(
    ((product.retailPrice - product.wholesalePrice) / product.retailPrice) * 100
  );

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.backgroundElement,
          borderColor: colors.border,
          opacity: pressed ? 0.94 : 1,
        },
      ]}
    >
      <View style={styles.imageWrap}>
        <Image
          source={resolveProductImageSource(product)}
          style={styles.image}
          contentFit="contain"
          transition={180}
        />
        {isApprovedDealer ? (
          <View style={[styles.badge, { backgroundColor: colors.dealerAccent }]}>
            <Text style={styles.badgeText}>B2B -{savingsPct}%</Text>
          </View>
        ) : product.featured ? (
          <View style={[styles.badge, { backgroundColor: colors.primary }]}>
            <Text style={styles.badgeText}>FEATURED</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={[styles.category, { color: colors.primary }]} numberOfLines={1}>
          {product.category}
        </Text>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {product.name}
        </Text>

        <View style={styles.ratingRow}>
          <Ionicons name="star" size={12} color="#F59E0B" />
          <Text style={[styles.ratingText, { color: colors.textSecondary }]}>
            {product.rating.toFixed(1)} &bull; {outOfStock ? 'Out of stock' : `${product.stockQuantity} left`}
          </Text>
        </View>

        <View style={styles.priceRow}>
          <View>
            <Text style={[styles.price, { color: colors.text }]}>{formatINR(displayPrice)}</Text>
            {isApprovedDealer && (
              <Text style={[styles.strike, { color: colors.textSecondary }]}>
                MRP {formatINR(product.retailPrice)}
              </Text>
            )}
          </View>

          <Pressable
            disabled={outOfStock}
            onPress={(e) => {
              e.stopPropagation();
              onAddToCart();
            }}
            style={({ pressed }) => [
              styles.addBtn,
              {
                backgroundColor: outOfStock
                  ? colors.border
                  : isApprovedDealer
                    ? colors.dealerAccent
                    : colors.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons name="add" size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>
              {isApprovedDealer ? `Bulk (${product.minBulkQty})` : 'Add'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    flex: 1,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  imageWrap: {
    backgroundColor: '#FFFFFF',
    height: 144,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  body: {
    padding: 12,
    gap: 4,
    flex: 1,
    justifyContent: 'space-between',
  },
  category: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    minHeight: 36,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  ratingText: {
    fontSize: 11,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 6,
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
  },
  strike: {
    fontSize: 10,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 2,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
