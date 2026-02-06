import api from './axios';

// Zones Service
export const zonesService = {
  /**
   * Get all delivery zones
   */
  getZones: async () => {
    const response = await api.get('/zones');
    return response.data;
  },

  /**
   * Calculate delivery fee for a zone
   */
  calculateDeliveryFee: async (zoneName: string) => {
    const response = await api.post('/zones/calculate-fee', { zone: zoneName });
    return response.data;
  },

  /**
   * Calculate delivery fee by GPS distance
   */
  calculateFeeByDistance: async (data: {
    latitude: number;
    longitude: number;
    restaurantId?: string;
  }) => {
    const response = await api.post('/zones/calculate-fee-by-distance', data);
    return response.data;
  },

  /**
   * Create a zone (Admin/Restaurant)
   */
  createZone: async (data: { name: string; deliveryFee: number; isActive?: boolean }) => {
    const response = await api.post('/zones', data);
    return response.data;
  },

  /**
   * Update a zone (Admin/Restaurant)
   */
  updateZone: async (id: string, data: Partial<{ name: string; deliveryFee: number; isActive: boolean }>) => {
    const response = await api.put(`/zones/${id}`, data);
    return response.data;
  },

  /**
   * Delete a zone (Admin/Restaurant)
   */
  deleteZone: async (id: string) => {
    const response = await api.delete(`/zones/${id}`);
    return response.data;
  },
};

// Users Service
export const usersService = {
  /**
   * Get user profile
   */
  getProfile: async () => {
    const response = await api.get('/users/profile');
    return response.data;
  },

  /**
   * Get loyalty points
   */
  getLoyaltyPoints: async () => {
    const response = await api.get('/users/loyalty-points');
    return response.data;
  },

  /**
   * Add a new address
   */
  addAddress: async (data: {
    label?: string;
    gpsCoordinates: { latitude: number; longitude: number };
    landmark: string;
    zone: string;
  }) => {
    const response = await api.post('/users/addresses', data);
    return response.data;
  },

  /**
   * Update an address
   */
  updateAddress: async (addressId: string, data: Partial<{
    label?: string;
    gpsCoordinates: { latitude: number; longitude: number };
    landmark: string;
    zone: string;
  }>) => {
    const response = await api.put(`/users/addresses/${addressId}`, data);
    return response.data;
  },

  /**
   * Delete an address
   */
  deleteAddress: async (addressId: string) => {
    const response = await api.delete(`/users/addresses/${addressId}`);
    return response.data;
  },
};

// Admin Service
export const adminService = {
  /**
   * Get dashboard statistics
   */
  getDashboardStats: async () => {
    const response = await api.get('/admin/dashboard/stats');
    return response.data;
  },

  /**
   * Get all clients only (not drivers, admins, or restaurants)
   */
  getAllUsers: async () => {
    const response = await api.get('/admin/clients');
    return response.data;
  },

  /**
   * Ban a user
   */
  banUser: async (userId: string) => {
    const response = await api.patch(`/admin/users/${userId}/ban`);
    return response.data;
  },

  /**
   * Unban a user
   */
  unbanUser: async (userId: string) => {
    const response = await api.patch(`/admin/users/${userId}/unban`);
    return response.data;
  },

  /**
   * Get top clients of the season
   */
  getTopClients: async (limit: number = 5) => {
    const response = await api.get(`/admin/top-clients?limit=${limit}`);
    return response.data;
  },

  /**
   * Get full leaderboard
   */
  getLeaderboard: async () => {
    const response = await api.get('/admin/leaderboard');
    return response.data;
  },

  /**
   * Reset season points
   */
  resetSeason: async () => {
    const response = await api.post('/admin/reset-season');
    return response.data;
  },

  /**
   * Generate PDF for an order
   * Note: If IDM is active, it will intercept and download automatically
   */
  generateOrderPDF: async (orderId: string) => {
    try {
      const response = await api.get(`/admin/orders/${orderId}/pdf`, {
        responseType: 'blob',
      });

      // Download the PDF
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `commande-${orderId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true };
    } catch (error: unknown) {
      // IDM intercepts with 204 or network error - this is actually a success
      const axiosError = error as { message?: string; response?: { status?: number } };
      if (axiosError?.message?.includes('Network Error') || axiosError?.response?.status === 204) {
        console.log('Download intercepted by download manager (IDM) - file is being downloaded');
        return { success: true, intercepted: true };
      }
      throw error;
    }
  },
};
