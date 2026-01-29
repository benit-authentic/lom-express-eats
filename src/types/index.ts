// User types
export interface User {
  id: string;
  name: string;
  email?: string;
  phone: string;
  role: 'client' | 'restaurant' | 'admin';
  loyaltyPoints: number;
  addresses?: Address[];
}

export interface Address {
  _id: string;
  label?: string;
  gpsCoordinates: {
    latitude: number;
    longitude: number;
  };
  landmark: string;
  zone: string;
}

// Menu types
export interface MenuItem {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image?: string;
  isAvailable: boolean;
  isFeatured?: boolean;
  preparationTime?: number;
  restaurant?: {
    _id: string;
    name: string;
  };
}

// Cart types
export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

// Order types
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'delivering' | 'delivered' | 'cancelled';

export interface Order {
  _id: string;
  orderNumber: string;
  status: OrderStatus;
  items: {
    menuItem: MenuItem;
    quantity: number;
    price: number;
  }[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  customer: User;
  deliveryAddress: Address;
  paymentMethod: 'cash' | 'mobile_money';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  results?: number;
}

// Auth types
export interface AuthResponse {
  user: User;
  token: string;
}

// Dashboard stats
export interface DashboardStats {
  totalUsers: number;
  totalOrders: number;
  totalMenuItems: number;
  pendingOrders: number;
  todayRevenue: number;
  todayOrdersCount: number;
  monthRevenue: number;
  monthOrdersCount: number;
  topItems: MenuItem[];
}
