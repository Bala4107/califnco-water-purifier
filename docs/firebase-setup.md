# Firebase Setup & Security Guide

## 1. Create Firebase Project (Free Spark Plan)
1. Visit [Firebase Console](https://console.firebase.google.com/) and create a project named `califnco-water-purifier`.
2. Enable **Authentication** -> Sign-in method -> **Email/Password**.
3. Create a **Cloud Firestore** database in **Production mode** (choose nearest region, e.g. `asia-south1`).
4. Register two Web/App configurations under Project Settings (one Web config works for both Vite Admin Panel and Expo JS SDK):
   - Copy `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`.

## 2. Configure Environment Variables
- Copy `mobile-app/.env.example` to `mobile-app/.env` and fill in `EXPO_PUBLIC_FIREBASE_*`.
- Copy `admin-panel/.env.example` to `admin-panel/.env` and fill in `VITE_FIREBASE_*`.

## 3. Deploy Firestore Security Rules & Indexes
From `firebase/`:
```bash
npm install -g firebase-tools
firebase login
firebase use --add   # select your Firebase project
firebase deploy --only firestore
```
This deploys `firebase/firestore.rules` and `firebase/firestore.indexes.json`.

## 4. Create the First Admin Account (Secure Bootstrap)
Because `firestore.rules` intentionally forbids clients from self-assigning `role: "admin"`:
1. Register a normal user via the Admin Panel or Mobile App (or create the user in Firebase Console -> Authentication).
2. Open **Firestore Database** -> `users` collection -> find that user's document (`uid`).
3. Manually set `role` to `"admin"` in the Firebase Console once.
4. Log into the Admin Panel using that account.

## 5. Seed 55+ Products & 5 Categories
Once signed in as Admin in the Admin Panel:
- Open **Products** -> click **"Seed Califnco Catalog (55 Products)"** to populate all 5 categories and 55 realistic Califnco products directly into Firestore.
- Alternatively, run the CLI seed helper documented in `docs/installation.md` with a Firebase Service Account JSON.
