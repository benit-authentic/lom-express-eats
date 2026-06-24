// User types
export interface User {
  _id: string;
  id?: string; // Alias pour _id (certaines réponses API utilisent id au lieu de _id)
  name: string;
  email?: string;
  phone: string;
  role: 'client' | 'restaurant' | 'admin' | 'delivery-driver';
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
  imageUrl?: string;
  imagePublicId?: string;
  isAvailable: boolean;
  isFeatured?: boolean;
  preparationTime?: number;
  isPack?: boolean;
  tags?: string[];
  packItems?: string[];
  restaurant?: {
    _id: string;
    name: string;
    logo?: string;
  };
}

// Cart types
export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

// Order types
export type OrderStatus = 'pending' | 'ready' | 'delivering' | 'delivered' | 'cancelled';

export interface OrderStatusUpdate {
  orderId: string;
  status: string;
}

// Menu update types
export interface MenuItemUpdate {
  menuItemId: string;
  name: string;
  isAvailable: boolean;
}

// Delivery Driver types
export interface DeliveryDriver {
  _id: string;
  name: string;
  phone: string;
  password?: string; // Mot de passe visible uniquement pour l'admin
  role: 'delivery-driver';
  createdAt: string;
}

export interface DriverLocation {
  latitude: number;
  longitude: number;
  lastUpdated: string;
}

export interface AvailableOrder extends Omit<Order, 'customer'> {
  customer: {
    name: string;
    phone: string;
  };
  distance?: number;
  estimatedDeliveryTime?: number;
}

export interface DriverLocationUpdate {
  orderId: string;
  latitude: number;
  longitude: number;
}

export interface Order {
  _id: string;
  orderNumber: string;
  status: OrderStatus;
  items: {
    menuItem: MenuItem;
    name?: string;  // API includes item name
    quantity: number;
    price: number;
  }[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;  // API uses totalAmount, not total
  distance?: number;
  estimatedDeliveryTime?: number;
  pointsEarned?: number;
  customer?: {
    _id?: string;
    name: string;
    phone: string;
    email?: string;
  };
  restaurant?: {
    _id?: string;
    name: string;
    phone?: string;
    logo?: string;
  };
  deliveryDriver?: {
    _id?: string;
    name: string;
    phone: string;
  };
  assignedDriver?: {
    _id?: string;
    name: string;
    phone: string;
  };
  deliveryAddress: {
    gpsCoordinates?: {
      latitude: number;
      longitude: number;
    };
    landmark: string;
    zone?: string;
    googleMapsUrl?: string;
  };
  paymentMethod: 'cash';
  paymentStatus?: 'pending' | 'paid' | 'failed';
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
