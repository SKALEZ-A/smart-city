import nodemailer from 'nodemailer';
import { User } from '../models/User';
import logger from '../utils/logger';

export interface NotificationOptions {
  type: 'email' | 'push' | 'sms' | 'webhook';
  title: string;
  message: string;
  recipients?: string[]; // User IDs or email addresses
  data?: any;
  priority?: 'low' | 'medium' | 'high';
  scheduledFor?: Date;
}

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

class NotificationService {
  private emailTransporter: any;

  constructor() {
    this.initializeEmailTransporter();
  }

  private initializeEmailTransporter() {
    this.emailTransporter = nodemailer.createTransporter({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      pool: true,
      maxConnections: 5,
      maxMessages: 100
    });

    // Verify connection
    this.emailTransporter.verify((error: any, success: any) => {
      if (error) {
        logger.error('Email transporter verification failed:', error);
      } else {
        logger.info('Email transporter is ready to send messages');
      }
    });
  }

  async sendNotification(options: NotificationOptions): Promise<any> {
    try {
      const results = [];

      switch (options.type) {
        case 'email':
          results.push(await this.sendEmailNotification(options));
          break;
        case 'push':
          results.push(await this.sendPushNotification(options));
          break;
        case 'sms':
          results.push(await this.sendSMSNotification(options));
          break;
        case 'webhook':
          results.push(await this.sendWebhookNotification(options));
          break;
        default:
          throw new Error(`Unsupported notification type: ${options.type}`);
      }

      logger.info(`Notification sent: ${options.type} - ${options.title}`);
      return results;

    } catch (error) {
      logger.error('Notification send failed:', error);
      throw error;
    }
  }

  private async sendEmailNotification(options: NotificationOptions): Promise<any> {
    if (!options.recipients || options.recipients.length === 0) {
      throw new Error('No recipients specified for email notification');
    }

    // Get user emails if recipients are user IDs
    let emailAddresses = options.recipients;

    if (options.recipients.every(recipient => recipient.match(/^[0-9a-fA-F]{24}$/))) {
      // Recipients are user IDs, get their emails
      const users = await User.find({
        _id: { $in: options.recipients },
        'preferences.notifications.email': true
      }).select('email');

      emailAddresses = users.map(user => user.email);
    }

    if (emailAddresses.length === 0) {
      logger.warn('No valid email recipients found');
      return { success: false, message: 'No valid recipients' };
    }

    const emailOptions: EmailOptions = {
      to: emailAddresses,
      subject: options.title,
      html: this.generateEmailHTML(options),
      text: this.generateEmailText(options)
    };

    try {
      const result = await this.emailTransporter.sendMail(emailOptions);
      return {
        success: true,
        messageId: result.messageId,
        recipients: emailAddresses.length
      };
    } catch (error) {
      logger.error('Email send failed:', error);
      return {
        success: false,
        error: error.message,
        recipients: emailAddresses
      };
    }
  }

  private async sendPushNotification(options: NotificationOptions): Promise<any> {
    // Implementation for push notifications (e.g., Firebase, OneSignal)
    // This would integrate with a push notification service

    if (!options.recipients || options.recipients.length === 0) {
      throw new Error('No recipients specified for push notification');
    }

    // Mock implementation - in production, integrate with FCM, APNs, etc.
    logger.info(`Push notification would be sent: ${options.title}`);

    return {
      success: true,
      recipients: options.recipients.length,
      message: 'Push notification queued'
    };
  }

  private async sendSMSNotification(options: NotificationOptions): Promise<any> {
    // Implementation for SMS notifications (e.g., Twilio, AWS SNS)
    // This would integrate with an SMS service

    if (!options.recipients || options.recipients.length === 0) {
      throw new Error('No recipients specified for SMS notification');
    }

    // Mock implementation - in production, integrate with SMS provider
    logger.info(`SMS notification would be sent: ${options.title}`);

    return {
      success: true,
      recipients: options.recipients.length,
      message: 'SMS notification queued'
    };
  }

  private async sendWebhookNotification(options: NotificationOptions): Promise<any> {
    // Implementation for webhook notifications
    // This would send HTTP POST requests to configured webhooks

    const webhooks = process.env.WEBHOOK_URLS?.split(',') || [];

    if (webhooks.length === 0) {
      logger.warn('No webhook URLs configured');
      return { success: false, message: 'No webhooks configured' };
    }

    const results = [];

    for (const webhookUrl of webhooks) {
      try {
        const response = await fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Webhook-Source': 'smart-city-traffic',
            'X-Notification-Type': options.type
          },
          body: JSON.stringify({
            title: options.title,
            message: options.message,
            data: options.data,
            timestamp: new Date().toISOString(),
            priority: options.priority
          })
        });

