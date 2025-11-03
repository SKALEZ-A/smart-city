import { Server as SocketServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { TrafficData } from '../models/TrafficData';
import { Intersection } from '../models/Intersection';
import { trafficAI } from '../ai/engine';
import logger from '../utils/logger';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userType?: 'citizen' | 'operator' | 'admin';
  subscriptions?: Set<string>;
}

interface SubscriptionData {
  intersectionId?: string;
  bbox?: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
  congestionThreshold?: number;
  updateFrequency?: 'realtime' | 'high' | 'medium' | 'low';
}

interface TrafficUpdate {
  type: 'traffic_update' | 'congestion_alert' | 'incident_alert' | 'signal_change' | 'prediction_update';
  intersectionId: string;
  data: any;
  timestamp: Date;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

class RealtimeTrafficService {
  private io: SocketServer;
  private activeSubscriptions = new Map<string, Set<AuthenticatedSocket>>();
  private trafficUpdateBuffers = new Map<string, TrafficUpdate[]>();
  private broadcastIntervals = new Map<string, NodeJS.Timeout>();

  constructor(io: SocketServer) {
    this.io = io;
    this.setupSocketHandlers();
    this.startPeriodicUpdates();
  }

  private setupSocketHandlers(): void {
    this.io.use(this.authenticateSocket.bind(this));

    this.io.on('connection', (socket: AuthenticatedSocket) => {
      logger.info(`Client connected: ${socket.id}, User: ${socket.userId}, Type: ${socket.userType}`);

      socket.subscriptions = new Set();

      // Handle subscription requests
      socket.on('subscribe:traffic', (data: SubscriptionData) => this.handleTrafficSubscription(socket, data));
      socket.on('subscribe:congestion', (data: SubscriptionData) => this.handleCongestionSubscription(socket, data));
      socket.on('subscribe:predictions', (data: SubscriptionData) => this.handlePredictionSubscription(socket, data));
      socket.on('subscribe:incidents', (data: SubscriptionData) => this.handleIncidentSubscription(socket, data));

      // Handle unsubscription
      socket.on('unsubscribe', (subscriptionId: string) => this.handleUnsubscription(socket, subscriptionId));
      socket.on('unsubscribe:all', () => this.handleUnsubscribeAll(socket));

      // Handle real-time control commands (operators only)
      socket.on('control:signal', (data: any) => this.handleSignalControl(socket, data));
      socket.on('control:emergency', (data: any) => this.handleEmergencyControl(socket, data));

      // Handle client status updates
      socket.on('ping', () => socket.emit('pong'));
      socket.on('status', (data: any) => this.handleStatusUpdate(socket, data));

      // Handle disconnection
      socket.on('disconnect', () => this.handleDisconnection(socket));
    });
  }

  private async authenticateSocket(socket: AuthenticatedSocket, next: Function): Promise<void> {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;

      if (!token) {
        // Allow anonymous access for public traffic data
        socket.userType = 'citizen';
        return next();
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_secret') as any;
      socket.userId = decoded.id;
      socket.userType = decoded.type || 'citizen';

      next();
    } catch (error) {
      logger.warn(`Socket authentication failed: ${error}`);
      // Allow anonymous access
      socket.userType = 'citizen';
      next();
    }
  }

  private async handleTrafficSubscription(socket: AuthenticatedSocket, data: SubscriptionData): Promise<void> {
    try {
      const subscriptionId = `traffic_${socket.id}_${Date.now()}`;

      // Create subscription
      socket.subscriptions?.add(subscriptionId);

      // Initialize subscription tracking
      if (!this.activeSubscriptions.has(subscriptionId)) {
        this.activeSubscriptions.set(subscriptionId, new Set([socket]));
      } else {
        this.activeSubscriptions.get(subscriptionId)?.add(socket);
      }

      // Send initial data
      const initialData = await this.getInitialTrafficData(data);
      socket.emit('subscription:confirmed', {
        subscriptionId,
        type: 'traffic',
        initialData
      });

      // Set up real-time updates
      this.setupRealtimeUpdates(subscriptionId, data);

      logger.info(`Traffic subscription created: ${subscriptionId} for user ${socket.userId}`);
    } catch (error) {
      logger.error('Traffic subscription error:', error);
      socket.emit('subscription:error', { message: 'Failed to create traffic subscription' });
    }
  }

