import { Ionicons } from '@expo/vector-icons';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { StoreProvider } from '@/context/StoreContext';
import { AppThemeProvider, useAppTheme } from '@/context/ThemeContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

function CalifncoSplashOverlay() {
  const [visible, setVisible] = useState(true);
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 380,
        useNativeDriver: true,
      }).start(() => setVisible(false));
    }, 850);
    return () => clearTimeout(timer);
  }, [opacity]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.splashOverlay, { opacity }]}>
      <View style={styles.logoBox}>
        <Ionicons name="water" size={44} color="#0B5ED7" />
      </View>
      <Text style={styles.brandTitle}>Califnco</Text>
      <Text style={styles.brandSubtitle}>Pure Water • Smart Purification</Text>
    </Animated.View>
  );
}

function RootNavigator() {
  const { scheme, colors } = useAppTheme();

  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="auth/register" />
        <Stack.Screen name="auth/forgot-password" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="address/picker" />
        <Stack.Screen name="checkout" />
        <Stack.Screen name="order-confirmation/[id]" />
        <Stack.Screen name="order/[id]" />
        <Stack.Screen name="services/index" />
        <Stack.Screen name="dealer/index" />
        <Stack.Screen name="dealer/apply" />
        <Stack.Screen name="notifications" />
      </Stack>
      <CalifncoSplashOverlay />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <AuthProvider>
        <CartProvider>
          <StoreProvider>
            <RootNavigator />
          </StoreProvider>
        </CartProvider>
      </AuthProvider>
    </AppThemeProvider>
  );
}

const styles = StyleSheet.create({
  splashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0B5ED7',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    gap: 10,
  },
  logoBox: {
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  brandSubtitle: {
    color: '#DBEAFE',
    fontSize: 13,
    fontWeight: '600',
  },
});
