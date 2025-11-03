import AsyncStorage from '@react-native-async-storage/async-storage';
import { NetInfoState, useNetInfo } from '@react-native-community/netinfo';

export interface OfflineQueueItem {
  id: string;
  type: 'incident_report' | 'route_request' | 'feedback' | 'user_preference';
  data: any;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

export interface CachedData<T = any> {
  data: T;
  timestamp: number;
  expiresAt: number;
  version: string;
}

class OfflineStorageService {
  private readonly CACHE_PREFIX = '@SmartTraffic_Cache_';
  private readonly QUEUE_KEY = '@SmartTraffic_OfflineQueue';
  private readonly USER_DATA_KEY = '@SmartTraffic_UserData';
  private readonly APP_SETTINGS_KEY = '@SmartTraffic_AppSettings';
  private readonly MAX_QUEUE_SIZE = 100;
  private readonly CACHE_VERSION = '1.0.0';

  // Network status
  private isOnline: boolean = true;
  private netInfo: any = null;

  constructor() {
    this.initializeNetworkListener();
  }

  // Initialize network listener
  private initializeNetworkListener(): void {
    // This would typically use NetInfo to listen for network changes
    // For now, we'll assume online by default
    this.isOnline = true;
  }

  // Set network status
  setNetworkStatus(isOnline: boolean): void {
    const wasOffline = !this.isOnline && !isOnline;
    const cameOnline = !this.isOnline && isOnline;

    this.isOnline = isOnline;

    if (cameOnline) {
      this.processOfflineQueue();
    }
  }

  // Cache management
  async setCache<T>(key: string, data: T, ttlMinutes: number = 30): Promise<void> {
    try {
      const cacheData: CachedData<T> = {
        data,
        timestamp: Date.now(),
        expiresAt: Date.now() + (ttlMinutes * 60 * 1000),
        version: this.CACHE_VERSION,
      };

      const serializedData = JSON.stringify(cacheData);
      await AsyncStorage.setItem(`${this.CACHE_PREFIX}${key}`, serializedData);
    } catch (error) {
      console.error('Cache set error:', error);
      throw new Error('Failed to cache data');
    }
  }

  async getCache<T>(key: string): Promise<T | null> {
    try {
      const serializedData = await AsyncStorage.getItem(`${this.CACHE_PREFIX}${key}`);
      if (!serializedData) return null;

      const cacheData: CachedData<T> = JSON.parse(serializedData);

      // Check if cache is expired
      if (Date.now() > cacheData.expiresAt) {
        await this.removeCache(key);
        return null;
      }

      // Check version compatibility
      if (cacheData.version !== this.CACHE_VERSION) {
        await this.removeCache(key);
        return null;
      }

      return cacheData.data;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  async removeCache(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${this.CACHE_PREFIX}${key}`);
    } catch (error) {
      console.error('Cache remove error:', error);
    }
  }

  async clearAllCache(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));
      await AsyncStorage.multiRemove(cacheKeys);
    } catch (error) {
      console.error('Clear cache error:', error);
    }
  }

  async getCacheSize(): Promise<{ entries: number; sizeBytes: number }> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));

      let totalSize = 0;
      for (const key of cacheKeys) {
        const value = await AsyncStorage.getItem(key);
        if (value) {
          totalSize += value.length;
        }
      }

      return {
        entries: cacheKeys.length,
        sizeBytes: totalSize,
      };
    } catch (error) {
      console.error('Get cache size error:', error);
      return { entries: 0, sizeBytes: 0 };
    }
  }

  // Offline queue management
  async addToOfflineQueue(item: Omit<OfflineQueueItem, 'id' | 'timestamp' | 'retryCount'>): Promise<void> {
    try {
      const queue = await this.getOfflineQueue();
      const newItem: OfflineQueueItem = {
        ...item,
        id: `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
        retryCount: 0,
      };

      queue.push(newItem);

      // Keep queue size manageable
      if (queue.length > this.MAX_QUEUE_SIZE) {
        queue.shift(); // Remove oldest item
      }

      await AsyncStorage.setItem(this.QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('Add to offline queue error:', error);
      throw new Error('Failed to add item to offline queue');
    }
  }

  async getOfflineQueue(): Promise<OfflineQueueItem[]> {
    try {
      const queueData = await AsyncStorage.getItem(this.QUEUE_KEY);
      return queueData ? JSON.parse(queueData) : [];
    } catch (error) {
      console.error('Get offline queue error:', error);
      return [];
    }
  }

  async removeFromOfflineQueue(itemId: string): Promise<void> {
    try {
      const queue = await this.getOfflineQueue();
      const filteredQueue = queue.filter(item => item.id !== itemId);
      await AsyncStorage.setItem(this.QUEUE_KEY, JSON.stringify(filteredQueue));
    } catch (error) {
      console.error('Remove from offline queue error:', error);
    }
  }

  async incrementRetryCount(itemId: string): Promise<void> {
    try {
      const queue = await this.getOfflineQueue();
      const itemIndex = queue.findIndex(item => item.id === itemId);

      if (itemIndex >= 0) {
        queue[itemIndex].retryCount += 1;
        await AsyncStorage.setItem(this.QUEUE_KEY, JSON.stringify(queue));
      }
    } catch (error) {
      console.error('Increment retry count error:', error);
    }
  }

  async processOfflineQueue(): Promise<void> {
    if (!this.isOnline) return;

    try {
      const queue = await this.getOfflineQueue();
      const itemsToProcess = queue.filter(item =>
        item.retryCount < item.maxRetries
      );

      for (const item of itemsToProcess) {
        try {
          await this.processQueueItem(item);
          await this.removeFromOfflineQueue(item.id);
        } catch (error) {
          console.error(`Failed to process queue item ${item.id}:`, error);
          await this.incrementRetryCount(item.id);
        }
      }
    } catch (error) {
      console.error('Process offline queue error:', error);
    }
  }

  private async processQueueItem(item: OfflineQueueItem): Promise<void> {
    // This would contain the logic to send the queued item to the server
    // For now, we'll just simulate success
    console.log('Processing offline queue item:', item.type, item.data);

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Here you would make actual API calls based on item.type
    switch (item.type) {
      case 'incident_report':
        // await apiService.reportIncident(item.data);
        break;
      case 'route_request':
        // await apiService.getRoute(item.data);
        break;
      case 'feedback':
        // await apiService.sendFeedback(item.data);
        break;
      case 'user_preference':
        // await apiService.updateUserPreferences(item.data);
        break;
      default:
        throw new Error(`Unknown queue item type: ${item.type}`);
    }
  }

  // User data management
  async saveUserData(userData: any): Promise<void> {
    try {
      const serializedData = JSON.stringify({
        data: userData,
        timestamp: Date.now(),
      });
      await AsyncStorage.setItem(this.USER_DATA_KEY, serializedData);
    } catch (error) {
      console.error('Save user data error:', error);
      throw new Error('Failed to save user data');
    }
  }

  async getUserData(): Promise<any | null> {
    try {
      const userDataString = await AsyncStorage.getItem(this.USER_DATA_KEY);
      if (!userDataString) return null;

      const userData = JSON.parse(userDataString);
      return userData.data;
    } catch (error) {
      console.error('Get user data error:', error);
      return null;
    }
  }

  async clearUserData(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.USER_DATA_KEY);
    } catch (error) {
      console.error('Clear user data error:', error);
    }
  }

