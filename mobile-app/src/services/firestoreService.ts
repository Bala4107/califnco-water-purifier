import {
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/config/firebase';
import { CATEGORIES, PRODUCTS } from '@/constants/catalog';
import { dispatchMultiChannelNotification } from './notificationService';
import type {
  Address,
  Category,
  DealerApplication,
  NotificationRecord,
  Order,
  Product,
  ServiceRequest,
} from '@/types/models';

export function subscribeProducts(cb: (products: Product[]) => void): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    cb(PRODUCTS);
    return () => {};
  }

  const q = query(collection(db, 'products'), orderBy('name', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        cb(PRODUCTS);
        return;
      }
      cb(snap.docs.map((d) => ({ ...(d.data() as Product), id: d.id })));
    },
    () => {
      cb(PRODUCTS);
    }
  );
}

export function subscribeCategories(cb: (categories: Category[]) => void): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    cb(CATEGORIES);
    return () => {};
  }

  const q = query(collection(db, 'categories'), orderBy('displayOrder', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        cb(CATEGORIES);
        return;
      }
      cb(snap.docs.map((d) => ({ ...(d.data() as Category), id: d.id })));
    },
    () => {
      cb(CATEGORIES);
    }
  );
}

export function subscribeUserOrders(userId: string, cb: (orders: Order[]) => void): Unsubscribe {
  if (!isFirebaseConfigured || !db || !userId) {
    return () => {};
  }

  const q = query(
    collection(db, 'orders'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id })));
  });
}

export function subscribeSingleOrder(orderId: string, cb: (order: Order | null) => void): Unsubscribe {
  if (!isFirebaseConfigured || !db || !orderId) {
    return () => {};
  }

  return onSnapshot(doc(db, 'orders', orderId), (snap) => {
    cb(snap.exists() ? ({ ...(snap.data() as Order), id: snap.id }) : null);
  });
}

export async function createOrderInFirestore(order: Order): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    return;
  }

  await setDoc(doc(db, 'orders', order.id), order);

  const title = `Order ${order.orderNumber} Placed`;
  const message = `Thank you ${order.userName}! Your Califnco ${order.orderType} order (${order.orderNumber}) for ₹${order.totalAmount.toLocaleString('en-IN')} has been received.`;

  const channelStatus = await dispatchMultiChannelNotification({
    userId: order.userId,
    toEmail: order.userEmail,
    toPhone: order.userPhone,
    toName: order.userName,
    title,
    message,
    type: 'order',
    referenceId: order.id,
  });

  const notifRef = doc(collection(db, 'notifications'));
  await setDoc(notifRef, {
    id: notifRef.id,
    userId: order.userId,
    targetRole: order.customerType,
    title,
    body: message,
    type: 'order',
    referenceId: order.id,
    channelStatus,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

export async function cancelPlacedOrder(orderId: string, reason = 'Cancelled by customer'): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const now = new Date().toISOString();
  await updateDoc(doc(db, 'orders', orderId), {
    orderStatus: 'cancelled',
    updatedAt: now,
    statusHistory: arrayUnion({
      status: 'cancelled',
      timestamp: now,
      note: reason,
      updatedBy: 'customer',
    }),
  });
}

export async function submitDealerApplication(application: DealerApplication): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const batch = writeBatch(db);
  batch.set(doc(db, 'dealers', application.userId), application);
  batch.update(doc(db, 'users', application.userId), {
    dealerStatus: 'pending',
    updatedAt: new Date().toISOString(),
  });
  await batch.commit();
}

export function subscribeDealerApplication(
  userId: string,
  cb: (app: DealerApplication | null) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db || !userId) return () => {};
  return onSnapshot(doc(db, 'dealers', userId), (snap) => {
    cb(snap.exists() ? ({ ...(snap.data() as DealerApplication), id: snap.id }) : null);
  });
}

export async function createServiceRequest(request: ServiceRequest): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(doc(db, 'services', request.id), request);

  const title = `Service Request ${request.ticketNumber} Received`;
  const message = `Hi ${request.userName}, your ${request.serviceType.replace('_', ' ')} ticket for ${request.productName} (${request.preferredDate}) is scheduled for technician assignment.`;

  const channelStatus = await dispatchMultiChannelNotification({
    userId: request.userId,
    toEmail: request.userEmail,
    toPhone: request.userPhone,
    toName: request.userName,
    title,
    message,
    type: 'service',
    referenceId: request.id,
  });

  const notifRef = doc(collection(db, 'notifications'));
  await setDoc(notifRef, {
    id: notifRef.id,
    userId: request.userId,
    targetRole: 'customer',
    title,
    body: message,
    type: 'service',
    referenceId: request.id,
    channelStatus,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

export function subscribeUserServices(
  userId: string,
  cb: (services: ServiceRequest[]) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db || !userId) return () => {};
  const q = query(
    collection(db, 'services'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ ...(d.data() as ServiceRequest), id: d.id })));
  });
}

export function subscribeUserNotifications(
  userId: string,
  cb: (items: NotificationRecord[]) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db || !userId) return () => {};
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ ...(d.data() as NotificationRecord), id: d.id })));
  });
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'notifications', notificationId), { read: true });
}

export async function saveUserAddresses(
  userId: string,
  savedAddresses: Address[],
  defaultAddressId?: string
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'users', userId), {
    savedAddresses,
    defaultAddressId: defaultAddressId || savedAddresses[0]?.id || '',
    updatedAt: new Date().toISOString(),
  });
}

export async function saveUserProfileFields(
  userId: string,
  fields: { name?: string; phone?: string }
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'users', userId), {
    ...fields,
    updatedAt: new Date().toISOString(),
  });
}

export async function registerUserPushToken(userId: string, token: string): Promise<void> {
  if (!isFirebaseConfigured || !db || !token) return;
  await updateDoc(doc(db, 'users', userId), {
    pushTokens: arrayUnion(token),
    updatedAt: new Date().toISOString(),
  });
}
