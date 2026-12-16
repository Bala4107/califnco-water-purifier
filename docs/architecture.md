# Califnco Water Purifier E-Commerce — System Architecture

## 1. High-Level Overview

Califnco is a full-stack B2C + B2B Water Purifier E-Commerce platform built with zero-cost cloud tiers across four integrated subsystems:

1. **Mobile Application (`mobile-app/`)**: React Native + Expo SDK 58 + Expo Router (TypeScript) supporting Customer retail shopping and Approved Dealer wholesale bulk ordering.
2. **Admin Website & Serverless API (`admin-panel/`)**: React.js + Vite + TypeScript + Tailwind CSS SaaS dashboard deployed on Vercel, bundled with Vercel Node.js Serverless Functions (`api/`) for secret-protected Razorpay order creation, HMAC-SHA256 payment verification, and multi-channel notifications.
3. **Firebase Backend (`firebase/`)**: Firebase Authentication (Email/Password + Reset) and Cloud Firestore with real-time `onSnapshot()` listeners and strict role-based security rules (`firestore.rules`).
4. **AI Social Automation (`automation/`)**: Self-hosted n8n scheduled daily workflow using Google Sheets for non-repeating product cycling, Hugging Face (`FLUX.1-schnell`) for product image generation, Cloudinary for public CDN hosting, Google Gemini for marketing captions/hashtags, and Meta Instagram Graph API for publishing.

```
+-----------------------+         onSnapshot()          +-------------------------+
|  Califnco Mobile App  | <---------------------------> |     Cloud Firestore     |
|  (Expo / React Native)|                               |  users, products,       |
|  Customer & Dealer    |         Auth SDK              |  categories, orders,    |
+-----------+-----------+ <---------------------------> |  dealers, services,     |
            |                                           |  notifications          |
            | HTTPS /api/*                              +------------+------------+
            v                                                        ^
+-----------------------+      Razorpay Orders / Verify              | onSnapshot()
| Vercel Serverless API | <-----------------------------> Razorpay   |
| (admin-panel/api/*)   |      EmailJS / TextBee / FCM               v
+-----------------------+                               +-------------------------+
                                                        |   Califnco Admin Panel  |
+-----------------------+      Daily Cron Trigger       |   (React + Vite + TS)   |
|    n8n Automation     | --> Sheets -> HF -> Cloudinary|   Deployed on Vercel    |
|  (automation/)        | --> Gemini -> Meta IG Graph   +-------------------------+
```

## 2. Why Serverless Functions on Vercel (Instead of Paid Firebase Cloud Functions)?

Firebase Cloud Functions (v1/v2) require upgrading a Firebase project from the free Spark plan to the pay-as-you-go Blaze billing plan before outbound HTTP requests (such as calling Razorpay's `/v1/orders` API) are allowed.
To preserve a strict **zero-cost** deployment while never exposing `RAZORPAY_KEY_SECRET` in client code, the server-side payment and notification endpoints live in `admin-panel/api/` as Vercel Serverless Functions. Both the Admin Dashboard and Mobile App consume those endpoints securely over HTTPS.

## 3. Firestore Data Model (7 Collections)

| Collection | Purpose | Key Fields |
|---|---|---|
| `users` | User profiles, role & saved addresses | `uid`, `name`, `email`, `phone`, `role` (`customer`/`dealer`/`admin`), `dealerStatus`, `savedAddresses[]`, `pushTokens[]` |
| `categories` | Product taxonomy (5 core categories) | `id`, `name`, `slug`, `description`, `displayOrder`, `productCount` |
| `products` | 55+ water purifiers, dispensers, pumps, filters & spare parts | `id`, `sku`, `name`, `description`, `category`, `retailPrice`, `wholesalePrice`, `minBulkQty`, `imageUrl`, `imageKey`, `stockQuantity`, `status` |
| `orders` | Retail & dealer bulk orders synced in real time | `id`, `orderNumber`, `userId`, `customerType`, `orderType`, `items[]`, `totalAmount`, `deliveryAddress`, `paymentStatus`, `razorpayOrderId`, `razorpayPaymentId`, `orderStatus`, `statusHistory[]`, `createdAt` |
| `dealers` | Dealer business KYC applications & approvals | `userId`, `businessName`, `ownerName`, `gstNumber`, `phone`, `email`, `address`, `city`, `state`, `pincode`, `status` (`pending`/`approved`/`rejected`) |
| `services` | RO installation, AMC, filter change & repair tickets | `id`, `ticketNumber`, `userId`, `productName`, `serviceType`, `preferredDate`, `preferredSlot`, `address`, `status`, `technicianName` |
| `notifications` | In-app notification log + multi-channel delivery status | `id`, `userId`, `title`, `body`, `type`, `channelStatus`, `referenceId`, `read`, `createdAt` |

## 4. Real-Time Order Synchronization Flow

1. Customer/Dealer confirms checkout in Mobile App -> calls `POST /api/razorpay/create-order` -> Razorpay Standard Checkout runs inside WebView.
2. On Razorpay payment callback -> Mobile App calls `POST /api/razorpay/verify-payment` -> Server validates `HMAC-SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET)`.
3. Mobile App writes the order document to Firestore `orders/{orderId}` (with identical `id` and human-friendly `orderNumber`) and triggers notification dispatch.
4. Admin Website holds an active `onSnapshot(query(collection(db, 'orders'), orderBy('createdAt', 'desc')))` listener -> the exact order ID and status appear instantaneously in the Admin Orders table and Overview KPIs without refreshing the browser.
5. When Admin updates `orderStatus` or approves a `dealer`, Mobile App's `onSnapshot` listeners reflect the status change immediately.

## 5. Security Boundaries

- `firestore.rules` strictly blocks any client write that attempts to change `users/{uid}.role` to `admin` or `dealer`, or self-set `dealerStatus` to `approved`.
- Only `isApprovedDealer()` accounts can create `orders` with `customerType == 'dealer'` and `orderType == 'bulk'`.
- Secret credentials (`RAZORPAY_KEY_SECRET`, `EMAILJS_PRIVATE_KEY`, `TEXTBEE_API_KEY`, `FIREBASE_SERVICE_ACCOUNT_JSON`) exist exclusively in server environment variables and never enter mobile or browser bundles.
