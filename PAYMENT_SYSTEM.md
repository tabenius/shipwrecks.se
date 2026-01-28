# Payment System Documentation

## Overview
Complete server-side payment processing system with Stripe integration, premium feature management, and audit logging.

---

## Features

### ✅ Implemented

1. **Payment Recording** - Track all payment attempts
2. **Stripe Webhook Integration** - Automatic processing of payment events
3. **Premium Access Management** - Grant/revoke premium features
4. **Subscription Tracking** - Time-based premium access
5. **Refund Handling** - Automatic premium revocation on refunds
6. **Payment History** - Per-user payment tracking
7. **Audit Logging** - Complete audit trail of all payment actions
8. **Payment Statistics** - Revenue and subscription metrics

---

## Architecture

### Data Storage (JSON Files)

**For demo purposes only**. In production, use a proper database (PostgreSQL, MongoDB, etc.).

#### `/data/payments.json`
```json
[
  {
    "id": "pi_xxx",
    "userId": "user-001",
    "amount": 500,
    "currency": "usd",
    "status": "succeeded",
    "stripePaymentIntentId": "pi_xxx",
    "stripeCustomerId": "cus_xxx",
    "metadata": {},
    "createdAt": "2026-01-28T...",
    "updatedAt": "2026-01-28T..."
  }
]
```

#### `/data/subscriptions.json`
```json
[
  {
    "id": "sub_xxx",
    "userId": "user-001",
    "tier": "premium",
    "status": "active",
    "startedAt": "2026-01-28T...",
    "expiresAt": "2026-02-27T...",
    "lastPaymentId": "pi_xxx",
    "createdAt": "2026-01-28T...",
    "updatedAt": "2026-01-28T..."
  }
]
```

#### `/data/payment-audit.log`
```
2026-01-28T10:30:00.000Z | PAYMENT_RECORDED | {"paymentId":"pi_xxx","userId":"user-001","amount":500,"status":"succeeded"}
2026-01-28T10:30:01.000Z | PREMIUM_GRANTED | {"userId":"user-001","paymentId":"pi_xxx","amount":500,"expiresAt":"2026-02-27T..."}
```

---

## API Endpoints

### Create Payment Intent
```http
POST /api/create-payment-intent
Content-Type: application/json

{
  "amount": 500,
  "currency": "usd",
  "description": "Premium Access - 30 days",
  "userId": "user-001"
}
```

**Response:**
```json
{
  "clientSecret": "pi_xxx_secret_xxx",
  "paymentIntentId": "pi_xxx"
}
```

**Notes:**
- `amount` is in cents (500 = $5.00)
- `userId` is required - linked to payment for premium grant
- Returns `clientSecret` for Stripe Elements on frontend

### Check Premium Status
```http
GET /api/premium/status/:userId
```

**Response:**
```json
{
  "hasPremium": true,
  "tier": "premium",
  "expiresAt": "2026-02-27T10:30:00.000Z",
  "daysRemaining": 28
}
```

**or if expired:**
```json
{
  "hasPremium": false,
  "tier": "free",
  "expiresAt": "2026-01-15T10:30:00.000Z",
  "expired": true
}
```

### Get Payment History
```http
GET /api/payments/history/:userId
```

**Response:**
```json
{
  "payments": [
    {
      "id": "pi_xxx",
      "amount": 500,
      "currency": "usd",
      "status": "succeeded",
      "createdAt": "2026-01-28T10:30:00.000Z"
    }
  ]
}
```

### Get Payment Statistics (Admin)
```http
GET /api/payments/stats
```

**Response:**
```json
{
  "totalPayments": 10,
  "successfulPayments": 8,
  "failedPayments": 2,
  "refundedPayments": 0,
  "totalRevenue": 4000,
  "activeSubscriptions": 6,
  "expiredSubscriptions": 2
}
```

**Note:** In production, add admin authentication middleware.

---

## Webhook Events Handled

### `payment_intent.succeeded`
- Records payment as succeeded
- Grants premium access to user
- Calculates expiration based on amount
- Creates or extends subscription
- Logs premium grant

### `payment_intent.payment_failed`
- Records payment as failed
- Logs failure details
- Does NOT grant premium access

### `payment_intent.canceled`
- Updates payment status to canceled
- Logs cancellation

### `charge.refunded`
- Updates payment status to refunded
- Revokes premium access
- Logs refund with reason

---

## Premium Tiers & Pricing

| Amount | Duration | Price |
|--------|----------|-------|
| $5.00 | 30 days | 500 cents |
| $10.00 | 90 days | 1000 cents |
| $20.00 | 365 days | 2000 cents |

