#!/usr/bin/env node
/**
 * Database Schema Verification Script
 *
 * Verifies that all expected tables and columns exist in the database.
 * Useful for checking if migrations have been applied correctly.
 *
 * Usage:
 *   node server/scripts/verify-schema.js
 */

import { query, closePool } from '../database.js';
import dotenv from 'dotenv';

dotenv.config();

const logger = {
  info: (...args) => console.log('[INFO]', ...args),
  success: (...args) => console.log('✓', ...args),
  error: (...args) => console.error('✗', ...args),
  warn: (...args) => console.warn('⚠️ ', ...args)
};

// Expected schema structure
const EXPECTED_SCHEMA = {
  tables: {
    users: ['id', 'username', 'password_hash', 'display_name', 'group_id', 'email', 'is_admin', 'created_at', 'updated_at'],
    groups: ['id', 'name', 'description', 'owner_id', 'created_at', 'updated_at'],
    wrecks: ['id', 'name', 'latitude', 'longitude', 'year_start', 'year_end', 'depth', 'description', 'miscellaneous', 'user_note', 'visibility', 'user_id', 'group_id', 'starred', 'note_visibility', 'created_at', 'updated_at', 'external_images', 'documentation_links'],
    images: ['id', 'wreck_id', 'data', 'filename', 'size', 'mime_type', 'uploaded_by', 'created_at'],
    payments: ['id', 'user_id', 'stripe_payment_intent_id', 'amount', 'currency', 'status', 'metadata', 'created_at', 'updated_at'],
    weather_cache: ['id', 'latitude', 'longitude', 'weather_data', 'fetched_at', 'expires_at'],
    route_plans: ['id', 'user_id', 'name', 'wreck_ids', 'total_distance', 'notes', 'created_at', 'updated_at'],
    wreck_revisions: ['id', 'wreck_id', 'user_id', 'group_id', 'revision_type', 'changes', 'comment', 'created_at', 'is_active']
  },
  views: [
    'wrecks_with_revisions',
    'wreck_revision_counts',
    'route_plans_with_wrecks'
  ],
  functions: [
    'get_wreck_current_value',
    'get_wreck_notes',
    'is_wreck_starred',
    'update_modified_column'
  ]
};

async function checkTableExists(tableName) {
  const result = await query(
    `SELECT EXISTS (
      SELECT FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name = $1
    )`,
    [tableName]
  );
  return result.rows[0].exists;
}

async function getTableColumns(tableName) {
  const result = await query(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
     AND table_name = $1
     ORDER BY ordinal_position`,
    [tableName]
  );
  return result.rows.map(row => row.column_name);
}

async function checkViewExists(viewName) {
  const result = await query(
    `SELECT EXISTS (
      SELECT FROM information_schema.views
      WHERE table_schema = 'public'
      AND table_name = $1
    )`,
    [viewName]
  );
  return result.rows[0].exists;
}

async function checkFunctionExists(functionName) {
  const result = await query(
    `SELECT EXISTS (
      SELECT FROM pg_proc
      JOIN pg_namespace ON pg_proc.pronamespace = pg_namespace.oid
      WHERE pg_namespace.nspname = 'public'
      AND pg_proc.proname = $1
    )`,
    [functionName]
  );
  return result.rows[0].exists;
}

async function verifySchema() {
  logger.info('═══════════════════════════════════════');
  logger.info('  Database Schema Verification');
  logger.info('═══════════════════════════════════════\n');

  let totalIssues = 0;

  // Check tables
  logger.info('Checking tables...\n');
  for (const [tableName, expectedColumns] of Object.entries(EXPECTED_SCHEMA.tables)) {
    const exists = await checkTableExists(tableName);

    if (!exists) {
      logger.error(`Table '${tableName}' does not exist`);
      totalIssues++;
      continue;
    }

    logger.success(`Table '${tableName}' exists`);

    // Check columns
    const actualColumns = await getTableColumns(tableName);
    const missingColumns = expectedColumns.filter(col => !actualColumns.includes(col));

    if (missingColumns.length > 0) {
      logger.warn(`  Missing columns in '${tableName}': ${missingColumns.join(', ')}`);
      totalIssues += missingColumns.length;
    } else {
      logger.info(`  All expected columns present (${expectedColumns.length})`);
    }

    // Check for unexpected columns (might be new features)
    const unexpectedColumns = actualColumns.filter(col => !expectedColumns.includes(col));
    if (unexpectedColumns.length > 0) {
      logger.info(`  Additional columns in '${tableName}': ${unexpectedColumns.join(', ')}`);
    }
  }

  // Check views
  logger.info('\nChecking views...\n');
  for (const viewName of EXPECTED_SCHEMA.views) {
    const exists = await checkViewExists(viewName);

    if (!exists) {
      logger.error(`View '${viewName}' does not exist`);
      totalIssues++;
    } else {
      logger.success(`View '${viewName}' exists`);
    }
  }

  // Check functions
  logger.info('\nChecking functions...\n');
  for (const functionName of EXPECTED_SCHEMA.functions) {
    const exists = await checkFunctionExists(functionName);

    if (!exists) {
      logger.error(`Function '${functionName}' does not exist`);
      totalIssues++;
    } else {
      logger.success(`Function '${functionName}' exists`);
    }
  }

  // Summary
  logger.info('\n═══════════════════════════════════════');
  if (totalIssues === 0) {
    logger.success('All schema checks passed!');
    logger.info('Database schema is complete and up-to-date.');
  } else {
    logger.error(`Found ${totalIssues} issue(s) in database schema`);
    logger.info('\nTo fix issues, run the following migrations:');
    logger.info('  docker exec shipwrecks-db psql -U shipwrecks -d shipwrecks -f /docker-entrypoint-initdb.d/03-features.sql');
    logger.info('  docker exec shipwrecks-db psql -U shipwrecks -d shipwrecks -f /docker-entrypoint-initdb.d/04-revisions.sql');
  }
  logger.info('═══════════════════════════════════════\n');

  return totalIssues === 0;
}

async function main() {
  try {
    const success = await verifySchema();
    await closePool();
    process.exit(success ? 0 : 1);
  } catch (error) {
    logger.error('Verification failed:', error);
    await closePool();
    process.exit(1);
  }
}

main();
