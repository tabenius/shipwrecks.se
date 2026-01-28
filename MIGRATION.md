# Database Migration Guide

This guide explains how to migrate from JSON file storage to PostgreSQL database.

## Prerequisites

- Docker and Docker Compose installed
- Existing JSON data files (optional):
  - `src/data/users.json`
  - `src/data/wrecks.json`
  - `data/payments.json`
  - `data/subscriptions.json`

## Migration Steps

### 1. Set Up Environment

Create your `.env` file with database configuration:

```bash
cp .env.example .env
```

Edit `.env` and set:

```env
# Database connection (choose one method)

# Method 1: Full connection URL (recommended)
DATABASE_URL=postgresql://shipwrecks:your_password@localhost:5432/shipwrecks

# Method 2: Individual components
POSTGRES_USER=shipwrecks
POSTGRES_PASSWORD=your_password
POSTGRES_DB=shipwrecks
POSTGRES_HOST=localhost
POSTGRES_PORT=5432

# Other required settings
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3001
```

### 2. Start the Database

```bash
# Start PostgreSQL container
docker compose up -d postgres

# Check database is running
docker compose logs postgres

# Verify connection
docker compose exec postgres pg_isready -U shipwrecks
```

### 3. Run the Migration Script

The migration script will import your existing JSON data into PostgreSQL:

```bash
npm run migrate
```

This will:
- Create default groups (if they don't exist)
- Import users from `src/data/users.json`
- Import wrecks from `src/data/wrecks.json` or `data/wrecks.json`
- Import payments from `data/payments.json`
- Import subscriptions from `data/subscriptions.json`

**Output:**
```
🔄 Starting migration from JSON to PostgreSQL...

✓ Database connected at: 2026-01-28T...

📦 Migrating groups...
  ✓ Migrated 3 groups

👥 Migrating users...
  ✓ Migrated 3 users

🚢 Migrating wrecks...
  ℹ  Found wrecks at: /path/to/wrecks.json
  ✓ Migrated 150 wrecks (2 skipped)

💳 Migrating payments...
  ✓ Migrated 5 payments

📅 Migrating subscriptions...
  ✓ Migrated 3 subscriptions

📊 Migration Summary:
  Groups:        3
  Users:         3
  Wrecks:        150
  Payments:      5
  Subscriptions: 3

✅ Migration completed successfully!
```

### 4. Start the Application

```bash
# Start the full application stack
docker compose up -d

# Or run locally (with database in Docker)
npm run server
```

### 5. Verify the Migration

Check that data is in the database:

```bash
# Connect to database
docker compose exec postgres psql -U shipwrecks -d shipwrecks

# Check row counts
SELECT
  (SELECT COUNT(*) FROM users) as users,
  (SELECT COUNT(*) FROM wrecks) as wrecks,
  (SELECT COUNT(*) FROM groups) as groups,
  (SELECT COUNT(*) FROM payments) as payments,
  (SELECT COUNT(*) FROM subscriptions) as subscriptions;

# Exit psql
\q
```

## What Changed

### Server Code

The server (`server/index.js`) now uses PostgreSQL repositories instead of JSON files:

**Before:**
```javascript
// Read from JSON file
const wrecks = JSON.parse(fs.readFileSync('wrecks.json'));
```

**After:**
```javascript
// Read from database
const wrecks = await wrecksRepo.findAll();
```

### API Endpoints

All endpoints now interact with PostgreSQL:

- `GET /api/wrecks` - Fetch wrecks from database (with visibility filtering)
- `POST /api/wrecks/save` - Save wrecks to database (bulk upsert)
- `GET /api/premium/status/:userId` - Check premium status from database
- `GET /api/payments/history/:userId` - Get payment history from database
- `POST /api/create-payment-intent` - Create payment and save to database

### Payment System

Payment tracking (`server/payments.js`) updated to use database:

- Payments stored in `payments` table
- Subscriptions stored in `subscriptions` table
- Audit log in `payment_audit` table

All previous payment functions work the same but use PostgreSQL.

### Data Persistence

**Before:**
- Data stored in JSON files
- Manual file locking required
- No transaction support
- Limited concurrent access

**After:**
- Data stored in PostgreSQL
- ACID compliant transactions
- Proper indexing for performance
- Unlimited concurrent access
- Automatic timestamp tracking

## Troubleshooting

### Migration Script Fails

**Database connection refused:**
```bash
# Check if PostgreSQL is running
docker compose ps postgres

# Check logs
docker compose logs postgres

# Restart database
docker compose restart postgres
```

**Permission denied:**
```bash
# Ensure you're in the project directory
cd /path/to/shipwrecks.se

# Check .env file exists and has DATABASE_URL
cat .env | grep DATABASE_URL
```

**"No such file" errors:**
- The migration script looks for JSON files in standard locations
- If files don't exist, migration will skip them (this is OK)
- You can start fresh without existing data

### Server Won't Start

**Database not available:**
```
Error: connect ECONNREFUSED ::1:5432
```

Solution:
```bash
# Start database first
docker compose up -d postgres

# Wait for it to be ready
docker compose exec postgres pg_isready -U shipwrecks

# Then start server
npm run server
```

**Missing environment variables:**
```
Error: ALLOWED_ORIGINS environment variable is required
```

Solution: Ensure `.env` file has all required variables (see `.env.example`)

### Data Not Showing in App

1. **Check database has data:**
   ```bash
   docker compose exec postgres psql -U shipwrecks -d shipwrecks -c "SELECT COUNT(*) FROM wrecks;"
   ```

2. **Check API endpoint:**
   ```bash
   curl http://localhost:3001/api/wrecks
   ```

3. **Check server logs:**
   ```bash
   # If running in Docker
   docker compose logs app

   # If running locally
   # Check terminal output
   ```

## Rolling Back

If you need to go back to JSON files:

1. **Export data from PostgreSQL:**
   ```bash
   # Export wrecks
   docker compose exec postgres psql -U shipwrecks -d shipwrecks -c \
     "COPY (SELECT * FROM wrecks) TO STDOUT WITH CSV HEADER" > wrecks-backup.csv

   # Or use pg_dump for full backup
   docker compose exec postgres pg_dump -U shipwrecks shipwrecks > backup.sql
   ```

2. **Restore from backup:**
   ```bash
   docker compose exec -T postgres psql -U shipwrecks shipwrecks < backup.sql
   ```

## Production Deployment

For production:

1. **Use managed database service:**
   - AWS RDS PostgreSQL
   - Google Cloud SQL
   - DigitalOcean Managed Databases
   - Azure Database for PostgreSQL

2. **Set production DATABASE_URL:**
   ```env
   DATABASE_URL=postgresql://user:password@production-db.example.com:5432/shipwrecks?sslmode=require
   ```

3. **Enable SSL:**
   The database module automatically enables SSL in production mode (`NODE_ENV=production`)

4. **Set up backups:**
   - Automated daily backups
   - Point-in-time recovery
   - Backup retention policy

5. **Monitoring:**
   - Database connection pool stats
   - Query performance
   - Error tracking
   - Resource usage

## Next Steps

- Read [QUICKSTART.md](QUICKSTART.md) for Docker development setup
- Read [PAYMENT_SYSTEM.md](PAYMENT_SYSTEM.md) for payment integration
- Check `server/repositories/` for database query examples
- Customize database schema in `database/init/01-schema.sql`

---

**Migration completed!** Your application now uses PostgreSQL for all data storage. 🎉
