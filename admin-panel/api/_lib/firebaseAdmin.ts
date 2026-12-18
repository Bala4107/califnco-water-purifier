
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getMessaging, type Messaging } from 'firebase-admin/messaging';

let cachedApp: App | null = null;

export function getFirebaseAdmin(): {
  app: App;
  db: Firestore;
  messaging: Messaging;
} | null {
  try {
    if (!cachedApp) {
      const existingApp = getApps()[0];

      if (existingApp) {
        cachedApp = existingApp;
      } else {
        const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
        const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

        let serviceAccount;

        if (raw?.trim()) {
          serviceAccount = JSON.parse(raw);
        } else if (credentialsPath?.trim()) {
          const absolutePath = resolve(process.cwd(), credentialsPath);
          serviceAccount = JSON.parse(
            readFileSync(absolutePath, 'utf8')
          );
        } else {
          console.error('Firebase Admin credentials are not configured.');
          return null;
        }

        cachedApp = initializeApp({
          credential: cert(serviceAccount),
        });
      }
    }

    return {
      app: cachedApp,
      db: getFirestore(cachedApp),
      messaging: getMessaging(cachedApp),
    };
  } catch (error) {
    console.error(
      'Firebase Admin initialization failed:',
      error instanceof Error ? error.message : 'Unknown error'
    );
    return null;
  }
}
