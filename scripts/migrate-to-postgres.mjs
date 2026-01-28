#!/usr/bin/env node
/**
 * Migration Script: JSON to PostgreSQL
 *
 * Migrates data from JSON files to PostgreSQL database
 * - Users from data/users.json
 * - Wrecks from data/wrecks.json or src/data/wrecks.json
 * - Payments from data/payments.json
 * - Subscriptions from data/subscriptions.json
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
const { Pool } = pg;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, '..');

// Database configuration
function getDatabaseConfig() {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: false
    };
  }

  return {
    user: process.env.POSTGRES_USER || 'shipwrecks',
    password: process.env.POSTGRES_PASSWORD || 'shipwrecks_dev_password',
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    database: process.env.POSTGRES_DB || 'shipwrecks',
    ssl: false
  };
}

const pool = new Pool(getDatabaseConfig());

/**
 * Read JSON file
 */
function readJSON(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    if (err.code === 'ENOENT') {
      console.log(`  ℹ  File not found: ${filePath}`);
      return null;
    }
    throw err;
  }
}

/**
 * Migrate groups
 */
async function migrateGroups() {
  console.log('\n📦 Migrating groups...');

  // Create default groups if they don't exist
  const defaultGroups = [
    {
      id: 'group-default',
      name: 'Default Group',
      description: 'Default group for new users'
    },
    {
      id: 'group-admin',
      name: 'Administrators',
      description: 'Administrator group with full access'
    },
    {
      id: 'group-divers',
      name: 'Divers',
      description: 'Professional divers group'
    }
  ];

  let count = 0;
  for (const group of defaultGroups) {
    try {
      await pool.query(
        `INSERT INTO groups (id, name, description)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO NOTHING`,
        [group.id, group.name, group.description]
      );
      count++;
    } catch (err) {
      console.error(`  ✗ Failed to insert group ${group.id}:`, err.message);
    }
  }

  console.log(`  ✓ Migrated ${count} groups`);
}

/**
 * Migrate users
 */
async function migrateUsers() {
  console.log('\n👥 Migrating users...');

  const usersPath = path.join(projectRoot, 'src/data/users.json');
  const users = readJSON(usersPath);

  if (!users) {
    console.log('  ℹ  No users to migrate');
    return;
  }

  let count = 0;
  for (const user of users) {
    try {
      await pool.query(
        `INSERT INTO users (id, username, password_hash, display_name, group_id, is_admin)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (username) DO UPDATE SET
           password_hash = EXCLUDED.password_hash,
           display_name = EXCLUDED.display_name,
           group_id = EXCLUDED.group_id`,
        [
          user.id,
          user.username.toLowerCase(),
          user.passwordHash,
          user.displayName || user.username,
          user.groupId || 'group-default',
          user.isAdmin || false
        ]
      );
      count++;
    } catch (err) {
      console.error(`  ✗ Failed to insert user ${user.username}:`, err.message);
    }
  }

  console.log(`  ✓ Migrated ${count} users`);
}

/**
 * Migrate wrecks
 */
async function migrateWrecks() {
  console.log('\n🚢 Migrating wrecks...');

  // Try multiple possible locations
  const possiblePaths = [
    path.join(projectRoot, 'data/wrecks.json'),
    path.join(projectRoot, 'src/data/wrecks.json')
  ];

  let wrecks = null;
  for (const wrecksPath of possiblePaths) {
    wrecks = readJSON(wrecksPath);
    if (wrecks) {
      console.log(`  ℹ  Found wrecks at: ${wrecksPath}`);
      break;
    }
  }

  if (!wrecks) {
    console.log('  ℹ  No wrecks to migrate');
    return;
  }

  let count = 0;
  let skipped = 0;

  for (const wreck of wrecks) {
    // Validate required fields
    if (!wreck.id || !wreck.name || wreck.latitude == null || wreck.longitude == null) {
      console.warn(`  ⚠  Skipping wreck with missing required fields:`, wreck.id || wreck.name);
      skipped++;
      continue;
    }

    try {
      await pool.query(
        `INSERT INTO wrecks (
          id, name, latitude, longitude, year_start, year_end, depth,
          description, miscellaneous, user_note, visibility, user_id, group_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          latitude = EXCLUDED.latitude,
          longitude = EXCLUDED.longitude,
          year_start = EXCLUDED.year_start,
          year_end = EXCLUDED.year_end,
          depth = EXCLUDED.depth,
          description = EXCLUDED.description,
          miscellaneous = EXCLUDED.miscellaneous`,
        [
          wreck.id,
          wreck.name,
          wreck.latitude,
          wreck.longitude,
          wreck.yearStart || null,
          wreck.yearEnd || null,
          wreck.depth || null,
          wreck.description || null,
          wreck.miscellaneous || null,
          wreck.userNote || null,
          wreck.visibility || 'public',
          wreck.userId || null,
          wreck.groupId || null
        ]
      );
      count++;
    } catch (err) {
      console.error(`  ✗ Failed to insert wreck ${wreck.id}:`, err.message);
      skipped++;
    }
  }

  console.log(`  ✓ Migrated ${count} wrecks (${skipped} skipped)`);
}

