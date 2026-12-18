
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import type { Address, ServiceRequest, ServiceType } from '../../types/models';

const SERVICE_OPTIONS: { label: string; value: ServiceType }[] = [
  { label: 'Installation', value: 'installation' },
  { label: 'RO Service', value: 'ro_service' },
  { label: 'Filter Replacement', value: 'filter_replacement' },
  { label: 'Repair', value: 'repair' },
  { label: 'Annual Maintenance (AMC)', value: 'amc' },
];

const TIME_SLOTS = [
  '09:00 AM - 11:00 AM',
  '11:00 AM - 01:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
];

export default function ServiceBookingScreen() {
  const { user } = useAuth();
  const { products, services, bookService } = useStore();

  const [serviceType, setServiceType] =
    useState<ServiceType>('ro_service');
  const [productId, setProductId] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState(
    user?.defaultAddressId || user?.savedAddresses?.[0]?.id || ''
  );
  const [submitting, setSubmitting] = useState(false);

  const selectedAddress: Address | undefined =
    user?.savedAddresses?.find(
      (address) => address.id === selectedAddressId
    );

  const selectedProduct = products.find(
    (product) => product.id === productId
  );

  const customerServices = services.filter(
    (service) => service.userId === user?.uid
  );

  function getTomorrowDate() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const day = String(tomorrow.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  async function handleBooking() {
    if (!user) {
      Alert.alert('Login required', 'Please log in to book a service.');
      return;
    }

    if (!selectedAddress) {
      Alert.alert(
        'Address required',
        'Please add a delivery address to your profile before booking a service.'
      );
      return;
    }

    if (!preferredDate || !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
      Alert.alert(
        'Invalid date',
        'Please enter the service date in YYYY-MM-DD format.'
      );
      return;
    }

const [year, month, day] = preferredDate.split('-').map(Number);

const parsedDate = new Date(year, month - 1, day);

const isValidDate =
  parsedDate.getFullYear() === year &&
  parsedDate.getMonth() === month - 1 &&
  parsedDate.getDate() === day;

if (!isValidDate || preferredDate < getTomorrowDate()) {
  Alert.alert(
    'Invalid date',
    'Please choose a valid date from tomorrow onwards.'
  );
  return;
}


    if (!preferredSlot) {
      Alert.alert('Time required', 'Please select a preferred time slot.');
      return;
    }

    if (!issueDescription.trim()) {
      Alert.alert(
        'Issue description required',
        'Please describe the service you need.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const now = new Date().toISOString();
      const id = `SRV-${Date.now()}`;
      const ticketNumber = `CF-SRV-${Date.now().toString().slice(-8)}`;

      const request: ServiceRequest = {
        id,
        ticketNumber,
        userId: user.uid,
        userName: user.name,
        userPhone: user.phone,
        userEmail: user.email,
        ...(selectedProduct
          ? {
              productId: selectedProduct.id,
              productName: selectedProduct.name,
            }
          : {
              productName: 'Product not specified',
            }),
        serviceType,
        preferredDate,
        preferredSlot,
        issueDescription: issueDescription.trim(),
        address: selectedAddress,
        status: 'requested',
        createdAt: now,
        updatedAt: now,
      };

      await bookService(request);

      Alert.alert(
        'Booking Successful',
        `Your service request has been submitted.\n\nTicket Number: ${ticketNumber}`,
        [
          {
            text: 'OK',
            onPress: () => router.replace('/(tabs)/profile'),
          },
        ]
      );
    } catch (error) {
      console.error('Service booking error:', error);

      Alert.alert(
        'Booking Failed',
        'Unable to submit your service request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>

        <Text style={styles.title}>Book a Service</Text>
        <Text style={styles.subtitle}>
          Schedule installation, maintenance or repair for your water purifier.
        </Text>

        <Text style={styles.sectionTitle}>1. Select Service Type</Text>

        <View style={styles.optionContainer}>
          {SERVICE_OPTIONS.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => setServiceType(option.value)}
              style={[
                styles.option,
                serviceType === option.value && styles.selectedOption,
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  serviceType === option.value && styles.selectedOptionText,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>2. Select Your Product</Text>

        <View style={styles.optionContainer}>
          <Pressable
            onPress={() => setProductId('')}
            style={[
              styles.option,
              !productId && styles.selectedOption,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                !productId && styles.selectedOptionText,
              ]}
            >
              Product not specified
            </Text>
          </Pressable>

          {products
            .filter((product) => product.status === 'active')
            .map((product) => (
              <Pressable
                key={product.id}
                onPress={() => setProductId(product.id)}
                style={[
                  styles.option,
                  productId === product.id && styles.selectedOption,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    productId === product.id && styles.selectedOptionText,
                  ]}
                >
                  {product.name}
                </Text>
              </Pressable>
            ))}
        </View>

        <Text style={styles.sectionTitle}>3. Preferred Service Date</Text>

        <TextInput
          style={styles.input}
          value={preferredDate}
          onChangeText={setPreferredDate}
          placeholder="YYYY-MM-DD (Example: 2026-12-20)"
          placeholderTextColor="#8993A4"
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
        />

        <Text style={styles.helper}>
          Select a date from tomorrow onwards.
        </Text>

        <Text style={styles.sectionTitle}>4. Preferred Time Slot</Text>

        <View style={styles.optionContainer}>
          {TIME_SLOTS.map((slot) => (
            <Pressable
              key={slot}
              onPress={() => setPreferredSlot(slot)}
              style={[
                styles.option,
                preferredSlot === slot && styles.selectedOption,
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  preferredSlot === slot && styles.selectedOptionText,
                ]}
              >
                {slot}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>5. Service Address</Text>

        {user?.savedAddresses?.length ? (
          user.savedAddresses.map((address) => (
            <Pressable
              key={address.id}
              onPress={() => setSelectedAddressId(address.id)}
              style={[
                styles.addressCard,
                selectedAddressId === address.id && styles.selectedAddress,
              ]}
            >
              <Text style={styles.addressTitle}>
                {address.label}
                {selectedAddressId === address.id ? '  ✓' : ''}
              </Text>

              <Text style={styles.addressText}>
                {address.recipientName} · {address.phone}
              </Text>

              <Text style={styles.addressText}>
                {address.formattedAddress}
              </Text>
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyAddress}>
            <Text style={styles.helper}>
              No saved address found. Please add an address in your Profile first.
            </Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>6. Describe Your Issue</Text>

        <TextInput
          style={[styles.input, styles.textArea]}
          value={issueDescription}
          onChangeText={setIssueDescription}
          placeholder="Describe your purifier issue or service requirements..."
          placeholderTextColor="#8993A4"
          multiline
          numberOfLines={5}
          textAlignVertical="top"
        />

        <Pressable
          style={[
            styles.submitButton,
            submitting && styles.disabledButton,
          ]}
          onPress={handleBooking}
          disabled={submitting}
        >
          <Text style={styles.submitText}>
            {submitting ? 'Submitting...' : 'Confirm Service Booking'}
          </Text>
        </Pressable>

        <Text style={styles.historyTitle}>Your Service Requests</Text>

        {customerServices.length === 0 ? (
          <Text style={styles.helper}>
            You have no service requests yet.
          </Text>
        ) : (
          customerServices.map((service) => (
            <View key={service.id} style={styles.historyCard}>
              <Text style={styles.historyTicket}>
                {service.ticketNumber}
              </Text>
              <Text style={styles.historyText}>
                {service.serviceType.replace(/_/g, ' ')}
              </Text>
              <Text style={styles.historyText}>
                Date: {service.preferredDate}
              </Text>
              <Text style={styles.historyText}>
                Status: {service.status.toUpperCase()}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5F8FC',
  },
  container: {
    padding: 20,
    paddingBottom: 50,
  },
  back: {
    color: '#1677D2',
    fontSize: 16,
    marginBottom: 20,
  },
  title: {
    color: '#14243A',
    fontSize: 27,
    fontWeight: '800',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 22,
  },
  sectionTitle: {
    color: '#14243A',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 20,
    marginBottom: 12,
  },
  optionContainer: {
    gap: 9,
  },
  option: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE4EE',
    borderRadius: 10,
    padding: 14,
  },
  selectedOption: {
    borderColor: '#1677D2',
    backgroundColor: '#E8F2FF',
  },
  optionText: {
    color: '#26364A',
    fontSize: 14,
    fontWeight: '600',
  },
  selectedOptionText: {
    color: '#1677D2',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE4EE',
    borderRadius: 10,
    padding: 14,
    color: '#14243A',
    fontSize: 14,
  },
  helper: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
  },
  addressCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE4EE',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  selectedAddress: {
    borderColor: '#1677D2',
    backgroundColor: '#E8F2FF',
  },
  addressTitle: {
    color: '#14243A',
    fontWeight: '800',
    fontSize: 14,
    marginBottom: 7,
  },
  addressText: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 19,
  },
  emptyAddress: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
  },
  textArea: {
    minHeight: 110,
  },
  submitButton: {
    backgroundColor: '#1677D2',
    padding: 17,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 25,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  historyTitle: {
    color: '#14243A',
    fontSize: 19,
    fontWeight: '800',
    marginTop: 30,
    marginBottom: 12,
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE4EE',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  historyTicket: {
    color: '#1677D2',
    fontWeight: '800',
    fontSize: 14,
  },
  historyText: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 6,
  },
});