  private async handleCongestionSubscription(socket: AuthenticatedSocket, data: SubscriptionData): Promise<void> {
    try {
      const subscriptionId = `congestion_${socket.id}_${Date.now()}`;

      socket.subscriptions?.add(subscriptionId);

      if (!this.activeSubscriptions.has(subscriptionId)) {
        this.activeSubscriptions.set(subscriptionId, new Set([socket]));
      } else {
        this.activeSubscriptions.get(subscriptionId)?.add(socket);
      }

      // Get current congestion levels
      const congestionData = await this.getCongestionData(data);

      socket.emit('subscription:confirmed', {
        subscriptionId,
        type: 'congestion',
        initialData: congestionData
      });

      // Set up congestion alerts
      this.setupCongestionAlerts(subscriptionId, data);

      logger.info(`Congestion subscription created: ${subscriptionId}`);
    } catch (error) {
      logger.error('Congestion subscription error:', error);
      socket.emit('subscription:error', { message: 'Failed to create congestion subscription' });
    }
  }

  private async handlePredictionSubscription(socket: AuthenticatedSocket, data: SubscriptionData): Promise<void> {
    try {
      const subscriptionId = `predictions_${socket.id}_${Date.now()}`;

      socket.subscriptions?.add(subscriptionId);

      if (!this.activeSubscriptions.has(subscriptionId)) {
        this.activeSubscriptions.set(subscriptionId, new Set([socket]));
      } else {
        this.activeSubscriptions.get(subscriptionId)?.add(socket);
      }

      // Get current predictions
      const predictions = await this.getPredictionData(data);

      socket.emit('subscription:confirmed', {
        subscriptionId,
        type: 'predictions',
        initialData: predictions
      });

      // Set up prediction updates
      this.setupPredictionUpdates(subscriptionId, data);

      logger.info(`Prediction subscription created: ${subscriptionId}`);
    } catch (error) {
      logger.error('Prediction subscription error:', error);
      socket.emit('subscription:error', { message: 'Failed to create prediction subscription' });
    }
  }

  private async handleIncidentSubscription(socket: AuthenticatedSocket, data: SubscriptionData): Promise<void> {
    try {
      const subscriptionId = `incidents_${socket.id}_${Date.now()}`;

      socket.subscriptions?.add(subscriptionId);

      if (!this.activeSubscriptions.has(subscriptionId)) {
        this.activeSubscriptions.set(subscriptionId, new Set([socket]));
      } else {
        this.activeSubscriptions.get(subscriptionId)?.add(socket);
      }

      // Get active incidents
      const incidents = await this.getIncidentData(data);

      socket.emit('subscription:confirmed', {
        subscriptionId,
        type: 'incidents',
        initialData: incidents
      });

      // Set up incident alerts
      this.setupIncidentAlerts(subscriptionId, data);

      logger.info(`Incident subscription created: ${subscriptionId}`);
    } catch (error) {
      logger.error('Incident subscription error:', error);
      socket.emit('subscription:error', { message: 'Failed to create incident subscription' });
    }
  }

  private handleUnsubscription(socket: AuthenticatedSocket, subscriptionId: string): void {
    socket.subscriptions?.delete(subscriptionId);

    const subscribers = this.activeSubscriptions.get(subscriptionId);
    if (subscribers) {
      subscribers.delete(socket);

      if (subscribers.size === 0) {
        this.activeSubscriptions.delete(subscriptionId);
        this.cleanupSubscription(subscriptionId);
      }
    }

    socket.emit('unsubscription:confirmed', { subscriptionId });
    logger.info(`Unsubscribed from ${subscriptionId}`);
  }

  private handleUnsubscribeAll(socket: AuthenticatedSocket): void {
    const subscriptions = Array.from(socket.subscriptions || []);

    subscriptions.forEach(subscriptionId => {
      this.handleUnsubscription(socket, subscriptionId);
    });

    socket.emit('unsubscription:all:confirmed');
    logger.info(`Unsubscribed from all subscriptions for socket ${socket.id}`);
  }

  private async handleSignalControl(socket: AuthenticatedSocket, data: any): Promise<void> {
    // Only operators and admins can control signals
    if (!['operator', 'admin'].includes(socket.userType || '')) {
      socket.emit('control:error', { message: 'Unauthorized: Operator access required' });
      return;
    }

    try {
      const { intersectionId, action, parameters } = data;

      // Implement signal control logic here
      // This would integrate with the traffic controller

      logger.info(`Signal control: ${action} on ${intersectionId} by ${socket.userId}`);

      socket.emit('control:success', {
        intersectionId,
        action,
        timestamp: new Date()
      });

      // Broadcast signal change to subscribers
      this.broadcastTrafficUpdate({
        type: 'signal_change',
        intersectionId,
        data: { action, parameters },
        timestamp: new Date(),
        priority: 'high'
      });
    } catch (error) {
      logger.error('Signal control error:', error);
      socket.emit('control:error', { message: 'Signal control failed' });
    }
  }

