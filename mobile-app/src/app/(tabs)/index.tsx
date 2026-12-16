import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProductCard } from '@/components/ProductCard';
import { PRODUCT_LOCAL_IMAGES } from '@/constants/catalog';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { useAppTheme } from '@/context/ThemeContext';

export default function HomeScreen() {
  const router = useRouter();
  const { user, isApprovedDealer, isDemoMode } = useAuth();
  const { addToCart } = useCart();
  const { products, categories, unreadNotifications } = useStore();
  const { colors } = useAppTheme();

  const featuredProducts = useMemo(() => {
    const featured = products.filter((p) => p.featured);
    return (featured.length >= 6 ? featured : products).slice(0, 8);
  }, [products]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>
              Welcome back, {user?.name?.split(' ')[0] || 'Guest'}
            </Text>
            <View style={styles.brandRow}>
              <Text style={[styles.brandName, { color: colors.text }]}>Califnco</Text>
              <View
                style={[
                  styles.rolePill,
                  { backgroundColor: isApprovedDealer ? colors.dealerBg : colors.primaryLight },
                ]}
              >
                <Text
                  style={[
                    styles.rolePillText,
                    { color: isApprovedDealer ? colors.dealerAccent : colors.primary },
                  ]}
                >
                  {isApprovedDealer ? 'B2B DEALER' : 'CUSTOMER'}
                </Text>
              </View>
            </View>
          </View>

          <Pressable
            onPress={() => router.push('/notifications')}
            style={[styles.iconBtn, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.text} />
            {unreadNotifications > 0 && (
              <View style={styles.notifDot}>
                <Text style={styles.notifCount}>
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </Text>
              </View>
            )}
          </Pressable>
        </View>

        {isDemoMode && (
          <View style={[styles.demoBanner, { backgroundColor: colors.warningBg, borderColor: colors.warning }]}>
            <Ionicons name="information-circle-outline" size={16} color={colors.warning} />
            <Text style={[styles.demoBannerText, { color: colors.warning }]}>
              Offline Demo Mode — Add Firebase keys in .env for live Firestore sync
            </Text>
          </View>
        )}

        {/* Search Shortcut */}
        <Pressable
          onPress={() => router.push('/(tabs)/catalog')}
          style={[styles.searchBox, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
          <Text style={[styles.searchPlaceholder, { color: colors.textSecondary }]}>
            Search RO purifiers, booster pumps, membranes, spares...
          </Text>
        </Pressable>

        {/* Hero Banner */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: isApprovedDealer ? colors.dealerAccent : colors.primary },
          ]}
        >
          <View style={styles.heroTextCol}>
            <Text style={styles.heroEyebrow}>
              {isApprovedDealer ? 'WHOLESALE PRICING ACTIVE' : 'PURE DRINKING WATER'}
            </Text>
            <Text style={styles.heroTitle}>
              {isApprovedDealer
                ? 'Save up to 35% on Bulk RO & Pump Orders'
                : '7-Stage RO + UV + Copper Purifiers'}
            </Text>
            <Text style={styles.heroSub}>
              {isApprovedDealer
                ? `Explore ${products.length} B2B SKUs with instant GST invoicing & priority dispatch.`
                : 'Free doorstep delivery over ₹999 • Live OSM map delivery • Razorpay secure checkout'}
            </Text>
            <Pressable
              onPress={() =>
                router.push(isApprovedDealer ? '/dealer' : '/(tabs)/catalog')
              }
              style={styles.heroCta}
            >
              <Text
                style={[
                  styles.heroCtaText,
                  { color: isApprovedDealer ? colors.dealerAccent : colors.primary },
                ]}
              >
                {isApprovedDealer ? 'Open Bulk Order Portal' : `Shop ${products.length} Products`}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickGrid}>
          {[
            {
              label: 'Book Service',
              icon: 'build-outline' as const,
              route: '/services' as const,
              tint: colors.primary,
            },
            {
              label: isApprovedDealer ? 'Dealer Hub' : 'Become Dealer',
              icon: 'business-outline' as const,
              route: '/dealer' as const,
              tint: colors.dealerAccent,
            },
            {
              label: 'Delivery Map',
              icon: 'location-outline' as const,
              route: '/address/picker' as const,
              tint: colors.success,
            },
            {
              label: 'My Orders',
              icon: 'receipt-outline' as const,
              route: '/(tabs)/orders' as const,
              tint: colors.warning,
            },
          ].map((item) => (
            <Pressable
              key={item.label}
              onPress={() => router.push(item.route)}
              style={[
                styles.quickTile,
                { backgroundColor: colors.backgroundElement, borderColor: colors.border },
              ]}
            >
              <View style={[styles.quickIcon, { backgroundColor: `${item.tint}18` }]}>
                <Ionicons name={item.icon} size={20} color={item.tint} />
              </View>
              <Text style={[styles.quickLabel, { color: colors.text }]} numberOfLines={1}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Categories */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Shop by Category</Text>
          <Pressable onPress={() => router.push('/(tabs)/catalog')}>
            <Text style={[styles.sectionLink, { color: colors.primary }]}>View All</Text>
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
          {categories.map((cat) => (
            <Pressable
              key={cat.id}
              onPress={() =>
                router.push({ pathname: '/(tabs)/catalog', params: { category: cat.name } })
              }
              style={[
                styles.catCard,
                { backgroundColor: colors.backgroundElement, borderColor: colors.border },
              ]}
            >
              <View style={styles.catImgWrap}>
                <Image
                  source={PRODUCT_LOCAL_IMAGES[cat.imageKey]}
                  style={styles.catImg}
                  contentFit="contain"
                />
              </View>
              <Text style={[styles.catTitle, { color: colors.text }]} numberOfLines={1}>
                {cat.name}
              </Text>
              <Text style={[styles.catCount, { color: colors.textSecondary }]}>
                {cat.productCount} products
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Featured Products */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {isApprovedDealer ? 'Top Wholesale Picks' : 'Featured Purifiers & Spares'}
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/catalog')}>
            <Text style={[styles.sectionLink, { color: colors.primary }]}>See All ({products.length})</Text>
          </Pressable>
        </View>

        <View style={styles.grid}>
          {featuredProducts.map((item) => (
            <View key={item.id} style={styles.gridCol}>
              <ProductCard
                product={item}
                isApprovedDealer={isApprovedDealer}
                onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.id } })}
                onAddToCart={() => addToCart(item, isApprovedDealer ? item.minBulkQty : 1)}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { padding: 16, gap: 16, paddingBottom: 32 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  greeting: { fontSize: 12, fontWeight: '500' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  brandName: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  rolePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  rolePillText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  notifCount: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  demoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  demoBannerText: { fontSize: 11, fontWeight: '600', flex: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  searchPlaceholder: { fontSize: 13 },
  heroCard: { borderRadius: 20, padding: 20 },
  heroTextCol: { gap: 6 },
  heroEyebrow: { color: '#DBEAFE', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', lineHeight: 26 },
  heroSub: { color: '#EFF6FF', fontSize: 12, lineHeight: 18 },
  heroCta: {
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  heroCtaText: { fontSize: 13, fontWeight: '800' },
  quickGrid: { flexDirection: 'row', gap: 10 },
  quickTile: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 6,
  },
  quickIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  sectionLink: { fontSize: 13, fontWeight: '700' },
  catRow: { gap: 12, paddingRight: 8 },
  catCard: {
    width: 124,
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
    alignItems: 'center',
    gap: 4,
  },
  catImgWrap: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    marginBottom: 4,
  },
  catImg: { width: '100%', height: '100%' },
  catTitle: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  catCount: { fontSize: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridCol: { width: '48%' },
});
