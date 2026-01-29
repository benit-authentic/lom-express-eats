import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CartItem, MenuItem } from '@/types';

interface CartState {
  items: CartItem[];
  addItem: (menuItem: MenuItem) => void;
  removeItem: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getSubtotal: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      
      addItem: (menuItem) =>
        set((state) => {
          const existingItem = state.items.find(
            (item) => item.menuItem._id === menuItem._id
          );
          
          if (existingItem) {
            return {
              items: state.items.map((item) =>
                item.menuItem._id === menuItem._id
                  ? { ...item, quantity: item.quantity + 1 }
                  : item
              ),
            };
          }
          
          return {
            items: [...state.items, { menuItem, quantity: 1 }],
          };
        }),
      
      removeItem: (menuItemId) =>
        set((state) => ({
          items: state.items.filter((item) => item.menuItem._id !== menuItemId),
        })),
      
      updateQuantity: (menuItemId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter((item) => item.menuItem._id !== menuItemId),
            };
          }
          
          return {
            items: state.items.map((item) =>
              item.menuItem._id === menuItemId
                ? { ...item, quantity }
                : item
            ),
          };
        }),
      
      clearCart: () => set({ items: [] }),
      
      getTotalItems: () => {
        const state = get();
        return state.items.reduce((total, item) => total + item.quantity, 0);
      },
      
      getSubtotal: () => {
        const state = get();
        return state.items.reduce(
          (total, item) => total + item.menuItem.price * item.quantity,
          0
        );
      },
    }),
    {
      name: 'lome-food-cart',
    }
  )
);
