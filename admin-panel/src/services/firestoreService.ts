import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { SEED_CATEGORIES, SEED_PRODUCTS } from '../data/seedCatalog';
import { dispatchNotificationApi } from './apiService';
import type {
  Category,
  DealerApplication,
  Order,
  OrderStatus,
  Product,
  ServiceRequest,
  ServiceStatus,
  UserProfile,
} from '../types/models';

function requireDb() {
  if (!db) {
    throw new Error('Firestore is not configured. Please set VITE_FIREBASE_* keys.');
  }
  return db;
}

export function subscribeToOrders(onData: (orders: Order[]) => void, onErr?: (e: Error) => void): Unsubscribe {
  const firestore = requireDb();
  const q = query(collection(firestore, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id }));
      onData(items);
    },
    (err) => onErr?.(err)
  );
}

export function subscribeToProducts(onData: (products: Product[]) => void, onErr?: (e: Error) => void): Unsubscribe {
  const firestore = requireDb();
  const q = query(collection(firestore, 'products'), orderBy('name', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ ...(d.data() as Product), id: d.id }));
      onData(items);
    },
    (err) => onErr?.(err)
  );
}

export function subscribeToCategories(onData: (categories: Category[]) => void): Unsubscribe {
  const firestore = requireDb();
  const q = query(collection(firestore, 'categories'), orderBy('displayOrder', 'asc'));
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map((d) => ({ ...(d.data() as Category), id: d.id })));
  });
}

export function subscribeToDealers(onData: (dealers: DealerApplication[]) => void): Unsubscribe {
  const firestore = requireDb();
  const q = query(collection(firestore, 'dealers'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map((d) => ({ ...(d.data() as DealerApplication), id: d.id })));
  });
}

export function subscribeToServices(onData: (services: ServiceRequest[]) => void): Unsubscribe {
  const firestore = requireDb();
  const q = query(collection(firestore, 'services'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map((d) => ({ ...(d.data() as ServiceRequest), id: d.id })));
  });
}

export function subscribeToUsers(onData: (users: UserProfile[]) => void): Unsubscribe {
  const firestore = requireDb();
  const q = query(collection(firestore, 'users'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
  });
}

export async function seedCatalogToFirestore(): Promise<{ categories: number; products: number }> {
  const firestore = requireDb();
  const now = new Date().toISOString();
  const batch = writeBatch(firestore);

  for (const cat of SEED_CATEGORIES) {
    batch.set(doc(firestore, 'categories', cat.id), cat, { merge: true });
  }

  for (const prod of SEED_PRODUCTS) {
    batch.set(
      doc(firestore, 'products', prod.id),
      {
        ...prod,
        createdAt: prod.createdAt || now,
        updatedAt: now,
      },
      { merge: true }
    );
  }

  await batch.commit();
  return { categories: SEED_CATEGORIES.length, products: SEED_PRODUCTS.length };
}

export async function saveProduct(product: Product): Promise<void> {
  const firestore = requireDb();
  const now = new Date().toISOString();
  await setDoc(
    doc(firestore, 'products', product.id),
    {
      ...product,
      status: product.stockQuantity > 0 ? product.status : 'out_of_stock',
      updatedAt: now,
      createdAt: product.createdAt || now,
    },
    { merge: true }
  );
}

export async function updateProductStock(productId: string, stockQuantity: number): Promise<void> {
  const firestore = requireDb();
  const safeQty = Math.max(0, Math.floor(stockQuantity));
  await updateDoc(doc(firestore, 'products', productId), {
    stockQuantity: safeQty,
    status: safeQty > 0 ? 'active' : 'out_of_stock',
    updatedAt: new Date().toISOString(),
  });
}

export async function removeProduct(productId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'products', productId));
}