**Configuration in `server/payments.js`:**
```javascript
const PREMIUM_DURATIONS = {
  '500': 30 * 24 * 60 * 60 * 1000,
  '1000': 90 * 24 * 60 * 60 * 1000,
  '2000': 365 * 24 * 60 * 60 * 1000
};
```

---

## Premium Access Logic

### New Subscription
User has no existing subscription:
- Create new subscription
- Set `expiresAt` = now + duration
- Status = `active`

### Extend Existing Subscription
User already has premium:
- If not expired: `expiresAt` = current expiry + duration
- If expired: `expiresAt` = now + duration
- Updates `lastPaymentId`

### Example Timeline
```
User purchases $5 premium on Jan 1:
  expiresAt = Feb 1

User purchases $10 premium on Jan 15:
  expiresAt = Feb 1 + 90 days = May 2

Premium automatically expires if no renewal
```

---

## Security Features

### 1. Webhook Signature Verification
```javascript
const sig = req.headers['stripe-signature'];
event = stripe.webhooks.constructEvent(
  req.body,
  sig,
  process.env.STRIPE_WEBHOOK_SECRET
);
```

Rejects webhooks without valid signature.

### 2. Payment Status Validation
Only `succeeded` payments grant premium access.

### 3. Audit Logging
All payment actions logged with:
- Timestamp
- Action type
- User ID
- Payment details

### 4. Metadata Validation
User ID must be in payment metadata:
```javascript
const userId = paymentIntent.metadata?.userId;
if (!userId) {
  logger.warn('No userId in payment metadata');
  return;
}
```

### 5. Amount Validation
Minimum $0.50 (50 cents):
```javascript
if (!amount || amount < 50) {
  return res.status(400).json({ error: 'Amount must be at least $0.50' });
}
```

---

## Setup Instructions

### 1. Environment Variables

Add to `.env`:
```bash
# Stripe Keys
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# Get webhook secret from Stripe Dashboard:
# Developers → Webhooks → Add endpoint → Reveal signing secret
```

### 2. Configure Stripe Webhook

**Stripe Dashboard:**
1. Go to Developers → Webhooks
2. Click "Add endpoint"
3. URL: `https://yourdomain.com/api/webhook`
4. Events to listen for:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `payment_intent.canceled`
   - `charge.refunded`
5. Copy webhook signing secret to `.env`

**For local testing with Stripe CLI:**
```bash
stripe listen --forward-to localhost:3001/api/webhook
# Copy webhook secret to .env as STRIPE_WEBHOOK_SECRET
```

### 3. Initialize Data Files
Data files are auto-created on server start:
```
/data/payments.json
/data/subscriptions.json
/data/payment-audit.log
```

---

## Frontend Integration

### Create Payment
```javascript
// 1. Create payment intent
const response = await fetch('/api/create-payment-intent', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    amount: 500, // $5.00
    userId: currentUser.id
  })
});

const { clientSecret } = await response.json();

// 2. Use Stripe Elements to collect payment
const stripe = await loadStripe(publishableKey);
const { error } = await stripe.confirmPayment({
  clientSecret,
  confirmParams: {
    return_url: 'https://yourdomain.com/payment-success'
  }
});
```

### Check Premium Status
```javascript
const response = await fetch(`/api/premium/status/${userId}`);
const status = await response.json();

if (status.hasPremium) {
  console.log(`Premium expires in ${status.daysRemaining} days`);
} else {
  console.log('User is on free tier');
}
```

### View Payment History
```javascript
const response = await fetch(`/api/payments/history/${userId}`);
const { payments } = await response.json();

payments.forEach(payment => {
  console.log(`${payment.amount / 100} ${payment.currency} - ${payment.status}`);
});
```

---

## Testing

### Test Payment Intent Creation
```bash
curl -X POST http://localhost:3001/api/create-payment-intent \
  -H "Content-Type: application/json" \
  -d '{"amount": 500, "userId": "user-001"}'
```

### Test Premium Status Check
```bash
curl http://localhost:3001/api/premium/status/user-001
```

### Test Webhook (with Stripe CLI)
```bash
# Terminal 1: Start server
npm run server

# Terminal 2: Forward webhooks
stripe listen --forward-to localhost:3001/api/webhook

# Terminal 3: Trigger test webhook
stripe trigger payment_intent.succeeded
```

### Simulate Payment Flow
```bash
# 1. Create payment intent
INTENT=$(curl -s -X POST http://localhost:3001/api/create-payment-intent \
  -H "Content-Type: application/json" \
  -d '{"amount": 500, "userId": "user-001"}' | jq -r .paymentIntentId)

# 2. Simulate webhook (use Stripe CLI)
stripe trigger payment_intent.succeeded --override payment_intent:metadata.userId=user-001

# 3. Check premium status
curl http://localhost:3001/api/premium/status/user-001
```

