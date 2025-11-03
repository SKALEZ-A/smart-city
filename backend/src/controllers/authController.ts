import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { generateToken, generateRefreshToken, verifyRefreshToken } from '../middleware/auth';
import { AuthenticatedRequest } from '../middleware/auth';
import { createError, asyncHandler } from '../middleware/errorHandler';
import logger from '../utils/logger';
import { sendEmail } from '../services/notificationService';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, firstName, lastName, role, organization } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: 'User with this email already exists',
      code: 'USER_EXISTS'
    });
  }

  // Create new user
  const user = new User({
    email: email.toLowerCase(),
    password,
    firstName,
    lastName,
    role: role || 'citizen',
    organization,
    status: 'pending_verification',
    preferences: {
      notifications: {
        email: true,
        push: true,
        sms: false
      }
    }
  });

  await user.save();

  // Generate email verification token
  const verificationToken = user.generateEmailVerificationToken();

  // Send verification email
  try {
    await sendEmail({
      to: user.email,
      subject: 'Verify Your Smart City Traffic Account',
      html: `
        <h2>Welcome to Smart City Traffic Optimizer!</h2>
        <p>Please verify your email address by clicking the link below:</p>
        <a href="${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}">Verify Email</a>
        <p>This link will expire in 24 hours.</p>
      `
    });
  } catch (error) {
    logger.error('Failed to send verification email:', error);
  }

  // Return user data (without password)
  const userResponse = {
    id: user._id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt
  };

  res.status(201).json({
    success: true,
    message: 'User registered successfully. Please check your email to verify your account.',
    data: userResponse
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Find user by email
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
      code: 'INVALID_CREDENTIALS'
    });
  }

  // Check if account is locked
  if (user.isLocked()) {
    return res.status(423).json({
      success: false,
      message: 'Account is temporarily locked due to too many failed login attempts',
      code: 'ACCOUNT_LOCKED',
      retryAfter: Math.ceil((user.authentication.lockUntil!.getTime() - Date.now()) / 1000)
    });
  }

  // Check if account is active
  if (user.status !== 'active') {
    if (user.status === 'pending_verification') {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email address before logging in',
        code: 'EMAIL_NOT_VERIFIED'
      });
    }

    return res.status(403).json({
      success: false,
      message: 'Account is not active',
      code: 'ACCOUNT_INACTIVE'
    });
  }

  // Verify password
  const isValidPassword = await user.comparePassword(password);
  if (!isValidPassword) {
    await user.incrementLoginAttempts();
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
      code: 'INVALID_CREDENTIALS'
    });
  }

  // Reset login attempts on successful login
  await user.resetLoginAttempts();

  // Update last login
  user.authentication.lastLogin = new Date();
  await user.save();

  // Generate tokens
  const accessToken = generateToken(user._id.toString());
  const refreshToken = generateRefreshToken(user._id.toString());

  // Store refresh token
  await user.addRefreshToken(refreshToken);

  // Set refresh token in httpOnly cookie
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });

  // Return user data and access token
  const userResponse = {
    id: user._id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    permissions: user.permissions,
    profile: user.profile,
    preferences: user.preferences
  };

  logger.info(`User ${user.email} logged in successfully`);

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: userResponse,
      accessToken,
      expiresIn: process.env.JWT_EXPIRE || '24h'
    }
  });
});

export const logout = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { refreshToken } = req.cookies;
  const user = req.user;

  if (user && refreshToken) {
    // Remove refresh token from user's tokens
    const userDoc = await User.findById(user.id);
    if (userDoc) {
      await userDoc.removeRefreshToken(refreshToken);
    }
  }

  // Clear refresh token cookie
  res.clearCookie('refreshToken');

  logger.info(`User ${user?.email || 'unknown'} logged out`);

  res.json({
    success: true,
    message: 'Logout successful'
  });
});

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.cookies;

  if (!refreshToken) {
    return res.status(401).json({
      success: false,
      message: 'Refresh token is required',
      code: 'REFRESH_TOKEN_MISSING'
    });
  }

  try {
    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    // Find user
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token',
        code: 'INVALID_REFRESH_TOKEN'
      });
    }

    // Check if refresh token is still valid for this user
    if (!user.authentication.refreshTokens.includes(refreshToken)) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token has been revoked',
        code: 'REFRESH_TOKEN_REVOKED'
      });
    }

    // Generate new tokens
    const newAccessToken = generateToken(user._id.toString());
    const newRefreshToken = generateRefreshToken(user._id.toString());

    // Replace old refresh token with new one
    await user.removeRefreshToken(refreshToken);
    await user.addRefreshToken(newRefreshToken);

    // Set new refresh token in cookie
    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        accessToken: newAccessToken,
        expiresIn: process.env.JWT_EXPIRE || '24h'
      }
    });

  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Invalid refresh token',
      code: 'INVALID_REFRESH_TOKEN'
    });
  }
});

