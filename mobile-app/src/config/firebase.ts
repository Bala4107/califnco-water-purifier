import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';
import { Env, isFirebaseConfigured } from './env';

let app: FirebaseApp | null = null;
let auth: firebaseAuth.Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(Env.firebase);

  if (Platform.OS === 'web') {
    auth = firebaseAuth.getAuth(app);
  } else {
    try {
      // @firebase/auth exposes getReactNativePersistence under the React Native bundle entrypoint
      const rnAuth = firebaseAuth as typeof firebaseAuth & {
        getReactNativePersistence?: (storage: typeof AsyncStorage) => firebaseAuth.Persistence;
      };
      if (typeof rnAuth.getReactNativePersistence === 'function') {
        auth = firebaseAuth.initializeAuth(app, {
          persistence: rnAuth.getReactNativePersistence(AsyncStorage),
        });
      } else {
        auth = firebaseAuth.getAuth(app);
      }
    } catch {
      auth = firebaseAuth.getAuth(app);
    }
  }

  db = getFirestore(app);
}

export { app, auth, db, isFirebaseConfigured };