export async function updateOrderStatusWithNotify(
  order: Order,
  newStatus: OrderStatus,
  note: string,
  adminEmail: string
): Promise<void> {
  const firestore = requireDb();
  const now = new Date().toISOString();
  const updatedHistory = [
    ...(order.statusHistory || []),
    {
      status: newStatus,
      timestamp: now,
      note: note || `Status updated to ${newStatus}`,
      updatedBy: adminEmail,
    },
  ];

  await updateDoc(doc(firestore, 'orders', order.id), {
    orderStatus: newStatus,
    statusHistory: updatedHistory,
    updatedAt: now,
  });

  const title = `Order ${order.orderNumber} ${newStatus.toUpperCase()}`;
  const message = `Hi ${order.userName}, your Califnco order ${order.orderNumber} is now ${newStatus}.${note ? ` Note: ${note}` : ''}`;

  const channelStatus = await dispatchNotificationApi({
    userId: order.userId,
    toEmail: order.userEmail,
    toPhone: order.userPhone,
    toName: order.userName,
    title,
    message,
    type: 'order',
    referenceId: order.id,
  });

  const notifRef = doc(collection(firestore, 'notifications'));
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
    createdAt: now,
  });
}

export async function reviewDealerApplication(
  dealer: DealerApplication,
  decision: 'approved' | 'rejected',
  rejectionReason: string,
  adminEmail: string
): Promise<void> {
  const firestore = requireDb();
  const now = new Date().toISOString();
  const batch = writeBatch(firestore);

  batch.update(doc(firestore, 'dealers', dealer.id), {
    status: decision,
    rejectionReason: decision === 'rejected' ? rejectionReason || 'Application criteria not met.' : '',
    reviewedBy: adminEmail,
    reviewedAt: now,
    updatedAt: now,
  });

  batch.update(doc(firestore, 'users', dealer.userId), {
    role: decision === 'approved' ? 'dealer' : 'customer',
    dealerStatus: decision,
    updatedAt: now,
  });

  await batch.commit();

  const title =
    decision === 'approved'
      ? 'Califnco Dealer Account Approved'
      : 'Califnco Dealer Application Update';
  const message =
    decision === 'approved'
      ? `Congratulations ${dealer.ownerName}! Your dealership (${dealer.businessName}) has been approved. Wholesale pricing & bulk orders are now unlocked.`
      : `Hello ${dealer.ownerName}, your dealer application for ${dealer.businessName} was not approved. Reason: ${rejectionReason || 'Verification incomplete.'}`;

  const channelStatus = await dispatchNotificationApi({
    userId: dealer.userId,
    toEmail: dealer.email,
    toPhone: dealer.phone,
    toName: dealer.ownerName,
    title,
    message,
    type: 'dealer',
    referenceId: dealer.id,
  });

  const notifRef = doc(collection(firestore, 'notifications'));
  await setDoc(notifRef, {
    id: notifRef.id,
    userId: dealer.userId,
    targetRole: decision === 'approved' ? 'dealer' : 'customer',
    title,
    body: message,
    type: 'dealer',
    referenceId: dealer.id,
    channelStatus,
    read: false,
    createdAt: now,
  });
}

export async function updateServiceRequestWithNotify(
  service: ServiceRequest,
  status: ServiceStatus,
  technicianName: string,
  technicianPhone: string,
  adminNotes: string
): Promise<void> {
  const firestore = requireDb();
  const now = new Date().toISOString();

  await updateDoc(doc(firestore, 'services', service.id), {
    status,
    technicianName,
    technicianPhone,
    adminNotes,
    updatedAt: now,
  });

  const title = `Service Ticket ${service.ticketNumber} — ${status.replace('_', ' ').toUpperCase()}`;
  const message = `Hi ${service.userName}, your ${service.serviceType.replace('_', ' ')} request for ${service.productName} is now ${status.replace('_', ' ')}.${technicianName ? ` Technician: ${technicianName} (${technicianPhone}).` : ''}`;

  const channelStatus = await dispatchNotificationApi({
    userId: service.userId,
    toEmail: service.userEmail,
    toPhone: service.userPhone,
    toName: service.userName,
    title,
    message,
    type: 'service',
    referenceId: service.id,
  });

  const notifRef = doc(collection(firestore, 'notifications'));
  await setDoc(notifRef, {
    id: notifRef.id,
    userId: service.userId,
    targetRole: 'customer',
    title,
    body: message,
    type: 'service',
    referenceId: service.id,
    channelStatus,
    read: false,
    createdAt: now,
  });
}
