import api from './axios';

// Types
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

export interface GetMenuParams {
  category?: string;
  search?: string;
  featured?: boolean;
  isAvailable?: boolean;
  restaurant?: string;
}

export interface CreateMenuItemData {
  name: string;
  description: string;
  price: number;
  category: string;
  preparationTime?: number;
  image?: File;
  isFeatured?: boolean;
  tags?: string[];
  isPack?: boolean;
  packItems?: string[];
}

// Menu Service
export const menuService = {
  /**
   * Get all menu items
   */
  getMenu: async (params?: GetMenuParams) => {
    const response = await api.get('/menu', { params });
    return response.data;
  },

  /**
   * Get a single menu item
   */
  getMenuItem: async (id: string) => {
    const response = await api.get(`/menu/${id}`);
    return response.data;
  },

  /**
   * Get featured menu items
   */
  getFeaturedItems: async () => {
    const response = await api.get('/menu/featured');
    return response.data;
  },

  /**
   * Create a new menu item (Restaurant/Admin)
   */
  createMenuItem: async (data: CreateMenuItemData) => {
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('description', data.description);
    formData.append('price', data.price.toString());
    formData.append('category', data.category);

    if (data.preparationTime) {
      formData.append('preparationTime', data.preparationTime.toString());
    }

    if (data.isFeatured !== undefined) {
      formData.append('isFeatured', data.isFeatured.toString());
    }

    if (data.image) {
      formData.append('image', data.image);
    }

    const response = await api.post('/menu', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Update a menu item (Restaurant/Admin)
   */
  updateMenuItem: async (id: string, data: Partial<CreateMenuItemData>) => {
    const formData = new FormData();

    Object.keys(data).forEach((key) => {
      const value = data[key as keyof CreateMenuItemData];
      if (value !== undefined) {
        if (key === 'image' && value instanceof File) {
          formData.append(key, value);
        } else {
          formData.append(key, value.toString());
        }
      }
    });

    const response = await api.put(`/menu/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Delete a menu item (Restaurant/Admin)
   */
  deleteMenuItem: async (id: string) => {
    const response = await api.delete(`/menu/${id}`);
    return response.data;
  },

  /**
   * Toggle menu item availability (Restaurant/Admin)
   */
  toggleAvailability: async (id: string) => {
    const response = await api.patch(`/menu/${id}/availability`);
    return response.data;
  },
};
