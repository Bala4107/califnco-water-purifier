import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { SEED_CATEGORIES, SEED_PRODUCTS } from '../data/seedCatalog';
import {
  removeProduct,
  reviewDealerApplication,
  saveProduct,
  seedCatalogToFirestore,
  subscribeToCategories,
  subscribeToDealers,
  subscribeToOrders,
  subscribeToProducts,
  subscribeToServices,
  subscribeToUsers,
  updateOrderStatusWithNotify,
  updateProductStock,
  updateServiceRequestWithNotify,
} from '../services/firestoreService';
import { useAuth } from './AuthContext';
import { isFirebaseConfigured } from '../config/firebase';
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

const DEMO_USERS: UserProfile[] = [
  {
    uid: 'cust-101',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    phone: '+91 98201 44510',
    role: 'customer',
    dealerStatus: 'none',
    savedAddresses: [],
    createdAt: new Date(Date.now() - 86400000 * 6).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    uid: 'deal-201',
    name: 'Ramesh Verma',
    email: 'ramesh@aquatechdistributors.in',
    phone: '+91 98112 77890',
    role: 'dealer',
    dealerStatus: 'approved',
    savedAddresses: [],
    createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const DEMO_DEALERS: DealerApplication[] = [
  {
    id: 'deal-201',
    userId: 'deal-201',
    businessName: 'AquaTech Distributors Pvt Ltd',
    ownerName: 'Ramesh Verma',
    gstNumber: '27AABCU9603R1ZM',
    phone: '+91 98112 77890',
    email: 'ramesh@aquatechdistributors.in',
    address: 'Plot 42, MIDC Industrial Estate, Andheri East',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400093',
    yearsInBusiness: 7,
    expectedMonthlyVolume: '40-60 Units / Month',
    status: 'approved',
    reviewedBy: 'admin@califnco.demo',
    reviewedAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'deal-202',
    userId: 'cust-102',
    businessName: 'Kaveri Water Solutions',
    ownerName: 'Priya Nair',
    gstNumber: '29AABCK4321L1Z5',
    phone: '+91 99001 55234',
    email: 'priya@kaveriwatersolutions.in',
    address: '14, 100 Feet Road, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    yearsInBusiness: 4,
    expectedMonthlyVolume: '20-35 Units / Month',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const DEMO_ORDERS: Order[] = [
  {
    id: 'CF-ORD-2026-8412',
    orderNumber: 'CF-ORD-2026-8412',
    userId: 'cust-101',
    userName: 'Aarav Sharma',
    userEmail: 'aarav.sharma@example.com',
    userPhone: '+91 98201 44510',
    customerType: 'customer',
    orderType: 'retail',
    items: [
      {
        productId: 'cf-wp-001',
        sku: 'CF-WP-001',
        name: 'Califnco AquaPure Pro 12L RO+UV+UF Purifier',
        category: 'Water Purifiers',
        imageKey: 'purifier_ro_wall_white',
        imageUrl: '/products/purifier_ro_wall_white.jpg',
        quantity: 1,
        unitPrice: 14999,
        lineTotal: 14999,
        isWholesale: false,
      },
    ],
    subtotal: 14999,
    taxAmount: 2700,
    deliveryFee: 0,
    totalAmount: 17699,
    currency: 'INR',
    deliveryAddress: {
      id: 'addr-1',
      label: 'Home',
      recipientName: 'Aarav Sharma',
      phone: '+91 98201 44510',
      line1: '402 Sea Breeze Apartments, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      latitude: 19.0596,
      longitude: 72.8295,
      formattedAddress: '402 Sea Breeze Apartments, Bandra West, Mumbai 400050',
    },
    paymentMethod: 'razorpay',
    paymentStatus: 'paid',
    razorpayOrderId: 'order_DemoTest101',
    razorpayPaymentId: 'pay_DemoTest101',
    razorpayVerified: true,
    orderStatus: 'confirmed',
    statusHistory: [
      { status: 'placed', timestamp: new Date(Date.now() - 3600000 * 8).toISOString(), note: 'Order placed' },
      { status: 'confirmed', timestamp: new Date(Date.now() - 3600000 * 6).toISOString(), note: 'Payment verified' },
    ],
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
  {
    id: 'CF-BLK-2026-9104',
    orderNumber: 'CF-BLK-2026-9104',
    userId: 'deal-201',
    userName: 'Ramesh Verma (AquaTech)',
    userEmail: 'ramesh@aquatechdistributors.in',
    userPhone: '+91 98112 77890',
    customerType: 'dealer',
    orderType: 'bulk',
    items: [
      {
        productId: 'cf-wp-002',
        sku: 'CF-WP-002',
        name: 'Califnco CopperShield Matte Black Alkaline RO',
        category: 'Water Purifiers',
        imageKey: 'purifier_ro_black_copper',
        imageUrl: '/products/purifier_ro_black_copper.jpg',
        quantity: 5,
        unitPrice: 13200,
        lineTotal: 66000,
        isWholesale: true,
      },
      {
        productId: 'cf-pm-001',
        sku: 'CF-PM-001',
        name: 'Califnco HydroForce 100 GPD 24V RO Booster Pump',
        category: 'Water Pumps',
        imageKey: 'pump_booster_diaphragm',
        imageUrl: '/products/pump_booster_diaphragm.jpg',
        quantity: 10,
        unitPrice: 1290,
        lineTotal: 12900,
        isWholesale: true,
      },
    ],
    subtotal: 78900,
    taxAmount: 14202,
    deliveryFee: 0,
    totalAmount: 93102,
    currency: 'INR',
    deliveryAddress: {
      id: 'addr-2',
      label: 'Warehouse',
      recipientName: 'Ramesh Verma',
      phone: '+91 98112 77890',
      line1: 'Plot 42, MIDC Industrial Estate, Andheri East',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400093',
      latitude: 19.1197,
      longitude: 72.8697,
      formattedAddress: 'Plot 42, MIDC Industrial Estate, Andheri East, Mumbai 400093',
    },
    paymentMethod: 'razorpay',
    paymentStatus: 'paid',
    razorpayOrderId: 'order_DemoBulk201',
    razorpayPaymentId: 'pay_DemoBulk201',
    razorpayVerified: true,
    orderStatus: 'processing',
    statusHistory: [
      { status: 'placed', timestamp: new Date(Date.now() - 3600000 * 3).toISOString(), note: 'Bulk B2B order submitted' },
      { status: 'processing', timestamp: new Date(Date.now() - 3600000 * 1).toISOString(), note: 'Warehouse dispatch queued' },
    ],
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 1).toISOString(),
  },
];

const DEMO_SERVICES: ServiceRequest[] = [
  {
    id: 'srv-1001',
    ticketNumber: 'CF-SRV-1001',
    userId: 'cust-101',
    userName: 'Aarav Sharma',
    userPhone: '+91 98201 44510',
    userEmail: 'aarav.sharma@example.com',
    productId: 'cf-wp-001',
    productName: 'Califnco AquaPure Pro 12L RO+UV+UF Purifier',
    serviceType: 'installation',
    preferredDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    preferredSlot: '10:00 AM - 01:00 PM',
    issueDescription: 'New wall-mount RO purifier installation with input TDS check.',
    address: DEMO_ORDERS[0].deliveryAddress,
    status: 'requested',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

interface DataContextValue {
  orders: Order[];
  products: Product[];
  categories: Category[];
  dealers: DealerApplication[];
  services: ServiceRequest[];
  users: UserProfile[];
  syncLoading: boolean;
  syncError: string | null;
  lastSyncAt: string;
  seedCatalog: () => Promise<{ categories: number; products: number }>;
  upsertProduct: (product: Product) => Promise<void>;
  adjustStock: (productId: string, stockQuantity: number) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  updateOrderStatus: (order: Order, status: OrderStatus, note: string) => Promise<void>;
  decideDealer: (dealer: DealerApplication, decision: 'approved' | 'rejected', reason: string) => Promise<void>;
  updateService: (
    service: ServiceRequest,
    status: ServiceStatus,
    technicianName: string,
    technicianPhone: string,
    notes: string
  ) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { adminUser, isDemoMode } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [dealers, setDealers] = useState<DealerApplication[]>([]);
  const [services, setServices] = useState<ServiceRequest[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<string>(new Date().toISOString());

  useEffect(() => {
    if (!adminUser) return;

    if (isDemoMode || !isFirebaseConfigured) {
      setOrders(DEMO_ORDERS);
      setProducts(SEED_PRODUCTS);
      setCategories(SEED_CATEGORIES);
      setDealers(DEMO_DEALERS);
      setServices(DEMO_SERVICES);
      setUsers(DEMO_USERS);
      setLastSyncAt(new Date().toISOString());
      return;
    }

    setSyncLoading(true);
    const unsubs = [
      subscribeToOrders(
        (data) => {
          setOrders(data);
          setLastSyncAt(new Date().toISOString());
          setSyncLoading(false);
        },
        (err) => {
          setSyncError(err.message);
          setSyncLoading(false);
        }
      ),
      subscribeToProducts((data) => {
        setProducts(data);
        setLastSyncAt(new Date().toISOString());
      }),
      subscribeToCategories((data) => setCategories(data)),
      subscribeToDealers((data) => setDealers(data)),
      subscribeToServices((data) => setServices(data)),
      subscribeToUsers((data) => setUsers(data)),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [adminUser, isDemoMode]);

  async function seedCatalog() {
    if (isDemoMode || !isFirebaseConfigured) {
      setCategories(SEED_CATEGORIES);
      setProducts(SEED_PRODUCTS);
      return { categories: SEED_CATEGORIES.length, products: SEED_PRODUCTS.length };
    }
    return seedCatalogToFirestore();
  }

  async function upsertProduct(product: Product) {
    if (isDemoMode || !isFirebaseConfigured) {
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === product.id);
        return exists ? prev.map((p) => (p.id === product.id ? product : p)) : [product, ...prev];
      });
      return;
    }
    await saveProduct(product);
  }

  async function adjustStock(productId: string, stockQuantity: number) {
    if (isDemoMode || !isFirebaseConfigured) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? { ...p, stockQuantity, status: stockQuantity > 0 ? 'active' : 'out_of_stock' }
            : p
        )
      );
      return;
    }
    await updateProductStock(productId, stockQuantity);
  }

  async function deleteProduct(productId: string) {
    if (isDemoMode || !isFirebaseConfigured) {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      return;
    }
    await removeProduct(productId);
  }

  async function updateOrderStatus(order: Order, status: OrderStatus, note: string) {
    if (isDemoMode || !isFirebaseConfigured) {
      const now = new Date().toISOString();
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                orderStatus: status,
                updatedAt: now,
                statusHistory: [
                  ...(o.statusHistory || []),
                  { status, timestamp: now, note, updatedBy: adminUser?.email || 'demo-admin' },
                ],
              }
            : o
        )
      );
      return;
    }
    await updateOrderStatusWithNotify(order, status, note, adminUser?.email || 'admin');
  }

  async function decideDealer(dealer: DealerApplication, decision: 'approved' | 'rejected', reason: string) {
    if (isDemoMode || !isFirebaseConfigured) {
      const now = new Date().toISOString();
      setDealers((prev) =>
        prev.map((d) =>
          d.id === dealer.id
            ? { ...d, status: decision, rejectionReason: reason, updatedAt: now }
            : d
        )
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === dealer.userId
            ? { ...u, role: decision === 'approved' ? 'dealer' : 'customer', dealerStatus: decision }
            : u
        )
      );
      return;
    }
    await reviewDealerApplication(dealer, decision, reason, adminUser?.email || 'admin');
  }

  async function updateService(
    service: ServiceRequest,
    status: ServiceStatus,
    technicianName: string,
    technicianPhone: string,
    notes: string
  ) {
    if (isDemoMode || !isFirebaseConfigured) {
      setServices((prev) =>
        prev.map((s) =>
          s.id === service.id
            ? { ...s, status, technicianName, technicianPhone, adminNotes: notes, updatedAt: new Date().toISOString() }
            : s
        )
      );
      return;
    }
    await updateServiceRequestWithNotify(service, status, technicianName, technicianPhone, notes);
  }

  return (
    <DataContext.Provider
      value={{
        orders,
        products,
        categories,
        dealers,
        services,
        users,
        syncLoading,
        syncError,
        lastSyncAt,
        seedCatalog,
        upsertProduct,
        adjustStock,
        deleteProduct,
        updateOrderStatus,
        decideDealer,
        updateService,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useAdminData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useAdminData must be used inside DataProvider');
  return ctx;
}