  private async handleEmergencyControl(socket: AuthenticatedSocket, data: any): Promise<void> {
    try {
      const { intersectionId, emergencyType, priority } = data;

      logger.warn(`Emergency control activated: ${emergencyType} at ${intersectionId}`);

      // Broadcast emergency to all subscribers
      this.broadcastTrafficUpdate({
        type: 'incident_alert',
        intersectionId,
        data: {
          emergencyType,
          priority: 'critical',
          message: `Emergency: ${emergencyType}`
        },
        timestamp: new Date(),
        priority: 'critical'
      });

      socket.emit('emergency:activated', {
        intersectionId,
        emergencyType,
        timestamp: new Date()
      });
    } catch (error) {
      logger.error('Emergency control error:', error);
      socket.emit('control:error', { message: 'Emergency control failed' });
    }
  }

  private handleStatusUpdate(socket: AuthenticatedSocket, data: any): void {
    // Handle client status updates (location, preferences, etc.)
    logger.debug(`Status update from ${socket.id}:`, data);
  }

  private handleDisconnection(socket: AuthenticatedSocket): void {
    logger.info(`Client disconnected: ${socket.id}`);

    // Clean up all subscriptions for this socket
    socket.subscriptions?.forEach(subscriptionId => {
      const subscribers = this.activeSubscriptions.get(subscriptionId);
      if (subscribers) {
        subscribers.delete(socket);
        if (subscribers.size === 0) {
          this.activeSubscriptions.delete(subscriptionId);
          this.cleanupSubscription(subscriptionId);
        }
      }
    });
  }

  private async getInitialTrafficData(data: SubscriptionData): Promise<any> {
    if (data.intersectionId) {
      // Single intersection data
      return await TrafficData.findOne({
        intersectionId: data.intersectionId
      }).sort({ timestamp: -1 });
    } else if (data.bbox) {
      // Multiple intersections in bounding box
      const intersections = await Intersection.find({
        location: {
          $geoWithin: {
            $box: [
              [data.bbox[0], data.bbox[1]],
              [data.bbox[2], data.bbox[3]]
            ]
          }
        }
      });

      const trafficData = await TrafficData.find({
        intersectionId: { $in: intersections.map(i => i.id) },
        timestamp: { $gte: new Date(Date.now() - 15 * 60 * 1000) }
      }).sort({ timestamp: -1 });

      return { intersections, trafficData };
    }

    return null;
  }

  private async getCongestionData(data: SubscriptionData): Promise<any> {
    const query: any = {};

    if (data.bbox) {
      query.location = {
        $geoWithin: {
          $box: [
            [data.bbox[0], data.bbox[1]],
            [data.bbox[2], data.bbox[3]]
          ]
        }
      };
    }

    const intersections = await Intersection.find(query).select('id name location');

    const congestionLevels = await TrafficData.aggregate([
      {
        $match: {
          timestamp: { $gte: new Date(Date.now() - 10 * 60 * 1000) },
          intersectionId: { $in: intersections.map(i => i.id) }
        }
      },
      {
        $group: {
          _id: '$intersectionId',
          avgCongestion: { $avg: { $switch: {
            branches: [
              { case: { $eq: ['$congestionLevel', 'low'] }, then: 25 },
              { case: { $eq: ['$congestionLevel', 'medium'] }, then: 50 },
              { case: { $eq: ['$congestionLevel', 'high'] }, then: 75 },
              { case: { $eq: ['$congestionLevel', 'severe'] }, then: 100 }
            ],
            default: 0
          }}}
        }
      }
    ]);

    return { intersections, congestionLevels };
  }

  private async getPredictionData(data: SubscriptionData): Promise<any> {
    const predictions = [];

    if (data.intersectionId) {
      const prediction = await trafficAI.predictCongestion(data.intersectionId, 1);
      predictions.push(prediction);
    } else {
      // Get predictions for multiple intersections
      const intersections = await Intersection.find().limit(50);
      for (const intersection of intersections) {
        const prediction = await trafficAI.predictCongestion(intersection.id, 1);
        predictions.push(prediction);
      }
    }

    return predictions;
  }

