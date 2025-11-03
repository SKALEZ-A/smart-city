// User management and authentication type definitions
export type UserRole = 'admin' | 'operator' | 'analyst' | 'viewer' | 'api_user' | 'maintainer' | 'emergency_responder' | 'citizen';

export type UserStatus = 'active' | 'inactive' | 'suspended' | 'pending' | 'locked' | 'deleted';

export type AuthenticationMethod = 'password' | 'oauth' | 'saml' | 'ldap' | 'certificate' | 'biometric' | 'mfa';

export type PermissionLevel = 'read' | 'write' | 'delete' | 'admin' | 'super_admin';

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  avatar?: string;
  role: UserRole;
  status: UserStatus;
  organization?: string;
  department?: string;
  jobTitle?: string;
  phone?: string;
  timezone: string;
  language: string;
  preferences: UserPreferences;
  authentication: AuthenticationInfo;
  profile: UserProfile;
  permissions: Permission[];
  groups: string[]; // group IDs
  lastLogin?: Date;
  lastActivity?: Date;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  notifications: {
    email: boolean;
    sms: boolean;
    push: boolean;
    alerts: {
      traffic: boolean;
      incidents: boolean;
      maintenance: boolean;
      system: boolean;
    };
    frequency: 'immediate' | 'hourly' | 'daily' | 'weekly';
  };
  dashboard: {
    defaultView: string;
    widgets: string[];
    layout: Record<string, any>;
  };
  reports: {
    format: string;
    schedule: string;
    recipients: string[];
  };
  units: {
    distance: 'metric' | 'imperial';
    speed: 'kmh' | 'mph';
    temperature: 'celsius' | 'fahrenheit';
  };
  accessibility: {
    fontSize: 'small' | 'medium' | 'large';
    highContrast: boolean;
    screenReader: boolean;
  };
}

export interface AuthenticationInfo {
  method: AuthenticationMethod;
  passwordHash?: string;
  passwordSalt?: string;
  passwordChangedAt?: Date;
  mfaEnabled: boolean;
  mfaMethod?: 'app' | 'sms' | 'email' | 'hardware';
  mfaSecret?: string;
  oauthProviders: {
    google?: string;
    github?: string;
    microsoft?: string;
    facebook?: string;
  };
  sessions: UserSession[];
  failedLoginAttempts: number;
  lockedUntil?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
}

export interface UserSession {
  id: string;
  userId: string;
  token: string;
  refreshToken: string;
  ipAddress: string;
  userAgent: string;
  device: string;
  location?: {
    country: string;
    city: string;
    latitude: number;
    longitude: number;
  };
  createdAt: Date;
  expiresAt: Date;
  lastActivity: Date;
  isActive: boolean;
}

export interface UserProfile {
  bio?: string;
  website?: string;
  socialLinks: {
    linkedin?: string;
    twitter?: string;
    github?: string;
  };
  skills: string[];
  certifications: {
    name: string;
    issuer: string;
    issuedAt: Date;
    expiresAt?: Date;
  }[];
  experience: {
    company: string;
    position: string;
    startDate: Date;
    endDate?: Date;
    description: string;
  }[];
  education: {
    institution: string;
    degree: string;
    field: string;
    startDate: Date;
    endDate?: Date;
  }[];
  interests: string[];
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
    email: string;
  };
}

export interface Permission {
  id: string;
  resource: string; // e.g., 'traffic:intersections', 'analytics:reports'
  action: PermissionLevel;
  conditions?: Record<string, any>; // e.g., { 'organization': 'city_dept' }
  grantedAt: Date;
  grantedBy: string;
  expiresAt?: Date;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  hierarchy: number; // role level for inheritance
  organization?: string;
  isSystemRole: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  type: 'department' | 'team' | 'project' | 'location' | 'custom';
  members: string[]; // user IDs
  roles: string[]; // role IDs
  permissions: Permission[];
  parentGroup?: string;
  organization: string;
  metadata: {
    createdAt: Date;
    updatedAt: Date;
    createdBy: string;
  };
}

