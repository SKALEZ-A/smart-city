import { Platform, PermissionsAndroid } from 'react-native';
import PushNotification from 'react-native-push-notification';
import PushNotificationIOS from '@react-native-community/push-notification-ios';

export interface NotificationData {
  id: string;
  title: string;
  message: string;
  data?: any;
  channelId?: string;
  priority?: 'low' | 'default' | 'high' | 'max';
  sound?: boolean;
  vibrate?: boolean;
  lights?: boolean;
}

export interface ScheduledNotification extends NotificationData {
  date: Date;
  repeatType?: 'day' | 'week' | 'month' | 'year';
  repeatTime?: number;
}

class NotificationService {
  private initialized = false;
  private token: string | null = null;
  private onNotificationReceived?: (notification: any) => void;
  private onNotificationOpened?: (notification: any) => void;

  // Initialize push notifications
  async initialize(): Promise<void> {
    if (this.initialized) return;

    // Request permissions for iOS
    if (Platform.OS === 'ios') {
      const permission = await PushNotificationIOS.requestPermissions({
        alert: true,
        badge: true,
        sound: true,
      });
      console.log('iOS notification permissions:', permission);
    }

    // Request permissions for Android
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        );
        console.log('Android notification permission:', granted);
      } catch (err) {
        console.error('Android notification permission error:', err);
      }
    }

    // Configure push notifications
    PushNotification.configure({
      onRegister: (token) => {
        console.log('Push notification token:', token);
        this.token = token.token;
      },

      onNotification: (notification) => {
        console.log('Notification received:', notification);

        // Handle notification opened
        if (notification.userInteraction) {
          this.onNotificationOpened?.(notification);
        } else {
          this.onNotificationReceived?.(notification);
        }

        // iOS requires manual completion
        if (Platform.OS === 'ios') {
          notification.finish(PushNotificationIOS.FetchResult.NoData);
        }
      },

      onAction: (notification) => {
        console.log('Notification action:', notification.action, notification);
      },

      onRegistrationError: (err) => {
        console.error('Push notification registration error:', err);
      },

      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },

      popInitialNotification: true,
      requestPermissions: Platform.OS === 'ios',
    });

    // Create notification channels for Android
    if (Platform.OS === 'android') {
      this.createNotificationChannels();
    }

    this.initialized = true;
  }

  // Create notification channels (Android only)
  private createNotificationChannels(): void {
    PushNotification.createChannel(
      {
        channelId: 'traffic_alerts',
        channelName: 'Traffic Alerts',
        channelDescription: 'Real-time traffic alerts and updates',
        playSound: true,
        soundName: 'default',
        importance: 4,
        vibrate: true,
      },
      (created) => console.log(`Traffic alerts channel created: ${created}`)
    );

    PushNotification.createChannel(
      {
        channelId: 'incident_updates',
        channelName: 'Incident Updates',
        channelDescription: 'Updates about traffic incidents',
        playSound: true,
        soundName: 'default',
        importance: 3,
        vibrate: true,
      },
      (created) => console.log(`Incident updates channel created: ${created}`)
    );

    PushNotification.createChannel(
      {
        channelId: 'route_updates',
        channelName: 'Route Updates',
        channelDescription: 'Updates about route changes and optimizations',
        playSound: false,
        soundName: 'default',
        importance: 2,
        vibrate: false,
      },
      (created) => console.log(`Route updates channel created: ${created}`)
    );

    PushNotification.createChannel(
      {
        channelId: 'general',
        channelName: 'General Notifications',
        channelDescription: 'General app notifications',
        playSound: false,
        soundName: 'default',
        importance: 2,
        vibrate: false,
      },
      (created) => console.log(`General channel created: ${created}`)
    );
  }

  // Get device token
  getToken(): string | null {
    return this.token;
  }

  // Set notification event handlers
  setNotificationHandlers(
    onReceived?: (notification: any) => void,
    onOpened?: (notification: any) => void
  ): void {
    this.onNotificationReceived = onReceived;
    this.onNotificationOpened = onOpened;
  }

  // Send local notification
  sendLocalNotification(notification: NotificationData): void {
    if (!this.initialized) {
      console.warn('Notification service not initialized');
      return;
    }

    PushNotification.localNotification({
      id: notification.id,
      title: notification.title,
      message: notification.message,
      playSound: notification.sound !== false,
      soundName: 'default',
      importance: this.getImportance(notification.priority || 'default'),
      vibrate: notification.vibrate !== false,
      vibration: 300,
      priority: 'high',
      channelId: notification.channelId || 'general',
      userInfo: notification.data,
      largeIcon: 'ic_launcher',
      smallIcon: 'ic_notification',
      bigText: notification.message,
      subText: 'Smart Traffic',
      color: '#3b82f6',
      actions: ['View', 'Dismiss'],
    });
  }

  // Schedule local notification
  scheduleNotification(notification: ScheduledNotification): void {
    if (!this.initialized) {
      console.warn('Notification service not initialized');
      return;
    }

    PushNotification.localNotificationSchedule({
      id: notification.id,
      title: notification.title,
      message: notification.message,
      date: notification.date,
      playSound: notification.sound !== false,
      soundName: 'default',
      importance: this.getImportance(notification.priority || 'default'),
      vibrate: notification.vibrate !== false,
      vibration: 300,
      priority: 'high',
      channelId: notification.channelId || 'general',
      userInfo: notification.data,
      largeIcon: 'ic_launcher',
      smallIcon: 'ic_notification',
      bigText: notification.message,
      subText: 'Smart Traffic',
      color: '#3b82f6',
      repeatType: notification.repeatType,
      repeatTime: notification.repeatTime,
      actions: ['View', 'Dismiss'],
    });
  }

  // Cancel specific notification
  cancelNotification(notificationId: string): void {
    PushNotification.cancelLocalNotification(notificationId);
  }

  // Cancel all notifications
  cancelAllNotifications(): void {
    PushNotification.cancelAllLocalNotifications();
  }

  // Get scheduled notifications
  getScheduledNotifications(): Promise<any[]> {
    return new Promise((resolve) => {
      PushNotification.getScheduledLocalNotifications((notifications) => {
        resolve(notifications);
      });
    });
  }

  // Send traffic alert notification
  sendTrafficAlert(
    zone: string,
    congestion: number,
    estimatedDelay: number,
    alternativeRoutes?: string[]
  ): void {
    const severity = congestion > 80 ? 'high' : congestion > 60 ? 'medium' : 'low';
    const title = `Traffic Alert: ${zone}`;
    const message = `Heavy congestion detected. Estimated delay: ${estimatedDelay} minutes.${
      alternativeRoutes ? ` Alternative routes available.` : ''
    }`;

    this.sendLocalNotification({
      id: `traffic_${zone}_${Date.now()}`,
      title,
      message,
      channelId: 'traffic_alerts',
      priority: severity === 'high' ? 'high' : 'default',
      data: {
        type: 'traffic_alert',
        zone,
        congestion,
        estimatedDelay,
        alternativeRoutes,
      },
    });
  }

  // Send incident notification
  sendIncidentNotification(
    incidentId: string,
    type: string,
    location: string,
    severity: 'low' | 'medium' | 'high' | 'critical'
  ): void {
    const title = `Traffic Incident: ${type}`;
    const message = `Incident reported at ${location}. Please avoid the area if possible.`;

    this.sendLocalNotification({
      id: `incident_${incidentId}`,
      title,
      message,
      channelId: 'incident_updates',
      priority: severity === 'critical' ? 'max' : severity === 'high' ? 'high' : 'default',
      data: {
        type: 'incident',
        incidentId,
        incidentType: type,
        location,
        severity,
      },
    });
  }

  // Send route optimization notification
  sendRouteOptimizationNotification(
    routeId: string,
    savings: number,
    newDuration: number
  ): void {
    const title = 'Route Optimized';
    const message = `New route saves you ${savings} minutes. Estimated arrival: ${newDuration} minutes.`;

    this.sendLocalNotification({
      id: `route_${routeId}_${Date.now()}`,
      title,
      message,
      channelId: 'route_updates',
      priority: 'default',
      data: {
        type: 'route_optimization',
        routeId,
        savings,
        newDuration,
      },
    });
  }

  // Send daily traffic summary
  scheduleDailyTrafficSummary(hour: number = 8): void {
    const now = new Date();
    const scheduledTime = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hour,
      0,
      0,
      0
    );

    // If the time has passed today, schedule for tomorrow
    if (scheduledTime <= now) {
      scheduledTime.setDate(scheduledTime.getDate() + 1);
    }

    this.scheduleNotification({
      id: 'daily_traffic_summary',
      title: 'Daily Traffic Summary',
      message: 'Check out today\'s traffic patterns and get route recommendations.',
      date: scheduledTime,
      channelId: 'general',
      priority: 'default',
      repeatType: 'day',
      data: {
        type: 'daily_summary',
      },
    });
  }

  // Send weekly commute reminder
  scheduleWeeklyCommuteReminder(dayOfWeek: number = 1, hour: number = 7): void {
    // dayOfWeek: 0 = Sunday, 1 = Monday, etc.
    const now = new Date();
    const scheduledTime = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hour,
      0,
      0,
      0
    );

    // Find the next occurrence of the specified day
    const daysUntilTarget = (dayOfWeek - now.getDay() + 7) % 7;
    if (daysUntilTarget === 0 && scheduledTime <= now) {
      scheduledTime.setDate(scheduledTime.getDate() + 7);
    } else {
      scheduledTime.setDate(scheduledTime.getDate() + daysUntilTarget);
    }

    this.scheduleNotification({
      id: 'weekly_commute_reminder',
      title: 'Weekly Commute Reminder',
      message: 'Plan your commute! Check current traffic conditions and optimize your route.',
      date: scheduledTime,
      channelId: 'general',
      priority: 'default',
      repeatType: 'week',
      data: {
        type: 'commute_reminder',
      },
    });
  }

  // Get notification importance level
  private getImportance(priority: 'low' | 'default' | 'high' | 'max'): 'low' | 'default' | 'high' | 'max' {
    return priority;
  }

  // Check notification permissions
  async checkPermissions(): Promise<{
    alert: boolean;
    badge: boolean;
    sound: boolean;
  }> {
    return new Promise((resolve) => {
      PushNotification.checkPermissions((permissions) => {
        resolve(permissions);
      });
    });
  }

  // Request permissions (iOS)
  async requestPermissions(): Promise<{
    alert: boolean;
    badge: boolean;
    sound: boolean;
  }> {
    return new Promise((resolve) => {
      PushNotification.requestPermissions().then((permissions) => {
        resolve(permissions);
      });
    });
  }

  // Get notification settings
  async getNotificationSettings(): Promise<{
    enabled: boolean;
    permissions: any;
    scheduledCount: number;
  }> {
    const permissions = await this.checkPermissions();
    const scheduledNotifications = await this.getScheduledNotifications();

    return {
      enabled: this.initialized,
      permissions,
      scheduledCount: scheduledNotifications.length,
    };
  }

  // Clean up
  destroy(): void {
    PushNotification.unregister();
    this.initialized = false;
    this.token = null;
    this.onNotificationReceived = undefined;
    this.onNotificationOpened = undefined;
  }
}

// Create singleton instance
export const notificationService = new NotificationService();
export default notificationService;