  private async getIncidentData(data: SubscriptionData): Promise<any> {
    // Get active incidents (simplified - would query incidents collection)
    return {
      activeIncidents: [],
      recentIncidents: []
    };
  }

  private setupRealtimeUpdates(subscriptionId: string, data: SubscriptionData): void {
    const interval = this.getUpdateInterval(data.updateFrequency || 'medium');

    const updateTimer = setInterval(async () => {
      try {
        const updateData = await this.getInitialTrafficData(data);
        this.broadcastToSubscription(subscriptionId, 'traffic:update', updateData);
      } catch (error) {
        logger.error('Realtime traffic update error:', error);
      }
    }, interval);

    this.broadcastIntervals.set(subscriptionId, updateTimer);
  }

  private setupCongestionAlerts(subscriptionId: string, data: SubscriptionData): void {
    // Set up congestion monitoring
    const interval = 30000; // Check every 30 seconds

    const alertTimer = setInterval(async () => {
      try {
        const congestionData = await this.getCongestionData(data);
        const alerts = this.checkCongestionThresholds(congestionData, data.congestionThreshold || 75);

        if (alerts.length > 0) {
          this.broadcastToSubscription(subscriptionId, 'congestion:alert', alerts);
        }
      } catch (error) {
        logger.error('Congestion alert error:', error);
      }
    }, interval);

    this.broadcastIntervals.set(`${subscriptionId}_alerts`, alertTimer);
  }

  private setupPredictionUpdates(subscriptionId: string, data: SubscriptionData): void {
    const interval = 5 * 60 * 1000; // Update predictions every 5 minutes

    const predictionTimer = setInterval(async () => {
      try {
        const predictions = await this.getPredictionData(data);
        this.broadcastToSubscription(subscriptionId, 'prediction:update', predictions);
      } catch (error) {
        logger.error('Prediction update error:', error);
      }
    }, interval);

    this.broadcastIntervals.set(subscriptionId, predictionTimer);
  }

  private setupIncidentAlerts(subscriptionId: string, data: SubscriptionData): void {
    // Monitor for new incidents
    const interval = 60000; // Check every minute

    const incidentTimer = setInterval(async () => {
      try {
        const incidents = await this.getIncidentData(data);
        if (incidents.activeIncidents.length > 0) {
          this.broadcastToSubscription(subscriptionId, 'incident:alert', incidents.activeIncidents);
        }
      } catch (error) {
        logger.error('Incident alert error:', error);
      }
    }, interval);

    this.broadcastIntervals.set(subscriptionId, incidentTimer);
  }

  private broadcastTrafficUpdate(update: TrafficUpdate): void {
    // Buffer updates for batch processing
    if (!this.trafficUpdateBuffers.has(update.intersectionId)) {
      this.trafficUpdateBuffers.set(update.intersectionId, []);
    }

    this.trafficUpdateBuffers.get(update.intersectionId)!.push(update);

    // Process buffers every 5 seconds
    setTimeout(() => {
      this.processTrafficUpdateBuffers();
    }, 5000);
  }

  private processTrafficUpdateBuffers(): void {
    for (const [intersectionId, updates] of this.trafficUpdateBuffers) {
      if (updates.length > 0) {
        // Group updates by priority
        const highPriorityUpdates = updates.filter(u => u.priority === 'high' || u.priority === 'critical');
        const regularUpdates = updates.filter(u => u.priority === 'medium' || u.priority === 'low');

        // Broadcast high priority updates immediately
        if (highPriorityUpdates.length > 0) {
          this.io.to(`intersection_${intersectionId}`).emit('traffic:urgent', highPriorityUpdates);
        }

        // Broadcast regular updates
        if (regularUpdates.length > 0) {
          this.io.to(`intersection_${intersectionId}`).emit('traffic:update', regularUpdates);
        }

        // Clear buffer
        this.trafficUpdateBuffers.set(intersectionId, []);
      }
    }
  }

  private broadcastToSubscription(subscriptionId: string, event: string, data: any): void {
    const subscribers = this.activeSubscriptions.get(subscriptionId);
    if (subscribers) {
      subscribers.forEach(socket => {
        socket.emit(event, data);
      });
    }
  }

