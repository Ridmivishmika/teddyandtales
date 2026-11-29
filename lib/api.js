/**
 * TeddyandTales - Unified Fullstack Next.js API Client
 * Seamlessly connects directly to internal Next.js API Routes (/api/...)
 */

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type');
  let data;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorMsg = (typeof data === 'object' && data?.message) || data || `Request failed (${response.status})`;
    throw new Error(errorMsg);
  }

  return data;
}

// ======================== AUTH ========================
export const api = {
  login: async (email, password) => {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  register: async (userData) => {
    return request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  getCurrentUser: async (token) => {
    return request('/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  updateProfile: async (profileData, token) => {
    return request('/auth/me', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(profileData),
    });
  },

  // ======================== PRODUCTS ========================
  getProducts: async (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.append('search', params.search);
    if (params.categoryId) query.append('categoryId', params.categoryId);
    if (params.minPrice) query.append('minPrice', params.minPrice);
    if (params.maxPrice) query.append('maxPrice', params.maxPrice);
    if (params.sortBy) query.append('sortBy', params.sortBy);
    query.append('page', params.page || 1);
    query.append('pageSize', params.pageSize || 50);

    const qs = query.toString();
    return request(`/products${qs ? `?${qs}` : ''}`);
  },

  getProductById: async (id) => {
    return request(`/products/${id}`);
  },

  createProduct: async (productData, token) => {
    return request('/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(productData),
    });
  },

  updateProduct: async (id, productData, token) => {
    return request(`/products/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(productData),
    });
  },

  deleteProduct: async (id, token) => {
    return request(`/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  // ======================== CATEGORIES ========================
  getCategories: async () => {
    return request('/categories');
  },

  createCategory: async (categoryData, token) => {
    return request('/categories', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(categoryData),
    });
  },

  updateCategory: async (id, categoryData, token) => {
    return request(`/categories/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(categoryData),
    });
  },

  deleteCategory: async (id, token) => {
    return request(`/categories/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  // ======================== ORDERS ========================
  createOrder: async (orderData, token = null) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return request('/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify(orderData),
    });
  },

  getOrders: async (token) => {
    return request('/orders', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  getMyOrders: async (token) => {
    return request('/orders/my-orders', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  updateOrderStatus: async (id, orderStatus, paymentStatus, token, trackingData = null) => {
    const payload = { orderStatus, paymentStatus };
    if (trackingData) {
      if (trackingData.trackingNumber) payload.trackingNumber = trackingData.trackingNumber;
      if (trackingData.shippingCarrier) payload.shippingCarrier = trackingData.shippingCarrier;
      if (trackingData.trackingUrl) payload.trackingUrl = trackingData.trackingUrl;
    }
    return request(`/orders/${id}/status`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  },

  updateOrderTracking: async (id, trackingData, token) => {
    return request(`/orders/${id}/tracking`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(trackingData),
    });
  },

  trackOrder: async (code) => {
    return request(`/orders/track/${encodeURIComponent(code)}`);
  },

  // ======================== ADMIN DASHBOARD ========================
  getAdminDashboard: async (token) => {
    return request('/admin/dashboard', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  // ======================== PRODUCT REVIEWS ========================
  getProductReviews: async (productId) => {
    return request(`/products/${productId}/reviews`);
  },

  submitProductReview: async (productId, reviewData, token = null) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return request(`/products/${productId}/public-reviews`, {
      method: 'POST',
      headers,
      body: JSON.stringify(reviewData),
    });
  },

  // ======================== STRIPE PAYMENTS ========================
  getStripeConfig: async () => {
    return request('/payments/stripe/config');
  },

  createStripeCheckoutSession: async (orderId, successUrl = null, cancelUrl = null) => {
    return request('/payments/stripe/create-checkout-session', {
      method: 'POST',
      body: JSON.stringify({ orderId, successUrl, cancelUrl }),
    });
  },

  verifyStripeSession: async (sessionId, orderId = '') => {
    return request(`/payments/stripe/verify-session?sessionId=${encodeURIComponent(sessionId)}&orderId=${encodeURIComponent(orderId || '')}`);
  },
};