  // App settings management
  async saveAppSettings(settings: any): Promise<void> {
    try {
      const serializedData = JSON.stringify({
        data: settings,
        timestamp: Date.now(),
      });
      await AsyncStorage.setItem(this.APP_SETTINGS_KEY, serializedData);
    } catch (error) {
      console.error('Save app settings error:', error);
      throw new Error('Failed to save app settings');
    }
  }

  async getAppSettings(): Promise<any | null> {
    try {
      const settingsString = await AsyncStorage.getItem(this.APP_SETTINGS_KEY);
      if (!settingsString) return null;

      const settings = JSON.parse(settingsString);
      return settings.data;
    } catch (error) {
      console.error('Get app settings error:', error);
      return null;
    }
  }

  // Traffic data caching
  async cacheTrafficData(zone: string, data: any, ttlMinutes: number = 15): Promise<void> {
    await this.setCache(`traffic_${zone}`, data, ttlMinutes);
  }

  async getCachedTrafficData(zone: string): Promise<any | null> {
    return this.getCache(`traffic_${zone}`);
  }

  async cacheRouteData(routeId: string, data: any, ttlMinutes: number = 60): Promise<void> {
    await this.setCache(`route_${routeId}`, data, ttlMinutes);
  }

  async getCachedRouteData(routeId: string): Promise<any | null> {
    return this.getCache(`route_${routeId}`);
  }

  // Map data caching
  async cacheMapData(bounds: string, data: any, ttlMinutes: number = 120): Promise<void> {
    await this.setCache(`map_${bounds}`, data, ttlMinutes);
  }

  async getCachedMapData(bounds: string): Promise<any | null> {
    return this.getCache(`map_${bounds}`);
  }

  // Recent searches
  async saveRecentSearch(search: string): Promise<void> {
    try {
      const recentSearches = await this.getRecentSearches();
      const updatedSearches = [
        search,
        ...recentSearches.filter(s => s !== search)
      ].slice(0, 10); // Keep only 10 recent searches

      await AsyncStorage.setItem('@SmartTraffic_RecentSearches', JSON.stringify(updatedSearches));
    } catch (error) {
      console.error('Save recent search error:', error);
    }
  }

  async getRecentSearches(): Promise<string[]> {
    try {
      const searchesString = await AsyncStorage.getItem('@SmartTraffic_RecentSearches');
      return searchesString ? JSON.parse(searchesString) : [];
    } catch (error) {
      console.error('Get recent searches error:', error);
      return [];
    }
  }

