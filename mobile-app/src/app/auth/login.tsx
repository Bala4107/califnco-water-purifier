import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { isValidEmail } from '@/utils/validators';

export default function LoginScreen() {
  const router = useRouter();
  const { login, loginDemoAccount, isDemoMode } = useAuth();
  const { colors } = useAppTheme();

  const [roleTab, setRoleTab] = useState<'customer' | 'dealer'>('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    setError(null);
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
         try {
       const profile = await login(email, password);
  if (roleTab === 'dealer') {
    if (profile.role !== 'dealer' || profile.dealerStatus !== 'approved') {
      router.replace('/dealer');
      return;
    }
    router.replace('/dealer');
    return;
  }

  router.replace('/(tabs)');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Check credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemo(type: 'customer' | 'dealer') {
    setSubmitting(true);
    setError(null);
    try {
      await loginDemoAccount(type);
      router.replace('/(tabs)');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* Header Banner */}
          <View style={[styles.heroCard, { backgroundColor: colors.primary }]}>
            <View style={styles.heroIcon}>
              <Ionicons name="water" size={30} color={colors.primary} />
            </View>
            <Text style={styles.heroTitle}>Califnco Water Purifiers</Text>
            <Text style={styles.heroSub}>
              Smart RO Purifiers, Dispensers, Booster Pumps &amp; Genuine Spares
            </Text>
          </View>

          {/* Role Toggle */}
          <View style={[styles.roleSwitch, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            <Pressable
              onPress={() => setRoleTab('customer')}
              style={[
                styles.roleBtn,
                roleTab === 'customer' && { backgroundColor: colors.primary },
              ]}
            >
              <Ionicons
                name="person-outline"
                size={16}
                color={roleTab === 'customer' ? '#FFFFFF' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.roleBtnText,
                  { color: roleTab === 'customer' ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                Customer Login
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setRoleTab('dealer')}
              style={[
                styles.roleBtn,
                roleTab === 'dealer' && { backgroundColor: colors.dealerAccent },
              ]}
            >
              <Ionicons
                name="business-outline"
                size={16}
                color={roleTab === 'dealer' ? '#FFFFFF' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.roleBtnText,
                  { color: roleTab === 'dealer' ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                Dealer Portal
              </Text>
            </Pressable>
          </View>

          {roleTab === 'dealer' && (
            <View style={[styles.infoBanner, { backgroundColor: colors.dealerBg, borderColor: colors.dealerAccent }]}>
              <Text style={[styles.infoBannerText, { color: colors.dealerAccent }]}>
                Approved Dealers unlock wholesale B2B pricing &amp; bulk checkout. Pending applicants can sign in to view approval status.
              </Text>
            </View>
          )}

          {isDemoMode && (
            <View style={[styles.infoBanner, { backgroundColor: colors.warningBg, borderColor: colors.warning }]}>
              <Text style={[styles.infoBannerText, { color: colors.warning }]}>
                Firebase .env keys not configured — Offline Demo Mode is active. Configure EXPO_PUBLIC_FIREBASE_* for live Firestore sync.
              </Text>
            </View>
          )}

          {error && (
            <View style={[styles.errorBox, { backgroundColor: colors.dangerBg, borderColor: colors.danger }]}>
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          )}

          {/* Form */}
          <View style={[styles.formCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.text }]}>Email Address</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="name@example.com"
              placeholderTextColor={colors.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
            />

            <Text style={[styles.label, { color: colors.text }]}>Password</Text>
            <View style={[styles.passwordRow, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter password"
                placeholderTextColor={colors.textSecondary}
                secureTextEntry={!showPassword}
                style={[styles.passwordInput, { color: colors.text }]}
              />
              <Pressable onPress={() => setShowPassword((p) => !p)} style={styles.eyeBtn}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textSecondary}
                />
              </Pressable>
            </View>

            <View style={styles.forgotRow}>
              <Link href="/auth/forgot-password" asChild>
                <Pressable>
                  <Text style={[styles.linkText, { color: colors.primary }]}>Forgot Password?</Text>
                </Pressable>
              </Link>
            </View>

            <Pressable
              onPress={handleLogin}
              disabled={submitting}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: roleTab === 'dealer' ? colors.dealerAccent : colors.primary,
                  opacity: pressed || submitting ? 0.8 : 1,
                },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {roleTab === 'dealer' ? 'Sign In as Dealer' : 'Sign In as Customer'}
                </Text>
              )}
            </Pressable>
          </View>

          {isDemoMode && (
            <View style={[styles.demoCard, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
              <Text style={[styles.demoTitle, { color: colors.text }]}>Offline Demo Quick Access</Text>
              <View style={styles.demoRow}>
                <Pressable
                  onPress={() => handleDemo('customer')}
                  style={[styles.demoBtn, { borderColor: colors.primary }]}
                >
                  <Text style={[styles.demoBtnText, { color: colors.primary }]}>Demo Customer</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleDemo('dealer')}
                  style={[styles.demoBtn, { borderColor: colors.dealerAccent }]}
                >
                  <Text style={[styles.demoBtnText, { color: colors.dealerAccent }]}>Demo Approved Dealer</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Footer Links */}
          <View style={styles.footer}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>New to Califnco? </Text>
            <Link href="/auth/register" asChild>
              <Pressable>
                <Text style={[styles.linkText, { color: colors.primary }]}>Create Customer Account</Text>
              </Pressable>
            </Link>
          </View>

          <View style={styles.footer}>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Want wholesale pricing? </Text>
            <Link href="/dealer/apply" asChild>
              <Pressable>
                <Text style={[styles.linkText, { color: colors.dealerAccent }]}>Apply as Dealer</Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  heroCard: {
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    gap: 8,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  heroSub: { color: '#DBEAFE', fontSize: 12, textAlign: 'center', lineHeight: 18 },
  roleSwitch: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  roleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  roleBtnText: { fontSize: 13, fontWeight: '700' },
  infoBanner: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  infoBannerText: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: { fontSize: 12, fontWeight: '600', flex: 1 },
  formCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    gap: 10,
  },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  passwordInput: { flex: 1, paddingVertical: 11, fontSize: 14 },
  eyeBtn: { padding: 4 },
  forgotRow: { alignItems: 'flex-end', marginTop: 2 },
  linkText: { fontSize: 13, fontWeight: '700' },
  primaryBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  demoCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  demoTitle: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  demoRow: { flexDirection: 'row', gap: 10 },
  demoBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  demoBtnText: { fontSize: 12, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
});
