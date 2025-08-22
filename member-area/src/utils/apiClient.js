// API Client for Member Area
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

class ApiClient {
  constructor() {
    this.baseURL = API_BASE_URL;
  }// Get auth token from localStorage
  getAuthToken() {
    const token = localStorage.getItem('authToken');
    return token ? `Bearer ${token}` : null;
  }  // Helper method to make API requests with retry logic
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    // Get auth token
    const authToken = this.getAuthToken();
    
    // Don't set Content-Type for FormData - browser will set it automatically with boundary
    const defaultHeaders = {};
    if (!(options.body instanceof FormData)) {
      defaultHeaders['Content-Type'] = 'application/json';
    }
    
    const config = {
      mode: 'cors', // Explicitly set CORS mode
      credentials: 'include', // Include credentials for CORS
      headers: {
        ...defaultHeaders,
        ...(authToken && { 'Authorization': authToken }),
        ...options.headers,
      },
      ...options,
    };

    // Retry logic for rate limiting and CORS issues
    const maxRetries = 3;
    let retryCount = 0;

    while (retryCount <= maxRetries) {
      try {
        const response = await fetch(url, config);
        
        // Handle rate limiting with exponential backoff
        if (response.status === 429) {
          if (retryCount < maxRetries) {
            const waitTime = Math.pow(2, retryCount) * 1000; // Exponential backoff
            console.log(`Rate limited. Retrying in ${waitTime}ms...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
            retryCount++;
            continue;
          } else {
            throw new Error('Too many requests. Please try again later.');
          }        }
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('Server error response:', {
            status: response.status,
            statusText: response.statusText,
            body: errorText,
            url: url
          });
          
          let errorData = {};
          try {
            errorData = JSON.parse(errorText);          } catch {
            // If response is not JSON, use the text as message
            errorData = { message: errorText };
          }
          
          throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        
        return await response.json();
      } catch (error) {
        // Handle CORS errors specifically
        if (error.message.includes('CORS') || error.message.includes('Failed to fetch')) {
          if (retryCount < maxRetries) {
            const waitTime = Math.pow(2, retryCount) * 1000;
            console.log(`CORS/Network error, retrying in ${waitTime}ms...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
            retryCount++;
            continue;
          }
        }
        
        if (retryCount >= maxRetries || error.message.includes('HTTP error!')) {
          console.error('API Request failed:', error);
          throw error;
        }
        
        // For other network errors, retry with backoff
        const waitTime = Math.pow(2, retryCount) * 1000;
        console.log(`Request failed, retrying in ${waitTime}ms...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        retryCount++;
      }
    }
  }

  // Authentication methods
  async login(email, password) {
    try {
      const response = await this.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (response.status === 'success' && response.token) {
        // Store the JWT token and user data
        localStorage.setItem('authToken', response.token);
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userData', JSON.stringify(response.data.user));
        
        return {
          success: true,
          user: response.data.user,
          token: response.token
        };
      } else {
        throw new Error('Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        error: error.message || 'Login failed'
      };
    }
  }
  async register(userData) {
    try {
      const response = await this.request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: userData.name,
          email: userData.email,
          password: userData.password,
          phone: userData.phone,
          address: userData.address || null,
          role: 'customer'
        }),
      });

      if (response.status === 'success') {
        // Registration successful - DO NOT auto-login user
        // User needs to manually login after registration
        return {
          success: true,
          message: 'Registration successful'
        };
      } else {
        throw new Error('Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      return {
        success: false,
        error: error.message || 'Registration failed'
      };
    }
  }

  logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userData');
  }

  // Verify if current token is still valid
  async verifyToken() {
    try {
      const response = await this.request('/auth/verify');
      return response;
    } catch (error) {
      console.error('Token verification failed:', error);
      return { status: 'error', message: error.message };
    }
  }

  isAuthenticated() {
    return localStorage.getItem('authToken') && localStorage.getItem('isLoggedIn') === 'true';
  }
  // Service-related methods
  async getServices(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString ? `/services?${queryString}` : '/services';
    return this.request(endpoint);
  }

  async getService(id) {
    return this.request(`/services/${id}`);
  }

  // Order-related methods
  async createOrder(orderData) {
    return this.request('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    });
  }

  async createOrderWithFile(formData) {
    // Get auth token
    const authToken = this.getAuthToken();
    
    console.log('Creating order with file. FormData contents:');
    for (let [key, value] of formData.entries()) {
      if (value instanceof File) {
        console.log(`${key}: File - ${value.name} (${value.size} bytes, ${value.type})`);
      } else {
        console.log(`${key}: ${value}`);
      }
    }
    
    return this.request('/orders', {
      method: 'POST',
      headers: {
        ...(authToken && { 'Authorization': authToken }),
        // Don't set Content-Type, let browser set it for FormData
      },
      body: formData,
    });
  }

  async getOrderByNumber(orderNumber) {
    return this.request(`/orders/by-number/${orderNumber}`);
  }

  async getOrdersByCustomerEmail(email, options = {}) {
    const { page = 1, limit = 10, status = '' } = options;
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(status && { status })
    });
    
    return this.request(`/orders/customer/${encodeURIComponent(email)}?${params}`);
  }  async updateOrderWithFile(orderId, formData) {
    // Get auth token
    const authToken = this.getAuthToken();
    
    return this.request(`/orders/${orderId}`, {
      method: 'PUT',
      headers: {
        ...(authToken && { 'Authorization': authToken }),
        // Don't set Content-Type, let browser set it for FormData
      },
      body: formData,
    });
  }

  async uploadPaymentProof(orderId, formData) {
    const url = `${this.baseURL}/orders/${orderId}/payment-proof`;
    
    try {
      const response = await fetch(url, {
        method: 'PUT',
        // Don't set Content-Type, let browser set it for FormData
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Payment proof upload failed:', error);
      throw error;
    }  }
  // Cancel order (customer can cancel their own orders)
  async updateOrderStatus(orderId, status, customerEmail = null) {
    if (status === 'cancelled') {
      // Use the new cancel endpoint for cancellation
      return this.request(`/orders/${orderId}/cancel`, {
        method: 'PUT',
        body: JSON.stringify({ customer_email: customerEmail }),
      });
    } else {
      // For other status updates (admin only)
      return this.request(`/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
    }
  }  // Update order payment (for payment mode)
  async updateOrderPayment(orderId, formData) {
    // Use the existing payment proof upload endpoint which already works
    return this.uploadPaymentProof(orderId, formData);
  }

  // Profile Management methods
  async getMyProfile() {
    return this.request('/users/profile/me', {
      method: 'GET'
    });
  }

  async updateMyProfile(profileData) {
    return this.request('/users/profile/me', {
      method: 'PUT',
      body: JSON.stringify(profileData)
    });
  }

  async changeMyPassword(passwordData) {
    return this.request('/users/profile/password', {
      method: 'PUT',
      body: JSON.stringify(passwordData)
    });
  }

  // Format currency for Indonesian Rupiah
  formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  // Format service image URL
  getImageUrl(imagePath) {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    return `${this.baseURL.replace('/api', '')}/uploads/${imagePath}`;
  }
}

const apiClient = new ApiClient();
export default apiClient;