  // Favorite locations
  async saveFavoriteLocation(location: {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    type: 'home' | 'work' | 'favorite';
  }): Promise<void> {
    try {
      const favorites = await this.getFavoriteLocations();
      const updatedFavorites = favorites.filter(f => f.id !== location.id);
      updatedFavorites.push(location);

      await AsyncStorage.setItem('@SmartTraffic_Favorites', JSON.stringify(updatedFavorites));
    } catch (error) {
      console.error('Save favorite location error:', error);
    }
  }

  async getFavoriteLocations(): Promise<Array<{
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    type: 'home' | 'work' | 'favorite';
  }>> {
    try {
      const favoritesString = await AsyncStorage.getItem('@SmartTraffic_Favorites');
      return favoritesString ? JSON.parse(favoritesString) : [];
    } catch (error) {
      console.error('Get favorite locations error:', error);
      return [];
    }
  }

  async removeFavoriteLocation(locationId: string): Promise<void> {
    try {
      const favorites = await this.getFavoriteLocations();
      const updatedFavorites = favorites.filter(f => f.id !== locationId);
      await AsyncStorage.setItem('@SmartTraffic_Favorites', JSON.stringify(updatedFavorites));
    } catch (error) {
      console.error('Remove favorite location error:', error);
    }
  }

  // App usage statistics
  async saveAppUsageStats(stats: {
    appOpens: number;
    totalDriveTime: number;
    routesPlanned: number;
    incidentsReported: number;
    lastUpdated: number;
  }): Promise<void> {
    try {
      await AsyncStorage.setItem('@SmartTraffic_UsageStats', JSON.stringify(stats));
    } catch (error) {
      console.error('Save app usage stats error:', error);
    }
  }

  async getAppUsageStats(): Promise<{
    appOpens: number;
    totalDriveTime: number;
    routesPlanned: number;
    incidentsReported: number;
    lastUpdated: number;
  } | null> {
    try {
      const statsString = await AsyncStorage.getItem('@SmartTraffic_UsageStats');
      return statsString ? JSON.parse(statsString) : null;
    } catch (error) {
      console.error('Get app usage stats error:', error);
      return null;
    }
  }

  // Data synchronization
  async getSyncStatus(): Promise<{
    lastSync: number;
    pendingUploads: number;
    cachedItems: number;
    storageUsed: number;
  }> {
    try {
      const queue = await this.getOfflineQueue();
      const cacheSize = await this.getCacheSize();

      return {
        lastSync: Date.now(), // This should be stored separately
        pendingUploads: queue.length,
        cachedItems: cacheSize.entries,
        storageUsed: cacheSize.sizeBytes,
      };
    } catch (error) {
      console.error('Get sync status error:', error);
      return {
        lastSync: 0,
        pendingUploads: 0,
        cachedItems: 0,
        storageUsed: 0,
      };
    }
  }

  // Clear all data (for logout or reset)
  async clearAllData(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const appKeys = keys.filter(key => key.startsWith('@SmartTraffic'));
      await AsyncStorage.multiRemove(appKeys);
    } catch (error) {
      console.error('Clear all data error:', error);
    }
  }

  // Check if device has enough storage
  async hasEnoughStorage(minBytes: number = 50 * 1024 * 1024): Promise<boolean> {
    // This is a simplified check - in reality, you'd need native modules
    // to get actual available storage
    try {
      const cacheSize = await this.getCacheSize();
      return cacheSize.sizeBytes < minBytes;
    } catch (error) {
      console.error('Storage check error:', error);
      return true; // Assume enough storage if check fails
    }
  }

  // Export data for backup
  async exportData(): Promise<string> {
    try {
      const data = {
        userData: await this.getUserData(),
        appSettings: await this.getAppSettings(),
        favorites: await this.getFavoriteLocations(),
        recentSearches: await this.getRecentSearches(),
        usageStats: await this.getAppUsageStats(),
        exportDate: Date.now(),
      };

      return JSON.stringify(data, null, 2);
    } catch (error) {
      console.error('Export data error:', error);
      throw new Error('Failed to export data');
    }
  }

  // Import data from backup
  async importData(jsonData: string): Promise<void> {
    try {
      const data = JSON.parse(jsonData);

      if (data.userData) await this.saveUserData(data.userData);
      if (data.appSettings) await this.saveAppSettings(data.appSettings);
      if (data.favorites) {
        for (const favorite of data.favorites) {
          await this.saveFavoriteLocation(favorite);
        }
      }
      if (data.usageStats) await this.saveAppUsageStats(data.usageStats);

      // Note: recentSearches would need special handling if imported
    } catch (error) {
      console.error('Import data error:', error);
      throw new Error('Failed to import data');
    }
  }
}

// Create singleton instance
export const offlineStorageService = new OfflineStorageService();
export default offlineStorageService;
