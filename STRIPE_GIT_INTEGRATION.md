# Stripe & Git Integration - Complete Guide

## 🎉 What's Been Added

Your Swedish Shipwreck Explorer now includes:

1. **💳 Stripe Payment Integration** - Accept payments for premium features
2. **📊 CSV Import API** - Upload or import CSV files from server
3. **🔄 Git Integration** - Automatically commit and push data changes
4. **🖥️ Backend Server** - Express.js API server with all integrations

## 📁 New File Structure

```
Y:\shipwreck/
├── server/                        # Backend API server
│   ├── index.js                   # Main server file
│   ├── package.json               # Server dependencies
│   ├── .env.example               # Environment template
│   └── uploads/                   # Temporary upload directory
│
├── src/
│   └── components/                # New React components
│       ├── CSVImporter.jsx        # CSV upload/import UI
│       ├── StripePayment.jsx      # Stripe payment UI
│       └── GitIntegration.jsx     # Git operations UI
│
└── .gitignore                     # Git ignore rules
```

## 🚀 Setup Instructions

### Step 1: Install Server Dependencies

```bash
cd Y:\shipwreck\server
npm install
```

### Step 2: Configure Environment Variables

Copy the example environment file:
```bash
copy .env.example .env
```

Edit `server/.env` and add your keys:
```env
# Get these from https://dashboard.stripe.com/test/apikeys
STRIPE_SECRET_KEY=sk_test_your_key_here
STRIPE_PUBLISHABLE_KEY=pk_test_your_key_here

# Get this from Stripe webhook settings
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Server settings
PORT=3001
NODE_ENV=development

# Git settings
GIT_REPO_PATH=Y:/shipwreck
GIT_BRANCH=main
GIT_COMMIT_USER_NAME=Shipwreck Bot
GIT_COMMIT_USER_EMAIL=bot@shipwreck.local
```

### Step 3: Install Client Dependencies

```bash
cd Y:\shipwreck
npm install
```

This installs the new Stripe React libraries.

### Step 4: Create .env for Client

Create `Y:\shipwreck\.env`:
```env
VITE_API_URL=http://localhost:3001
```

### Step 5: Start the Server

```bash
cd Y:\shipwreck\server
npm start

# Or for development with auto-reload:
npm run dev
```

Server runs on http://localhost:3001

### Step 6: Start the Client

```bash
cd Y:\shipwreck
npm run dev
```

Client runs on http://localhost:5173 (or 3000)

## 💳 Stripe Integration

### Features

- **Payment Intents** - Secure payment processing
- **Checkout Sessions** - Hosted checkout pages
- **Webhooks** - Handle payment events
- **Test Mode** - Use test cards for development

### API Endpoints

#### Get Publishable Key
```javascript
GET /api/config
Response: { publishableKey: "pk_test_..." }
```

#### Create Payment Intent
```javascript
POST /api/create-payment-intent
Body: {
  amount: 999,  // in cents ($9.99)
  currency: "usd",
  description: "Premium features"
}
Response: {
  clientSecret: "pi_...",
  paymentIntentId: "pi_..."
}
```

#### Create Checkout Session
```javascript
POST /api/create-checkout-session
Body: {
  priceId: "price_xxx",
  successUrl: "http://localhost:3000/success",
  cancelUrl: "http://localhost:3000/cancel"
}
Response: {
  sessionId: "cs_...",
  url: "https://checkout.stripe.com/..."
}
```

### Usage in App

```javascript
import StripePayment from './components/StripePayment';

function App() {
  return (
    <StripePayment
      amount={999}  // $9.99
      description="Premium Features"
      onSuccess={() => alert('Payment successful!')}
      onError={(err) => console.error(err)}
      currentTheme={currentTheme}
    />
  );
}
```

### Test Cards

Use these test card numbers in development:

