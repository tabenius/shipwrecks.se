import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import Stripe from 'stripe';
import multer from 'multer';
import { parse } from 'csv-parse';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import simpleGit from 'simple-git';
import bodyParser from 'body-parser';
import crypto from 'crypto';
import { fileTypeFromFile } from 'file-type';
import { parseGPX, generateGPX, validateGPX } from './gpx.js';
import bcrypt from 'bcrypt';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import * as authService from './services/auth.js';
import * as emailService from './services/email.js';

// Database imports
import { query as dbQuery, closePool } from './database.js';
import * as usersRepo from './repositories/users.js';
import * as groupsRepo from './repositories/groups.js';
import * as wrecksRepo from './repositories/wrecks.js';
import * as revisionsRepo from './repositories/revisions.js';
import * as paymentsRepo from './repositories/payments.js';
import * as routesRepo from './repositories/routes.js';
import * as weatherService from './services/weather.js';

// Payment functions (now using PostgreSQL)
import {
  recordPayment,
  updatePaymentStatus,
  grantPremiumAccess,
  checkPremiumStatus,
  getUserPayments,
  handleRefund,
  getPaymentStats,
  PaymentStatus
} from './payments.js';

// ESM dirname workaround
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

// Debug logging utility
const DEBUG = process.env.DEBUG === 'true';
export const logger = {
  debug: (...args) => {
    if (DEBUG) console.log('[DEBUG]', ...args);
  },
  info: (...args) => {
    console.log('[INFO]', ...args);
  },
  warn: (...args) => {
    console.warn('[WARN]', ...args);
  },
  error: (...args) => {
    console.error('[ERROR]', ...args);
  }
};

// ============================================================================
// AUTHENTICATION MIDDLEWARE
// ============================================================================

/**
 * Middleware to require JWT authentication
 * Validates Bearer token and attaches user to request
 */
async function requireJWTAuth(req, res, next) {
  try {
    // Check for Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Authentication required',
        code: 'AUTH_REQUIRED',
        message: 'You must be logged in to perform this action'
      });
    }

    const token = authHeader.substring(7);
    const decoded = authService.verifyJWT(token);

    if (!decoded) {
      return res.status(401).json({
        error: 'Invalid token',
        code: 'INVALID_TOKEN',
        message: 'Your session has expired. Please log in again.'
      });
    }

    // Validate user still exists and is verified
    const user = await usersRepo.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        error: 'Invalid user',
        code: 'INVALID_USER',
        message: 'User account no longer exists'
      });
    }

    if (!user.email_verified) {
      return res.status(403).json({
        error: 'Email not verified',
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email address before performing this action'
      });
    }

    // Attach user to request
    req.authenticatedUser = user;
    req.userId = user.id;
    next();

  } catch (error) {
    logger.error('JWT authentication middleware error:', error);
    res.status(500).json({
      error: 'Authentication failed',
      code: 'AUTH_ERROR',
      message: error.message
    });
  }
}

/**
 * Middleware to require authentication for modification endpoints
 * Delegates to requireJWTAuth — a bare userId in body/query is NOT accepted
 * as proof of identity (that was a privilege-escalation / impersonation hole).
 */
async function requireAuth(req, res, next) {
  return requireJWTAuth(req, res, next);
}

/**
 * Middleware to require admin authentication
 * Must be used after requireAuth middleware (depends on req.authenticatedUser)
 */
async function requireAdmin(req, res, next) {
  try {
    // Check if user is authenticated first
    if (!req.authenticatedUser) {
      return res.status(401).json({
        error: 'Authentication required',
        code: 'AUTH_REQUIRED',
        message: 'You must be logged in to access this resource'
      });
    }

    // Check if user is admin
    if (!req.authenticatedUser.is_admin) {
      return res.status(403).json({
        error: 'Admin access required',
        code: 'ADMIN_REQUIRED',
        message: 'You do not have permission to access this resource'
      });
    }

    next();

  } catch (error) {
    logger.error('Admin authentication middleware error:', error);
    res.status(500).json({
      error: 'Authorization failed',
      code: 'AUTH_ERROR',
      message: error.message
    });
  }
}

// Initialize Express
const app = express();
const PORT = process.env.PORT || 5555

// Trust proxy - required for rate limiting behind reverse proxy (nginx, etc.)
// This allows express-rate-limit to use X-Forwarded-For header for client IP
app.set('trust proxy', 1);

// Security headers (helmet). This is a JSON API that also serves user-uploaded
// images from /uploads which the frontend embeds from a different origin, so we
// relax CORP to cross-origin; everything else uses helmet's secure defaults
// (HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, etc.).
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
});

// CORS Configuration
if (!process.env.ALLOWED_ORIGINS) {
  logger.error('ALLOWED_ORIGINS environment variable is required');
  logger.error('Example: ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173');
  process.exit(1);
}

// Parse and validate allowed origins
const allowedOrigins = process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim());

// Validate each origin is a valid URL
allowedOrigins.forEach(origin => {
  try {
    new URL(origin);
  } catch (err) {
    logger.error(`Invalid origin URL: ${origin}`);
    process.exit(1);
  }
});

logger.info(`CORS enabled for origins: ${allowedOrigins.join(', ')}`);

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g., mobile apps, curl, Postman)
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logger.warn(`Blocked CORS request from unauthorized origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600 // Cache preflight for 10 minutes
}));

// Serve static files from uploads directory
const uploadsDir = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');
app.use('/uploads', express.static(uploadsDir));

// Stripe webhook needs raw body for signature verification - must come before json parser
app.post('/api/webhook', bodyParser.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    logger.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object;
        logger.info('PaymentIntent succeeded:', paymentIntent.id);

        // Extract user ID from metadata (should be set when creating payment intent)
        const userId = paymentIntent.metadata?.userId;

        if (!userId) {
          logger.warn('PaymentIntent succeeded but no userId in metadata:', paymentIntent.id);
          break;
        }

        // Record the payment
        await recordPayment({
          paymentIntentId: paymentIntent.id,
          userId,
          amount: paymentIntent.amount,
          currency: paymentIntent.currency,
          status: PaymentStatus.SUCCEEDED,
          customerId: paymentIntent.customer,
          metadata: paymentIntent.metadata
        });

        // Grant premium access
        const subscription = await grantPremiumAccess(userId, paymentIntent.id, paymentIntent.amount);

        logger.info(`Premium access granted to user ${userId} until ${subscription.expiresAt}`);
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object;
        logger.warn('PaymentIntent failed:', paymentIntent.id);

        const userId = paymentIntent.metadata?.userId;

        if (userId) {
          await recordPayment({
            paymentIntentId: paymentIntent.id,
            userId,
            amount: paymentIntent.amount,
            currency: paymentIntent.currency,
            status: PaymentStatus.FAILED,
            customerId: paymentIntent.customer,
            metadata: { ...paymentIntent.metadata, error: paymentIntent.last_payment_error }
          });
        }
        break;
      }

      case 'payment_intent.canceled': {
        const paymentIntent = event.data.object;
        logger.info('PaymentIntent canceled:', paymentIntent.id);

        const userId = paymentIntent.metadata?.userId;

        if (userId) {
          await updatePaymentStatus(paymentIntent.id, PaymentStatus.CANCELED);
        }
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object;
        logger.info('Charge refunded:', charge.id);

        // Find the payment intent and handle refund
        const paymentIntentId = charge.payment_intent;
        if (paymentIntentId) {
          await handleRefund(paymentIntentId, 'Customer requested refund');
        }
        break;
      }

      default:
        logger.debug(`Unhandled webhook event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (err) {
    logger.error('Error processing webhook:', err);
    // Still return 200 to acknowledge receipt
    res.json({ received: true, error: err.message });
  }
});

