import { io, Socket } from 'socket.io-client';
import type { Order, OrderStatusUpdate, AvailableOrder, DriverLocationUpdate, MenuItemUpdate } from '@/types';

// Si VITE_SOCKET_URL est vide (Option B : proxy Nginx),
// Socket.IO se connecte automatiquement à la même origine (window.location.origin)
// → le navigateur est sur http://localhost → il se connecte à http://localhost
// → Nginx reçoit /socket.io et proxy vers le backend en interne
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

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
 * Récupérer l'ID du restaurant depuis le backend
 */
export const getRestaurantId = async (): Promise<string | null> => {
  try {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    console.log('🔄 Appel fetch vers:', `${API_URL}/restaurant`);
    const response = await fetch(`${API_URL}/restaurant`);
    const data = await response.json();
    console.log('📦 Réponse getRestaurantId:', data);
    
    if (data.success && data.data?.restaurant?.id) {
      console.log('🏪 Restaurant ID récupéré:', data.data.restaurant.id);
      return data.data.restaurant.id;
    }
    
    console.warn('⚠️ Impossible de récupérer l\'ID du restaurant');
    console.warn('   Réponse:', data);
    return null;
  } catch (error) {
    console.error('❌ Erreur lors de la récupération de l\'ID du restaurant:', error);
    return null;
  }
};

/**
 * Join restaurant room to receive new orders
 * Récupère automatiquement l'ID du restaurant depuis le backend
 */
export const joinRestaurantRoom = async (): Promise<void> => {
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }
  
  // Récupérer l'ID du restaurant depuis le backend
  const restaurantId = await getRestaurantId();
  
  if (!restaurantId) {
    console.error('❌ Impossible de rejoindre la salle restaurant: ID manquant');
    return;
  }
  
  socket.emit('joinRestaurant', restaurantId);
  console.log(`🏪 Joined restaurant room: restaurant-owner-${restaurantId}`);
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

/**
 * Join delivery driver room to receive new orders
 */
export const joinDeliveryDriverRoom = (driverId: string): void => {
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }
  
  socket.emit('joinDeliveryDriver', driverId);
  console.log(`🚚 Joined delivery driver room: driver-${driverId}`);
};

/**
 * Subscribe to new orders ready for delivery
 */
export const subscribeToNewOrdersReady = (callback: (order: AvailableOrder) => void): void => {
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }

  socket.on('newOrderReady', callback);
  console.log('📡 Listening to newOrderReady events');
};

/**
 * Subscribe to order taken by another driver
 */
export const subscribeToOrderTaken = (callback: (data: { orderId: string }) => void): void => {
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }

  socket.on('OrderTaken', callback);
  console.log('📡 Listening to OrderTaken events');
};

/**
 * Subscribe to driver location updates (for client tracking)
 */
export const subscribeToDriverLocation = (callback: (data: DriverLocationUpdate) => void): void => {
  if (!socket) {
    console.error('Socket not initialized');
    return;
  }

  socket.on('driver-location-update', callback);
  console.log('📡 Listening to driver-location-update events');
};

/**
 * Unsubscribe from new orders ready
 */
export const unsubscribeFromNewOrdersReady = (callback: (order: AvailableOrder) => void): void => {
  if (!socket) return;

  socket.off('newOrderReady', callback);
};

/**
 * Unsubscribe from order taken
 */
export const unsubscribeFromOrderTaken = (callback: (data: { orderId: string }) => void): void => {
  if (!socket) return;

  socket.off('OrderTaken', callback);
};

/**
 * Unsubscribe from driver location updates
 */
export const unsubscribeFromDriverLocation = (callback: (data: DriverLocationUpdate) => void): void => {
  if (!socket) return;

  socket.off('driver-location-update', callback);
};

//
// ========== Menu real-time updates ==========
//

/**
 * Join menu updates room for real-time menu item availability changes
 * Call this when user visits the menu page
 */
export const joinMenuUpdates = (): void => {
  if (!socket) {
    console.warn('⚠️ Socket not initialized. Cannot join menu updates.');
    return;
  }

  socket.emit('joinMenuUpdates');
  console.log('📋 Joined menu updates room');
};

/**
 * Leave menu updates room
 * Call this when user leaves the menu page
 */
export const leaveMenuUpdates = (): void => {
  if (!socket) return;

  socket.emit('leaveMenuUpdates');
  console.log('📋 Left menu updates room');
};

/**
 * Subscribe to menu item updates
 * Listen for real-time changes in menu item availability
 * @param callback - Function to call when a menu item is updated
 */
export const subscribeToMenuUpdates = (callback: (data: MenuItemUpdate) => void): void => {
  if (!socket) {
    console.warn('⚠️ Socket not initialized. Cannot subscribe to menu updates.');
    return;
  }

  socket.on('menuItemUpdate', (data: MenuItemUpdate) => {
    console.log('🔄 Plat mis à jour:', data);
    callback(data);
  });
};

/**
 * Unsubscribe from menu item updates
 */
export const unsubscribeFromMenuUpdates = (callback: (data: MenuItemUpdate) => void): void => {
  if (!socket) return;

  socket.off('menuItemUpdate', callback);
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
  joinCustomerRoom,
  joinDeliveryDriverRoom,
  subscribeToNewOrdersReady,
  subscribeToOrderTaken,
  subscribeToDriverLocation,
  unsubscribeFromNewOrdersReady,
  unsubscribeFromOrderTaken,
  unsubscribeFromDriverLocation,
  joinMenuUpdates,
  leaveMenuUpdates,
  subscribeToMenuUpdates,
  unsubscribeFromMenuUpdates
};