| Card | Number | CVC | Expiry |
|------|--------|-----|--------|
| **Success** | 4242 4242 4242 4242 | Any 3 digits | Any future date |
| **Decline** | 4000 0000 0000 0002 | Any 3 digits | Any future date |
| **Auth Required** | 4000 0025 0000 3155 | Any 3 digits | Any future date |

## 📊 CSV Import Integration

### Features

- **Upload CSV/TSV** - Upload files from browser
- **Server Import** - Import files already on server
- **Validation** - Check data format and values
- **Error Reporting** - Detailed validation errors

### API Endpoints

#### Upload CSV
```javascript
POST /api/import/upload
Content-Type: multipart/form-data
Body: FormData with 'file' field

Response: {
  success: true,
  total: 10,
  valid: 8,
  invalid: 2,
  wrecks: [...],
  errors: [...]
}
```

#### Import from Server
```javascript
POST /api/import/server
Body: {
  filename: "example-wrecks.csv",
  delimiter: ","
}
Response: { same as upload }
```

### Usage in App

```javascript
import CSVImporter from './components/CSVImporter';

function App() {
  const handleImport = (wrecks) => {
    setWrecks([...wrecks, ...existingWrecks]);
    alert(`Imported ${wrecks.length} wrecks!`);
  };

  return (
    <CSVImporter
      onImportSuccess={handleImport}
      currentTheme={currentTheme}
    />
  );
}
```

### Required CSV Format

```csv
name,latitude,longitude,year,description,miscellaneous
Vasa,59.3293,18.0686,1628,Swedish warship...,Salvaged
Kronan,57.7089,11.9746,1676,Exploded in battle...,Largest warship
```

**Required fields:**
- name (string)
- latitude (number, -90 to 90)
- longitude (number, -180 to 180)
- year (integer)
- description (string)
- miscellaneous (string, optional)

## 🔄 Git Integration

### Features

- **Auto-commit** - Save changes to Git automatically
- **Push/Pull** - Sync with remote repository
- **Status** - View current Git state
- **History** - See recent commits

### API Endpoints

#### Save and Commit
```javascript
POST /api/wrecks/save
Body: {
  wrecks: [...],
  commitMessage: "Add new wrecks"
}
Response: {
  success: true,
  commit: "abc123",
  summary: {...}
}
```

#### Git Status
```javascript
GET /api/git/status
Response: {
  branch: "main",
  modified: ["src/data/wrecks.json"],
  ahead: 1,
  behind: 0
}
```

#### Git Log
```javascript
GET /api/git/log?limit=10
Response: {
  total: 10,
  commits: [
    {
      hash: "abc123",
      date: "2025-01-21",
      message: "Update wrecks",
      author: "Shipwreck Bot"
    }
  ]
}
```

#### Push to Remote
```javascript
POST /api/git/push
Body: {
  remote: "origin",
  branch: "main"
}
```

#### Pull from Remote
```javascript
POST /api/git/pull
```

### Usage in App

```javascript
import GitIntegration from './components/GitIntegration';

function App() {
  return (
    <GitIntegration
      wrecks={wrecks}
      currentTheme={currentTheme}
    />
  );
}
```

## 🔧 Configuration

### Server Port

Change in `server/.env`:
```env
PORT=3001
```

### CORS Origins

Add allowed origins in `server/.env`:
```env
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173,https://yourdomain.com
```

### File Upload Limits

Adjust in `server/.env`:
```env
MAX_FILE_SIZE=10485760  # 10MB in bytes
UPLOAD_DIR=./uploads
```

### Git Settings

Configure in `server/.env`:
```env
GIT_REPO_PATH=Y:/shipwreck
GIT_BRANCH=main
GIT_COMMIT_USER_NAME=Shipwreck Bot
GIT_COMMIT_USER_EMAIL=bot@shipwreck.local
```

## 🐛 Troubleshooting

### Stripe Not Working

**Issue**: "Invalid API key"
**Solution**: 
1. Check `.env` has correct keys
2. Keys should start with `sk_test_` and `pk_test_`
3. Get keys from https://dashboard.stripe.com/test/apikeys