  private checkCongestionThresholds(congestionData: any, threshold: number): any[] {
    const alerts = [];

    congestionData.congestionLevels.forEach((level: any) => {
      if (level.avgCongestion >= threshold) {
        alerts.push({
          intersectionId: level._id,
          congestionLevel: level.avgCongestion,
          threshold,
          severity: level.avgCongestion >= 90 ? 'critical' : level.avgCongestion >= 75 ? 'high' : 'medium',
          timestamp: new Date()
        });
      }
    });

    return alerts;
  }

  private getUpdateInterval(frequency: string): number {
    switch (frequency) {
      case 'realtime': return 5000;  // 5 seconds
      case 'high': return 15000;     // 15 seconds
      case 'medium': return 30000;   // 30 seconds
      case 'low': return 60000;      // 1 minute
      default: return 30000;
    }
  }

  private cleanupSubscription(subscriptionId: string): void {
    const interval = this.broadcastIntervals.get(subscriptionId);
    if (interval) {
      clearInterval(interval);
      this.broadcastIntervals.delete(subscriptionId);
    }

    // Also cleanup alert intervals
    const alertInterval = this.broadcastIntervals.get(`${subscriptionId}_alerts`);
    if (alertInterval) {
      clearInterval(alertInterval);
      this.broadcastIntervals.delete(`${subscriptionId}_alerts`);
    }

    logger.debug(`Cleaned up subscription: ${subscriptionId}`);
  }

  private startPeriodicUpdates(): void {
    // Global traffic status updates
    setInterval(() => {
      this.broadcastGlobalStatus();
    }, 60000); // Every minute

    // System health monitoring
    setInterval(() => {
      this.broadcastSystemHealth();
    }, 300000); // Every 5 minutes
  }

  private async broadcastGlobalStatus(): Promise<void> {
    try {
      const status = await this.getGlobalTrafficStatus();
      this.io.emit('system:status', status);
    } catch (error) {
      logger.error('Global status broadcast error:', error);
    }
  }

  private async broadcastSystemHealth(): Promise<void> {
    try {
      const health = {
        timestamp: new Date(),
        activeConnections: this.io.sockets.sockets.size,
        activeSubscriptions: this.activeSubscriptions.size,
        systemLoad: process.cpuUsage(),
        memoryUsage: process.memoryUsage()
      };

      this.io.emit('system:health', health);
    } catch (error) {
      logger.error('System health broadcast error:', error);
    }
  }

  private async getGlobalTrafficStatus(): Promise<any> {
    // Get overall city traffic status
    const totalIntersections = await Intersection.countDocuments();

    const congestionStats = await TrafficData.aggregate([
      {
        $match: {
          timestamp: { $gte: new Date(Date.now() - 15 * 60 * 1000) }
        }
      },
      {
        $group: {
          _id: null,
          avgCongestion: {
            $avg: {
              $switch: {
                branches: [
                  { case: { $eq: ['$congestionLevel', 'low'] }, then: 25 },
                  { case: { $eq: ['$congestionLevel', 'medium'] }, then: 50 },
                  { case: { $eq: ['$congestionLevel', 'high'] }, then: 75 },
                  { case: { $eq: ['$congestionLevel', 'severe'] }, then: 100 }
                ],
                default: 0
              }
            }
          },
          totalVehicles: { $sum: '$vehicleCount' },
          incidentCount: {
            $sum: { $cond: ['$incidentDetected', 1, 0] }
          }
        }
      }
    ]);

    return {
      totalIntersections,
      averageCongestion: congestionStats[0]?.avgCongestion || 0,
      totalVehicles: congestionStats[0]?.totalVehicles || 0,
      activeIncidents: congestionStats[0]?.incidentCount || 0,
      timestamp: new Date()
    };
  }

  // Public methods for external access
  public getActiveConnections(): number {
    return this.io.sockets.sockets.size;
  }

  public getActiveSubscriptions(): number {
    return this.activeSubscriptions.size;
  }

  public broadcastEmergency(intersectionId: string, emergencyData: any): void {
    this.broadcastTrafficUpdate({
      type: 'incident_alert',
      intersectionId,
      data: { ...emergencyData, priority: 'critical' },
      timestamp: new Date(),
      priority: 'critical'
    });
  }

  public broadcastSignalChange(intersectionId: string, signalData: any): void {
    this.broadcastTrafficUpdate({
      type: 'signal_change',
      intersectionId,
      data: signalData,
      timestamp: new Date(),
      priority: 'high'
    });
  }
}

// Export setup function
export const setupRealtime = (io: SocketServer): RealtimeTrafficService => {
  return new RealtimeTrafficService(io);
};
