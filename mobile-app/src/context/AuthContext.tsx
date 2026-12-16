import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { auth, db, isFirebaseConfigured } from '@/config/firebase';
import {
  registerUserPushToken,
  saveUserAddresses,
  saveUserProfileFields,
} from '@/services/firestoreService';
import { registerForPushNotificationsAsync } from '@/services/notificationService';
import type { Address, UserProfile } from '@/types/models';

const DEMO_USER_STORAGE = 'califnco_demo_user';

const DEFAULT_DEMO_CUSTOMER: UserProfile = {
  uid: 'demo-customer-001',
  name: 'Aarav Sharma (Demo)',
  email: 'customer@califnco.demo',
  phone: '+91 98201 44510',
  role: 'customer',
  dealerStatus: 'none',
  savedAddresses: [
    {
      id: 'addr-demo-1',
      label: 'Home',
      recipientName: 'Aarav Sharma',
      phone: '+91 98201 44510',
      line1: '402 Sea Breeze Apartments, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      latitude: 19.0596,
      longitude: 72.8295,
      formattedAddress: '402 Sea Breeze Apartments, Bandra West, Mumbai, Maharashtra 400050',
    },
  ],
  defaultAddressId: 'addr-demo-1',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const DEFAULT_DEMO_DEALER: UserProfile = {
  uid: 'demo-dealer-001',
  name: 'Ramesh Verma (AquaTech)',
  email: 'dealer@califnco.demo',
  phone: '+91 98112 77890',
  role: 'dealer',
  dealerStatus: 'approved',
  savedAddresses: [
    {
      id: 'addr-demo-d1',
      label: 'Warehouse',
      recipientName: 'Ramesh Verma',
      phone: '+91 98112 77890',
      line1: 'Plot 42, MIDC Industrial Estate, Andheri East',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400093',
      latitude: 19.1197,
      longitude: 72.8697,
      formattedAddress: 'Plot 42, MIDC Industrial Estate, Andheri East, Mumbai 400093',
    },
  ],
  defaultAddressId: 'addr-demo-d1',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  isApprovedDealer: boolean;
  pushNote: string;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (params: { name: string; email: string; phone: string; password: string }) => Promise<UserProfile>;
  sendResetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  loginDemoAccount: (type: 'customer' | 'dealer') => Promise<void>;
  updateAddresses: (addresses: Address[], defaultAddressId?: string) => Promise<void>;
  updateProfile: (fields: { name: string; phone: string }) => Promise<void>;
  updateDemoDealerStatus: (status: UserProfile['dealerStatus']) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [pushNote, setPushNote] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      AsyncStorage.getItem(DEMO_USER_STORAGE)
        .then((raw) => {
          if (raw) setUser(JSON.parse(raw) as UserProfile);
        })
        .finally(() => setLoading(false));
      return;
    }

    let profileUnsub: (() => void) | null = null;
    const authUnsub = onAuthStateChanged(auth, async (fbUser) => {
      if (profileUnsub) {
        profileUnsub();
        profileUnsub = null;
      }

      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      const userRef = doc(db!, 'users', fbUser.uid);
      profileUnsub = onSnapshot(
        userRef,
        (snap) => {
          if (snap.exists()) {
            const profile = { ...(snap.data() as UserProfile), uid: snap.id };
            setUser(profile);
          }
          setLoading(false);
        },
        () => setLoading(false)
      );

      registerForPushNotificationsAsync().then(({ token, note }) => {
        setPushNote(note);
        if (token) {
          registerUserPushToken(fbUser.uid, token).catch(() => {});
        }
      });
    });

    return () => {
      authUnsub();
      if (profileUnsub) profileUnsub();
    };
  }, []);

  async function login(email: string, password: string): Promise<UserProfile> {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error('Firebase credentials are not configured in mobile-app/.env. Use Demo Sign-In below.');
    }

    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const snap = await getDoc(doc(db, 'users', cred.user.uid));
    if (snap.exists()) {
      const profile = { ...(snap.data() as UserProfile), uid: snap.id };
      setUser(profile);
      return profile;
    }

    const fallbackProfile: UserProfile = {
      uid: cred.user.uid,
      name: cred.user.displayName || email.split('@')[0],
      email: cred.user.email || email,
      phone: '',
      role: 'customer',
      dealerStatus: 'none',
      savedAddresses: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'users', cred.user.uid), fallbackProfile);
    setUser(fallbackProfile);
    return fallbackProfile;
  }

  async function register(params: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<UserProfile> {
    if (!isFirebaseConfigured || !auth || !db) {
      const demo: UserProfile = {
        ...DEFAULT_DEMO_CUSTOMER,
        uid: `demo-${Date.now()}`,
        name: params.name.trim(),
        email: params.email.trim(),
        phone: params.phone.trim(),
        savedAddresses: [],
      };
      setUser(demo);
      await AsyncStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(demo));
      return demo;
    }

    const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
    const now = new Date().toISOString();
    const profile: UserProfile = {
      uid: cred.user.uid,
      name: params.name.trim(),
      email: params.email.trim(),
      phone: params.phone.trim(),
      role: 'customer',
      dealerStatus: 'none',
      savedAddresses: [],
      pushTokens: [],
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(doc(db, 'users', cred.user.uid), profile);
    setUser(profile);
    return profile;
  }

  async function sendResetPassword(email: string): Promise<void> {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Password reset emails require live Firebase configuration in mobile-app/.env.');
    }
    await sendPasswordResetEmail(auth, email.trim());
  }

  async function logout(): Promise<void> {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    await AsyncStorage.removeItem(DEMO_USER_STORAGE);
    setUser(null);
  }

  async function loginDemoAccount(type: 'customer' | 'dealer'): Promise<void> {
    if (isFirebaseConfigured) return;
    const demo = type === 'dealer' ? DEFAULT_DEMO_DEALER : DEFAULT_DEMO_CUSTOMER;
    setUser(demo);
    await AsyncStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(demo));
    registerForPushNotificationsAsync().then(({ note }) => setPushNote(note));
  }

  async function updateAddresses(addresses: Address[], defaultAddressId?: string): Promise<void> {
    if (!user) return;
    const updated: UserProfile = {
      ...user,
      savedAddresses: addresses,
      defaultAddressId: defaultAddressId || addresses[0]?.id || '',
      updatedAt: new Date().toISOString(),
    };
    setUser(updated);
    if (!isFirebaseConfigured) {
      await AsyncStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(updated));
      return;
    }
    await saveUserAddresses(user.uid, addresses, updated.defaultAddressId);
  }

  async function updateProfile(fields: { name: string; phone: string }): Promise<void> {
    if (!user) return;
    const updated = { ...user, ...fields, updatedAt: new Date().toISOString() };
    setUser(updated);
    if (!isFirebaseConfigured) {
      await AsyncStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(updated));
      return;
    }
    await saveUserProfileFields(user.uid, fields);
  }

  function updateDemoDealerStatus(status: UserProfile['dealerStatus']) {
    if (isFirebaseConfigured || !user) return;
    const updated: UserProfile = {
      ...user,
      dealerStatus: status,
      role: status === 'approved' ? 'dealer' : 'customer',
      updatedAt: new Date().toISOString(),
    };
    setUser(updated);
    AsyncStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(updated)).catch(() => {});
  }

  const isApprovedDealer = Boolean(user?.role === 'dealer' && user?.dealerStatus === 'approved');

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode: !isFirebaseConfigured,
        isApprovedDealer,
        pushNote,
        login,
        register,
        sendResetPassword,
        logout,
        loginDemoAccount,
        updateAddresses,
        updateProfile,
        updateDemoDealerStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
