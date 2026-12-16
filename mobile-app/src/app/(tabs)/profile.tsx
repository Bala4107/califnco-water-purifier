import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useStore } from '@/context/StoreContext';
import { useAppTheme, type ThemeMode } from '@/context/ThemeContext';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, isApprovedDealer, pushNote, logout, updateProfile, updateAddresses } = useAuth();
  const { selectedAddress, setSelectedAddress } = useCart();
  const { unreadNotifications } = useStore();
  const { colors, mode, setMode } = useAppTheme();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  async function handleSaveProfile() {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim() });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAddress(id: string) {
    if (!user) return;
    const next = user.savedAddresses.filter((a) => a.id !== id);
    await updateAddresses(next, next[0]?.id);
    if (selectedAddress?.id === id) {
      setSelectedAddress(next[0] || null);
    }
  }

  async function handleLogout() {
    await logout();
    router.replace('/auth/login');
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.title, { color: colors.text }]}>Account &amp; Profile</Text>

        {/* User Profile Card */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <View style={styles.profileTop}>
            <View style={[styles.avatar, { backgroundColor: isApprovedDealer ? colors.dealerAccent : colors.primary }]}>
              <Text style={styles.avatarText}>{(user?.name || 'C').charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.userName, { color: colors.text }]}>{user?.name}</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{user?.email}</Text>
              <View style={{ marginTop: 6, flexDirection: 'row', gap: 6 }}>
                <StatusBadge status={user?.role || 'customer'} />
                {user?.dealerStatus && user.dealerStatus !== 'none' && (
                  <StatusBadge status={user.dealerStatus} />
                )}
              </View>
            </View>
            <Pressable
              onPress={() => {
                setName(user?.name || '');
                setPhone(user?.phone || '');
                setEditing((v) => !v);
              }}
            >
              <Ionicons name="create-outline" size={22} color={colors.primary} />
            </Pressable>
          </View>

          {editing ? (
            <View style={styles.editBox}>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Full Name"
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              />
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="Phone Number"
                placeholderTextColor={colors.textSecondary}
                keyboardType="phone-pad"
                style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              />
              <Pressable
                onPress={handleSaveProfile}
                disabled={saving}
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
              Phone: {user?.phone || 'Not provided'}
            </Text>
          )}
        </View>

        {/* Quick Navigation Menu */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          {[
            {
              title: isApprovedDealer ? 'Dealer B2B Bulk Portal' : 'Dealer Program & Approval Status',
              icon: 'business-outline' as const,
              route: '/dealer' as const,
            },
            {
              title: 'Service Booking & RO Maintenance',
              icon: 'construct-outline' as const,
              route: '/services' as const,
            },
            {
              title: `Notifications Center (${unreadNotifications} unread)`,
              icon: 'notifications-outline' as const,
              route: '/notifications' as const,
            },
          ].map((item) => (
            <Pressable
              key={item.title}
              onPress={() => router.push(item.route)}
              style={styles.menuRow}
            >
              <View style={styles.menuLeft}>
                <Ionicons name={item.icon} size={20} color={colors.primary} />
                <Text style={[styles.menuText, { color: colors.text }]}>{item.title}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </Pressable>
          ))}
        </View>

        {/* Saved Delivery Addresses */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Saved Delivery Addresses</Text>
            <Pressable onPress={() => router.push('/address/picker')}>
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>+ Pick on Map</Text>
            </Pressable>
          </View>

          {(user?.savedAddresses || []).map((addr) => (
            <View
              key={addr.id}
              style={[styles.addrBox, { borderColor: colors.border, backgroundColor: colors.background }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.addrLabel, { color: colors.text }]}>
                  {addr.label} &bull; {addr.recipientName}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{addr.formattedAddress}</Text>
                <Text style={{ color: colors.primary, fontSize: 11, marginTop: 2 }}>
                  GPS: {addr.latitude.toFixed(4)}, {addr.longitude.toFixed(4)}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  Alert.alert('Remove Address', `Delete ${addr.label}?`, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => handleDeleteAddress(addr.id) },
                  ]);
                }}
              >
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </Pressable>
            </View>
          ))}

          {(!user?.savedAddresses || user.savedAddresses.length === 0) && (
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
              No saved addresses yet. Use the OpenStreetMap picker to save your delivery location.
            </Text>
          )}
        </View>

        {/* Theme Switcher (Bonus Dark Mode) */}
        <View style={[styles.card, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Appearance (Light / Dark Mode)</Text>
          <View style={styles.themeRow}>
            {(['light', 'dark', 'system'] as ThemeMode[]).map((m) => {
              const active = mode === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setMode(m)}
                  style={[
                    styles.themeBtn,
                    {
                      backgroundColor: active ? colors.primary : colors.background,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : colors.text, fontSize: 12, fontWeight: '700' }}>
                    {m.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {pushNote ? (
            <Text style={{ color: colors.textSecondary, fontSize: 11, marginTop: 4 }}>
              Push status: {pushNote}
            </Text>
          ) : null}
        </View>

        <Pressable
          onPress={handleLogout}
          style={[styles.logoutBtn, { borderColor: colors.danger, backgroundColor: colors.dangerBg }]}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
          <Text style={{ color: colors.danger, fontWeight: '700', fontSize: 14 }}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { padding: 16, gap: 14, paddingBottom: 36 },
  title: { fontSize: 22, fontWeight: '800' },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  userName: { fontSize: 16, fontWeight: '800' },
  editBox: { gap: 8, marginTop: 4 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13 },
  saveBtn: { borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  saveBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  menuText: { fontSize: 14, fontWeight: '600' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  addrBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  addrLabel: { fontSize: 13, fontWeight: '700' },
  themeRow: { flexDirection: 'row', gap: 8 },
  themeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
});
