import axios, { AxiosInstance, AxiosResponse } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { Platform } from 'react-native';
import { Intersection, TrafficData, Incident, Route, Prediction } from '../types';

// API Configuration
const API_BASE_URL = __DEV__
  ? Platform.OS === 'android'
    ? 'http://10.0.2.2:3000/api'
    : 'http://localhost:3000/api'
  : 'https://api.smartcitytraffic.com/api';

const WEBSOCKET_URL = __DEV__
  ? Platform.OS === 'android'
    ? 'ws://10.0.2.2:3000'
    : 'ws://localhost:3000'
  : 'wss://api.smartcitytraffic.com';

class TrafficAPI {
  private axiosInstance: AxiosInstance;
  private websocket: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 1000; // Start with 1 second
  private messageHandlers: Map<string, (data: any) => void> = new Map();
  private isOnline = true;

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Platform': 'mobile',
        'X-App-Version': '1.0.0',
      },
    });

    // Request interceptor for authentication
    this.axiosInstance.interceptors.request.use(
      async (config) => {
        const token = await AsyncStorage.getItem('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        // Add device info
        config.headers['X-Device-ID'] = await this.getDeviceId();
        config.headers['X-Network-Type'] = await this.getNetworkType();

        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          // Token expired, try refresh
          const refreshToken = await AsyncStorage.getItem('refresh_token');
          if (refreshToken) {
            try {
              const refreshResponse = await this.refreshToken(refreshToken);
              if (refreshResponse.data?.token) {
                await AsyncStorage.setItem('auth_token', refreshResponse.data.token);
                // Retry original request
                error.config.headers.Authorization = `Bearer ${refreshResponse.data.token}`;
                return this.axiosInstance.request(error.config);
              }
            } catch (refreshError) {
              // Refresh failed, logout
              await this.logout();
              throw new Error('Session expired. Please login again.');
            }
          }
        }

        // Handle network errors
        if (!error.response) {
          throw new Error('Network error. Please check your connection.');
        }

        // Handle rate limiting
        if (error.response.status === 429) {
          const retryAfter = error.response.headers['retry-after'];
          throw new Error(`Rate limited. Try again in ${retryAfter} seconds.`);
        }

        return Promise.reject(error);
      }
    );

    // Monitor network connectivity
    NetInfo.addEventListener(state => {
      const wasOnline = this.isOnline;
      this.isOnline = state.isConnected ?? false;

      if (!wasOnline && this.isOnline) {
        // Reconnected, retry pending requests
        this.retryPendingRequests();
      } else if (wasOnline && !this.isOnline) {
        // Lost connection
        this.handleOffline();
      }
    });
  }

  // Authentication Methods
  async login(email: string, password: string): Promise<AxiosResponse> {
    try {
      const response = await this.axiosInstance.post('/auth/login', {
        email,
        password,
        deviceType: Platform.OS,
        appVersion: '1.0.0',
      });

      if (response.data?.data?.token) {
        await AsyncStorage.setItem('auth_token', response.data.data.token);
        await AsyncStorage.setItem('refresh_token', response.data.data.refreshToken);
        await AsyncStorage.setItem('user_data', JSON.stringify(response.data.data.user));
      }

      return response;
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  async refreshToken(refreshToken: string): Promise<AxiosResponse> {
    return this.axiosInstance.post('/auth/refresh', { refreshToken });
  }

  async logout(): Promise<void> {
    try {
      await this.axiosInstance.post('/auth/logout');
    } catch (error) {
      // Ignore logout errors
    } finally {
      await AsyncStorage.multiRemove(['auth_token', 'refresh_token', 'user_data']);
      this.disconnectWebSocket();
    }
  }

  async register(userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }): Promise<AxiosResponse> {
    try {
      const response = await this.axiosInstance.post('/auth/register', {
        ...userData,
        deviceType: Platform.OS,
        registrationSource: 'mobile_app',
      });

      if (response.data?.data?.token) {
        await AsyncStorage.setItem('auth_token', response.data.data.token);
        await AsyncStorage.setItem('refresh_token', response.data.data.refreshToken);
        await AsyncStorage.setItem('user_data', JSON.stringify(response.data.data.user));
      }

      return response;
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  // Traffic Data Methods
  async getIntersections(params?: {
    status?: string;
    limit?: number;
    offset?: number;
    bbox?: string;
    search?: string;
  }): Promise<Intersection[]> {
    try {
      const response = await this.axiosInstance.get('/traffic/intersections', { params });
      return response.data?.data || [];
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  async getIntersection(id: string): Promise<Intersection> {
    try {
      const response = await this.axiosInstance.get(`/traffic/intersections/${id}`);
      return response.data?.data?.intersection;
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  async getTrafficData(params?: {
    intersectionIds?: string[];
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
    includeWeather?: boolean;
    includeIncidents?: boolean;
  }): Promise<TrafficData[]> {
    try {
      const response = await this.axiosInstance.get('/traffic/data', {
        params: {
          ...params,
          intersectionIds: params?.intersectionIds?.join(','),
        },
      });
      return response.data?.data || [];
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  async getLatestTrafficData(): Promise<TrafficData[]> {
    try {
      const response = await this.axiosInstance.get('/traffic/data/realtime');
      return response.data?.data || [];
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  async fetchLatestTrafficDataByIntersection(intersectionId: string): Promise<TrafficData> {
    try {
      const response = await this.axiosInstance.get(`/traffic/intersections/${intersectionId}`);
      return response.data?.data?.currentTraffic;
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  async getTrafficDataByIntersection(
    intersectionId: string,
    hours: number = 24
  ): Promise<TrafficData[]> {
    try {
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - hours * 60 * 60 * 1000);

      const response = await this.axiosInstance.get('/traffic/data/historical', {
        params: {
          intersectionIds: intersectionId,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          granularity: '1hour',
        },
      });
      return response.data?.data || [];
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  // Prediction Methods
  async getPredictions(
    intersectionId: string,
    hoursAhead: number = 24
  ): Promise<Prediction> {
    try {
      const response = await this.axiosInstance.get(`/traffic/predictions/${intersectionId}`, {
        params: { hoursAhead, includeConfidence: true },
      });
      return response.data?.data;
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  async getBatchPredictions(
    intersectionIds: string[],
    hoursAhead: number = 12
  ): Promise<Prediction[]> {
    try {
      const response = await this.axiosInstance.post('/traffic/predictions/batch', {
        intersectionIds,
        hoursAhead,
        modelType: 'ensemble',
      });
      return response.data?.data?.predictions || [];
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  // Route Optimization Methods
  async getOptimizedRoute(
    origin: { latitude: number; longitude: number },
    destination: { latitude: number; longitude: number },
    preferences?: {
      avoidHighways?: boolean;
      avoidTolls?: boolean;
      preferEco?: boolean;
      vehicleType?: string;
    }
  ): Promise<Route> {
    try {
      const response = await this.axiosInstance.post('/traffic/routes/optimize', {
        origin: [origin.longitude, origin.latitude],
        destination: [destination.longitude, destination.latitude],
        preferences: {
          avoidHighways: false,
          avoidTolls: true,
          preferEco: true,
          vehicleType: 'car',
          ...preferences,
        },
        departureTime: new Date().toISOString(),
      });
      return response.data?.data;
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  // Incident Methods
  async getIncidents(params?: {
    intersectionId?: string;
    status?: string[];
    severity?: string[];
    type?: string[];
    limit?: number;
    offset?: number;
  }): Promise<{ incidents: Incident[]; total: number }> {
    try {
      const response = await this.axiosInstance.get('/traffic/incidents', {
        params: {
          ...params,
          status: params?.status?.join(','),
          severity: params?.severity?.join(','),
          type: params?.type?.join(','),
        },
      });
      return response.data?.data || { incidents: [], total: 0 };
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  async reportIncident(incidentData: {
    intersectionId: string;
    type: string;
    description: string;
    severity: string;
    location?: { latitude: number; longitude: number };
    media?: any[];
  }): Promise<{ incidentId: string }> {
    try {
      const response = await this.axiosInstance.post('/traffic/incidents', {
        ...incidentData,
        location: incidentData.location
          ? {
              type: 'Point',
              coordinates: [incidentData.location.longitude, incidentData.location.latitude],
            }
          : undefined,
        reporterInfo: {
          deviceType: Platform.OS,
          appVersion: '1.0.0',
          timestamp: new Date().toISOString(),
        },
      });
      return response.data?.data;
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  // Analytics Methods
  async getAnalyticsReport(params: {
    intersectionIds: string[];
    dateRange: { start: string; end: string };
    metrics?: string[];
    granularity?: string;
  }): Promise<any> {
    try {
      const response = await this.axiosInstance.post('/analytics/generate', {
        ...params,
        metrics: params.metrics || ['vehicleCount', 'averageSpeed', 'congestionLevel'],
        granularity: params.granularity || '1hour',
        includeTrends: true,
        includePredictions: true,
      });
      return response.data?.data;
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  async getAnalyticsDashboard(): Promise<any> {
    try {
      const response = await this.axiosInstance.get('/analytics/dashboard');
      return response.data?.data;
    } catch (error) {
      throw this.handleAPIError(error);
    }
  }

  // WebSocket Methods
  connectWebSocket(): void {
    if (this.websocket?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      this.websocket = new WebSocket(WEBSOCKET_URL);

      this.websocket.onopen = () => {
        console.log('WebSocket connected');
        this.reconnectAttempts = 0;
        this.authenticateWebSocket();
      };

      this.websocket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          this.handleWebSocketMessage(message);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      this.websocket.onclose = (event) => {
        console.log('WebSocket closed:', event.code, event.reason);
        this.handleWebSocketClose();
      };

      this.websocket.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      this.handleWebSocketClose();
    }
  }

  disconnectWebSocket(): void {
    if (this.websocket) {
      this.websocket.close(1000, 'Client disconnect');
      this.websocket = null;
    }
  }

  onWebSocketMessage(eventType: string, handler: (data: any) => void): void {
    this.messageHandlers.set(eventType, handler);
  }

  offWebSocketMessage(eventType: string): void {
    this.messageHandlers.delete(eventType);
  }

  private authenticateWebSocket(): void {
    if (!this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
      return;
    }

    AsyncStorage.getItem('auth_token').then(token => {
      if (token && this.websocket) {
        this.websocket.send(JSON.stringify({
          type: 'authenticate',
          token,
          deviceType: Platform.OS,
        }));
      }
    });
  }

  private handleWebSocketMessage(message: any): void {
    const handler = this.messageHandlers.get(message.type);
    if (handler) {
      handler(message.data);
    }

    // Handle system messages
    switch (message.type) {
      case 'authenticated':
        console.log('WebSocket authenticated');
        break;
      case 'error':
        console.error('WebSocket error:', message.data);
        break;
      case 'ping':
        this.sendWebSocketMessage({ type: 'pong' });
        break;
    }
  }

  private handleWebSocketClose(): void {
    this.websocket = null;

    if (this.reconnectAttempts < this.maxReconnectAttempts && this.isOnline) {
      this.reconnectAttempts++;
      const delay = Math.min(this.reconnectInterval * Math.pow(2, this.reconnectAttempts), 30000);

      console.log(`Attempting WebSocket reconnection ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms`);

      setTimeout(() => {
        this.connectWebSocket();
      }, delay);
    } else if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max WebSocket reconnection attempts reached');
    }
  }

  private sendWebSocketMessage(message: any): void {
    if (this.websocket?.readyState === WebSocket.OPEN) {
      this.websocket.send(JSON.stringify(message));
    }
  }

  // Offline Support Methods
  async cacheData(key: string, data: any): Promise<void> {
    try {
      await AsyncStorage.setItem(`cache_${key}`, JSON.stringify({
        data,
        timestamp: Date.now(),
      }));
    } catch (error) {
      console.error('Failed to cache data:', error);
    }
  }

  async getCachedData(key: string, maxAge: number = 300000): Promise<any | null> {
    try {
      const cached = await AsyncStorage.getItem(`cache_${key}`);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < maxAge) {
          return data;
        } else {
          await AsyncStorage.removeItem(`cache_${key}`);
        }
      }
    } catch (error) {
      console.error('Failed to get cached data:', error);
    }
    return null;
  }

  private async retryPendingRequests(): Promise<void> {
    // Implement retry logic for failed requests
    console.log('Retrying pending requests');
  }

  private handleOffline(): void {
    console.log('Device went offline');
    // Implement offline handling
  }

  // Utility Methods
  private async getDeviceId(): Promise<string> {
    let deviceId = await AsyncStorage.getItem('device_id');
    if (!deviceId) {
      deviceId = `mobile_${Platform.OS}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await AsyncStorage.setItem('device_id', deviceId);
    }
    return deviceId;
  }

  private async getNetworkType(): Promise<string> {
    const state = await NetInfo.fetch();
    return state.type || 'unknown';
  }

  private handleAPIError(error: any): Error {
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      switch (status) {
        case 400:
          return new Error(data?.error?.message || 'Bad request');
        case 401:
          return new Error('Authentication required');
        case 403:
          return new Error('Access forbidden');
        case 404:
          return new Error('Resource not found');
        case 422:
          return new Error(data?.error?.message || 'Validation failed');
        case 429:
          return new Error('Too many requests');
        case 500:
          return new Error('Server error');
        default:
          return new Error(data?.error?.message || `Request failed with status ${status}`);
      }
    } else if (error.request) {
      // Network error
      return new Error('Network error. Please check your connection.');
    } else {
      // Other error
      return new Error(error.message || 'An unexpected error occurred');
    }
  }

  // Health Check
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.axiosInstance.get('/health');
      return response.status === 200;
    } catch (error) {
      return false;
    }
  }
}

// Export singleton instance
export const trafficAPI = new TrafficAPI();
export default trafficAPI;