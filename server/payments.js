/**
 * Payment Management System
 *
 * Handles Stripe payment tracking, premium feature grants, and audit logging.
 * Uses PostgreSQL database for data persistence.
 */

import crypto from 'crypto';
import * as paymentsRepo from './repositories/payments.js';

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
  PREMIUM: 'premium'
};

// Premium feature durations (in milliseconds)
const PREMIUM_DURATIONS = {
  '500': 30 * 24 * 60 * 60 * 1000,  // $5.00 = 30 days
  '1000': 90 * 24 * 60 * 60 * 1000, // $10.00 = 90 days
  '2000': 365 * 24 * 60 * 60 * 1000 // $20.00 = 365 days
};

/**
 * Record a payment
 */
export async function recordPayment(paymentData) {
  const {
    paymentIntentId,
    userId,
    amount,
    currency = 'usd',
    status,
    customerId = null,
    metadata = {}
  } = paymentData;

  const paymentId = `pi_${crypto.randomBytes(12).toString('hex')}`;

  const payment = await paymentsRepo.createPayment({
    id: paymentId,
    userId,
    amount,
    currency,
    status,
    stripePaymentIntentId: paymentIntentId,
    stripeCustomerId: customerId,
    metadata
  });

  // Log to audit
  await paymentsRepo.logAuditEvent('PAYMENT_RECORDED', {
    paymentId: payment.id,
    userId,
    amount,
    status
  });

  return payment;
}

/**
 * Update payment status
 */
export async function updatePaymentStatus(paymentIntentId, newStatus) {
  const payment = await paymentsRepo.findPaymentByStripeId(paymentIntentId);

  if (!payment) {
    throw new Error(`Payment not found for Stripe ID: ${paymentIntentId}`);
  }

  const updated = await paymentsRepo.updatePaymentStatus(payment.id, newStatus);

  // Log to audit
  await paymentsRepo.logAuditEvent('PAYMENT_STATUS_UPDATED', {
    paymentId: payment.id,
    userId: payment.user_id,
    oldStatus: payment.status,
    newStatus
  });

  return updated;
}

/**
 * Grant premium access to a user
 */
export async function grantPremiumAccess(userId, paymentIntentId, amount) {
  // Determine duration based on amount
  const duration = PREMIUM_DURATIONS[amount.toString()] || PREMIUM_DURATIONS['500'];

  // Check if user already has a subscription
  const existingSubscription = await paymentsRepo.findSubscriptionByUserId(userId);

  let expiresAt;
  if (existingSubscription) {
    // Extend existing subscription
    const currentExpiry = new Date(existingSubscription.expires_at);
    const now = new Date();

    if (currentExpiry > now) {
      // Not expired yet, extend from current expiry
      expiresAt = new Date(currentExpiry.getTime() + duration);
    } else {
      // Expired, start from now
      expiresAt = new Date(Date.now() + duration);
    }
  } else {
    // New subscription
    expiresAt = new Date(Date.now() + duration);
  }

  const subscriptionId = `sub_${crypto.randomBytes(12).toString('hex')}`;

  const payment = await paymentsRepo.findPaymentByStripeId(paymentIntentId);

  const subscription = await paymentsRepo.upsertSubscription({
    id: subscriptionId,
    userId,
    tier: SubscriptionTier.PREMIUM,
    status: 'active',
    startedAt: new Date().toISOString(),
    expiresAt: expiresAt.toISOString(),
    lastPaymentId: payment?.id || null
  });

  // Log to audit
  await paymentsRepo.logAuditEvent('PREMIUM_GRANTED', {
    userId,
    paymentId: payment?.id,
    amount,
    expiresAt: subscription.expires_at
  });

  return subscription;
}

/**
 * Check premium status for a user
 */
export async function checkPremiumStatus(userId) {
  return await paymentsRepo.checkPremiumStatus(userId);
}

/**
 * Get payment history for a user
 */
export async function getUserPayments(userId) {
  return await paymentsRepo.getPaymentHistory(userId);
}

/**
 * Handle refund
 */
export async function handleRefund(paymentIntentId, reason = 'Refund') {
  const payment = await paymentsRepo.findPaymentByStripeId(paymentIntentId);

  if (!payment) {
    throw new Error(`Payment not found for Stripe ID: ${paymentIntentId}`);
  }

  // Update payment status
  await paymentsRepo.updatePaymentStatus(payment.id, PaymentStatus.REFUNDED);

  // Log refund
  await paymentsRepo.logAuditEvent('REFUND_PROCESSED', {
    paymentId: payment.id,
    userId: payment.user_id,
    amount: payment.amount,
    reason
  });

  // Revoke premium access
  const subscription = await paymentsRepo.findSubscriptionByUserId(payment.user_id);

  if (subscription) {
    await paymentsRepo.updateSubscriptionStatus(payment.user_id, 'canceled');

    // Log premium revocation
    await paymentsRepo.logAuditEvent('PREMIUM_REVOKED', {
      userId: payment.user_id,
      reason: `Refund: ${reason}`
    });
  }

  return payment;
}

/**
 * Get payment statistics
 */
export async function getPaymentStats() {
  const paymentStats = await paymentsRepo.getPaymentStats();
  const subscriptionStats = await paymentsRepo.getSubscriptionStats();

  return {
    ...paymentStats,
    ...subscriptionStats
  };
}

export default {
  recordPayment,
  updatePaymentStatus,
  grantPremiumAccess,
  checkPremiumStatus,
  getUserPayments,
  handleRefund,
  getPaymentStats,
  PaymentStatus,
  SubscriptionTier
};