// JSON body parser for all other routes
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error, null);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = crypto.randomBytes(16).toString('hex');
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Allowed MIME types for uploads
const ALLOWED_MIME_TYPES = [
  'text/csv',
  'text/tab-separated-values',
  'text/plain',
  'application/csv',
  'application/vnd.ms-excel', // Sometimes CSV files are detected as this
  'application/gpx+xml',
  'application/xml',
  'text/xml'
];

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB default
    files: 1 // Only allow 1 file at a time
  },
  fileFilter: (req, file, cb) => {
    // Check file extension
    const allowedExtensions = ['.csv', '.tsv', '.txt', '.gpx'];
    const ext = path.extname(file.originalname).toLowerCase();

    if (!allowedExtensions.includes(ext)) {
      return cb(new Error(`FILE_EXTENSION_NOT_ALLOWED: Only ${allowedExtensions.join(', ')} files allowed. Your file: ${ext}`));
    }

    // Check MIME type
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      logger.warn(`Rejected file with MIME type: ${file.mimetype}`);
      return cb(new Error(`MIME_TYPE_NOT_ALLOWED: Expected CSV/TSV/GPX, got ${file.mimetype}. Ensure file is saved in correct format.`));
    }

    // Check filename for suspicious patterns
    const filename = path.basename(file.originalname);
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return cb(new Error('INVALID_FILENAME: Filename contains invalid characters'));
    }

    cb(null, true);
  }
});

// ============================================================================
// AUTHENTICATION ROUTES
// ============================================================================

// Rate limiter for auth endpoints (more restrictive)
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per 15 minutes
  message: {
    error: 'Too many attempts',
    code: 'RATE_LIMITED',
    message: 'Too many login attempts. Please try again later.',
    retryAfter: 900
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Register a new user
 * POST /api/auth/register
 * Body: { email, password, displayName }
 */
app.post('/api/auth/register', authRateLimiter, async (req, res) => {
  try {
    const { email, password, displayName } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        error: 'Missing required fields',
        code: 'MISSING_FIELDS',
        message: 'Email and password are required'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        error: 'Invalid email',
        code: 'INVALID_EMAIL',
        message: 'Please enter a valid email address'
      });
    }

    // Validate password strength
    if (password.length < 8) {
      return res.status(400).json({
        error: 'Password too short',
        code: 'WEAK_PASSWORD',
        message: 'Password must be at least 8 characters long'
      });
    }

    // Register user
    const { user, verificationToken } = await authService.registerUser({
      email,
      password,
      displayName
    });

    // Send verification email
    await emailService.sendVerificationEmail(
      user.email,
      verificationToken,
      user.display_name
    );

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email to verify your account.',
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name
      }
    });

  } catch (error) {
    logger.error('Registration error:', error);

    if (error.message === 'EMAIL_EXISTS') {
      return res.status(409).json({
        error: 'Email already registered',
        code: 'EMAIL_EXISTS',
        message: 'An account with this email already exists'
      });
    }

    res.status(500).json({
      error: 'Registration failed',
      code: 'REGISTRATION_ERROR',
      message: error.message
    });
  }
});

/**
 * Verify email with token
 * GET /api/auth/verify-email?token=...
 */
app.get('/api/auth/verify-email', async (req, res) => {
  const APP_URL = process.env.APP_URL;

  if (!APP_URL) {
    logger.error('APP_URL environment variable is not set');
    return res.status(500).send('Server configuration error: APP_URL not set');
  }

  try {
    const { token } = req.query;

    if (!token) {
      // Redirect to frontend with error
      return res.redirect(`${APP_URL}/?verified=error&message=missing_token`);
    }

    const user = await authService.verifyEmail(token);

    // Send welcome email
    await emailService.sendWelcomeEmail(user.email, user.displayName);

    // Redirect to frontend with success
    res.redirect(`${APP_URL}/?verified=success`);

  } catch (error) {
    logger.error('Email verification error:', error);

    if (error.message === 'INVALID_TOKEN') {
      return res.redirect(`${APP_URL}/?verified=error&message=invalid_token`);
    }

    res.redirect(`${APP_URL}/?verified=error&message=unknown`);
  }
});

/**
 * Resend verification email
 * POST /api/auth/resend-verification
 * Body: { email }
 */
app.post('/api/auth/resend-verification', authRateLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        error: 'Missing email',
        code: 'MISSING_EMAIL',
        message: 'Email is required'
      });
    }

    const { user, verificationToken } = await authService.resendVerification(email);

    await emailService.sendVerificationEmail(
      user.email,
      verificationToken,
      user.displayName
    );

    res.json({
      success: true,
      message: 'Verification email sent. Please check your inbox.'
    });

  } catch (error) {
    logger.error('Resend verification error:', error);

    // Don't reveal if email exists or not
    res.json({
      success: true,
      message: 'If an unverified account exists with this email, a verification link has been sent.'
    });
  }
});

/**
 * Login endpoint
 * POST /api/auth/login
 * Body: { email, password }
 * Returns: { user, token }
 */
app.post('/api/auth/login', authRateLimiter, async (req, res) => {
  try {
    const { email, password, username } = req.body;

    // Support both email and username for backwards compatibility
    const loginEmail = email || username;

    if (!loginEmail || !password) {
      return res.status(400).json({
        error: 'Missing credentials',
        code: 'MISSING_CREDENTIALS',
        message: 'Email and password are required'
      });
    }

    const { user, token } = await authService.authenticateUser(loginEmail, password);

    res.json({
      success: true,
      user,
      token
    });

  } catch (error) {
    logger.error('Login error:', error);

    if (error.message === 'INVALID_CREDENTIALS') {
      return res.status(401).json({
        error: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password'
      });
    }

    if (error.message === 'EMAIL_NOT_VERIFIED') {
      return res.status(403).json({
        error: 'Email not verified',
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email address before logging in'
      });
    }

    res.status(500).json({
      error: 'Login failed',
      code: 'LOGIN_ERROR',
      message: error.message
    });
  }
});

/**
 * Request password reset
 * POST /api/auth/forgot-password
 * Body: { email }
 */
app.post('/api/auth/forgot-password', authRateLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        error: 'Missing email',
        code: 'MISSING_EMAIL',
        message: 'Email is required'
      });
    }

    const result = await authService.requestPasswordReset(email);

    if (result.resetToken) {
      await emailService.sendPasswordResetEmail(
        result.email,
        result.resetToken
      );
    }

    // Always return success to not reveal if email exists
    res.json({
      success: true,
      message: 'If an account exists with this email, a password reset link has been sent.'
    });

  } catch (error) {
    logger.error('Password reset request error:', error);
    res.json({
      success: true,
      message: 'If an account exists with this email, a password reset link has been sent.'
    });
  }
});

/**
 * Reset password with token
 * POST /api/auth/reset-password
 * Body: { token, newPassword }
 */
app.post('/api/auth/reset-password', authRateLimiter, async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        error: 'Missing fields',
        code: 'MISSING_FIELDS',
        message: 'Token and new password are required'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        error: 'Password too short',
        code: 'WEAK_PASSWORD',
        message: 'Password must be at least 8 characters long'
      });
    }

    await authService.resetPassword(token, newPassword);

    res.json({
      success: true,
      message: 'Password reset successfully. You can now log in with your new password.'
    });

  } catch (error) {
    logger.error('Password reset error:', error);

    if (error.message === 'INVALID_TOKEN') {
      return res.status(400).json({
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN',
        message: 'This reset link is invalid or has expired. Please request a new one.'
      });
    }

    res.status(500).json({
      error: 'Password reset failed',
      code: 'RESET_ERROR',
      message: error.message
    });
  }
});

