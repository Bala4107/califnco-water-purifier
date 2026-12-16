import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { isFirebaseConfigured } from '@/config/firebase';
import { CATEGORIES, PRODUCTS } from '@/constants/catalog';
import {
  cancelPlacedOrder,
  createOrderInFirestore,
  createServiceRequest,
  markNotificationRead,
  submitDealerApplication,
  subscribeCategories,
  subscribeDealerApplication,
  subscribeProducts,
  subscribeUserNotifications,
  subscribeUserOrders,
  subscribeUserServices,
} from '@/services/firestoreService';
import { triggerLocalNotification } from '@/services/notificationService';
import { useAuth } from './AuthContext';
import type {
  Category,
  DealerApplication,
  NotificationRecord,
  Order,
  Product,
  ServiceRequest,
} from '@/types/models';

const DEMO_ORDERS_KEY = 'califnco_demo_orders';
const DEMO_SERVICES_KEY = 'califnco_demo_services';
const DEMO_NOTIFS_KEY = 'califnco_demo_notifs';
const DEMO_DEALER_KEY = 'califnco_demo_dealer_app';

interface StoreContextValue {
  products: Product[];
  categories: Category[];
  orders: Order[];
  services: ServiceRequest[];
  notifications: NotificationRecord[];
  dealerApplication: DealerApplication | null;
  unreadNotifications: number;
  placeOrder: (order: Order) => Promise<void>;
  cancelOrder: (orderId: string) => Promise<void>;
  bookService: (service: ServiceRequest) => Promise<void>;
  applyAsDealer: (app: DealerApplication) => Promise<void>;
  readNotification: (id: string) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user, updateDemoDealerStatus } = useAuth();
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [orders, setOrders] = useState<Order[]>([]);
  const [services, setServices] = useState<ServiceRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [dealerApplication, setDealerApplication] = useState<DealerApplication | null>(null);
  const prevOrderStatusesRef = useRef<Record<string, string>>({});

  useEffect(() => {
    const unsubProducts = subscribeProducts(setProducts);
    const unsubCats = subscribeCategories(setCategories);
    return () => {
      unsubProducts();
      unsubCats();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setServices([]);
      setNotifications([]);
      setDealerApplication(null);
      prevOrderStatusesRef.current = {};
      return;
    }

    if (!isFirebaseConfigured) {
      Promise.all([
        AsyncStorage.getItem(DEMO_ORDERS_KEY),
        AsyncStorage.getItem(DEMO_SERVICES_KEY),
        AsyncStorage.getItem(DEMO_NOTIFS_KEY),
        AsyncStorage.getItem(DEMO_DEALER_KEY),
      ]).then(([ordRaw, srvRaw, notifRaw, dealRaw]) => {
        if (ordRaw) {
          const all = JSON.parse(ordRaw) as Order[];
          setOrders(all.filter((o) => o.userId === user.uid));
        }
        if (srvRaw) {
          const all = JSON.parse(srvRaw) as ServiceRequest[];
          setServices(all.filter((s) => s.userId === user.uid));
        }
        if (notifRaw) {
          const all = JSON.parse(notifRaw) as NotificationRecord[];
          setNotifications(all.filter((n) => n.userId === user.uid));
        }
        if (dealRaw) {
          const app = JSON.parse(dealRaw) as DealerApplication;
          if (app.userId === user.uid) setDealerApplication(app);
        }
      });
      return;
    }

    const unsubOrders = subscribeUserOrders(user.uid, (nextOrders) => {
      // Trigger local banner notification when an existing order's status changes live from Admin
      nextOrders.forEach((o) => {
        const prev = prevOrderStatusesRef.current[o.id];
        if (prev && prev !== o.orderStatus) {
          triggerLocalNotification(
            `Order ${o.orderNumber} Updated`,
            `Your order status is now ${o.orderStatus.toUpperCase()}.`
          );
        }
        prevOrderStatusesRef.current[o.id] = o.orderStatus;
      });
      setOrders(nextOrders);
    });

    const unsubServices = subscribeUserServices(user.uid, setServices);
    const unsubNotifs = subscribeUserNotifications(user.uid, setNotifications);
    const unsubDealer = subscribeDealerApplication(user.uid, setDealerApplication);

    return () => {
      unsubOrders();
      unsubServices();
      unsubNotifs();
      unsubDealer();
    };
  }, [user]);

  async function placeOrder(order: Order): Promise<void> {
    if (!isFirebaseConfigured) {
      const next = [order, ...orders];
      setOrders(next);
      await AsyncStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(next));

      const notif: NotificationRecord = {
        id: `notif-${Date.now()}`,
        userId: order.userId,
        targetRole: order.customerType,
        title: `Order ${order.orderNumber} Placed`,
        body: `Your ${order.orderType} order (${order.orderNumber}) for ₹${order.totalAmount.toLocaleString('en-IN')} is confirmed in Demo mode.`,
        type: 'order',
        referenceId: order.id,
        channelStatus: { push: 'local_banner', email: 'demo_skipped', sms: 'demo_skipped' },
        read: false,
        createdAt: new Date().toISOString(),
      };
      const nextNotifs = [notif, ...notifications];
      setNotifications(nextNotifs);
      await AsyncStorage.setItem(DEMO_NOTIFS_KEY, JSON.stringify(nextNotifs));
      await triggerLocalNotification(notif.title, notif.body);
      return;
    }

    await createOrderInFirestore(order);
    await triggerLocalNotification(
      `Order ${order.orderNumber} Placed`,
      `Your Califnco order has been submitted and synced to Admin Console.`
    );
  }

  async function cancelOrder(orderId: string): Promise<void> {
    if (!isFirebaseConfigured) {
      const next = orders.map((o) => (o.id === orderId ? { ...o, orderStatus: 'cancelled' as const } : o));
      setOrders(next);
      await AsyncStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(next));
      return;
    }
    await cancelPlacedOrder(orderId);
  }

  async function bookService(service: ServiceRequest): Promise<void> {
    if (!isFirebaseConfigured) {
      const next = [service, ...services];
      setServices(next);
      await AsyncStorage.setItem(DEMO_SERVICES_KEY, JSON.stringify(next));
      const notif: NotificationRecord = {
        id: `notif-${Date.now()}`,
        userId: service.userId,
        targetRole: 'customer',
        title: `Service Ticket ${service.ticketNumber}`,
        body: `Your ${service.serviceType.replace('_', ' ')} request for ${service.productName} was logged.`,
        type: 'service',
        referenceId: service.id,
        channelStatus: { push: 'local_banner', email: 'demo_skipped', sms: 'demo_skipped' },
        read: false,
        createdAt: new Date().toISOString(),
      };
      const nextNotifs = [notif, ...notifications];
      setNotifications(nextNotifs);
      await AsyncStorage.setItem(DEMO_NOTIFS_KEY, JSON.stringify(nextNotifs));
      await triggerLocalNotification(notif.title, notif.body);
      return;
    }
    await createServiceRequest(service);
    await triggerLocalNotification(
      `Service Ticket ${service.ticketNumber}`,
      `Scheduled for ${service.preferredDate} (${service.preferredSlot}).`
    );
  }

  async function applyAsDealer(app: DealerApplication): Promise<void> {
    if (!isFirebaseConfigured) {
      setDealerApplication(app);
      await AsyncStorage.setItem(DEMO_DEALER_KEY, JSON.stringify(app));
      updateDemoDealerStatus('pending');
      return;
    }
    await submitDealerApplication(app);
  }

  async function readNotification(id: string): Promise<void> {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (!isFirebaseConfigured) {
      const next = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      await AsyncStorage.setItem(DEMO_NOTIFS_KEY, JSON.stringify(next));
      return;
    }
    await markNotificationRead(id);
  }

  const unreadNotifications = notifications.filter((n) => !n.read).length;

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        orders,
        services,
        notifications,
        dealerApplication,
        unreadNotifications,
        placeOrder,
        cancelOrder,
        bookService,
        applyAsDealer,
        readNotification,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
