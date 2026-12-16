export type UserRole = 'customer' | 'dealer' | 'admin';
export type DealerApprovalStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type CategoryName =
  | 'Water Purifiers'
  | 'Water Dispensers'
  | 'Water Pumps'
  | 'Filters'
  | 'Spare Parts';

export type ProductStatus = 'active' | 'out_of_stock' | 'draft';

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type ServiceType =
  | 'installation'
  | 'ro_service'
  | 'filter_replacement'
  | 'repair'
  | 'amc';

export type ServiceStatus =
  | 'requested'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type ProductImageKey =
  | 'purifier_ro_wall_white'
  | 'purifier_ro_black_copper'
  | 'purifier_undersink_tankless'
  | 'purifier_commercial_ss'
  | 'purifier_gravity_uv'
  | 'dispenser_floor_hot_cold'
  | 'dispenser_bottom_load'
  | 'dispenser_tabletop_mini'
  | 'pump_booster_diaphragm'
  | 'pump_centrifugal_pressure'
  | 'filter_sediment_carbon_set'
  | 'filter_ro_membrane_alkaline'
  | 'spare_faucet_housing_tank'
  | 'spare_valves_smps_tds'
  | 'spare_tubing_fittings_uv';

export interface Address {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  formattedAddress: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  dealerStatus: DealerApprovalStatus;
  savedAddresses: Address[];
  defaultAddressId?: string;
  pushTokens?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: CategoryName;
  slug: string;
  description: string;
  icon: string;
  displayOrder: number;
  productCount: number;
  imageKey: ProductImageKey;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: CategoryName;
  categorySlug: string;
  retailPrice: number;
  wholesalePrice: number;
  minBulkQty: number;
  imageUrl: string;
  imageKey: ProductImageKey;
  stockQuantity: number;
  status: ProductStatus;
  warrantyMonths: number;
  rating: number;
  featured?: boolean;
  specs: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  category: CategoryName;
  imageKey: ProductImageKey;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  isWholesale: boolean;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  note?: string;
  updatedBy?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  customerType: 'customer' | 'dealer';
  orderType: 'retail' | 'bulk';
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  totalAmount: number;
  currency: 'INR';
  deliveryAddress: Address;
  paymentMethod: 'razorpay' | 'cod' | 'demo_fallback';
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  razorpayVerified?: boolean;
  orderStatus: OrderStatus;
  statusHistory: StatusHistoryEntry[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DealerApplication {
  id: string;
  userId: string;
  businessName: string;
  ownerName: string;
  gstNumber: string;
  panNumber?: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  yearsInBusiness: number;
  expectedMonthlyVolume: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceRequest {
  id: string;
  ticketNumber: string;
  userId: string;
  userName: string;
  userPhone: string;
  userEmail: string;
  productId?: string;
  productName: string;
  serviceType: ServiceType;
  preferredDate: string;
  preferredSlot: string;
  issueDescription: string;
  address: Address;
  status: ServiceStatus;
  technicianName?: string;
  technicianPhone?: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  targetRole?: UserRole;
  title: string;
  body: string;
  type: 'order' | 'dealer' | 'service' | 'system';
  referenceId?: string;
  channelStatus: {
    push: string;
    email: string;
    sms: string;
  };
  read: boolean;
  createdAt: string;
}
