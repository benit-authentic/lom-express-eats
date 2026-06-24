import api from './axios';

// Types
export interface CreateOrderData {
  items: Array<{
    menuItem: string;
    quantity: number;
  }>;
  deliveryAddress: {
    gpsCoordinates?: {
      latitude: number;
      longitude: number;
    };
    landmark: string;
    zone?: string;
  };
  paymentMethod: 'cash';
  notes?: string;
}

export interface UpdateOrderStatusData {
  status: 'pending' | 'ready' | 'delivering' | 'delivered' | 'cancelled';
}

// Orders Service
export const ordersService = {
  /**
   * Create a new order
   */
  createOrder: async (data: CreateOrderData) => {
    const response = await api.post('/orders', data);
    return response.data;
  },

  /**
   * Get all orders (with optional filters)
   */
  getOrders: async (params?: { status?: string; customer?: string; limit?: number }) => {
    const response = await api.get('/orders', { params });
    return response.data;
  },

  /**
   * Get my orders (for authenticated client)
   */
  getMyOrders: async () => {
    const response = await api.get('/orders/my-orders');
    return response.data;
  },

  /**
   * Get a single order
   */
  getOrder: async (id: string) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  /**
   * Update order status (Restaurant/Admin)
   */
  updateOrderStatus: async (id: string, data: UpdateOrderStatusData) => {
    const response = await api.patch(`/orders/${id}/status`, data);
    return response.data;
  },

  /**
   * Mark order as ready (Restaurant/Admin)
   */
  markAsReady: async (id: string) => {
    const response = await api.patch(`/orders/${id}/ready`);
    return response.data;
  },

  /**
   * Cancel an order
   */
  cancelOrder: async (id: string) => {
    const response = await api.patch(`/orders/${id}/cancel`);
    return response.data;
  },

  /**
   * Reorder (create new order with same items)
   */
  reorder: async (id: string) => {
    const response = await api.post(`/orders/${id}/reorder`);
    return response.data;
  },

  /**
   * Get today's statistics (Restaurant/Admin)
   */
  getTodayStats: async () => {
    const response = await api.get('/orders/stats/today');
    return response.data;
  },

  /**
   * Assign driver to order (Restaurant/Admin)
   */
  assignDriver: async (orderId: string, driverId: string) => {
    const response = await api.patch(`/orders/${orderId}/assign-driver`, { driverId });
    return response.data;
  },

  /**
   * Assign driver and start delivery (Restaurant/Admin)
   */
  assignDriverAndStartDelivery: async (orderId: string, driverId: string) => {
    const response = await api.patch(`/orders/${orderId}/assign-driver-and-start`, { driverId });
    return response.data;
  },
};
