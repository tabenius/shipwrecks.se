/**
 * Payment Repository
 * Database operations for payments, subscriptions, and payment audit
 */

import { query, getClient } from '../database.js';

// ============ PAYMENTS ============

/**
 * Create a payment record
 * @param {Object} paymentData
 * @returns {Promise<Object>}
 */
export async function createPayment(paymentData) {
  const {
    id,
    userId,
    amount,
    currency = 'usd',
    status,
    stripePaymentIntentId,
    stripeCustomerId = null,
    metadata = {}
  } = paymentData;

  const result = await query(
    `INSERT INTO payments (id, user_id, amount, currency, status, stripe_payment_intent_id, stripe_customer_id, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [id, userId, amount, currency, status, stripePaymentIntentId, stripeCustomerId, JSON.stringify(metadata)]
  );

  return result.rows[0];
}

/**
 * Find payment by ID
 * @param {string} paymentId
 * @returns {Promise<Object|null>}
 */
export async function findPaymentById(paymentId) {
  const result = await query(
    'SELECT * FROM payments WHERE id = $1',
    [paymentId]
  );
  return result.rows[0] || null;
}

/**
 * Find payment by Stripe payment intent ID
 * @param {string} stripePaymentIntentId
 * @returns {Promise<Object|null>}
 */
export async function findPaymentByStripeId(stripePaymentIntentId) {
  const result = await query(
    'SELECT * FROM payments WHERE stripe_payment_intent_id = $1',
    [stripePaymentIntentId]
  );
  return result.rows[0] || null;
}

/**
 * Update payment status
 * @param {string} paymentId
 * @param {string} status
 * @returns {Promise<Object>}
 */
export async function updatePaymentStatus(paymentId, status) {
  const result = await query(
    'UPDATE payments SET status = $1 WHERE id = $2 RETURNING *',
    [status, paymentId]
  );
  return result.rows[0];
}

/**
 * Get payment history for a user
 * @param {string} userId
 * @returns {Promise<Array>}
 */
export async function getPaymentHistory(userId) {
  const result = await query(
    'SELECT * FROM payments WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return result.rows;
}

/**
 * Get payment statistics
 * @returns {Promise<Object>}
 */
export async function getPaymentStats() {
  const result = await query(`
    SELECT
      COUNT(*) as total_payments,
      COUNT(*) FILTER (WHERE status = 'succeeded') as successful_payments,
      COUNT(*) FILTER (WHERE status = 'failed') as failed_payments,
      COUNT(*) FILTER (WHERE status = 'refunded') as refunded_payments,
      COALESCE(SUM(amount) FILTER (WHERE status = 'succeeded'), 0) as total_revenue
    FROM payments
  `);

  return result.rows[0];
}

// ============ SUBSCRIPTIONS ============

/**
 * Create or update subscription
 * @param {Object} subData
 * @returns {Promise<Object>}
 */
export async function upsertSubscription(subData) {
  const {
    id,
    userId,
    tier = 'premium',
    status = 'active',
    startedAt,
    expiresAt,
    lastPaymentId = null
  } = subData;

  const result = await query(
    `INSERT INTO subscriptions (id, user_id, tier, status, started_at, expires_at, last_payment_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (user_id)
     DO UPDATE SET
       tier = EXCLUDED.tier,
       status = EXCLUDED.status,
       expires_at = EXCLUDED.expires_at,
       last_payment_id = EXCLUDED.last_payment_id
     RETURNING *`,
    [id, userId, tier, status, startedAt, expiresAt, lastPaymentId]
  );

  return result.rows[0];
}

/**
 * Find subscription by user ID
 * @param {string} userId
 * @returns {Promise<Object|null>}
 */
export async function findSubscriptionByUserId(userId) {
  const result = await query(
    'SELECT * FROM subscriptions WHERE user_id = $1',
    [userId]
  );
  return result.rows[0] || null;
}

/**
 * Update subscription status
 * @param {string} userId
 * @param {string} status
 * @returns {Promise<Object>}
 */
export async function updateSubscriptionStatus(userId, status) {
  const result = await query(
    'UPDATE subscriptions SET status = $1 WHERE user_id = $2 RETURNING *',
    [status, userId]
  );
  return result.rows[0];
}

/**
 * Get subscription statistics
 * @returns {Promise<Object>}
 */
export async function getSubscriptionStats() {
  const result = await query(`
    SELECT
      COUNT(*) FILTER (WHERE status = 'active' AND expires_at > NOW()) as active_subscriptions,
      COUNT(*) FILTER (WHERE status = 'expired' OR expires_at <= NOW()) as expired_subscriptions
    FROM subscriptions
  `);

  return result.rows[0];
}

/**
 * Check if user has active premium
 * @param {string} userId
 * @returns {Promise<Object>}
 */
export async function checkPremiumStatus(userId) {
  const subscription = await findSubscriptionByUserId(userId);

  if (!subscription) {
    return {
      hasPremium: false,
      tier: 'free'
    };
  }

  const now = new Date();
  const expiresAt = new Date(subscription.expires_at);
  const expired = expiresAt < now;

  if (expired) {
    return {
      hasPremium: false,
      tier: 'free',
      expiresAt: subscription.expires_at,
      expired: true
    };
  }

  const daysRemaining = Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24));

  return {
    hasPremium: true,
    tier: subscription.tier,
    expiresAt: subscription.expires_at,
    daysRemaining
  };
}

// ============ PAYMENT AUDIT ============

/**
 * Log payment audit event
 * @param {string} action
 * @param {Object} details
 * @returns {Promise<void>}
 */
export async function logAuditEvent(action, details) {
  await query(
    `INSERT INTO payment_audit (action, user_id, payment_id, details)
     VALUES ($1, $2, $3, $4)`,
    [action, details.userId || null, details.paymentId || null, JSON.stringify(details)]
  );
}

/**
 * Get audit logs
 * @param {Object} options
 * @returns {Promise<Array>}
 */
export async function getAuditLogs(options = {}) {
  const { userId = null, limit = 100, offset = 0 } = options;

  let queryText = 'SELECT * FROM payment_audit WHERE 1=1';
  const params = [];
  let paramCount = 1;

  if (userId) {
    queryText += ` AND user_id = $${paramCount}`;
    params.push(userId);
    paramCount++;
  }

  queryText += ` ORDER BY timestamp DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
  params.push(limit, offset);

  const result = await query(queryText, params);
  return result.rows;
}

export default {
  // Payments
  createPayment,
  findPaymentById,
  findPaymentByStripeId,
  updatePaymentStatus,
  getPaymentHistory,
  getPaymentStats,

  // Subscriptions
  upsertSubscription,
  findSubscriptionByUserId,
  updateSubscriptionStatus,
  getSubscriptionStats,
  checkPremiumStatus,

  // Audit
  logAuditEvent,
  getAuditLogs
};
