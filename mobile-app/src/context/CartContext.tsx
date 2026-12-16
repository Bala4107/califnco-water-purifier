import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { useAuth } from './AuthContext';
import type { Address, CartItem, Product } from '@/types/models';

const CART_STORAGE_KEY = 'califnco_cart_items';

interface CartContextValue {
  items: CartItem[];
  selectedAddress: Address | null;
  setSelectedAddress: (addr: Address | null) => void;
  addToCart: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  getUnitPrice: (product: Product) => number;
  itemCount: number;
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  totalAmount: number;
  bulkMinimumIssues: Array<{ product: Product; currentQty: number; minBulkQty: number }>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isApprovedDealer } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(CART_STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setItems(JSON.parse(raw) as CartItem[]);
        } catch {
          // Ignore malformed storage
        }
      }
    });
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items)).catch(() => {});
  }, [items]);

  useEffect(() => {
    if (user?.savedAddresses?.length && !selectedAddress) {
      const def =
        user.savedAddresses.find((a) => a.id === user.defaultAddressId) || user.savedAddresses[0];
      setSelectedAddress(def);
    } else if (!user) {
      setSelectedAddress(null);
    }
  }, [user, selectedAddress]);

  function getUnitPrice(product: Product): number {
    return isApprovedDealer ? product.wholesalePrice : product.retailPrice;
  }

  function addToCart(product: Product, quantity = 1) {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity, product };
        return next;
      }
      return [...prev, { product, quantity }];
    });
  }

  function updateQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems((prev) => prev.map((i) => (i.product.id === productId ? { ...i, quantity } : i)));
  }

  function removeFromCart(productId: string) {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }

  function clearCart() {
    setItems([]);
  }

  const itemCount = useMemo(() => items.reduce((s, i) => s + i.quantity, 0), [items]);

  const subtotal = useMemo(
    () =>
      items.reduce((sum, i) => {
        const unit = isApprovedDealer ? i.product.wholesalePrice : i.product.retailPrice;
        return sum + unit * i.quantity;
      }, 0),
    [items, isApprovedDealer]
  );

  const taxAmount = Math.round(subtotal * 0.18);
  const deliveryFee = subtotal === 0 || isApprovedDealer || subtotal >= 999 ? 0 : 149;
  const totalAmount = subtotal + taxAmount + deliveryFee;

  const bulkMinimumIssues = useMemo(() => {
    if (!isApprovedDealer) return [];
    return items
      .filter((i) => i.quantity < i.product.minBulkQty)
      .map((i) => ({
        product: i.product,
        currentQty: i.quantity,
        minBulkQty: i.product.minBulkQty,
      }));
  }, [items, isApprovedDealer]);

  return (
    <CartContext.Provider
      value={{
        items,
        selectedAddress,
        setSelectedAddress,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        getUnitPrice,
        itemCount,
        subtotal,
        taxAmount,
        deliveryFee,
        totalAmount,
        bulkMinimumIssues,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
