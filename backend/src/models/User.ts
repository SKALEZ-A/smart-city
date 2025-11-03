import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  _id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'citizen' | 'operator' | 'admin' | 'super_admin';
  status: 'active' | 'inactive' | 'suspended' | 'pending_verification';
  permissions: string[];
  profile: {
    avatar?: string;
    phone?: string;
    address?: {
      street: string;
      city: string;
      state: string;
      zipCode: string;
      country: string;
    };
    dateOfBirth?: Date;
    gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
    occupation?: string;
  };
  preferences: {
    notifications: {
      email: boolean;
      push: boolean;
      sms: boolean;
      trafficAlerts: boolean;
      incidentAlerts: boolean;
      weatherAlerts: boolean;
      maintenanceAlerts: boolean;
    };
    units: {
      distance: 'km' | 'miles';
      temperature: 'celsius' | 'fahrenheit';
      time: '12h' | '24h';
    };
    language: string;
    theme: 'light' | 'dark' | 'auto';
  };
  authentication: {
    emailVerified: boolean;
    emailVerificationToken?: string;
    emailVerificationExpires?: Date;
    passwordResetToken?: string;
    passwordResetExpires?: Date;
    refreshTokens: string[];
    lastLogin?: Date;
    loginAttempts: number;
    lockUntil?: Date;
    twoFactorEnabled: boolean;
    twoFactorSecret?: string;
    backupCodes: string[];
  };
  activity: {
    lastActive: Date;
    totalSessions: number;
    favoriteRoutes: string[];
    reportedIncidents: number;
    contributedDataPoints: number;
  };
  metadata: {
    createdBy?: string;
    updatedBy?: string;
    source: 'registration' | 'admin_created' | 'social_login' | 'api_import';
    tags: string[];
    notes?: string;
  };
  comparePassword(candidatePassword: string): Promise<boolean>;
  isLocked(): boolean;
  incrementLoginAttempts(): Promise<void>;
  resetLoginAttempts(): Promise<void>;
  generateEmailVerificationToken(): string;
  generatePasswordResetToken(): string;
  addRefreshToken(token: string): Promise<void>;
  removeRefreshToken(token: string): Promise<void>;
  invalidateAllRefreshTokens(): Promise<void>;
  createdAt: Date;
  updatedAt: Date;
}

// User permissions by role
export const USER_PERMISSIONS = {
  citizen: [
    'traffic:read',
    'routes:read',
    'incidents:read',
    'incidents:create',
    'analytics:read_basic',
    'profile:read',
    'profile:update'
  ],
  operator: [
    'traffic:read',
    'traffic:create',
    'traffic:update',
    'routes:read',
    'routes:create',
    'incidents:read',
    'incidents:create',
    'incidents:update',
    'incidents:resolve',
    'analytics:read',
    'analytics:read_advanced',
    'iot:read',
    'profile:read',
    'profile:update'
  ],
  admin: [
    'traffic:*',
    'routes:*',
    'incidents:*',
    'analytics:*',
    'iot:*',
    'users:read',
    'users:create',
    'users:update',
    'users:delete',
    'admin:read',
    'admin:manage_system',
    'admin:manage_config',
    'profile:*'
  ],
  super_admin: [
    '*:*',
    'admin:full_access',
    'system:shutdown',
    'system:restart',
    'data:delete_all',
    'config:reset'
  ]
};