export interface Organization {
  id: string;
  name: string;
  type: 'government' | 'private' | 'non_profit' | 'academic' | 'international';
  domain: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  contact: {
    phone: string;
    email: string;
    website?: string;
  };
  settings: {
    timezone: string;
    currency: string;
    language: string;
    branding: {
      logo?: string;
      colors: Record<string, string>;
      theme: string;
    };
  };
  features: {
    trafficManagement: boolean;
    analytics: boolean;
    iotMonitoring: boolean;
    citizenPortal: boolean;
    emergencyResponse: boolean;
  };
  limits: {
    users: number;
    devices: number;
    storage: number; // GB
    apiCalls: number; // per month
  };
  billing: {
    plan: string;
    status: 'active' | 'suspended' | 'cancelled';
    nextBilling: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface UserActivity {
  id: string;
  userId: string;
  action: string; // e.g., 'login', 'view_dashboard', 'create_report'
  resource: string;
  resourceId?: string;
  details: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  location?: {
    latitude: number;
    longitude: number;
    city: string;
    country: string;
  };
  timestamp: Date;
  sessionId: string;
  success: boolean;
  errorMessage?: string;
}

export interface AuditLog {
  id: string;
  timestamp: Date;
  userId?: string;
  action: string;
  resource: string;
  resourceId: string;
  before?: any;
  after?: any;
  ipAddress: string;
  userAgent: string;
  metadata: Record<string, any>;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'authentication' | 'authorization' | 'data_access' | 'data_modification' | 'system' | 'security';
}

export interface UserNotification {
  id: string;
  userId: string;
  type: 'alert' | 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  data?: Record<string, any>;
  read: boolean;
  readAt?: Date;
  actionRequired: boolean;
  actionUrl?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  expiresAt?: Date;
  channels: ('email' | 'sms' | 'push' | 'in_app')[];
  createdAt: Date;
}

export interface Invitation {
  id: string;
  email: string;
  role: UserRole;
  organization: string;
  invitedBy: string;
  token: string;
  expiresAt: Date;
  status: 'pending' | 'accepted' | 'expired' | 'cancelled';
  acceptedAt?: Date;
  acceptedBy?: string;
  metadata: {
    message?: string;
    departments?: string[];
    customPermissions?: Permission[];
  };
}

export interface PasswordPolicy {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSymbols: boolean;
  preventReuse: number; // number of previous passwords to prevent
  maxAge: number; // days
  warnBeforeExpiry: number; // days
  lockoutAfter: number; // failed attempts
  lockoutDuration: number; // minutes
  resetTokenExpiry: number; // hours
}

export interface SecuritySettings {
  passwordPolicy: PasswordPolicy;
  sessionTimeout: number; // minutes
  mfaRequired: boolean;
  ipWhitelist: string[];
  deviceRestrictions: {
    allowedTypes: string[];
    requireRegistration: boolean;
    maxDevices: number;
  };
  auditLogging: {
    enabled: boolean;
    retention: number; // days
    sensitiveActions: string[];
  };
  encryption: {
    dataAtRest: boolean;
    dataInTransit: boolean;
    keyRotation: number; // days
  };
}

export interface UserOnboarding {
  userId: string;
  steps: OnboardingStep[];
  currentStep: number;
  completed: boolean;
  startedAt: Date;
  completedAt?: Date;
  skippedSteps: number[];
}

export interface OnboardingStep {
  id: number;
  title: string;
  description: string;
  type: 'tutorial' | 'setup' | 'configuration' | 'training';
  required: boolean;
  completed: boolean;
  completedAt?: Date;
  content: {
    text?: string;
    video?: string;
    interactive?: Record<string, any>;
  };
  nextSteps: number[];
  prerequisites: number[];
}