/**
 * Get current user info
 * GET /api/auth/me
 * Headers: Authorization: Bearer <token>
 * Or Query: ?userId=... (legacy)
 */
app.get('/api/auth/me', async (req, res) => {
  try {
    // Try JWT auth first
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = authService.verifyJWT(token);

      if (!decoded) {
        return res.status(401).json({
          error: 'Invalid token',
          code: 'INVALID_TOKEN',
          message: 'Your session has expired. Please log in again.'
        });
      }

      const user = await authService.getUserById(decoded.userId);

      if (!user) {
        return res.status(401).json({
          error: 'Invalid user',
          code: 'INVALID_USER',
          message: 'User session is no longer valid'
        });
      }

      return res.json({ user });
    }

    // Fall back to legacy userId-based auth
    const { userId } = req.query;

    if (!userId) {
      return res.status(401).json({
        error: 'Not authenticated',
        code: 'NOT_AUTHENTICATED',
        message: 'No user session found'
      });
    }

    const user = await usersRepo.findById(userId);

    if (!user) {
      return res.status(401).json({
        error: 'Invalid user',
        code: 'INVALID_USER',
        message: 'User session is no longer valid'
      });
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.display_name,
        groupId: user.group_id,
        isAdmin: user.is_admin || false,
        emailVerified: user.email_verified
      }
    });

  } catch (error) {
    logger.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to get user',
      code: 'AUTH_ERROR',
      message: error.message
    });
  }
});

// ============================================================================
// PROFILE ROUTES
// ============================================================================

// Configure multer for avatar uploads
const avatarStorage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const avatarDir = path.join(uploadsDir, 'avatars');
    try {
      await fs.mkdir(avatarDir, { recursive: true });
      cb(null, avatarDir);
    } catch (error) {
      cb(error, null);
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    // Use user ID as filename for easy overwriting
    cb(null, `${req.userId}${ext}`);
  }
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: {
    fileSize: 2 * 1024 * 1024 // 2MB max
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, GIF, and WebP images are allowed'));
    }
    cb(null, true);
  }
});

/**
 * Update user profile
 * PUT /api/profile
 * Body: { displayName, bio }
 */
app.put('/api/profile', requireJWTAuth, async (req, res) => {
  try {
    const { displayName, bio } = req.body;
    const userId = req.userId;

    const updates = {};
    if (displayName !== undefined) updates.display_name = displayName;
    if (bio !== undefined) updates.bio = bio;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        error: 'No fields to update',
        code: 'NO_UPDATES'
      });
    }

    const user = await usersRepo.update(userId, updates);

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        bio: user.bio,
        avatarUrl: user.avatar_url,
        emailVerified: user.email_verified
      }
    });

  } catch (error) {
    logger.error('Profile update error:', error);
    res.status(500).json({
      error: 'Failed to update profile',
      code: 'UPDATE_ERROR',
      message: error.message
    });
  }
});

/**
 * Upload avatar
 * POST /api/profile/avatar
 * Body: multipart/form-data with 'avatar' file
 */
app.post('/api/profile/avatar', requireJWTAuth, avatarUpload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        code: 'NO_FILE'
      });
    }

    // Construct the avatar URL
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;

    // Update user with new avatar URL
    const user = await usersRepo.update(req.userId, { avatar_url: avatarUrl });

    res.json({
      success: true,
      avatarUrl: user.avatar_url,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        bio: user.bio,
        avatarUrl: user.avatar_url
      }
    });

  } catch (error) {
    logger.error('Avatar upload error:', error);

    // Clean up uploaded file on error
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (e) {
        // Ignore cleanup errors
      }
    }

    res.status(500).json({
      error: 'Failed to upload avatar',
      code: 'UPLOAD_ERROR',
      message: error.message
    });
  }
});

/**
 * Delete avatar
 * DELETE /api/profile/avatar
 */
app.delete('/api/profile/avatar', requireJWTAuth, async (req, res) => {
  try {
    const user = await usersRepo.findById(req.userId);

    if (user.avatar_url) {
      // Delete the file
      const avatarPath = path.join(uploadsDir, user.avatar_url.replace('/uploads/', ''));
      try {
        await fs.unlink(avatarPath);
      } catch (e) {
        // File might not exist, ignore
      }
    }

    // Clear avatar URL in database
    await usersRepo.update(req.userId, { avatar_url: null });

    res.json({ success: true });

  } catch (error) {
    logger.error('Avatar delete error:', error);
    res.status(500).json({
      error: 'Failed to delete avatar',
      code: 'DELETE_ERROR',
      message: error.message
    });
  }
});

/**
 * Get user profile (public info)
 * GET /api/profile/:userId
 */
app.get('/api/profile/:userId', async (req, res) => {
  try {
    const user = await usersRepo.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'NOT_FOUND'
      });
    }

    // Return only public info
    res.json({
      id: user.id,
      displayName: user.display_name,
      bio: user.bio,
      avatarUrl: user.avatar_url,
      createdAt: user.created_at
    });

  } catch (error) {
    logger.error('Get profile error:', error);
    res.status(500).json({
      error: 'Failed to get profile',
      code: 'FETCH_ERROR',
      message: error.message
    });
  }
});

// ============================================================================
// STRIPE ROUTES
// ============================================================================

// Get Stripe publishable key
app.get('/api/config', (req, res) => {
  res.json({
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
  });
});