export const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({
      success: false,
      message: 'Verification token is required',
      code: 'TOKEN_MISSING'
    });
  }

  // Find user with valid verification token
  const user = await User.findOne({
    'authentication.emailVerificationToken': token,
    'authentication.emailVerificationExpires': { $gt: new Date() }
  });

  if (!user) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or expired verification token',
      code: 'INVALID_TOKEN'
    });
  }

  // Update user status
  user.status = 'active';
  user.authentication.emailVerified = true;
  user.authentication.emailVerificationToken = undefined;
  user.authentication.emailVerificationExpires = undefined;

  await user.save();

  logger.info(`User ${user.email} verified their email`);

  res.json({
    success: true,
    message: 'Email verified successfully. You can now log in to your account.'
  });
});

export const resendVerification = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Don't reveal if email exists or not for security
    return res.json({
      success: true,
      message: 'If an account with this email exists, a verification email has been sent.'
    });
  }

  if (user.authentication.emailVerified) {
    return res.status(400).json({
      success: false,
      message: 'Email is already verified',
      code: 'ALREADY_VERIFIED'
    });
  }

  // Generate new verification token
  const verificationToken = user.generateEmailVerificationToken();
  await user.save();

  // Send verification email
  try {
    await sendEmail({
      to: user.email,
      subject: 'Verify Your Smart City Traffic Account',
      html: `
        <h2>Email Verification</h2>
        <p>Please verify your email address by clicking the link below:</p>
        <a href="${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}">Verify Email</a>
        <p>This link will expire in 24 hours.</p>
      `
    });
  } catch (error) {
    logger.error('Failed to send verification email:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send verification email',
      code: 'EMAIL_SEND_FAILED'
    });
  }

  res.json({
    success: true,
    message: 'Verification email sent successfully'
  });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Don't reveal if email exists or not for security
    return res.json({
      success: true,
      message: 'If an account with this email exists, a password reset email has been sent.'
    });
  }

  // Generate password reset token
  const resetToken = user.generatePasswordResetToken();
  await user.save();

  // Send password reset email
  try {
    await sendEmail({
      to: user.email,
      subject: 'Reset Your Smart City Traffic Password',
      html: `
        <h2>Password Reset</h2>
        <p>You requested a password reset. Click the link below to reset your password:</p>
        <a href="${process.env.FRONTEND_URL}/reset-password?token=${resetToken}">Reset Password</a>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request this, please ignore this email.</p>
      `
    });
  } catch (error) {
    logger.error('Failed to send password reset email:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send password reset email',
      code: 'EMAIL_SEND_FAILED'
    });
  }

  res.json({
    success: true,
    message: 'Password reset email sent successfully'
  });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, newPassword } = req.body;

  if (!token || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Token and new password are required',
      code: 'MISSING_FIELDS'
    });
  }

  // Find user with valid reset token
  const user = await User.findOne({
    'authentication.passwordResetToken': token,
    'authentication.passwordResetExpires': { $gt: new Date() }
  });

  if (!user) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or expired reset token',
      code: 'INVALID_TOKEN'
    });
  }

  // Update password
  user.password = newPassword;
  user.authentication.passwordResetToken = undefined;
  user.authentication.passwordResetExpires = undefined;

  // Invalidate all refresh tokens for security
  await user.invalidateAllRefreshTokens();

  await user.save();

  logger.info(`User ${user.email} reset their password`);

  res.json({
    success: true,
    message: 'Password reset successfully. Please log in with your new password.'
  });
});

export const changePassword = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const user = req.user;

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
      code: 'AUTH_REQUIRED'
    });
  }

  const userDoc = await User.findById(user.id);
  if (!userDoc) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
      code: 'USER_NOT_FOUND'
    });
  }

  // Verify current password
  const isValidPassword = await userDoc.comparePassword(currentPassword);
  if (!isValidPassword) {
    return res.status(400).json({
      success: false,
      message: 'Current password is incorrect',
      code: 'INVALID_CURRENT_PASSWORD'
    });
  }

  // Update password
  userDoc.password = newPassword;

  // Invalidate all refresh tokens for security
  await userDoc.invalidateAllRefreshTokens();

  await userDoc.save();

  logger.info(`User ${user.email} changed their password`);

  res.json({
    success: true,
    message: 'Password changed successfully. Please log in again with your new password.'
  });
});

