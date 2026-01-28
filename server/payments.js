/**
 * Payment Management System
 *
 * Handles Stripe payment tracking, premium feature grants, and audit logging.
 * For demo purposes, uses JSON files. In production, use a proper database.
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// File paths
const PAYMENTS_FILE = path.join(__dirname, '..', 'data', 'payments.json');
const SUBSCRIPTIONS_FILE = path.join(__dirname, '..', 'data', 'subscriptions.json');
const AUDIT_LOG_FILE = path.join(__dirname, '..', 'data', 'payment-audit.log');

// Payment status enum
export const PaymentStatus = {
  PENDING: 'pending',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
  REFUNDED: 'refunded',
  CANCELED: 'canceled'
};

// Subscription tier enum
export const SubscriptionTier = {
  FREE: 'free',
  PREMIUM: 'premium',
  PREMIUM_PLUS: 'premium_plus'
};

// Premium feature durations (in milliseconds)
const PREMIUM_DURATIONS = {
  '500': 30 * 24 * 60 * 60 * 1000,  // $5.00 = 30 days
  '1000': 90 * 24 * 60 * 60 * 1000, // $10.00 = 90 days
  '2000': 365 * 24 * 60 * 60 * 1000 // $20.00 = 365 days
};

/**
 * Initialize data files if they don't exist
 */
export async function initializePaymentData() {
  const dataDir = path.join(__dirname, '..', 'data');

  try {
    await fs.mkdir(dataDir, { recursive: true });
  } catch (err) {
    // Directory might already exist
  }

  // Initialize payments file
  try {
    await fs.access(PAYMENTS_FILE);
  } catch {
    await fs.writeFile(PAYMENTS_FILE, JSON.stringify([], null, 2));
  }

  // Initialize subscriptions file
  try {
    await fs.access(SUBSCRIPTIONS_FILE);
  } catch {
    await fs.writeFile(SUBSCRIPTIONS_FILE, JSON.stringify([], null, 2));
  }

  // Initialize audit log
  try {
    await fs.access(AUDIT_LOG_FILE);
  } catch {
    await fs.writeFile(AUDIT_LOG_FILE, '');
  }
}

/**
 * Read payments data
 */
