
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';

export default function DealerScreen() {
  const router = useRouter();
  const { user, isApprovedDealer, logout } = useAuth();
  const { colors } = useAppTheme();

  const dealerStatus = user?.dealerStatus || 'none';

  const statusMessage =
    dealerStatus === 'approved'
      ? 'Your dealer account is approved. You can access the dealer shopping experience.'
      : dealerStatus === 'pending'
        ? 'Your dealer application is waiting for admin approval.'
        : dealerStatus === 'rejected'
          ? 'Your dealer application was rejected. Please contact the administrator for more information.'
          : 'You have not completed your dealer registration yet.';

  async function handleLogout() {
    await logout();
    router.replace('/auth/login');
  }

function handleDealerAction() {
  if (isApprovedDealer) {
    router.push('/(tabs)/catalog');
    return;
  }

  if (dealerStatus === 'none' || dealerStatus === 'rejected') {
    router.push('/dealer/apply');
    return;
  }

  Alert.alert(
    'Application Pending',
    statusMessage,
    [{ text: 'OK' }]
  );
}

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => router.replace('/(tabs)')}>
            <Ionicons
              name="arrow-back"
              size={25}
              color={colors.text}
            />
          </Pressable>

          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Dealer Portal
          </Text>
        </View>

        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.dealerAccent  },
          ]}
        >
          <Ionicons name="business" size={42} color="#FFFFFF" />

          <Text style={styles.heroTitle}>
            Welcome to Califnco B2B
          </Text>

          <Text style={styles.heroSubtitle}>
            Your dealer account and wholesale shopping portal.
          </Text>
        </View>

        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.backgroundElement,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Dealer Account
          </Text>

          <View style={styles.profileRow}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: colors.primary },
              ]}
            >
              <Ionicons name="person" size={26} color="#FFFFFF" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.text }]}>
                {user?.name || 'Dealer'}
              </Text>

              <Text
                style={{
                  color: colors.textSecondary,
                  fontSize: 12,
                }}
              >
                {user?.email || ''}
              </Text>
            </View>
          </View>

          <View style={styles.statusRow}>
            <Text style={{ color: colors.text, fontWeight: '600' }}>
              Account Status
            </Text>

            <StatusBadge status={dealerStatus} />
          </View>

          <Text
            style={[
              styles.statusMessage,
              { color: colors.textSecondary },
            ]}
          >
            {statusMessage}
          </Text>
        </View>

        {isApprovedDealer ? (
          <>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Dealer Dashboard
            </Text>

            <View style={styles.grid}>
              <Pressable
                style={[
                  styles.actionCard,
                  {
                    backgroundColor: colors.backgroundElement,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => router.push('/(tabs)/catalog')}
              >
                <Ionicons
                  name="cube-outline"
                  size={30}
                  color={colors.primary}
                />

                <Text style={[styles.actionTitle, { color: colors.text }]}>
                  Wholesale Products
                </Text>

                <Text
                  style={[
                    styles.actionDescription,
                    { color: colors.textSecondary },
                  ]}
                >
                  Browse available products
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.actionCard,
                  {
                    backgroundColor: colors.backgroundElement,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => router.push('/(tabs)/orders')}
              >
                <Ionicons
                  name="receipt-outline"
                  size={30}
                  color={colors.primary}
                />

                <Text style={[styles.actionTitle, { color: colors.text }]}>
                  Order History
                </Text>

                <Text
                  style={[
                    styles.actionDescription,
                    { color: colors.textSecondary },
                  ]}
                >
                  View your previous orders
                </Text>
              </Pressable>
            </View>

            <View
              style={[
                styles.infoCard,
                {
                  backgroundColor: colors.backgroundElement,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="information-circle-outline"
                size={22}
                color={colors.primary}
              />

              <View style={{ flex: 1 }}>
                <Text style={[styles.infoTitle, { color: colors.text }]}>
                  Dealer Benefits
                </Text>

                <Text
                  style={[
                    styles.infoDescription,
                    { color: colors.textSecondary },
                  ]}
                >
                  Approved dealers can access eligible wholesale
                  pricing and dealer purchasing options.
                </Text>
              </View>
            </View>
          </>
        ) : (
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.backgroundElement,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons
              name="time-outline"
              size={35}
              color={colors.primary}
            />

            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Dealer Access
            </Text>

            <Text
              style={[
                styles.statusMessage,
                { color: colors.textSecondary },
              ]}
            >
              {dealerStatus === 'rejected'
                ? 'Please contact the admin team to understand your application status.'
                : 'Wholesale shopping will become available after your dealer account is approved.'}
            </Text>
          </View>
        )}

        <Pressable
          onPress={handleDealerAction}
          style={[
            styles.primaryButton,
            { backgroundColor: colors.primary },
          ]}
        >
          <Text style={styles.primaryButtonText}>
           {isApprovedDealer
  ? 'Browse Products'
  : dealerStatus === 'pending'
    ? 'Check Application Status'
    : 'Apply as a Dealer'}
          </Text>

          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </Pressable>

        <Pressable
          onPress={() => router.replace('/(tabs)')}
          style={[styles.secondaryButton, { borderColor: colors.border }]}
        >
          <Text style={{ color: colors.text, fontWeight: '700' }}>
            Back to Customer Store
          </Text>
        </Pressable>

        <Pressable onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
          <Text style={{ color: colors.danger, fontWeight: '700' }}>
            Sign Out
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    padding: 16,
    paddingBottom: 35,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  heroCard: {
    borderRadius: 18,
    padding: 22,
    gap: 10,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  heroSubtitle: {
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 20,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 13,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusMessage: {
    fontSize: 13,
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    gap: 10,
  },
  actionCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 9,
  },
  actionTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  actionDescription: {
    fontSize: 11,
    lineHeight: 16,
  },
  infoCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  infoDescription: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  primaryButton: {
    padding: 15,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  secondaryButton: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    padding: 12,
  },
});
