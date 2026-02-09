/**
 * Authentication Service
 * Handles user registration, email verification, JWT tokens, and password management
 */

import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import * as usersRepo from '../repositories/users.js';
import { query } from '../database.js';
import { logger } from '../index.js';

// Configuration
const JWT_SECRET = process.env.JWT_SECRET || 'shipwrecks-dev-secret-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const BCRYPT_ROUNDS = 12;
const VERIFICATION_TOKEN_EXPIRES = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Generate a secure random token
 */
function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Generate JWT token for authenticated user
 */
export function generateJWT(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      isAdmin: user.is_admin || false
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * Verify JWT token
 */
export function verifyJWT(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * Hash a password
 */
export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Compare password with hash
 */
export async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/**
 * Register a new user
 * @param {Object} userData - { email, password, displayName }
 * @returns {Object} - { user, verificationToken }
 */
export async function registerUser({ email, password, displayName }) {
  // Normalize email
  const normalizedEmail = email.toLowerCase().trim();

  // Check if user already exists
  const existingUser = await usersRepo.findByUsername(normalizedEmail);
  if (existingUser) {
    throw new Error('EMAIL_EXISTS');
  }

  // Hash password
  const passwordHash = await hashPassword(password);

  // Generate verification token
  const verificationToken = generateToken();
  const verificationExpires = new Date(Date.now() + VERIFICATION_TOKEN_EXPIRES);

  // Generate user ID
  const userId = crypto.randomUUID();

  // Create user with email_verified = false
  const result = await query(
    `INSERT INTO users (
      id, username, password_hash, display_name, email,
      email_verified, verification_token, verification_expires,
      group_id, is_admin
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING id, username, display_name, email, email_verified, created_at`,
    [
      userId,
      normalizedEmail,
      passwordHash,
      displayName || normalizedEmail.split('@')[0],
      normalizedEmail,
      false,
      verificationToken,
      verificationExpires,
      'group-default',
      false
    ]
  );

  return {
    user: result.rows[0],
    verificationToken
  };
}

/**
 * Verify user email with token
 */
export async function verifyEmail(token) {
  // Find user with this verification token
  const result = await query(
    `SELECT * FROM users
     WHERE verification_token = $1
     AND verification_expires > NOW()
     AND email_verified = false`,
    [token]
  );

  if (result.rows.length === 0) {
    throw new Error('INVALID_TOKEN');
  }

  const user = result.rows[0];

  // Update user as verified
  await query(
    `UPDATE users
     SET email_verified = true,
         verification_token = NULL,
         verification_expires = NULL,
         updated_at = NOW()
     WHERE id = $1`,
    [user.id]
  );

  return {
    id: user.id,
    email: user.email,
    displayName: user.display_name
  };
}

/**
 * Authenticate user with email and password
 */
export async function authenticateUser(email, password) {
  const normalizedEmail = email.toLowerCase().trim();

  // Find user by email/username
  const user = await usersRepo.findByUsername(normalizedEmail);

  if (!user) {
    throw new Error('INVALID_CREDENTIALS');
  }

  // Check if email is verified
  if (!user.email_verified) {
    throw new Error('EMAIL_NOT_VERIFIED');
  }

  // Verify password
  const isValid = await comparePassword(password, user.password_hash);

  if (!isValid) {
    throw new Error('INVALID_CREDENTIALS');
  }

  // Generate JWT
  const token = generateJWT(user);

  return {
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.display_name,
      groupId: user.group_id,
      isAdmin: user.is_admin || false,
      avatarUrl: user.avatar_url,
      bio: user.bio
    },
    token
  };
}

/**
 * Request password reset
 */
export async function requestPasswordReset(email) {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await usersRepo.findByUsername(normalizedEmail);

  if (!user) {
    // Don't reveal if email exists
    return { success: true };
  }

  const resetToken = generateToken();
  const resetExpires = new Date(Date.now() + VERIFICATION_TOKEN_EXPIRES);

  await query(
    `UPDATE users
     SET reset_token = $1,
         reset_expires = $2,
         updated_at = NOW()
     WHERE id = $3`,
    [resetToken, resetExpires, user.id]
  );

  return {
    success: true,
    resetToken,
    email: user.email
  };
}

/**
 * Reset password with token
 */
export async function resetPassword(token, newPassword) {
  const result = await query(
    `SELECT * FROM users
     WHERE reset_token = $1
     AND reset_expires > NOW()`,
    [token]
  );

  if (result.rows.length === 0) {
    throw new Error('INVALID_TOKEN');
  }

  const user = result.rows[0];
  const passwordHash = await hashPassword(newPassword);

  await query(
    `UPDATE users
     SET password_hash = $1,
         reset_token = NULL,
         reset_expires = NULL,
         updated_at = NOW()
     WHERE id = $2`,
    [passwordHash, user.id]
  );

  return { success: true };
}

/**
 * Resend verification email
 */
export async function resendVerification(email) {
  const normalizedEmail = email.toLowerCase().trim();

  const result = await query(
    `SELECT * FROM users WHERE email = $1 AND email_verified = false`,
    [normalizedEmail]
  );

  if (result.rows.length === 0) {
    throw new Error('USER_NOT_FOUND');
  }

  const user = result.rows[0];
  const verificationToken = generateToken();
  const verificationExpires = new Date(Date.now() + VERIFICATION_TOKEN_EXPIRES);

  await query(
    `UPDATE users
     SET verification_token = $1,
         verification_expires = $2,
         updated_at = NOW()
     WHERE id = $3`,
    [verificationToken, verificationExpires, user.id]
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.display_name
    },
    verificationToken
  };
}

/**
 * Get user by ID
 */
export async function getUserById(userId) {
  const user = await usersRepo.findById(userId);

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.display_name,
    groupId: user.group_id,
    isAdmin: user.is_admin || false,
    emailVerified: user.email_verified,
    avatarUrl: user.avatar_url,
    bio: user.bio
  };
}

export default {
  registerUser,
  verifyEmail,
  authenticateUser,
  requestPasswordReset,
  resetPassword,
  resendVerification,
  getUserById,
  generateJWT,
  verifyJWT,
  hashPassword,
  comparePassword
};
