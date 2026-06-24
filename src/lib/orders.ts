import type { Order } from '@/types';

type RawDriver = {
  _id?: string;
  name: string;
  phone: string;
};

export type RawOrder = Order & {
  assignedDriver?: RawDriver | string;
};

/** Aligne assignedDriver (API) vers deliveryDriver (UI). */
export function normalizeOrder(order: RawOrder): Order {
  let deliveryDriver = order.deliveryDriver;

  if (!deliveryDriver && order.assignedDriver && typeof order.assignedDriver === 'object') {
    deliveryDriver = {
      _id: order.assignedDriver._id,
      name: order.assignedDriver.name,
      phone: order.assignedDriver.phone,
    };
  }

  return { ...order, deliveryDriver };
}

export function normalizeOrders(orders: RawOrder[]): Order[] {
  return orders.map(normalizeOrder);
}