export const getProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = req.user;

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
      code: 'AUTH_REQUIRED'
    });
  }

  const userDoc = await User.findById(user.id).select('-password -authentication.refreshTokens');
  if (!userDoc) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
      code: 'USER_NOT_FOUND'
    });
  }

  res.json({
    success: true,
    data: userDoc
  });
});

export const updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = req.user;
  const updates = req.body;

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
      code: 'AUTH_REQUIRED'
    });
  }

  // Fields that are not allowed to be updated directly
  const restrictedFields = [
    'password', 'email', 'role', 'status', 'permissions',
    'authentication', 'activity', 'metadata'
  ];

  // Remove restricted fields from updates
  restrictedFields.forEach(field => delete updates[field]);

  const userDoc = await User.findByIdAndUpdate(
    user.id,
    {
      ...updates,
      'metadata.updatedBy': user.id
    },
    { new: true, runValidators: true }
  ).select('-password -authentication.refreshTokens');

  if (!userDoc) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
      code: 'USER_NOT_FOUND'
    });
  }

  logger.info(`User ${user.email} updated their profile`);

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: userDoc
  });
});

export const getUsers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { page = 1, limit = 10, role, status, search } = req.query;

  // Build query
  const query: any = {};

  if (role) query.role = role;
  if (status) query.status = status;
  if (search) {
    query.$or = [
      { firstName: new RegExp(search as string, 'i') },
      { lastName: new RegExp(search as string, 'i') },
      { email: new RegExp(search as string, 'i') }
    ];
  }

  const users = await User.find(query)
    .select('-password -authentication.refreshTokens')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit as string))
    .skip((parseInt(page as string) - 1) * parseInt(limit as string));

  const total = await User.countDocuments(query);

  res.json({
    success: true,
    data: users,
    pagination: {
      page: parseInt(page as string),
      limit: parseInt(limit as string),
      total,
      pages: Math.ceil(total / parseInt(limit as string))
    }
  });
});

export const getUserById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const user = await User.findById(id).select('-password -authentication.refreshTokens');
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
      code: 'USER_NOT_FOUND'
    });
  }

  res.json({
    success: true,
    data: user
  });
});

export const updateUser = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const updates = req.body;
  const currentUser = req.user;

  // Users can only update their own profile unless they're admin/super_admin
  if (currentUser?.id !== id && !['admin', 'super_admin'].includes(currentUser?.role || '')) {
    return res.status(403).json({
      success: false,
      message: 'You can only update your own profile',
      code: 'INSUFFICIENT_PERMISSIONS'
    });
  }

  // Only admins can update sensitive fields
  if (!['admin', 'super_admin'].includes(currentUser?.role || '')) {
    const restrictedFields = ['role', 'status', 'permissions', 'authentication', 'metadata'];
    restrictedFields.forEach(field => delete updates[field]);
  }

  const user = await User.findByIdAndUpdate(
    id,
    {
      ...updates,
      'metadata.updatedBy': currentUser?.id
    },
    { new: true, runValidators: true }
  ).select('-password -authentication.refreshTokens');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
      code: 'USER_NOT_FOUND'
    });
  }

  logger.info(`User ${user.email} was updated by ${currentUser?.email}`);

  res.json({
    success: true,
    message: 'User updated successfully',
    data: user
  });
});

export const deleteUser = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const currentUser = req.user;

  // Users cannot delete themselves
  if (currentUser?.id === id) {
    return res.status(400).json({
      success: false,
      message: 'You cannot delete your own account',
      code: 'CANNOT_DELETE_SELF'
    });
  }

  // Only admins can delete users
  if (!['admin', 'super_admin'].includes(currentUser?.role || '')) {
    return res.status(403).json({
      success: false,
      message: 'Insufficient permissions to delete users',
      code: 'INSUFFICIENT_PERMISSIONS'
    });
  }

  const user = await User.findByIdAndDelete(id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
      code: 'USER_NOT_FOUND'
    });
  }

  logger.info(`User ${user.email} was deleted by ${currentUser?.email}`);

  res.json({
    success: true,
    message: 'User deleted successfully'
  });
});
