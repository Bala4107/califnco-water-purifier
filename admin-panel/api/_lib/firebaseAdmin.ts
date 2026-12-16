import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getMessaging, type Messaging } from 'firebase-admin/messaging';

let cachedApp: App | null = null;

export function getFirebaseAdmin(): { app: App; db: Firestore; messaging: Messaging } | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw || !raw.trim()) {
    return null;
  }

  try {
    if (!cachedApp) {
      if (getApps().length > 0) {
        cachedApp = getApps()[0];
      } else {
        const parsed = JSON.parse(raw);
        cachedApp = initializeApp({
          credential: cert(parsed),
        });
      }
    }
    return {
      app: cachedApp,
      db: getFirestore(cachedApp),
      messaging: getMessaging(cachedApp),
    };
  } catch (err) {
    console.error('Invalid FIREBASE_SERVICE_ACCOUNT_JSON:', err instanceof Error ? err.message : String(err));
    return null;
  }
}
