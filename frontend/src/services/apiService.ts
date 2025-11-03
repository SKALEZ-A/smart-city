import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
  timestamp: string;
}

interface RequestConfig extends AxiosRequestConfig {
  skipAuth?: boolean;
  retries?: number;
}

class ApiService {
  private api: AxiosInstance;
  private baseURL: string;
  private token: string | null = null;
  private refreshPromise: Promise<string> | null = null;

  constructor() {
    this.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.api.interceptors.request.use(
      (config) => {
        // Add auth token if available
        if (this.token && !config.skipAuth) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }

        // Add request ID for tracking
        config.headers['X-Request-ID'] = this.generateRequestId();

        // Add timestamp
        config.headers['X-Timestamp'] = new Date().toISOString();

        return config;
      },
      (error) => {
        console.error('Request interceptor error:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.api.interceptors.response.use(
      (response) => {
        // Log successful requests in development
        if (process.env.NODE_ENV === 'development') {
          console.log(`API ${response.config.method?.toUpperCase()} ${response.config.url}`, {
            status: response.status,
            data: response.data,
          });
        }

        return response;
      },
      async (error) => {
        const originalRequest = error.config;

        // Handle 401 Unauthorized - try to refresh token
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const newToken = await this.refreshToken();
            if (newToken) {
              this.token = newToken;
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              return this.api(originalRequest);
            }
          } catch (refreshError) {
            // Refresh failed, redirect to login
            this.handleAuthError();
            return Promise.reject(refreshError);
          }
        }

        // Handle network errors
        if (!error.response) {
          console.error('Network error:', error);
          throw new Error('Network connection failed. Please check your internet connection.');
        }

        // Handle other HTTP errors
        const errorMessage = this.getErrorMessage(error.response);
        console.error('API Error:', errorMessage);

        throw new Error(errorMessage);
      }
    );
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getErrorMessage(response: AxiosResponse): string {
    const { status, data } = response;

    if (data?.message) {
      return data.message;
    }

    switch (status) {
      case 400:
        return 'Bad request. Please check your input.';
      case 401:
        return 'Authentication required. Please log in.';
      case 403:
        return 'Access denied. You do not have permission for this action.';
      case 404:
        return 'Resource not found.';
      case 422:
        return 'Validation failed. Please check your input.';
      case 429:
        return 'Too many requests. Please try again later.';
      case 500:
        return 'Server error. Please try again later.';
      case 503:
        return 'Service temporarily unavailable. Please try again later.';
      default:
        return `Request failed with status ${status}.`;
    }
  }

  private async refreshToken(): Promise<string | null> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.api.post('/auth/refresh')
      .then(response => {
        const { token } = response.data.data;
        this.setToken(token);
        return token;
      })
      .catch(error => {
        console.error('Token refresh failed:', error);
        return null;
      })
      .finally(() => {
        this.refreshPromise = null;
      });

    return this.refreshPromise;
  }

  private handleAuthError() {
    this.token = null;
    localStorage.removeItem('auth_token');

    // Redirect to login page
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }

  // Public methods
  setToken(token: string) {
    this.token = token;
    localStorage.setItem('auth_token', token);
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('auth_token');
    }
    return this.token;
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  // Generic request methods
  async get<T>(url: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    const response = await this.api.get(url, config);
    return response.data;
  }

  async post<T>(url: string, data?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    const response = await this.api.post(url, data, config);
    return response.data;
  }

  async put<T>(url: string, data?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    const response = await this.api.put(url, data, config);
    return response.data;
  }

  async patch<T>(url: string, data?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    const response = await this.api.patch(url, data, config);
    return response.data;
  }

  async delete<T>(url: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    const response = await this.api.delete(url, config);
    return response.data;
  }

  // Specialized methods for common endpoints
  async login(credentials: { email: string; password: string }) {
    const response = await this.post('/auth/login', credentials, { skipAuth: true });
    if (response.success && response.data.token) {
      this.setToken(response.data.token);
    }
    return response;
  }

  async logout() {
    try {
      await this.post('/auth/logout');
    } finally {
      this.clearToken();
    }
  }

  async getCurrentUser() {
    return this.get('/auth/me');
  }

  // Traffic data methods
  async getTrafficData(params?: { zone?: string; startDate?: string; endDate?: string }) {
    return this.get('/traffic/data', { params });
  }

  async getTrafficPredictions(params?: { zone?: string; hours?: number }) {
    return this.get('/predictions/traffic', { params });
  }

  async getIncidents(params?: { status?: string; limit?: number }) {
    return this.get('/incidents', { params });
  }

  async getAnalytics(params?: { metric?: string; period?: string }) {
    return this.get('/analytics/data', { params });
  }

  // WebSocket connection for real-time updates
  connectWebSocket(onMessage: (data: any) => void, onError?: (error: any) => void) {
    const wsUrl = this.baseURL.replace(/^http/, 'ws') + '/realtime';

    try {
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('WebSocket connected');
        // Send authentication if token exists
        if (this.token) {
          ws.send(JSON.stringify({ type: 'auth', token: this.token }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          onMessage(data);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        if (onError) onError(error);
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        // Auto-reconnect after 5 seconds
        setTimeout(() => this.connectWebSocket(onMessage, onError), 5000);
      };

      return ws;
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
      if (onError) onError(error);
      return null;
    }
  }

  // File upload method
  async uploadFile(file: File, endpoint: string, onProgress?: (progress: number) => void) {
    const formData = new FormData();
    formData.append('file', file);

    const config: RequestConfig = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(progress);
        }
      },
    };

    return this.post(endpoint, formData, config);
  }

  // Bulk operations
  async bulkCreate<T>(endpoint: string, items: T[]) {
    return this.post(`${endpoint}/bulk`, { items });
  }

  async bulkUpdate<T>(endpoint: string, updates: { id: string; data: Partial<T> }[]) {
    return this.put(`${endpoint}/bulk`, { updates });
  }

  async bulkDelete(endpoint: string, ids: string[]) {
    return this.delete(`${endpoint}/bulk`, { data: { ids } });
  }
}

// Create singleton instance
export const apiService = new ApiService();
export default apiService;
