import api from './axios';
import { Address } from '@/types';

// Types
export interface RegisterData {
  name: string;
  phone: string;
  password: string;
  email?: string;
  role?: 'client' | 'restaurant';
}

export interface LoginData {
  phone?: string;
  email?: string;
  identifier?: string;
  password: string;
}

export interface AuthResponse {
  success?: boolean;
  status?: string;
  message?: string;
  token: string;
  data: {
    user: {
      _id: string;
      name: string;
      email?: string;
      phone: string;
      role: 'client' | 'restaurant' | 'admin' | 'delivery-driver';
      loyaltyPoints?: number;
      addresses?: Address[];
    };
  };
}

// Auth Service
export const authService = {
  /**
   * Register a new user
   */
  register: async (data: RegisterData): Promise<AuthResponse> => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  /**
   * Login user
   */
  login: async (data: LoginData): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', data);
    return response.data;
  },

  /**
   * Get current user profile
   */
  getProfile: async () => {
    const response = await api.get('/auth/profile');
    return response.data;
  },

  /**
   * Update user profile
   */
  updateProfile: async (data: Partial<RegisterData>) => {
    const response = await api.put('/auth/profile', data);
    return response.data;
  },

  /**
   * Logout (clear local storage)
   */
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('lome-food-auth');
  },
};
