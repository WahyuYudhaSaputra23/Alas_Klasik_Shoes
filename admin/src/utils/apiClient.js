// API Client for Alas Klasik Shoes Cleaning Service Management System
class ApiClient {
  constructor() {
    this.baseURL = import.meta.env.VITE_API_BASE_URL;
    // Initialize token from localStorage
    this.token = localStorage.getItem("token");
  }

  // Set authentication token
  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
  }

  // Get authentication token
  getToken() {
    return this.token || localStorage.getItem("token");
  }

  // Remove authentication token
  removeToken() {
    this.token = null;
    localStorage.removeItem("token");
  } // Make HTTP request with authentication
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const token = this.getToken();

    const config = {
      mode: "cors", // Explicitly set CORS mode
      credentials: "include", // Include credentials for CORS
      ...options,
    };

    // Set default headers for JSON requests
    if (!(options.body instanceof FormData)) {
      config.headers = {
        "Content-Type": "application/json",
        ...options.headers,
      };
    } else {
      // For FormData, don't set Content-Type, let browser handle it
      config.headers = {
        ...options.headers,
      };
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, config);

      // ---- Khusus /auth/change-password: 401 tidak otomatis logout jika bukan expired ----
      if (
        response.status === 401 &&
        endpoint.includes("/auth/change-password")
      ) {
        // Cek header dahulu
        const authHeader = response.headers.get("www-authenticate") || "";
        let isExpired = /expired|invalid[_-]?token|unauth/i.test(authHeader);
        // Jika header tidak jelas, intip body tanpa mengonsumsi response utama
        if (!isExpired) {
          try {
            const preview = await response.clone().json();
            const msg = (preview?.message || "").toLowerCase();
            const errs = JSON.stringify(preview?.errors || {}).toLowerCase();
            if (/expired|kedaluarsa|unauth|token/.test(msg + " " + errs)) {
              isExpired = true;
            }
          } catch (_) {
            // Abaikan jika body bukan JSON / kosong
          }
        }
        // Jika TIDAK expired => anggap "password saat ini salah" dan JANGAN hapus token
        if (!isExpired) {
          throw new Error("Kata sandi saat ini yang dimasukkan salah.");
        }
        // Jika expired, biarkan jatuh ke handler 401 umum di bawah (akan clear token)
      }

      // Handle 401 Unauthorized - but not for login endpoint
      if (response.status === 401 && !endpoint.includes("/auth/login")) {
        this.removeToken();
        localStorage.removeItem("user");
        throw new Error("Session expired. Please login again.");
      }

      // Handle 429 Too Many Requests
      if (response.status === 429) {
        throw new Error("Too Many Requests - Please wait before trying again.");
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || `HTTP error! status: ${response.status}`
        );
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  // Authentication methods
  async login(email, password) {
    return this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }

  async logout() {
    try {
      await this.request("/auth/logout", {
        method: "POST",
      });
    } catch (error) {
      // Logout request failed
    } finally {
      this.removeToken();
    }
  }

  async getCurrentUser() {
    return this.request("/auth/profile");
  }
  async updateProfile(data) {
    return this.request("/auth/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async changePassword(data) {
    return this.request("/auth/change-password", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  // Profile photo upload method
  async uploadProfilePhoto(file) {
    const formData = new FormData();
    formData.append("profile_photo", file);

    return this.request("/users/profile/photo", {
      method: "PUT",
      body: formData,
    });
  }

  // Order methods
  async getOrders(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString ? `/orders?${queryString}` : "/orders";
    return this.request(endpoint);
  }

  async getOrderById(orderId) {
    return this.request(`/orders/${orderId}`);
  }

  async getOrderByNumber(orderNumber) {
    return this.request(`/orders/by-number/${orderNumber}`);
  }
  async createOrder(orderData) {
    return this.request("/orders", {
      method: "POST",
      body: JSON.stringify(orderData),
    });
  }

  async createOrderWithFile(formData) {
    return this.request("/orders", {
      method: "POST",
      body: formData, // FormData will be handled by request method
    });
  }
  async updateOrder(orderId, orderData) {
    return this.request(`/orders/${orderId}`, {
      method: "PUT",
      body: JSON.stringify(orderData),
    });
  }

  async updateOrderWithFile(orderId, formData) {
    return this.request(`/orders/${orderId}`, {
      method: "PUT",
      body: formData, // FormData will be handled by request method
    });
  }

  async updateOrderStatus(orderId, status) {
    return this.request(`/orders/${orderId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
  }
  async updateOrderPaymentStatus(orderId, payment_status) {
    return this.request(`/orders/${orderId}/payment`, {
      method: "PUT",
      body: JSON.stringify({ payment_status }),
    });
  }

  async deleteOrder(orderId) {
    return this.request(`/orders/${orderId}`, {
      method: "DELETE",
    });
  }

  async getOrderStats() {
    return this.request("/orders/stats");
  }

  // Service methods
  async getServices(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString ? `/services?${queryString}` : "/services";
    return this.request(endpoint);
  }

  async getServiceById(serviceId) {
    return this.request(`/services/${serviceId}`);
  }
  async createService(serviceData, imageFile = null) {
    if (imageFile) {
      // Use FormData for file upload
      const formData = new FormData();
      Object.keys(serviceData).forEach((key) => {
        if (serviceData[key] !== null && serviceData[key] !== undefined) {
          formData.append(key, serviceData[key]);
        }
      });
      formData.append("image", imageFile);

      return this.request("/services", {
        method: "POST",
        body: formData,
        // Don't set Content-Type, let browser handle it for FormData
        headers: {},
      });
    } else {
      return this.request("/services", {
        method: "POST",
        body: JSON.stringify(serviceData),
      });
    }
  }

  async updateService(serviceId, serviceData, imageFile = null) {
    if (imageFile) {
      // Use FormData for file upload
      const formData = new FormData();
      Object.keys(serviceData).forEach((key) => {
        if (serviceData[key] !== null && serviceData[key] !== undefined) {
          formData.append(key, serviceData[key]);
        }
      });
      formData.append("image", imageFile);

      return this.request(`/services/${serviceId}`, {
        method: "PUT",
        body: formData,
        // Don't set Content-Type, let browser handle it for FormData
        headers: {},
      });
    } else {
      return this.request(`/services/${serviceId}`, {
        method: "PUT",
        body: JSON.stringify(serviceData),
      });
    }
  }

  async deleteService(serviceId) {
    return this.request(`/services/${serviceId}`, {
      method: "DELETE",
    });
  }

  async toggleServiceStatus(serviceId) {
    return this.request(`/services/${serviceId}/toggle-status`, {
      method: "PATCH",
    });
  }

  async getServiceCategories() {
    return this.request("/services/categories");
  }

  // User methods
  async getUsers(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString ? `/users?${queryString}` : "/users";
    return this.request(endpoint);
  }

  async getUserById(userId) {
    return this.request(`/users/${userId}`);
  }

  async createUser(userData) {
    return this.request("/users", {
      method: "POST",
      body: JSON.stringify(userData),
    });
  }

  async updateUser(userId, userData) {
    return this.request(`/users/${userId}`, {
      method: "PUT",
      body: JSON.stringify(userData),
    });
  }

  async deleteUser(userId) {
    return this.request(`/users/${userId}`, {
      method: "DELETE",
    });
  }
  // Report methods
  async getDashboardSummary() {
    return this.request("/reports/dashboard");
  }

  async getTrendData(days = 7) {
    return this.request(`/reports/trend?days=${days}`);
  }

  async getPopularServicesData(limit = 10) {
    return this.request(`/reports/popular-services?limit=${limit}`);
  }

  async getRecentTransactions(page = 1, limit = 10) {
    return this.request(`/reports/transactions?page=${page}&limit=${limit}`);
  }
  async getRevenueReport(period = "daily", startDate = null, endDate = null) {
    let url = `/reports/revenue?period=${period}`;
    if (startDate && endDate) {
      url += `&start_date=${startDate}&end_date=${endDate}`;
    }
    return this.request(url);
  }

  async getCustomerInsights() {
    return this.request("/reports/customers");
  }

  async getServicePopularity() {
    return this.request("/reports/services");
  }
}

// Create and export a singleton instance
const apiClient = new ApiClient();

export default apiClient;
