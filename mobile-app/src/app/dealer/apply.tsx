
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import type { DealerApplication } from '../../types/models';

// Field component is declared OUTSIDE DealerApplyScreen.
// This prevents TextInput from losing focus during state updates.

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'phone-pad' | 'numeric';
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
}: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8993A4"
        keyboardType={keyboardType}
        autoCapitalize="none"
      />
    </View>
  );
}

export default function DealerApplyScreen() {
  const { user } = useAuth();
  const { applyAsDealer } = useStore();

  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState(user?.name || '');
  const [gstNumber, setGstNumber] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [years, setYears] = useState('1');
  const [volume, setVolume] = useState('10-20 Units / Month');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!user) {
      Alert.alert('Login required', 'Please log in first.');
      return;
    }

    if (
      !businessName.trim() ||
      !ownerName.trim() ||
      !gstNumber.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim() ||
      !state.trim() ||
      !/^\d{6}$/.test(pincode) ||
      !Number.isInteger(Number(years)) ||
      Number(years) < 0
    ) {
      Alert.alert(
        'Invalid details',
        'Please complete all required fields and enter a valid 6-digit PIN code.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const now = new Date().toISOString();

      const application: DealerApplication = {
        id: user.uid,
        userId: user.uid,
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        gstNumber: gstNumber.trim().toUpperCase(),
        phone: phone.trim(),
        email: user.email,
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        yearsInBusiness: Number(years),
        expectedMonthlyVolume: volume,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };

      await applyAsDealer(application);

      Alert.alert(
        'Application submitted',
        'Your dealer application has been submitted for admin approval.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/dealer'),
          },
        ]
      );
    } catch (error) {
      console.error('Dealer application error:', error);

      Alert.alert(
        'Submission failed',
        'Unable to submit your application. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>‹ Back</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Become a Califnco Dealer</Text>

        <Text style={styles.subtitle}>
          Submit your business information for wholesale account approval.
        </Text>

        <Field
          label="Business Name *"
          value={businessName}
          onChangeText={setBusinessName}
          placeholder="Your business name"
        />

        <Field
          label="Owner Name *"
          value={ownerName}
          onChangeText={setOwnerName}
          placeholder="Business owner name"
        />

        <Field
          label="GST Number *"
          value={gstNumber}
          onChangeText={setGstNumber}
          placeholder="Enter GST number"
        />

        <Field
          label="Phone Number *"
          value={phone}
          onChangeText={setPhone}
          placeholder="Mobile number"
          keyboardType="phone-pad"
        />

        <Field
          label="Business Address *"
          value={address}
          onChangeText={setAddress}
          placeholder="Street and building"
        />

        <Field
          label="City *"
          value={city}
          onChangeText={setCity}
          placeholder="City"
        />

        <Field
          label="State *"
          value={state}
          onChangeText={setState}
          placeholder="State"
        />

        <Field
          label="PIN Code *"
          value={pincode}
          onChangeText={setPincode}
          placeholder="6-digit PIN code"
          keyboardType="numeric"
        />

        <Field
          label="Years in Business *"
          value={years}
          onChangeText={setYears}
          placeholder="Years"
          keyboardType="numeric"
        />

        <Field
          label="Expected Monthly Volume"
          value={volume}
          onChangeText={setVolume}
          placeholder="Example: 10-20 Units / Month"
        />

        <View style={styles.note}>
          <Text style={styles.noteText}>
            Your application will remain pending until an administrator reviews it.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.button, submitting && styles.disabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          <Text style={styles.buttonText}>
            {submitting ? 'Submitting...' : 'Submit Dealer Application'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FC',
  },
  content: {
    padding: 22,
    paddingBottom: 50,
  },
  back: {
    fontSize: 16,
    color: '#1677D2',
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#14243A',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 8,
    marginBottom: 22,
  },
  field: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#26364A',
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE4EE',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: '#14243A',
  },
  note: {
    backgroundColor: '#E8F2FF',
    padding: 14,
    borderRadius: 10,
    marginVertical: 12,
  },
  noteText: {
    color: '#24568B',
    fontSize: 13,
    lineHeight: 20,
  },
  button: {
    backgroundColor: '#1677D2',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