---

## Refund Handling

### Automatic on Stripe Refund
When a charge is refunded in Stripe:
1. `charge.refunded` webhook received
2. Payment status updated to `refunded`
3. Premium access revoked
4. Subscription status set to `canceled`
5. All actions logged to audit log

### Manual Refund in Stripe Dashboard
1. Stripe Dashboard → Payments → Select payment → Refund
2. Webhook automatically sent to server
3. Premium revoked automatically

---

## Audit Trail

All payment actions are logged to `/data/payment-audit.log`:

```
2026-01-28T10:30:00.000Z | PAYMENT_RECORDED | {"paymentId":"pi_xxx","userId":"user-001","amount":500,"status":"succeeded"}
2026-01-28T10:30:01.000Z | PREMIUM_GRANTED | {"userId":"user-001","paymentId":"pi_xxx","amount":500,"expiresAt":"2026-02-27T..."}
2026-01-28T11:00:00.000Z | REFUND_PROCESSED | {"paymentId":"pi_xxx","userId":"user-001","amount":500,"reason":"Customer requested refund"}
2026-01-28T11:00:01.000Z | PREMIUM_REVOKED | {"userId":"user-001","reason":"Refund: Customer requested refund"}
```

**Actions Logged:**
- `PAYMENT_RECORDED` - New payment recorded
- `PAYMENT_STATUS_UPDATED` - Status change
- `PREMIUM_GRANTED` - Premium access given
- `PREMIUM_REVOKED` - Premium access removed
- `REFUND_PROCESSED` - Refund issued

---

## Production Recommendations

### 1. Use a Database
Replace JSON files with PostgreSQL/MongoDB:
```sql
CREATE TABLE payments (
  id VARCHAR PRIMARY KEY,
  user_id VARCHAR NOT NULL,
  amount INTEGER NOT NULL,
  currency VARCHAR(3) NOT NULL,
  status VARCHAR(20) NOT NULL,
  stripe_payment_intent_id VARCHAR NOT NULL,
  metadata JSONB,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL
);

CREATE TABLE subscriptions (
  id VARCHAR PRIMARY KEY,
  user_id VARCHAR NOT NULL UNIQUE,
  tier VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL,
  started_at TIMESTAMP NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  last_payment_id VARCHAR,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_subscriptions_expires_at ON subscriptions(expires_at);
```

### 2. Add Authentication
Protect payment endpoints:
```javascript
// Require authentication
app.get('/api/premium/status/:userId', authenticate, async (req, res) => {
  // Verify req.user.id matches :userId or is admin
  if (req.user.id !== req.params.userId && !req.user.isAdmin) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  // ... rest of endpoint
});
```

### 3. Implement Webhook Retries
Stripe retries failed webhooks. Log failures:
```javascript
try {
  await grantPremiumAccess(userId, paymentIntentId, amount);
} catch (err) {
  logger.error('Failed to grant premium:', err);
  // Stripe will retry webhook
  return res.status(500).json({ error: 'Processing failed' });
}
```

### 4. Add Email Notifications
Send emails on:
- Payment success
- Premium expiration warning (7 days before)
- Refund processed
- Payment failure

### 5. Subscription Auto-Renewal
Implement recurring payments with Stripe Subscriptions API.

### 6. Rate Limiting
Protect payment endpoints:
```javascript
import rateLimit from 'express-rate-limit';

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10 // 10 payment attempts
});

app.post('/api/create-payment-intent', paymentLimiter, async (req, res) => {
  // ...
});
```

---

## Troubleshooting

### Webhook Not Received
1. Check Stripe Dashboard → Webhooks → View logs
2. Verify `STRIPE_WEBHOOK_SECRET` is correct
3. Ensure endpoint is publicly accessible (use ngrok for local testing)
4. Check server logs for signature verification errors

### Premium Not Granted
1. Check webhook was processed successfully
2. Verify `userId` in payment metadata
3. Check `/data/payment-audit.log` for `PREMIUM_GRANTED` entry
4. Verify `/data/subscriptions.json` has entry for user

### Payment Recorded but No Premium
1. Check payment status is `succeeded`
2. Verify webhook received and processed
3. Check audit log for errors
4. Ensure `userId` was in payment metadata

---

## Related Documentation

- Stripe API: https://stripe.com/docs/api
- Stripe Webhooks: https://stripe.com/docs/webhooks
- Authentication: `AUTH_AND_CORS_SECURITY.md`
- User Management: `USERS_README.md`

---

**Status:** ✅ Issue #3 Resolved - Payment logic fully implemented
**Date Completed:** 2026-01-28
**Features:** Payment tracking, premium grants, refunds, audit logging, statistics
**Production Ready:** Needs database migration + authentication
