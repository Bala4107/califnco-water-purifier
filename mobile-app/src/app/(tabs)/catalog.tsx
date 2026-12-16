import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProductCard } from '@/components/ProductCard';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { useAppTheme } from '@/context/ThemeContext';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'rating';

export default function CatalogScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const { isApprovedDealer } = useAuth();
  const { addToCart } = useCart();
  const { products, categories } = useStore();
  const { colors } = useAppTheme();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);

  useEffect(() => {
    if (params.category) {
      setSelectedCategory(params.category);
    }
  }, [params.category]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (inStockOnly && p.stockQuantity <= 0) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) =>
        (isApprovedDealer ? a.wholesalePrice : a.retailPrice) -
        (isApprovedDealer ? b.wholesalePrice : b.retailPrice)
      );
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) =>
        (isApprovedDealer ? b.wholesalePrice : b.retailPrice) -
        (isApprovedDealer ? a.wholesalePrice : a.retailPrice)
      );
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating);
    } else {
      sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }
    return sorted;
  }, [products, search, selectedCategory, sortBy, inStockOnly, isApprovedDealer]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          {isApprovedDealer ? 'Wholesale B2B Catalog' : 'Product Catalog'}
        </Text>
        <Text style={[styles.countText, { color: colors.textSecondary }]}>
          {filtered.length} of {products.length} items
        </Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <View style={[styles.searchBar, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by product name, SKU, or feature..."
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Category Chips */}
      <View style={{ height: 42 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {['All', ...categories.map((c) => c.name)].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.backgroundElement,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? '#FFFFFF' : colors.text }]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Sort & Stock Filter Bar */}
      <View style={{ height: 38, marginTop: 6 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {[
            { id: 'featured' as const, label: 'Featured' },
            { id: 'price_asc' as const, label: 'Price: Low to High' },
            { id: 'price_desc' as const, label: 'Price: High to Low' },
            { id: 'rating' as const, label: 'Top Rated' },
          ].map((opt) => {
            const active = sortBy === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setSortBy(opt.id)}
                style={[
                  styles.sortChip,
                  {
                    backgroundColor: active ? colors.primaryLight : colors.backgroundElement,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.sortText, { color: active ? colors.primary : colors.textSecondary }]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => setInStockOnly((v) => !v)}
            style={[
              styles.sortChip,
              {
                backgroundColor: inStockOnly ? colors.successBg : colors.backgroundElement,
                borderColor: inStockOnly ? colors.success : colors.border,
              },
            ]}
          >
            <Text style={[styles.sortText, { color: inStockOnly ? colors.success : colors.textSecondary }]}>
              In Stock Only
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      {/* 2-Column Product Grid */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.col}>
            <ProductCard
              product={item}
              isApprovedDealer={isApprovedDealer}
              onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.id } })}
              onAddToCart={() => addToCart(item, isApprovedDealer ? item.minBulkQty : 1)}
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={42} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No matching products</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
              Try clearing your search or selecting &ldquo;All&rdquo; categories.
            </Text>
          </View>
        }
      />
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
    paddingTop: 10,
    paddingBottom: 8,
  },
  title: { fontSize: 22, fontWeight: '800' },
  countText: { fontSize: 12, fontWeight: '600' },
  searchWrap: { paddingHorizontal: 16, marginBottom: 10 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 2 },
  chipsRow: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  sortChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  sortText: { fontSize: 11, fontWeight: '600' },
  listContent: { padding: 16, gap: 12, paddingBottom: 28 },
  row: { gap: 12 },
  col: { flex: 1, maxWidth: '48.5%' },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
});
