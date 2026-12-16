import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OpenStreetMapPicker } from '@/components/OpenStreetMapPicker';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useAppTheme } from '@/context/ThemeContext';
import { reverseGeocodeOsm, searchOsmLocations, type OsmSearchResult } from '@/services/mapService';
import type { Address } from '@/types/models';
import { isValidPhone, isValidPincode } from '@/utils/validators';

export default function AddressPickerScreen() {
  const router = useRouter();
  const { user, updateAddresses } = useAuth();
  const { selectedAddress, setSelectedAddress } = useCart();
  const { colors } = useAppTheme();

  const [lat, setLat] = useState(selectedAddress?.latitude || 19.076);
  const [lng, setLng] = useState(selectedAddress?.longitude || 72.8777);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<OsmSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);

  const [label, setLabel] = useState('Home');
  const [recipientName, setRecipientName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [line1, setLine1] = useState(selectedAddress?.line1 || '');
  const [landmark, setLandmark] = useState(selectedAddress?.landmark || '');
  const [city, setCity] = useState(selectedAddress?.city || '');
  const [stateName, setStateName] = useState(selectedAddress?.state || '');
  const [pincode, setPincode] = useState(selectedAddress?.pincode || '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function applyCoordinates(nextLat: number, nextLng: number) {
    setLat(nextLat);
    setLng(nextLng);
    const rev = await reverseGeocodeOsm(nextLat, nextLng);
    if (rev) {
      if (rev.line1) setLine1(rev.line1);
      if (rev.city) setCity(rev.city);
      if (rev.state) setStateName(rev.state);
      if (rev.pincode) setPincode(rev.pincode);
    }
  }

  async function handleSearch() {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const results = await searchOsmLocations(searchQuery);
      setSearchResults(results);
    } finally {
      setSearching(false);
    }
  }

  function handleSelectResult(item: OsmSearchResult) {
    setLat(item.latitude);
    setLng(item.longitude);
    setLine1(item.line1);
    setCity(item.city);
    setStateName(item.state);
    setPincode(item.pincode);
    setSearchResults([]);
  }

  async function handleUseGps() {
    setError(null);
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission denied. Tap on the OpenStreetMap or search your city manually.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await applyCoordinates(pos.coords.latitude, pos.coords.longitude);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch GPS position.');
    } finally {
      setLocating(false);
    }
  }

  async function handleSaveAddress() {
    setError(null);
    if (!recipientName.trim()) {
      setError('Recipient name is required.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Enter a valid 10-digit phone number.');
      return;
    }
    if (!line1.trim() || !city.trim() || !stateName.trim()) {
      setError('Street address, city, and state are required.');
      return;
    }
    if (!isValidPincode(pincode)) {
      setError('Enter a valid 6-digit pincode.');
      return;
    }

    setSaving(true);
    try {
      const formattedAddress = `${line1.trim()}${landmark.trim() ? `, near ${landmark.trim()}` : ''}, ${city.trim()}, ${stateName.trim()} - ${pincode.trim()}`;
      const newAddr: Address = {
        id: `addr-${Date.now()}`,
        label: label.trim() || 'Delivery',
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        line1: line1.trim(),
        landmark: landmark.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
        formattedAddress,
      };

      const existing = user?.savedAddresses || [];
      await updateAddresses([newAddr, ...existing], newAddr.id);
      setSelectedAddress(newAddr);
      router.back();
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Select Delivery Address</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Saved Addresses Shortcut */}
        {(user?.savedAddresses?.length || 0) > 0 && (
          <View style={styles.savedWrap}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Saved Addresses</Text>
            {user!.savedAddresses.map((addr) => {
              const isSelected = selectedAddress?.id === addr.id;
              return (
                <Pressable
                  key={addr.id}
                  onPress={() => {
                    setSelectedAddress(addr);
                    router.back();
                  }}
                  style={[
                    styles.savedCard,
                    {
                      backgroundColor: isSelected ? colors.primaryLight : colors.backgroundElement,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={18}
                    color={isSelected ? colors.primary : colors.textSecondary}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.savedLabel, { color: colors.text }]}>
                      {addr.label} &bull; {addr.recipientName}
                    </Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{addr.formattedAddress}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* OpenStreetMap Search + GPS */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Pin New Delivery Location (OpenStreetMap)</Text>
        <View style={styles.searchRow}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            placeholder="Search area, street, or city..."
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.backgroundElement }]}
          />
          <Pressable onPress={handleSearch} style={[styles.searchBtn, { backgroundColor: colors.primary }]}>
            {searching ? <ActivityIndicator color="#fff" size="small" /> : <Ionicons name="search" size={18} color="#fff" />}
          </Pressable>
          <Pressable onPress={handleUseGps} style={[styles.gpsBtn, { borderColor: colors.primary, backgroundColor: colors.backgroundElement }]}>
            {locating ? <ActivityIndicator color={colors.primary} size="small" /> : <Ionicons name="locate" size={18} color={colors.primary} />}
          </Pressable>
        </View>

        {searchResults.length > 0 && (
          <View style={[styles.resultsBox, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            {searchResults.map((res) => (
              <Pressable
                key={res.placeId}
                onPress={() => handleSelectResult(res)}
                style={[styles.resultRow, { borderBottomColor: colors.border }]}
              >
                <Ionicons name="location-outline" size={16} color={colors.primary} />
                <Text style={{ color: colors.text, fontSize: 12, flex: 1 }} numberOfLines={2}>
                  {res.displayName}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <OpenStreetMapPicker
          latitude={lat}
          longitude={lng}
          onSelectCoordinates={(nextLat, nextLng) => {
            applyCoordinates(nextLat, nextLng);
          }}
        />

        <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
          Selected Coordinates: {lat.toFixed(6)}, {lng.toFixed(6)}
        </Text>

        {error && (
          <View style={[styles.errBox, { backgroundColor: colors.dangerBg, borderColor: colors.danger }]}>
            <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '600' }}>{error}</Text>
          </View>
        )}

        {/* Address Form */}
        <View style={[styles.formCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
          <View style={styles.labelRow}>
            {['Home', 'Office', 'Warehouse'].map((tag) => (
              <Pressable
                key={tag}
                onPress={() => setLabel(tag)}
                style={[
                  styles.tagChip,
                  {
                    backgroundColor: label === tag ? colors.primary : colors.background,
                    borderColor: label === tag ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: label === tag ? '#FFFFFF' : colors.text, fontSize: 12, fontWeight: '700' }}>
                  {tag}
                </Text>
              </Pressable>
            ))}
          </View>

          <TextInput
            value={recipientName}
            onChangeText={setRecipientName}
            placeholder="Recipient Name"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          />
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="Contact Mobile"
            placeholderTextColor={colors.textSecondary}
            keyboardType="phone-pad"
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          />
          <TextInput
            value={line1}
            onChangeText={setLine1}
            placeholder="House / Flat / Street Address"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          />
          <TextInput
            value={landmark}
            onChangeText={setLandmark}
            placeholder="Landmark (optional)"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              value={city}
              onChangeText={setCity}
              placeholder="City"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            />
            <TextInput
              value={pincode}
              onChangeText={setPincode}
              placeholder="6-digit PIN"
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
              style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            />
          </View>
          <TextInput
            value={stateName}
            onChangeText={setStateName}
            placeholder="State"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
          />

          <Pressable
            onPress={handleSaveAddress}
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: saving ? 0.7 : 1 }]}
          >
            <Text style={styles.saveBtnText}>
              {saving ? 'Saving Address...' : 'Save & Use This Delivery Location'}
            </Text>
          </Pressable>
        </View>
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
  headerTitle: { fontSize: 16, fontWeight: '800' },
  container: { padding: 16, gap: 12, paddingBottom: 36 },
  savedWrap: { gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  savedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  savedLabel: { fontSize: 13, fontWeight: '700' },
  searchRow: { flexDirection: 'row', gap: 8 },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  searchBtn: { width: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  gpsBtn: { width: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  resultsBox: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderBottomWidth: 1 },
  errBox: { padding: 10, borderRadius: 10, borderWidth: 1 },
  formCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  labelRow: { flexDirection: 'row', gap: 8 },
  tagChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13 },
  saveBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  saveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
