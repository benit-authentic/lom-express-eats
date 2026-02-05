import api from './axios';
import type { AvailableOrder, DeliveryDriver, DriverLocationUpdate } from '@/types';

// Créer un compte livreur (admin/restaurant)
export const createDeliveryDriver = async (data: {
  name: string;
  phone: string;
  password: string;
}) => {
  return api.post('/admin/delivery-drivers', data);
};

// Liste des livreurs (admin/restaurant)
export const getDeliveryDrivers = async () => {
  return api.get<{ success: boolean; count: number; data: { deliveryDrivers: DeliveryDriver[] } }>(
    '/admin/delivery-drivers'
  );
};

// Modifier un livreur (admin/restaurant)
export const updateDeliveryDriver = async (id: string, data: {
  name?: string;
  phone?: string;
  password?: string;
}) => {
  return api.patch(`/admin/delivery-drivers/${id}`, data);
};

// Supprimer un livreur (admin/restaurant)
export const deleteDeliveryDriver = async (id: string) => {
  return api.delete(`/admin/delivery-drivers/${id}`);
};

// Liste des commandes disponibles (livreur)
export const getAvailableOrders = async () => {
  return api.get<{ success: boolean; count: number; data: { orders: AvailableOrder[] } }>(
    '/delivery/available-orders'
  );
};

// Prendre une commande (livreur)
export const takeOrder = async (orderId: string) => {
  return api.post(`/delivery/take-order/${orderId}`);
};

// Mes livraisons (livreur)
export const getMyDeliveries = async (status?: string) => {
  const params = status ? { status } : {};
  return api.get<{ success: boolean; count: number; data: { orders: AvailableOrder[] } }>(
    '/delivery/my-deliveries',
    { params }
  );
};

// Démarrer la livraison (preparing → delivering)
export const startDelivery = async (orderId: string) => {
  return api.patch(`/delivery/start/${orderId}`);
};

// Mettre à jour la position GPS
export const updateDriverLocation = async (data: DriverLocationUpdate) => {
  return api.patch('/delivery/update-location', data);
};

// Terminer la livraison (delivering → delivered)
export const completeDelivery = async (orderId: string) => {
  return api.patch(`/delivery/complete/${orderId}`);
};

export const deliveryService = {
  createDeliveryDriver,
  getDeliveryDrivers,
  updateDeliveryDriver,
  deleteDeliveryDriver,
  getAvailableOrders,
  takeOrder,
  getMyDeliveries,
  startDelivery,
  updateDriverLocation,
  completeDelivery,
};