async function readPayments() {
  try {
    const data = await fs.readFile(PAYMENTS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

/**
 * Write payments data
 */
async function writePayments(payments) {
  await fs.writeFile(PAYMENTS_FILE, JSON.stringify(payments, null, 2));
}

/**
 * Read subscriptions data
 */
async function readSubscriptions() {
  try {
    const data = await fs.readFile(SUBSCRIPTIONS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

/**
 * Write subscriptions data
 */
async function writeSubscriptions(subscriptions) {
  await fs.writeFile(SUBSCRIPTIONS_FILE, JSON.stringify(subscriptions, null, 2));
}

/**
 * Append to audit log
 */
async function auditLog(action, details) {
  const timestamp = new Date().toISOString();
  const logEntry = `${timestamp} | ${action} | ${JSON.stringify(details)}\n`;
  await fs.appendFile(AUDIT_LOG_FILE, logEntry);
}

/**
 * Record a new payment
 */
export async function recordPayment(paymentData) {
  const payments = await readPayments();

  const payment = {
    id: paymentData.paymentIntentId,
    userId: paymentData.userId || null,
    amount: paymentData.amount,
    currency: paymentData.currency || 'usd',
    status: paymentData.status || PaymentStatus.PENDING,
    stripePaymentIntentId: paymentData.paymentIntentId,
    stripeCustomerId: paymentData.customerId || null,
    metadata: paymentData.metadata || {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  payments.push(payment);
  await writePayments(payments);

  await auditLog('PAYMENT_RECORDED', {
    paymentId: payment.id,
    userId: payment.userId,
    amount: payment.amount,
    status: payment.status
  });

  return payment;
}

/**
 * Update payment status
 */
export async function updatePaymentStatus(paymentIntentId, status, metadata = {}) {
  const payments = await readPayments();
  const payment = payments.find(p => p.id === paymentIntentId || p.stripePaymentIntentId === paymentIntentId);

  if (!payment) {
    throw new Error(`Payment not found: ${paymentIntentId}`);
  }

  payment.status = status;
  payment.metadata = { ...payment.metadata, ...metadata };
  payment.updatedAt = new Date().toISOString();

  await writePayments(payments);

  await auditLog('PAYMENT_STATUS_UPDATED', {
    paymentId: payment.id,
    oldStatus: payment.status,
    newStatus: status,
    metadata
  });

  return payment;
}

/**
 * Grant premium access to a user
 */
export async function grantPremiumAccess(userId, paymentIntentId, amount) {
  const subscriptions = await readSubscriptions();

  // Calculate expiration based on amount
  const duration = PREMIUM_DURATIONS[amount.toString()] || PREMIUM_DURATIONS['500'];
  const expiresAt = new Date(Date.now() + duration).toISOString();

  // Check if user already has a subscription
  let subscription = subscriptions.find(s => s.userId === userId);

  if (subscription) {
    // Extend existing subscription
    const currentExpiry = new Date(subscription.expiresAt);
    const now = new Date();
    const baseTime = currentExpiry > now ? currentExpiry : now;
    subscription.expiresAt = new Date(baseTime.getTime() + duration).toISOString();
    subscription.tier = SubscriptionTier.PREMIUM;
    subscription.updatedAt = new Date().toISOString();
    subscription.lastPaymentId = paymentIntentId;
  } else {
    // Create new subscription
    subscription = {
      id: `sub_${crypto.randomBytes(12).toString('hex')}`,
      userId,
      tier: SubscriptionTier.PREMIUM,
      status: 'active',
      startedAt: new Date().toISOString(),
      expiresAt,
      lastPaymentId: paymentIntentId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    subscriptions.push(subscription);
  }

  await writeSubscriptions(subscriptions);

  await auditLog('PREMIUM_GRANTED', {
    userId,
    paymentId: paymentIntentId,
    amount,
    expiresAt: subscription.expiresAt,
    tier: subscription.tier
  });

  return subscription;
}

/**
 * Check if user has premium access
 */
export async function checkPremiumStatus(userId) {
  const subscriptions = await readSubscriptions();
  const subscription = subscriptions.find(s => s.userId === userId);

  if (!subscription) {
    return {
      hasPremium: false,
      tier: SubscriptionTier.FREE,
      expiresAt: null
    };
  }

  // Check if subscription is expired
  const now = new Date();
  const expiresAt = new Date(subscription.expiresAt);

  if (expiresAt < now) {
    return {
      hasPremium: false,
      tier: SubscriptionTier.FREE,
      expiresAt: subscription.expiresAt,
      expired: true
    };
  }

  return {
    hasPremium: true,
    tier: subscription.tier,
    expiresAt: subscription.expiresAt,
    daysRemaining: Math.ceil((expiresAt - now) / (24 * 60 * 60 * 1000))
  };
}

/**
 * Get payment history for a user
 */
export async function getUserPayments(userId) {
  const payments = await readPayments();
  return payments.filter(p => p.userId === userId).sort((a, b) =>
    new Date(b.createdAt) - new Date(a.createdAt)
  );
}

/**
 * Get all subscriptions (admin only)
 */
export async function getAllSubscriptions() {
  return await readSubscriptions();
}

/**
 * Revoke premium access
 */
export async function revokePremiumAccess(userId, reason) {
  const subscriptions = await readSubscriptions();
  const subscription = subscriptions.find(s => s.userId === userId);

  if (!subscription) {
    throw new Error(`Subscription not found for user: ${userId}`);
  }

  subscription.status = 'canceled';
  subscription.canceledAt = new Date().toISOString();
  subscription.cancelReason = reason;
  subscription.updatedAt = new Date().toISOString();

  await writeSubscriptions(subscriptions);

  await auditLog('PREMIUM_REVOKED', {
    userId,
    reason,
    subscriptionId: subscription.id
  });

  return subscription;
}

/**
 * Handle refund
 */
export async function handleRefund(paymentIntentId, reason) {
  const payment = await updatePaymentStatus(paymentIntentId, PaymentStatus.REFUNDED, { reason });

  if (payment.userId) {
    await revokePremiumAccess(payment.userId, `Refund: ${reason}`);
  }

  await auditLog('REFUND_PROCESSED', {
    paymentId: payment.id,
    userId: payment.userId,
    amount: payment.amount,
    reason
  });

  return payment;
}

/**
 * Get payment statistics
 */
export async function getPaymentStats() {
  const payments = await readPayments();
  const subscriptions = await readSubscriptions();

  const stats = {
    totalPayments: payments.length,
    successfulPayments: payments.filter(p => p.status === PaymentStatus.SUCCEEDED).length,
    failedPayments: payments.filter(p => p.status === PaymentStatus.FAILED).length,
    refundedPayments: payments.filter(p => p.status === PaymentStatus.REFUNDED).length,
    totalRevenue: payments
      .filter(p => p.status === PaymentStatus.SUCCEEDED)
      .reduce((sum, p) => sum + p.amount, 0),
    activeSubscriptions: subscriptions.filter(s => {
      const expiresAt = new Date(s.expiresAt);
      return expiresAt > new Date() && s.status === 'active';
    }).length,
    expiredSubscriptions: subscriptions.filter(s => {
      const expiresAt = new Date(s.expiresAt);
      return expiresAt <= new Date() || s.status === 'canceled';
    }).length
  };

  return stats;
}

export default {
  initializePaymentData,
  recordPayment,
  updatePaymentStatus,
  grantPremiumAccess,
  checkPremiumStatus,
  getUserPayments,
  getAllSubscriptions,
  revokePremiumAccess,
  handleRefund,
  getPaymentStats,
  PaymentStatus,
  SubscriptionTier
};