**Issue**: Webhooks failing
**Solution**:
1. Use Stripe CLI for local testing
2. Install: `stripe listen --forward-to localhost:3001/api/webhook`
3. Get webhook secret from CLI output

### CSV Import Errors

**Issue**: "File not found on server"
**Solution**: Place CSV files in `Y:\shipwreck\data` directory

**Issue**: "Invalid latitude/longitude"
**Solution**: Ensure coordinates are numbers, not strings

### Git Integration Issues

**Issue**: "Git commit failed"
**Solution**:
1. Ensure Git is installed
2. Check repository is initialized
3. Configure Git user: `git config user.name "Your Name"`

**Issue**: "Push failed"
**Solution**:
1. Ensure remote is configured
2. Check authentication
3. May need SSH keys or credentials

### CORS Errors

**Issue**: "CORS policy blocked"
**Solution**:
1. Add your client URL to `ALLOWED_ORIGINS` in server/.env
2. Restart server after changes

## 📚 Example Integration

Here's a complete example adding all features to App.jsx:

```javascript
import React, { useState } from 'react';
import CSVImporter from './components/CSVImporter';
import StripePayment from './components/StripePayment';
import GitIntegration from './components/GitIntegration';

function App() {
  const [showImporter, setShowImporter] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [showGit, setShowGit] = useState(false);
  const [isPremium, setIsPremium] = useState(false);

  const handleImport = (newWrecks) => {
    setWrecks([...wrecks, ...newWrecks]);
    setShowImporter(false);
  };

  const handlePaymentSuccess = () => {
    setIsPremium(true);
    setShowPayment(false);
    alert('Welcome to Premium!');
  };

  return (
    <div>
      {/* Add buttons to header */}
      <button onClick={() => setShowImporter(true)}>Import CSV</button>
      <button onClick={() => setShowPayment(true)}>Go Premium</button>
      {isPremium && (
        <button onClick={() => setShowGit(true)}>Git Sync</button>
      )}

      {/* Modals */}
      {showImporter && (
        <div className="modal">
          <CSVImporter
            onImportSuccess={handleImport}
            currentTheme={currentTheme}
          />
        </div>
      )}

      {showPayment && (
        <div className="modal">
          <StripePayment
            amount={999}
            description="Premium Features - Unlimited wrecks & Git sync"
            onSuccess={handlePaymentSuccess}
            currentTheme={currentTheme}
          />
        </div>
      )}

      {showGit && isPremium && (
        <div className="modal">
          <GitIntegration
            wrecks={wrecks}
            currentTheme={currentTheme}
          />
        </div>
      )}
    </div>
  );
}
```

## 🚀 Deployment

### Production Checklist

- [ ] Use production Stripe keys (start with `sk_live_` and `pk_live_`)
- [ ] Set `NODE_ENV=production`
- [ ] Configure real webhook endpoint
- [ ] Set proper CORS origins
- [ ] Use HTTPS in production
- [ ] Secure `.env` files (never commit)
- [ ] Set up proper logging
- [ ] Configure Git SSH keys for auto-push

### Environment Variables

Production `.env`:
```env
# Production Stripe keys
STRIPE_SECRET_KEY=sk_live_your_key_here
STRIPE_PUBLISHABLE_KEY=pk_live_your_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_production_secret

# Production settings
NODE_ENV=production
PORT=3001
ALLOWED_ORIGINS=https://yourdomain.com

# Git (use SSH for auto-push)
GIT_REPO_PATH=/var/www/shipwreck
GIT_BRANCH=main
```

## 📖 API Reference

Complete API documentation available at:
```
http://localhost:3001/api/health
```

Returns:
```json
{
  "status": "ok",
  "timestamp": "2025-01-21T12:00:00.000Z",
  "stripe": true,
  "git": true
}
```

---

**Version**: 2.0.0  
**Status**: ✅ Complete and Ready  
**Last Updated**: 2025-01-21

Need help? Check server logs or open an issue!