        results.push({
          url: webhookUrl,
          success: response.ok,
          statusCode: response.status
        });

      } catch (error) {
        results.push({
          url: webhookUrl,
          success: false,
          error: error.message
        });
      }
    }

    return {
      success: results.some(r => r.success),
      results
    };
  }

  private generateEmailHTML(options: NotificationOptions): string {
    const priorityColor = {
      low: '#28a745',
      medium: '#ffc107',
      high: '#dc3545'
    }[options.priority || 'medium'];

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${options.title}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: ${priorityColor}; color: white; padding: 20px; border-radius: 5px 5px 0 0; }
            .content { background-color: #f8f9fa; padding: 20px; border-radius: 0 0 5px 5px; }
            .footer { margin-top: 20px; font-size: 12px; color: #666; }
            .priority { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${options.title}</h1>
              <span class="priority" style="background-color: rgba(255,255,255,0.2);">
                ${options.priority?.toUpperCase() || 'MEDIUM'} PRIORITY
              </span>
            </div>
            <div class="content">
              <p>${options.message}</p>
              ${options.data ? `<pre>${JSON.stringify(options.data, null, 2)}</pre>` : ''}
            </div>
            <div class="footer">
              <p>This notification was sent by Smart City Traffic Optimizer</p>
              <p>If you no longer wish to receive these notifications, please update your preferences in your account settings.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private generateEmailText(options: NotificationOptions): string {
    return `
SMART CITY TRAFFIC OPTIMIZER NOTIFICATION

${options.title}

${options.message}

${options.data ? `Data: ${JSON.stringify(options.data, null, 2)}` : ''}

Priority: ${options.priority?.toUpperCase() || 'MEDIUM'}

This notification was sent automatically by the Smart City Traffic Optimizer system.
If you have questions, please contact support.
    `.trim();
  }

  async sendBulkNotification(options: NotificationOptions & { userGroups?: string[] }): Promise<any> {
    let recipients: string[] = [];

    if (options.recipients) {
      recipients = options.recipients;
    } else if (options.userGroups) {
      // Get users by groups
      const query: any = {};

      if (options.userGroups.includes('operators')) {
        query.role = { $in: ['operator', 'admin', 'super_admin'] };
      }

      if (options.userGroups.includes('citizens')) {
        query.role = 'citizen';
      }

      if (options.userGroups.includes('all')) {
        // All active users
      }

      query.status = 'active';

      const users = await User.find(query).select('_id');
      recipients = users.map(user => user._id.toString());
    }

    if (recipients.length === 0) {
      throw new Error('No recipients found for bulk notification');
    }

    // Split into batches to avoid overwhelming the system
    const batchSize = 100;
    const results = [];

    for (let i = 0; i < recipients.length; i += batchSize) {
      const batch = recipients.slice(i, i + batchSize);

      try {
        const result = await this.sendNotification({
          ...options,
          recipients: batch
        });
        results.push(result);
      } catch (error) {
        logger.error(`Bulk notification batch failed:`, error);
        results.push({ error: error.message, batch: i / batchSize + 1 });
      }

      // Small delay between batches
      if (i + batchSize < recipients.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    return {
      success: true,
      totalRecipients: recipients.length,
      batchesSent: results.length,
      results
    };
  }

  async sendScheduledNotification(options: NotificationOptions): Promise<any> {
    if (!options.scheduledFor) {
      throw new Error('Scheduled time is required for scheduled notifications');
    }

    const delay = options.scheduledFor.getTime() - Date.now();

    if (delay <= 0) {
      throw new Error('Scheduled time must be in the future');
    }

    // Schedule the notification
    setTimeout(async () => {
      try {
        await this.sendNotification(options);
        logger.info(`Scheduled notification sent: ${options.title}`);
      } catch (error) {
        logger.error('Scheduled notification failed:', error);
      }
    }, delay);

    return {
      success: true,
      scheduledFor: options.scheduledFor,
      delayMinutes: Math.round(delay / (1000 * 60))
    };
  }

  async getNotificationHistory(userId: string, limit: number = 50): Promise<any[]> {
    // This would query a notification history collection
    // For now, return mock data
    return [
      {
        id: 'notif_001',
        type: 'email',
        title: 'Traffic Alert',
        message: 'Heavy congestion detected on Main Street',
        sentAt: new Date(Date.now() - 3600000),
        status: 'delivered'
      }
    ].slice(0, limit);
  }

  async updateUserNotificationPreferences(userId: string, preferences: any): Promise<any> {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    user.preferences.notifications = {
      ...user.preferences.notifications,
      ...preferences
    };

    await user.save();

    return {
      success: true,
      preferences: user.preferences.notifications
    };
  }

  // Template-based notifications
  async sendTemplatedNotification(
    template: string,
    data: any,
    recipients: string[],
    type: 'email' | 'push' | 'sms' = 'email'
  ): Promise<any> {
    const templates = {
      incident_alert: {
        title: '🚨 Traffic Incident Alert',
        message: `A ${data.severity} incident has been reported: ${data.description}. Location: ${data.location}`
      },
      traffic_update: {
        title: '🚦 Traffic Update',
        message: `Traffic conditions have changed. Current congestion: ${data.congestionLevel}%`
      },
      maintenance_alert: {
        title: '🔧 System Maintenance',
        message: `Scheduled maintenance ${data.type} will begin at ${data.startTime}`
      },
      emergency_broadcast: {
        title: '🚨 EMERGENCY ALERT',
        message: data.message
      }
    };

    const templateData = templates[template as keyof typeof templates];
    if (!templateData) {
      throw new Error(`Template ${template} not found`);
    }

    return this.sendNotification({
      type,
      title: templateData.title,
      message: templateData.message,
      recipients,
      data,
      priority: data.priority || 'medium'
    });
  }

  // Notification analytics
  async getNotificationAnalytics(startDate: Date, endDate: Date): Promise<any> {
    // This would aggregate notification metrics from a logging system
    return {
      totalSent: 1250,
      byType: {
        email: 800,
        push: 350,
        sms: 100
      },
      deliveryRate: 94.5,
      openRate: 68.2,
      period: { startDate, endDate }
    };
  }
}

// Email sending utility function (for backward compatibility)
export async function sendEmail(options: EmailOptions): Promise<any> {
  const notificationService = new NotificationService();

  return notificationService.sendNotification({
    type: 'email',
    title: options.subject,
    message: options.text || options.html.replace(/<[^>]*>/g, ''),
    recipients: Array.isArray(options.to) ? options.to : [options.to],
    data: { html: options.html, attachments: options.attachments }
  });
}

// Create singleton instance
const notificationService = new NotificationService();

export default notificationService;
export { notificationService as NotificationService };