// Create payment intent
app.post('/api/create-payment-intent', requireJWTAuth, async (req, res) => {
  try {
    const { amount, currency = 'usd', description, userId } = req.body;

    if (!amount || amount < 50) {
      return res.status(400).json({ error: 'Amount must be at least $0.50' });
    }

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    if (userId !== req.authenticatedUser.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount), // Amount in cents
      currency,
      description: description || 'Shipwreck Explorer Premium',
      metadata: {
        userId,
        product: 'premium_access'
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error) {
    logger.error('Payment intent creation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create checkout session
app.post('/api/create-checkout-session', requireJWTAuth, async (req, res) => {
  try {
    const { priceId, successUrl, cancelUrl } = req.body;

    if (req.body.userId && req.body.userId !== req.authenticatedUser.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: successUrl || 'http://localhost:3000/success',
      cancel_url: cancelUrl || 'http://localhost:3000/cancel',
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    logger.error('Checkout session creation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Check user's premium status
app.get('/api/premium/status/:userId', requireJWTAuth, async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    if (userId !== req.authenticatedUser.id && !req.authenticatedUser.is_admin) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const status = await checkPremiumStatus(userId);
    res.json(status);
  } catch (error) {
    logger.error('Premium status check error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user's payment history
app.get('/api/payments/history/:userId', requireJWTAuth, async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    if (userId !== req.authenticatedUser.id && !req.authenticatedUser.is_admin) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const payments = await getUserPayments(userId);
    res.json({ payments });
  } catch (error) {
    logger.error('Payment history error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get payment statistics (admin only)
app.get('/api/payments/stats', requireAuth, requireAdmin, async (req, res) => {
  try {
    const stats = await getPaymentStats();
    res.json(stats);
  } catch (error) {
    logger.error('Payment stats error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// CSV IMPORT ROUTES
// ============================================================================

// Parse CSV data
async function parseCSV(filePath, delimiter = ',') {
  const fileContent = await fs.readFile(filePath, 'utf-8');
  
  return new Promise((resolve, reject) => {
    const records = [];
    const parser = parse({
      delimiter,
      columns: true,
      skip_empty_lines: true,
      trim: true
    });

    parser.on('readable', function() {
      let record;
      while ((record = parser.read()) !== null) {
        records.push(record);
      }
    });

    parser.on('error', reject);
    parser.on('end', () => resolve(records));

    parser.write(fileContent);
    parser.end();
  });
}

// Validate and normalize wreck data
function validateWreck(wreck, index) {
  const errors = [];
  
  // Only name is required
  if (!wreck.name || String(wreck.name).trim() === '') {
    errors.push('Missing name');
  }
  
  // Parse latitude if provided
  let lat = null;
  if (wreck.latitude !== null && wreck.latitude !== undefined && wreck.latitude !== '') {
    lat = parseCoordinate(wreck.latitude);
    if (lat === null || lat < -90 || lat > 90) {
      errors.push(`Invalid latitude: "${wreck.latitude}" (must be -90 to 90)`);
    }
  }
  
  // Parse longitude if provided
  let lng = null;
  if (wreck.longitude !== null && wreck.longitude !== undefined && wreck.longitude !== '') {
    lng = parseCoordinate(wreck.longitude);
    if (lng === null || lng < -180 || lng > 180) {
      errors.push(`Invalid longitude: "${wreck.longitude}" (must be -180 to 180)`);
    }
  }
  
  // Parse year if provided
  let year = null;
  if (wreck.year !== null && wreck.year !== undefined && wreck.year !== '') {
    year = parseYear(wreck.year);
    if (year === null) {
      errors.push(`Invalid year: "${wreck.year}"`);
    }
  }
  
  if (errors.length > 0) {
    return { valid: false, errors, row: index + 2 }; // +2 for header and 0-index
  }
  
  return {
    valid: true,
    data: {
      id: Date.now() + index,
      name: wreck.name.trim(),
      latitude: lat,
      longitude: lng,
      year: year,
      description: wreck.description?.trim() || '',
      miscellaneous: wreck.miscellaneous?.trim() || '',
      userNote: '',
      images: []
    }
  };
}

// Parse coordinate in various formats
function parseCoordinate(coord) {
  if (coord === null || coord === undefined || coord === '') {
    return null;
  }

  // Convert to string for processing
  let coordStr = String(coord).trim();

  // Handle empty strings
  if (!coordStr) return null;

  // Security: Limit input length to prevent ReDoS attacks
  // A coordinate string should never exceed 100 characters
  if (coordStr.length > 100) {
    logger.warn(`Coordinate string too long (${coordStr.length} chars), possible ReDoS attempt`);
    return null;
  }

  // Remove common non-numeric characters but keep minus, decimal, and degree symbols
  // Limit to max 3 consecutive spaces to prevent backtracking
  coordStr = coordStr.replace(/[^0-9.\-°′'"NSEW]/gi, ' ').replace(/\s{4,}/g, '   ');

  // Try simple decimal format first (most common)
  let simple = parseFloat(coordStr);
  if (!isNaN(simple)) {
    return simple;
  }

  // Handle DMS (Degrees Minutes Seconds) format
  // Examples: 59°19'45"N, 59° 19' 45" N, 59d 19m 45s N
  // Security: Use more constrained regex to prevent backtracking
  const dmsMatch = coordStr.match(/^(\d{1,3})[°d]\s{0,3}(\d{1,2})?['′m]?\s{0,3}(\d{1,2}(?:\.\d{1,6})?)?["″s]?\s{0,3}([NSEW])?$/i);
  if (dmsMatch) {
    const degrees = parseFloat(dmsMatch[1]) || 0;
    const minutes = parseFloat(dmsMatch[2]) || 0;
    const seconds = parseFloat(dmsMatch[3]) || 0;
    const direction = dmsMatch[4]?.toUpperCase();
    
    let decimal = degrees + (minutes / 60) + (seconds / 3600);
    
    // Apply direction
    if (direction === 'S' || direction === 'W') {
      decimal = -decimal;
    }
    
    return decimal;
  }
  
  // Handle DM (Degrees Minutes) format
  // Examples: 59°19.75'N, 59 19.75 N
  // Security: Constrained regex with max lengths to prevent backtracking
  const dmMatch = coordStr.match(/^(\d{1,3})[°d]\s{0,3}(\d{1,2}(?:\.\d{1,6})?)?['′m]?\s{0,3}([NSEW])?$/i);
  if (dmMatch) {
    const degrees = parseFloat(dmMatch[1]) || 0;
    const minutes = parseFloat(dmMatch[2]) || 0;
    const direction = dmMatch[3]?.toUpperCase();

    let decimal = degrees + (minutes / 60);

    // Apply direction
    if (direction === 'S' || direction === 'W') {
      decimal = -decimal;
    }

    return decimal;
  }

  // Handle decimal with direction suffix
  // Examples: 59.3293N, 59.3293 N
  // Security: Constrained regex with anchors and max lengths
  const decimalMatch = coordStr.match(/^(\-?\d{1,3}\.\d{1,10})\s{0,3}([NSEW])?$/i);
  if (decimalMatch) {
    let decimal = parseFloat(decimalMatch[1]);
    const direction = decimalMatch[2]?.toUpperCase();
    
    // Apply direction if not already negative
    if (direction === 'S' || direction === 'W') {
      decimal = Math.abs(decimal) * -1;
    }
    
    return decimal;
  }
  
  return null;
}

// Parse year in various formats
function parseYear(yearInput) {
  if (yearInput === null || yearInput === undefined || yearInput === '') {
    return null;
  }
  
  // Convert to string for processing
  let yearStr = String(yearInput).trim();
  
  // Handle empty strings
  if (!yearStr) return null;
  
  // Try simple integer parse first
  let simple = parseInt(yearStr);
  if (!isNaN(simple) && simple > 0) {
    // If it's a reasonable year (between 1 and current year + 100)
    if (simple >= 1 && simple <= new Date().getFullYear() + 100) {
      return simple;
    }
  }
  
  // Extract 4-digit year from various formats
  // Handles: 1628, "1628", "Year 1628", "1628 AD", "c. 1628", "circa 1628", "~1628"
  const yearMatch = yearStr.match(/\b(\d{3,4})\b/);
  if (yearMatch) {
    const year = parseInt(yearMatch[1]);
    if (year >= 1 && year <= new Date().getFullYear() + 100) {
      return year;
    }
  }
  
  // Handle date formats (ISO, US, EU)
  // Examples: 2024-01-15, 01/15/2024, 15.01.2024, 15-01-2024
  const dateMatch = yearStr.match(/\b(\d{4})[-\/\.]\d{1,2}[-\/\.]\d{1,2}\b|\b\d{1,2}[-\/\.]\d{1,2}[-\/\.](\d{4})\b/);
  if (dateMatch) {
    const year = parseInt(dateMatch[1] || dateMatch[2]);
    if (year >= 1 && year <= new Date().getFullYear() + 100) {
      return year;
    }
  }
  
  // Handle BC/AD notation
  const bcMatch = yearStr.match(/(\d+)\s*(?:BC|BCE)/i);
  if (bcMatch) {
    // Store BC years as negative
    return -parseInt(bcMatch[1]);
  }
  
  const adMatch = yearStr.match(/(\d+)\s*(?:AD|CE)/i);
  if (adMatch) {
    return parseInt(adMatch[1]);
  }
  
  // Handle "early/mid/late" century notation
  // Example: "early 17th century" -> 1625
  const centuryMatch = yearStr.match(/(early|mid|late)?\s*(\d{1,2})(?:st|nd|rd|th)?\s*century/i);
  if (centuryMatch) {
    const century = parseInt(centuryMatch[2]);
    const period = centuryMatch[1]?.toLowerCase();
    
    let baseYear = (century - 1) * 100;
    
    if (period === 'early') {
      baseYear += 25;
    } else if (period === 'mid') {
      baseYear += 50;
    } else if (period === 'late') {
      baseYear += 75;
    } else {
      baseYear += 50; // Default to middle of century
    }
    
    return baseYear;
  }
  
  return null;
}

// Upload and parse CSV
app.post('/api/import/upload', requireJWTAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        code: 'NO_FILE',
        help: 'Please select a CSV or TSV file'
      });
    }

    const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024;

    // Validate file size wasn't exceeded
    if (req.file.size > MAX_FILE_SIZE) {
      await fs.unlink(req.file.path);
      return res.status(400).json({
        error: 'File size exceeds maximum',
        code: 'FILE_TOO_LARGE',
        maxSize: '10MB',
        actualSize: `${(req.file.size / (1024 * 1024)).toFixed(2)}MB`
      });
    }

    // Perform magic number detection
    const fileType = await fileTypeFromFile(req.file.path);

    // Text files (CSV, TSV) often don't have a detectable magic number
    // If fileType is undefined, that's OK for plain text files
    // But if it IS detected and it's not a text type, reject it
    if (fileType) {
      const allowedMagicTypes = ['text/plain'];
      if (!allowedMagicTypes.includes(fileType.mime) &&
          !fileType.mime.startsWith('text/') &&
          !fileType.mime.includes('csv')) {
        logger.warn(`Rejected file with detected type: ${fileType.mime}`);
        await fs.unlink(req.file.path);
        return res.status(400).json({
          error: 'File content does not match expected type',
          code: 'MIME_MISMATCH',
          expected: 'CSV or TSV text file',
          detected: fileType.mime,
          help: 'Ensure file is saved as CSV/TSV'
        });
      }
    }

    const delimiter = req.body.delimiter || (req.file.originalname.endsWith('.tsv') ? '\t' : ',');

    // Parse CSV with error handling
    let records;
    try {
      records = await parseCSV(req.file.path, delimiter);

      if (records.length === 0) {
        await fs.unlink(req.file.path);
        return res.status(400).json({
          error: 'No data found',
          code: 'EMPTY_FILE',
          help: 'File must contain at least one row of data'
        });
      }
    } catch (parseError) {
      await fs.unlink(req.file.path);
      return res.status(400).json({
        error: 'Failed to parse CSV',
        code: 'PARSE_ERROR',
        message: parseError.message,
        help: 'Check file is properly formatted CSV/TSV with correct delimiters'
      });
    }
    
    // Validate records
    const validWrecks = [];
    const errors = [];
    
    records.forEach((record, index) => {
      const result = validateWreck(record, index);
      if (result.valid) {
        validWrecks.push(result.data);
      } else {
        errors.push(result);
      }
    });
    
    // Clean up uploaded file
    await fs.unlink(req.file.path);
    
    res.json({
      success: true,
      total: records.length,
      valid: validWrecks.length,
      invalid: errors.length,
      wrecks: validWrecks,
      errors: errors
    });
    
  } catch (error) {
    logger.error('CSV import error:', error);
    
    // Clean up file on error
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (e) {
        // Ignore cleanup errors
      }
    }
    
    res.status(500).json({ error: error.message });
  }
});

// Whitelist of allowed server files for import
const ALLOWED_SERVER_FILES = [
  'wrecks.csv',
  'wrecks.tsv',
  'sample-wrecks.csv',
  'test-data.csv',
  'import.csv'
];

// Import from server file (admin only)
app.post('/api/import/server', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { filename, delimiter = ',' } = req.body;

    if (!filename) {
      return res.status(400).json({ error: 'Filename is required' });
    }

    // Validate filename format
    if (typeof filename !== 'string' || filename.length > 255) {
      return res.status(400).json({ error: 'Invalid filename' });
    }

    // Security: Extract basename to prevent path traversal
    const basename = path.basename(filename);

    // Check against whitelist
    if (!ALLOWED_SERVER_FILES.includes(basename)) {
      logger.warn(`Rejected server import request for non-whitelisted file: ${basename}`);
      return res.status(403).json({
        error: 'File not allowed. Contact administrator to add file to whitelist.',
        allowedFiles: ALLOWED_SERVER_FILES
      });
    }

    // Security: Only allow files from data directory
    const dataDir = path.resolve(__dirname, '..', 'data');
    const filePath = path.resolve(path.join(dataDir, basename));

    // Double-check that resolved path is still within data directory
    if (!filePath.startsWith(dataDir + path.sep) && filePath !== dataDir) {
      logger.error(`Path traversal attempt detected: ${filename} -> ${filePath}`);
      return res.status(403).json({ error: 'Access denied' });
    }

    // Additional check: no suspicious characters in basename
    if (basename.includes('..') || basename.includes('/') || basename.includes('\\')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch (error) {
      return res.status(404).json({
        error: 'File not found on server',
        allowedFiles: ALLOWED_SERVER_FILES
      });
    }
    
    // Parse CSV
    const records = await parseCSV(filePath, delimiter);
    
    // Validate records
    const validWrecks = [];
    const errors = [];
    
    records.forEach((record, index) => {
      const result = validateWreck(record, index);
      if (result.valid) {
        validWrecks.push(result.data);
      } else {
        errors.push(result);
      }
    });
    
    res.json({
      success: true,
      total: records.length,
      valid: validWrecks.length,
      invalid: errors.length,
      wrecks: validWrecks,
      errors: errors
    });
    
  } catch (error) {
    logger.error('Server CSV import error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// GPX IMPORT/EXPORT ROUTES
// ============================================================================

// Import GPX file
app.post('/api/import/gpx', requireJWTAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        code: 'NO_FILE'
      });
    }

    // Read GPX file
    const gpxContent = await fs.readFile(req.file.path, 'utf-8');

    // Validate GPX
    const validation = validateGPX(gpxContent);
    if (!validation.valid) {
      await fs.unlink(req.file.path);
      return res.status(400).json({
        error: 'Invalid GPX file',
        code: 'INVALID_GPX',
        details: validation.errors,
        help: 'Ensure your GPX file is valid GPX 1.1 format'
      });
    }

    // Parse GPX
    const waypoints = parseGPX(gpxContent);

    // Clean up uploaded file
    await fs.unlink(req.file.path);

    if (waypoints.length === 0) {
      return res.status(400).json({
        error: 'No valid waypoints found',
        code: 'NO_WAYPOINTS'
      });
    }

    // Convert waypoints to wreck format
    const wrecks = waypoints.map((wpt, index) => ({
      id: Date.now() + index,
      name: wpt.name,
      latitude: wpt.latitude,
      longitude: wpt.longitude,
      yearStart: wpt.year,
      yearEnd: wpt.year,
      depth: wpt.depth,
      description: wpt.description,
      miscellaneous: '',
      userNote: '',
      noteVisibility: 'private',
      starred: false,
      images: []
    }));

    res.json({
      success: true,
      total: waypoints.length,
      valid: wrecks.length,
      invalid: 0,
      wrecks,
      errors: []
    });

  } catch (error) {
    logger.error('GPX import error:', error);

    // Clean up file on error
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (e) {
        // Ignore cleanup errors
      }
    }

    res.status(500).json({ error: error.message });
  }
});

// Export wrecks as GPX
app.post('/api/export/gpx', async (req, res) => {
  try {
    const { wrecks, name, description } = req.body;

    if (!Array.isArray(wrecks) || wrecks.length === 0) {
      return res.status(400).json({ error: 'Wrecks array is required' });
    }

    // Generate GPX
    const gpxContent = generateGPX(wrecks, {
      name: name || 'Swedish Shipwrecks',
      description: description || 'Exported shipwreck locations'
    });

    // Set response headers for file download
    res.setHeader('Content-Type', 'application/gpx+xml');
    res.setHeader('Content-Disposition', 'attachment; filename="shipwrecks.gpx"');

    res.send(gpxContent);

  } catch (error) {
    logger.error('GPX export error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// ROUTE PLANNING API
// ============================================================================

// Helper function to calculate distance between two coordinates (Haversine formula)
function calculateRouteDistance(wrecks) {
  if (!wrecks || wrecks.length < 2) return 0;

  const toRadians = (degrees) => degrees * Math.PI / 180;

  let totalDistance = 0;
  for (let i = 0; i < wrecks.length - 1; i++) {
    const lat1 = toRadians(wrecks[i].latitude);
    const lon1 = toRadians(wrecks[i].longitude);
    const lat2 = toRadians(wrecks[i + 1].latitude);
    const lon2 = toRadians(wrecks[i + 1].longitude);

    const dLat = lat2 - lat1;
    const dLon = lon2 - lon1;

    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = 6371 * c; // Earth radius in km

    totalDistance += distance;
  }

  return Math.round(totalDistance * 100) / 100; // Round to 2 decimals
}

// Create a new route
app.post('/api/routes', requireAuth, async (req, res) => {
  try {
    const { name, wreckIds, userId, notes } = req.body;

    if (!name || !wreckIds || !Array.isArray(wreckIds) || wreckIds.length === 0) {
      return res.status(400).json({ error: 'Name and wreckIds array are required' });
    }

    // Fetch wreck details
    const wrecks = await Promise.all(
      wreckIds.map(id => wrecksRepo.findById(id))
    );

    // Filter out null results (wrecks that don't exist)
    const validWrecks = wrecks.filter(w => w !== null);

    if (validWrecks.length === 0) {
      return res.status(400).json({ error: 'No valid wrecks found' });
    }

    // Calculate total distance
    const totalDistance = calculateRouteDistance(validWrecks);

    // Create route
    const routeId = crypto.randomUUID();
    const route = await routesRepo.createRoute({
      id: routeId,
      userId,
      name,
      wreckIds: validWrecks.map(w => w.id),
      totalDistance,
      notes: notes || null
    });

    res.json({
      success: true,
      route: {
        ...route,
        wreck_ids: JSON.parse(route.wreck_ids)
      }
    });

  } catch (error) {
    logger.error('Route creation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all routes for a user
app.get('/api/routes/user/:userId', async (req, res) => {
  try {
    const routes = await routesRepo.getUserRoutes(req.params.userId);

    // Parse wreck_ids JSON
    const parsedRoutes = routes.map(route => ({
      ...route,
      wreck_ids: JSON.parse(route.wreck_ids)
    }));

    res.json({ routes: parsedRoutes });
  } catch (error) {
    logger.error('Get routes error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get a specific route with wreck details
app.get('/api/routes/:routeId', async (req, res) => {
  try {
    const route = await routesRepo.findByIdWithWrecks(req.params.routeId);

    if (!route) {
      return res.status(404).json({ error: 'Route not found' });
    }

    res.json({ route });
  } catch (error) {
    logger.error('Get route error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update a route
app.put('/api/routes/:routeId', requireAuth, async (req, res) => {
  try {
    const { name, wreckIds, notes } = req.body;

    // If wreckIds changed, recalculate distance
    let totalDistance;
    if (wreckIds && Array.isArray(wreckIds)) {
      const wrecks = await Promise.all(
        wreckIds.map(id => wrecksRepo.findById(id))
      );
      const validWrecks = wrecks.filter(w => w !== null);
      totalDistance = calculateRouteDistance(validWrecks);
    }

    const route = await routesRepo.updateRoute(req.params.routeId, {
      name,
      wreckIds,
      totalDistance,
      notes
    });

    if (!route) {
      return res.status(404).json({ error: 'Route not found' });
    }

    res.json({
      success: true,
      route: {
        ...route,
        wreck_ids: JSON.parse(route.wreck_ids)
      }
    });
  } catch (error) {
    logger.error('Route update error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete a route
app.delete('/api/routes/:routeId', requireAuth, async (req, res) => {
  try {
    const deleted = await routesRepo.deleteRoute(req.params.routeId);

    if (!deleted) {
      return res.status(404).json({ error: 'Route not found' });
    }

    res.json({ success: true });
  } catch (error) {
    logger.error('Route deletion error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Export route as GPX
app.post('/api/routes/:routeId/export-gpx', async (req, res) => {
  try {
    const route = await routesRepo.findByIdWithWrecks(req.params.routeId);

    if (!route) {
      return res.status(404).json({ error: 'Route not found' });
    }

    // Generate GPX from route wrecks
    const gpxContent = generateGPX(route.wrecks, {
      name: route.name,
      description: route.notes || `Dive route with ${route.wrecks.length} waypoints`
    });

    // Set response headers for file download
    const filename = `${route.name.replace(/[^a-z0-9]/gi, '_')}.gpx`;
    res.setHeader('Content-Type', 'application/gpx+xml');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    res.send(gpxContent);

  } catch (error) {
    logger.error('Route GPX export error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// GIT ROUTES
// ============================================================================

// Save wrecks and commit to Git
// Get all wrecks (with revisions included)
app.get('/api/wrecks', async (req, res) => {
  try {
    const { userId, groupId, includePrivate, withRevisions } = req.query;

    // Default to including revisions for backwards compatibility
    if (withRevisions === 'false') {
      // Legacy behavior: just return raw wrecks
      const wrecks = await wrecksRepo.findAll({
        userId,
        groupId,
        includePrivate: includePrivate === 'true'
      });
      res.json(wrecks);
    } else {
      // New behavior: return wrecks with revisions
      const wrecks = await revisionsRepo.getWrecksWithRevisions({
        userId,
        groupId,
        includePrivate: includePrivate === 'true'
      });
      res.json(wrecks);
    }
  } catch (error) {
    logger.error('Get wrecks error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update external resources for a wreck
app.put('/api/wrecks/:id/external-resources', requireAuth, async (req, res) => {
  try {
    const { externalImages, documentationLinks } = req.body;

    // Validate URLs
    const validateUrl = (urlString) => {
      try {
        new URL(urlString);
        return true;
      } catch {
        return false;
      }
    };

    // Validate external images
    if (externalImages) {
      if (!Array.isArray(externalImages)) {
        return res.status(400).json({ error: 'externalImages must be an array' });
      }

      for (const img of externalImages) {
        if (!img.url || !validateUrl(img.url)) {
          return res.status(400).json({
            error: 'Invalid URL in external images',
            code: 'INVALID_URL'
          });
        }
      }
    }

    // Validate documentation links
    if (documentationLinks) {
      if (!Array.isArray(documentationLinks)) {
        return res.status(400).json({ error: 'documentationLinks must be an array' });
      }

      for (const link of documentationLinks) {
        if (!link.url || !validateUrl(link.url)) {
          return res.status(400).json({
            error: 'Invalid URL in documentation links',
            code: 'INVALID_URL'
          });
        }
      }
    }

    const updatedWreck = await wrecksRepo.updateExternalResources(req.params.id, {
      externalImages,
      documentationLinks
    });

    if (!updatedWreck) {
      return res.status(404).json({ error: 'Wreck not found' });
    }

    res.json({
      success: true,
      wreck: updatedWreck
    });

  } catch (error) {
    logger.error('Update external resources error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// WRECK REVISIONS ROUTES
// ============================================================================

// Get wrecks with revisions applied
app.get('/api/wrecks/with-revisions', async (req, res) => {
  try {
    const { userId, groupId, includePrivate } = req.query;

    const wrecks = await revisionsRepo.getWrecksWithRevisions({
      userId,
      groupId,
      includePrivate: includePrivate === 'true'
    });

    res.json(wrecks);
  } catch (error) {
    logger.error('Get wrecks with revisions error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get a single wreck with all revisions applied
app.get('/api/wrecks/:id/current-state', async (req, res) => {
  try {
    const { userId } = req.query;
    const wreck = await revisionsRepo.getWreckWithRevisionsApplied(req.params.id, { userId });

    if (!wreck) {
      return res.status(404).json({ error: 'Wreck not found' });
    }

    res.json(wreck);
  } catch (error) {
    logger.error('Get wreck current state error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all revisions for a wreck
app.get('/api/wrecks/:id/revisions', async (req, res) => {
  try {
    const { includeInactive, revisionType, userId } = req.query;

    const revisions = await revisionsRepo.getWreckRevisions(req.params.id, {
      includeInactive: includeInactive === 'true',
      revisionType,
      userId
    });

    res.json(revisions);
  } catch (error) {
    logger.error('Get wreck revisions error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get revision statistics for a wreck
app.get('/api/wrecks/:id/revisions/stats', async (req, res) => {
  try {
    const stats = await revisionsRepo.getRevisionStats(req.params.id);
    res.json(stats);
  } catch (error) {
    logger.error('Get revision stats error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create a new revision (edit a field)
app.post('/api/wrecks/:id/revisions/field-edit', requireAuth, async (req, res) => {
  try {
    const { userId, groupId, field, oldValue, newValue, comment } = req.body;

    if (!field || newValue === undefined) {
      return res.status(400).json({ error: 'field and newValue are required' });
    }

    const revision = await revisionsRepo.createRevision({
      wreckId: req.params.id,
      userId,
      groupId,
      revisionType: 'field_edit',
      changes: {
        field,
        old_value: oldValue,
        new_value: newValue
      },
      comment
    });

    res.json(revision);
  } catch (error) {
    logger.error('Create field edit revision error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add or update a note
app.post('/api/wrecks/:id/revisions/note', requireAuth, async (req, res) => {
  try {
    const { userId, groupId, note, visibility, comment } = req.body;

    if (!note) {
      return res.status(400).json({ error: 'note is required' });
    }

    const revision = await revisionsRepo.createRevision({
      wreckId: req.params.id,
      userId,
      groupId,
      revisionType: 'note_add',
      changes: {
        note,
        visibility: visibility || 'private'
      },
      comment
    });

    res.json(revision);
  } catch (error) {
    logger.error('Create note revision error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Toggle star status
app.post('/api/wrecks/:id/revisions/star', requireAuth, async (req, res) => {
  try {
    const { userId, groupId, starred } = req.body;

    if (starred === undefined) {
      return res.status(400).json({ error: 'starred is required' });
    }

    const revision = await revisionsRepo.createRevision({
      wreckId: req.params.id,
      userId,
      groupId,
      revisionType: 'star_toggle',
      changes: {
        starred
      }
    });

    res.json(revision);
  } catch (error) {
    logger.error('Create star revision error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add an image
app.post('/api/wrecks/:id/revisions/image', requireAuth, async (req, res) => {
  try {
    const { userId, groupId, imageUrl, imageName, comment } = req.body;

    if (!imageUrl || !imageName) {
      return res.status(400).json({ error: 'imageUrl and imageName are required' });
    }

    const revision = await revisionsRepo.createRevision({
      wreckId: req.params.id,
      userId,
      groupId,
      revisionType: 'image_add',
      changes: {
        image_url: imageUrl,
        image_name: imageName
      },
      comment
    });

    res.json(revision);
  } catch (error) {
    logger.error('Create image revision error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete an image (by marking the add revision as inactive)
app.delete('/api/wrecks/:id/revisions/image/:revisionId', requireAuth, async (req, res) => {
  try {
    const { userId, groupId, comment } = req.body;

    // Create a delete revision
    const revision = await revisionsRepo.createRevision({
      wreckId: req.params.id,
      userId,
      groupId,
      revisionType: 'image_delete',
      changes: {
        image_revision_id: parseInt(req.params.revisionId)
      },
      comment
    });

    res.json(revision);
  } catch (error) {
    logger.error('Delete image revision error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Deactivate a revision (undo)
app.post('/api/revisions/:id/deactivate', requireAuth, async (req, res) => {
  try {
    const { userId } = req.body;

    const success = await revisionsRepo.deactivateRevision(
      parseInt(req.params.id),
      userId
    );

    if (!success) {
      return res.status(404).json({ error: 'Revision not found or not owned by user' });
    }

    res.json({ success: true });
  } catch (error) {
    logger.error('Deactivate revision error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Reactivate a revision (redo)
app.post('/api/revisions/:id/reactivate', requireAuth, async (req, res) => {
  try {
    const { userId } = req.body;

    const success = await revisionsRepo.reactivateRevision(
      parseInt(req.params.id),
      userId
    );

    if (!success) {
      return res.status(404).json({ error: 'Revision not found or not owned by user' });
    }

    res.json({ success: true });
  } catch (error) {
    logger.error('Reactivate revision error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all revisions by a user
app.get('/api/users/:userId/revisions', async (req, res) => {
  try {
    const { limit, offset } = req.query;

    const revisions = await revisionsRepo.getUserRevisions(req.params.userId, {
      limit: limit ? parseInt(limit) : 50,
      offset: offset ? parseInt(offset) : 0
    });

    res.json(revisions);
  } catch (error) {
    logger.error('Get user revisions error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// WRECK BULK OPERATIONS
// ============================================================================

// Save wrecks (bulk upsert)
app.post('/api/wrecks/save', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { wrecks, userId, groupId } = req.body;

    if (!Array.isArray(wrecks) || wrecks.length === 0) {
      // A non-array or empty array would wipe the entire wrecks table via deleteAll()
      return res.status(400).json({ error: 'refusing empty bulk save' });
    }

    // Delete all existing wrecks and insert new ones
    // This maintains the "replace all" behavior of the original implementation
    await wrecksRepo.deleteAll();

    // Add user/group info to each wreck if provided
    const wrecksWithUser = wrecks.map(wreck => ({
      ...wreck,
      userId: userId || wreck.userId || null,
      groupId: groupId || wreck.groupId || null
    }));

    const savedWrecks = await wrecksRepo.createMany(wrecksWithUser);

    res.json({
      success: true,
      message: `Saved ${savedWrecks.length} wrecks`,
      count: savedWrecks.length
    });

  } catch (error) {
    logger.error('Save wrecks error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// WEATHER & TIDE API
// ============================================================================

// Rate limiter for weather/tide API (30 requests per minute per IP)
const weatherRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 requests per minute
  message: {
    error: 'Too many weather requests',
    message: 'Please wait before requesting weather data again',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false
  // Uses default IP-based key generator
});

// Get weather for a wreck
app.get('/api/weather/:wreckId', weatherRateLimiter, async (req, res) => {
  try {
    const wreck = await wrecksRepo.findById(req.params.wreckId);

    if (!wreck) {
      return res.status(404).json({ error: 'Wreck not found' });
    }

    const weather = await weatherService.getWeatherForLocation(
      wreck.latitude,
      wreck.longitude
    );

    res.json({ weather });
  } catch (error) {
    logger.error('Weather API error:', error);
    res.status(500).json({
      error: 'Failed to fetch weather data',
      message: error.message
    });
  }
});

// Get weather for specific coordinates
app.get('/api/weather/coords/:lat/:lon', weatherRateLimiter, async (req, res) => {
  try {
    const lat = parseFloat(req.params.lat);
    const lon = parseFloat(req.params.lon);

    if (isNaN(lat) || isNaN(lon)) {
      return res.status(400).json({ error: 'Invalid coordinates' });
    }

    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return res.status(400).json({ error: 'Coordinates out of range' });
    }

    const weather = await weatherService.getWeatherForLocation(lat, lon);
    res.json({ weather });
  } catch (error) {
    logger.error('Weather API error:', error);
    res.status(500).json({
      error: 'Failed to fetch weather data',
      message: error.message
    });
  }
});

// Get tide information for a wreck
app.get('/api/tide/:wreckId', weatherRateLimiter, async (req, res) => {
  try {
    const wreck = await wrecksRepo.findById(req.params.wreckId);

    if (!wreck) {
      return res.status(404).json({ error: 'Wreck not found' });
    }

    const tide = await weatherService.getTideForLocation(
      wreck.latitude,
      wreck.longitude
    );

    res.json({ tide });
  } catch (error) {
    logger.error('Tide API error:', error);
    res.status(500).json({
      error: 'Failed to fetch tide data',
      message: error.message
    });
  }
});

// Get tide information for specific coordinates
app.get('/api/tide/coords/:lat/:lon', weatherRateLimiter, async (req, res) => {
  try {
    const lat = parseFloat(req.params.lat);
    const lon = parseFloat(req.params.lon);

    if (isNaN(lat) || isNaN(lon)) {
      return res.status(400).json({ error: 'Invalid coordinates' });
    }

    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return res.status(400).json({ error: 'Coordinates out of range' });
    }

    const tide = await weatherService.getTideForLocation(lat, lon);
    res.json({ tide });
  } catch (error) {
    logger.error('Tide API error:', error);
    res.status(500).json({
      error: 'Failed to fetch tide data',
      message: error.message
    });
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    stripe: !!process.env.STRIPE_SECRET_KEY,
  });
});

// ============================================================================
// ERROR HANDLING MIDDLEWARE
// ============================================================================

// Multer error handler
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'File too large',
        code: 'FILE_TOO_LARGE',
        maxSize: '10MB',
        help: 'Please reduce file size or split into multiple files'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        error: 'Too many files',
        code: 'TOO_MANY_FILES',
        help: 'Upload one file at a time'
      });
    }
    return res.status(400).json({
      error: error.message,
      code: error.code
    });
  }

  // Parse custom error messages with codes
  if (error.message && error.message.includes(':')) {
    const [code, message] = error.message.split(':');
    return res.status(400).json({
      error: message.trim(),
      code: code.trim()
    });
  }

  // Pass to next error handler if not a Multer error
  next(error);
});

// General error handler
app.use((error, req, res, next) => {
  logger.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR'
  });
});

// ============================================================================
// START SERVER
// ============================================================================

const server = app.listen(PORT, () => {
  logger.info(`\n🚢 Shipwreck Server running on port ${PORT}`);
  logger.info(`📊 Health check: http://localhost:${PORT}/api/health`);
  logger.info(`💳 Stripe: ${process.env.STRIPE_SECRET_KEY ? 'Configured' : 'Not configured'}`);
  logger.info(`🗄️  Database: PostgreSQL`);
});

// Schedule weather cache cleanup every hour
const CACHE_CLEANUP_INTERVAL = 60 * 60 * 1000; // 1 hour
let cleanupTimer = null;

const runCacheCleanup = async () => {
  try {
    const deletedCount = await weatherService.cleanupExpiredCache();
    if (deletedCount > 0) {
      logger.info(`Weather cache cleanup: removed ${deletedCount} expired entries`);
    }
  } catch (error) {
    logger.error('Weather cache cleanup error:', error.message);
  }
};

// Schedule materialized views refresh every 15 minutes
const MV_REFRESH_INTERVAL = 15 * 60 * 1000; // 15 minutes
let mvRefreshTimer = null;

const refreshMaterializedViews = async () => {
  try {
    // Check if materialized views exist first
    const checkResult = await dbQuery(`
      SELECT matviewname FROM pg_matviews
      WHERE schemaname = 'public' AND matviewname = 'mv_wreck_current_state'
    `);

    if (checkResult.rows.length > 0) {
      await dbQuery('SELECT refresh_all_materialized_views()');
      logger.debug('Materialized views refreshed');
    }
  } catch (error) {
    // Silently ignore if materialized views don't exist yet
    if (!error.message.includes('does not exist')) {
      logger.error('Materialized views refresh error:', error.message);
    }
  }
};

// Schedule revision archival daily (runs at startup then every 24 hours)
const ARCHIVAL_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours
let archivalTimer = null;

const runRevisionArchival = async () => {
  try {
    // Check if archival table exists
    const checkResult = await dbQuery(`
      SELECT tablename FROM pg_tables
      WHERE schemaname = 'public' AND tablename = 'wreck_revisions_archive'
    `);

    if (checkResult.rows.length > 0) {
      const result = await dbQuery('SELECT * FROM run_archival()');
      const stats = result.rows[0];
      if (stats.total > 0) {
        logger.info(`Revision archival: ${stats.total} revisions archived ` +
          `(age: ${stats.old_revisions}, soft-deleted: ${stats.soft_deleted}, orphaned: ${stats.orphaned})`);
      }
    }
  } catch (error) {
    // Silently ignore if archival tables don't exist yet
    if (!error.message.includes('does not exist')) {
      logger.error('Revision archival error:', error.message);
    }
  }
};

// Run initial tasks after 5 minutes (let server stabilize first)
setTimeout(() => {
  runCacheCleanup();
  refreshMaterializedViews();
  runRevisionArchival();
  // Then run on schedule
  cleanupTimer = setInterval(runCacheCleanup, CACHE_CLEANUP_INTERVAL);
  mvRefreshTimer = setInterval(refreshMaterializedViews, MV_REFRESH_INTERVAL);
  archivalTimer = setInterval(runRevisionArchival, ARCHIVAL_INTERVAL);
  logger.info('Scheduled tasks initialized (cache: hourly, MV: 15min, archival: daily)');
}, 5 * 60 * 1000);

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} signal received: closing HTTP server`);
  if (cleanupTimer) clearInterval(cleanupTimer);
  if (mvRefreshTimer) clearInterval(mvRefreshTimer);
  if (archivalTimer) clearInterval(archivalTimer);
  logger.info('Scheduled task timers cleared');
  server.close(async () => {
    logger.info('HTTP server closed');
    await closePool();
    logger.info('Database pool closed');
    process.exit(0);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export default app;