/**
 * Migrate payments
 */
async function migratePayments() {
  console.log('\n💳 Migrating payments...');

  const paymentsPath = path.join(projectRoot, 'data/payments.json');
  const payments = readJSON(paymentsPath);

  if (!payments) {
    console.log('  ℹ  No payments to migrate');
    return;
  }

  let count = 0;
  for (const payment of payments) {
    try {
      await pool.query(
        `INSERT INTO payments (
          id, user_id, amount, currency, status,
          stripe_payment_intent_id, stripe_customer_id, metadata
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (stripe_payment_intent_id) DO UPDATE SET
          status = EXCLUDED.status`,
        [
          payment.id,
          payment.userId,
          payment.amount,
          payment.currency || 'usd',
          payment.status,
          payment.stripePaymentIntentId,
          payment.stripeCustomerId || null,
          JSON.stringify(payment.metadata || {})
        ]
      );
      count++;
    } catch (err) {
      console.error(`  ✗ Failed to insert payment ${payment.id}:`, err.message);
    }
  }

  console.log(`  ✓ Migrated ${count} payments`);
}

/**
 * Migrate subscriptions
 */
async function migrateSubscriptions() {
  console.log('\n📅 Migrating subscriptions...');

  const subsPath = path.join(projectRoot, 'data/subscriptions.json');
  const subscriptions = readJSON(subsPath);

  if (!subscriptions) {
    console.log('  ℹ  No subscriptions to migrate');
    return;
  }

  let count = 0;
  for (const sub of subscriptions) {
    try {
      await pool.query(
        `INSERT INTO subscriptions (
          id, user_id, tier, status, started_at, expires_at, last_payment_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (user_id) DO UPDATE SET
          tier = EXCLUDED.tier,
          status = EXCLUDED.status,
          expires_at = EXCLUDED.expires_at,
          last_payment_id = EXCLUDED.last_payment_id`,
        [
          sub.id,
          sub.userId,
          sub.tier || 'premium',
          sub.status || 'active',
          sub.startedAt,
          sub.expiresAt,
          sub.lastPaymentId || null
        ]
      );
      count++;
    } catch (err) {
      console.error(`  ✗ Failed to insert subscription ${sub.id}:`, err.message);
    }
  }

  console.log(`  ✓ Migrated ${count} subscriptions`);
}

/**
 * Main migration
 */
async function migrate() {
  console.log('🔄 Starting migration from JSON to PostgreSQL...\n');

  try {
    // Test connection
    const testResult = await pool.query('SELECT NOW()');
    console.log('✓ Database connected at:', testResult.rows[0].now);

    // Run migrations
    await migrateGroups();
    await migrateUsers();
    await migrateWrecks();
    await migratePayments();
    await migrateSubscriptions();

    // Show summary
    console.log('\n📊 Migration Summary:');
    const stats = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM groups) as groups,
        (SELECT COUNT(*) FROM users) as users,
        (SELECT COUNT(*) FROM wrecks) as wrecks,
        (SELECT COUNT(*) FROM payments) as payments,
        (SELECT COUNT(*) FROM subscriptions) as subscriptions
    `);

    const summary = stats.rows[0];
    console.log(`  Groups:        ${summary.groups}`);
    console.log(`  Users:         ${summary.users}`);
    console.log(`  Wrecks:        ${summary.wrecks}`);
    console.log(`  Payments:      ${summary.payments}`);
    console.log(`  Subscriptions: ${summary.subscriptions}`);

    console.log('\n✅ Migration completed successfully!');
  } catch (err) {
    console.error('\n❌ Migration failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run migration
migrate();
