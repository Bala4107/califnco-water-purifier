import { Platform } from 'react-native';

export const Env = {
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
  },
  apiBaseUrl: (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/+$/, ''),
  razorpayKeyId: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || '',
  cloudinaryCloudName: process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || '',
  cloudinaryUploadPreset: process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '',
};

export const isFirebaseConfigured = Boolean(
  Env.firebase.apiKey && Env.firebase.projectId && Env.firebase.appId
);

export function getApiBaseUrl(): string {
  if (Env.apiBaseUrl) return Env.apiBaseUrl;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return window.location.origin;
  }
  return '';
}