const userSchema = new Schema<IUser>({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    validate: {
      validator: function(email: string) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      },
      message: 'Please enter a valid email address'
    }
  },
  password: {
    type: String,
    required: function() {
      return this.authentication?.source !== 'social_login';
    },
    minlength: [8, 'Password must be at least 8 characters long'],
    validate: {
      validator: function(password: string) {
        // Only validate if password exists (for social login users)
        if (!password) return true;
        return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/.test(password);
      },
      message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    }
  },
  firstName: {
    type: String,
    required: true,
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: true,
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  role: {
    type: String,
    enum: ['citizen', 'operator', 'admin', 'super_admin'],
    default: 'citizen'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'pending_verification'],
    default: 'pending_verification'
  },
  permissions: [{
    type: String,
    enum: Object.values(USER_PERMISSIONS).flat()
  }],
  profile: {
    avatar: String,
    phone: {
      type: String,
      validate: {
        validator: function(phone: string) {
          return /^[\+]?[1-9][\d]{0,15}$/.test(phone);
        },
        message: 'Please enter a valid phone number'
      }
    },
    address: {
      street: { type: String, maxlength: 100 },
      city: { type: String, maxlength: 50 },
      state: { type: String, maxlength: 50 },
      zipCode: { type: String, maxlength: 20 },
      country: { type: String, maxlength: 50, default: 'USA' }
    },
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say']
    },
    occupation: { type: String, maxlength: 100 }
  },
  preferences: {
    notifications: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
      trafficAlerts: { type: Boolean, default: true },
      incidentAlerts: { type: Boolean, default: true },
      weatherAlerts: { type: Boolean, default: false },
      maintenanceAlerts: { type: Boolean, default: false }
    },
    units: {
      distance: { type: String, enum: ['km', 'miles'], default: 'km' },
      temperature: { type: String, enum: ['celsius', 'fahrenheit'], default: 'celsius' },
      time: { type: String, enum: ['12h', '24h'], default: '24h' }
    },
    language: { type: String, default: 'en', maxlength: 10 },
    theme: { type: String, enum: ['light', 'dark', 'auto'], default: 'auto' }
  },
  authentication: {
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: String,
    emailVerificationExpires: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
    refreshTokens: [{ type: String }],
    lastLogin: Date,
    loginAttempts: { type: Number, default: 0 },
    lockUntil: Date,
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: String,
    backupCodes: [{ type: String }]
  },
  activity: {
    lastActive: { type: Date, default: Date.now },
    totalSessions: { type: Number, default: 0 },
    favoriteRoutes: [{ type: String }],
    reportedIncidents: { type: Number, default: 0 },
    contributedDataPoints: { type: Number, default: 0 }
  },
  metadata: {
    createdBy: String,
    updatedBy: String,
    source: {
      type: String,
      enum: ['registration', 'admin_created', 'social_login', 'api_import'],
      default: 'registration'
    },
    tags: [{ type: String }],
    notes: { type: String, maxlength: 500 }
  }
}, {
  timestamps: true,
  collection: 'users'
});

// Indexes for performance
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ status: 1 });
userSchema.index({ 'authentication.lastLogin': -1 });
userSchema.index({ 'activity.lastActive': -1 });
userSchema.index({ 'profile.phone': 1 });
userSchema.index({ permissions: 1 });

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Set default permissions based on role
  if (this.isModified('role') || this.isNew) {
    this.permissions = USER_PERMISSIONS[this.role as keyof typeof USER_PERMISSIONS];
  }

  // Hash password if modified
  if (this.isModified('password') && this.password) {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
  }

  // Update lastActive on save
  this.activity.lastActive = new Date();

  next();
});

// Instance methods
userSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.isLocked = function(): boolean {
  return !!(this.authentication.lockUntil && this.authentication.lockUntil > new Date());
};

userSchema.methods.incrementLoginAttempts = async function(): Promise<void> {
  this.authentication.loginAttempts += 1;

  // Lock account after 5 failed attempts for 2 hours
  if (this.authentication.loginAttempts >= 5) {
    this.authentication.lockUntil = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours
  }

  await this.save();
};

userSchema.methods.resetLoginAttempts = async function(): Promise<void> {
  this.authentication.loginAttempts = 0;
  this.authentication.lockUntil = undefined;
  await this.save();
};

userSchema.methods.generateEmailVerificationToken = function(): string {
  const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  this.authentication.emailVerificationToken = token;
  this.authentication.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  return token;
};

userSchema.methods.generatePasswordResetToken = function(): string {
  const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  this.authentication.passwordResetToken = token;
  this.authentication.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  return token;
};

userSchema.methods.addRefreshToken = async function(token: string): Promise<void> {
  // Keep only the last 5 refresh tokens
  if (this.authentication.refreshTokens.length >= 5) {
    this.authentication.refreshTokens = this.authentication.refreshTokens.slice(-4);
  }
  this.authentication.refreshTokens.push(token);
  await this.save();
};

userSchema.methods.removeRefreshToken = async function(token: string): Promise<void> {
  this.authentication.refreshTokens = this.authentication.refreshTokens.filter(t => t !== token);
  await this.save();
};

userSchema.methods.invalidateAllRefreshTokens = async function(): Promise<void> {
  this.authentication.refreshTokens = [];
  await this.save();
};

// Static methods
userSchema.statics.findByEmail = function(email: string) {
  return this.findOne({ email: email.toLowerCase() });
};

userSchema.statics.findActiveUsers = function() {
  return this.find({ status: 'active' });
};

userSchema.statics.findUsersByRole = function(role: string) {
  return this.find({ role, status: 'active' });
};

// TTL index for email verification tokens (24 hours)
userSchema.index(
  { 'authentication.emailVerificationExpires': 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { 'authentication.emailVerificationExpires': { $exists: true } } }
);

// TTL index for password reset tokens (1 hour)
userSchema.index(
  { 'authentication.passwordResetExpires': 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { 'authentication.passwordResetExpires': { $exists: true } } }
);

// TTL index for account lock (automatically unlock after lock time)
userSchema.index(
  { 'authentication.lockUntil': 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { 'authentication.lockUntil': { $exists: true } } }
);

export const User = mongoose.model<IUser>('User', userSchema);

// Export permissions for use in other files
export { USER_PERMISSIONS };
