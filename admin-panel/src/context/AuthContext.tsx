import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import type { UserProfile } from '../types/models';

interface AuthContextValue {
  adminUser: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  enterDemoMode: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_ADMIN: UserProfile = {
  uid: 'demo-admin-001',
  name: 'Califnco Demo Admin',
  email: 'admin@califnco.demo',
  phone: '+91 98765 00001',
  role: 'admin',
  dealerStatus: 'none',
  savedAddresses: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [adminUser, setAdminUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAdminUser(null);
        setLoading(false);
        return;
      }

      try {
        const snap = await getDoc(doc(db!, 'users', fbUser.uid));
        if (!snap.exists()) {
          await signOut(auth!);
          setAdminUser(null);
          setError('User profile not found in Firestore users collection.');
          setLoading(false);
          return;
        }

        const profile = { ...(snap.data() as UserProfile), uid: snap.id };
        if (profile.role !== 'admin') {
          await signOut(auth!);
          setAdminUser(null);
          setError(`Access denied: Admin role required (account role is "${profile.role}").`);
          setLoading(false);
          return;
        }

        setError(null);
        setIsDemoMode(false);
        setAdminUser(profile);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to verify admin privileges.');
        setAdminUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  async function login(email: string, password: string) {
    setError(null);
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error('Firebase credentials are not configured in .env. Use Demo Preview Mode below or configure VITE_FIREBASE_* variables.');
    }

    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const snap = await getDoc(doc(db, 'users', cred.user.uid));
    if (!snap.exists() || snap.data()?.role !== 'admin') {
      await signOut(auth);
      throw new Error('Access denied: Only accounts with role == "admin" in Firestore can enter this portal.');
    }
    setAdminUser({ ...(snap.data() as UserProfile), uid: snap.id });
  }

  function enterDemoMode() {
    if (isFirebaseConfigured) return;
    setError(null);
    setIsDemoMode(true);
    setAdminUser(DEMO_ADMIN);
  }

  async function logout() {
    setIsDemoMode(false);
    setAdminUser(null);
    if (auth) {
      await signOut(auth);
    }
  }

  return (
    <AuthContext.Provider value={{ adminUser, loading, isDemoMode, error, login, enterDemoMode, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
