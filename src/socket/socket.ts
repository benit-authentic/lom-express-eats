import { io, Socket } from 'socket.io-client';
import type { Order, OrderStatusUpdate } from '@/types';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket: Socket | null = null;

/**
 * Initialize Socket.io connection with authentication
 * @param token - JWT token for authentication
 * @returns Socket instance
 */
export const initSocket = (token: string): Socket => {
  if (socket?.connected) {
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
  });

  // Connection event handlers
  socket.on('connect', () => {
    console.log('✅ Socket connected:', socket?.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('🔌 Socket disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('❌ Socket connection error:', error.message);
  });

  return socket;
};

/**
 * Get current socket instance
 */
export const getSocket = (): Socket | null => {
  return socket;
};

/**
 * Disconnect socket
 */
export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

/**
 * Subscribe to new orders (for restaurant/admin)
 */
export const subscribeToNewOrders = (callback: (order: Order) => void): void => {
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }

  socket.on('newOrder', callback);
  console.log('📡 Listening to newOrder events');
};

/**
 * Subscribe to order updates (for clients and restaurant/admin)
 */
export const subscribeToOrderUpdates = (callback: (data: OrderStatusUpdate) => void): void => {
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }

  socket.on('orderStatusUpdate', callback);
  console.log('📡 Listening to orderStatusUpdate events');
};

/**
 * Unsubscribe from new orders
 */
export const unsubscribeFromNewOrders = (callback: (order: Order) => void): void => {
  if (!socket) return;

  socket.off('newOrder', callback);
};

/**
 * Unsubscribe from order updates
 */
export const unsubscribeFromOrderUpdates = (callback: (data: OrderStatusUpdate) => void): void => {
  if (!socket) return;

  socket.off('orderStatusUpdate', callback);
};

/**
 * Join restaurant room to receive new orders
 */
export const joinRestaurantRoom = (restaurantId: string): void => {
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }
  
  socket.emit('joinRestaurant', restaurantId);
  console.log(`🏪 Joined restaurant room: restaurant-${restaurantId}`);
};

/**
 * Join customer room to receive order updates
 */
export const joinCustomerRoom = (userId: string): void => {
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }
  
  socket.emit('joinCustomer', userId);
  console.log(`👤 Joined customer room: customer-${userId}`);
};

/**
 * Subscribe to order status updates (for clients)
 */
export const subscribeToOrderStatus = (orderId: string, callback: (data: Order) => void): void => {
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }

  socket.on(`order-status-${orderId}`, callback);
};

/**
 * Unsubscribe from order status updates
 */
export const unsubscribeFromOrderStatus = (orderId: string, callback: (data: Order) => void): void => {
  if (!socket) return;

  socket.off(`order-status-${orderId}`, callback);
};

export default { 
  initSocket, 
  getSocket, 
  disconnectSocket, 
  subscribeToNewOrders, 
  subscribeToOrderUpdates,
  unsubscribeFromNewOrders, 
  unsubscribeFromOrderUpdates,
  joinRestaurantRoom,
  joinCustomerRoom
};
