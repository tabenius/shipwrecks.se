#!/usr/bin/env node

/**
 * Import wrecks from CSV file into PostgreSQL database
 *
 * Usage:
 *   npm run import:db                    # Import from default file (public/wrecks_merged.csv)
 *   npm run import:db -- <csv-file>      # Import from specific file
 *   npm run import:db -- --clear         # Clear existing wrecks before import
 */

import { readFileSync } from 'fs';
import { parseCSV } from '../server/import.js';
import { query, closePool } from '../server/database.js';
import crypto from 'crypto';

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function error(message) {
  log(`ERROR: ${message}`, 'red');
}

function success(message) {
  log(`${message}`, 'green');
}

function info(message) {
  log(`${message}`, 'cyan');
}

/**
 * Generate a unique ID for a wreck based on its properties
 */
function generateWreckId(wreck) {
  const hash = crypto.createHash('md5')
    .update(`${wreck.name}-${wreck.latitude}-${wreck.longitude}`)
    .digest('hex')
    .substring(0, 12);
  return `wreck-${hash}`;
}

/**
 * Insert wrecks in batches to avoid overwhelming the database
 */
async function insertWrecks(wrecks, batchSize = 100) {
  let inserted = 0;
  let skipped = 0;
  let errors = 0;

  for (let i = 0; i < wrecks.length; i += batchSize) {
    const batch = wrecks.slice(i, i + batchSize);

    for (const wreck of batch) {
      try {
        const id = generateWreckId(wreck);

        // Check if wreck already exists
        const existing = await query('SELECT id FROM wrecks WHERE id = $1', [id]);
        if (existing.rows.length > 0) {
          skipped++;
          continue;
        }

        await query(
          `INSERT INTO wrecks (id, name, latitude, longitude, year_start, year_end, depth, description, visibility)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            id,
            wreck.name,
            wreck.latitude,
            wreck.longitude,
            wreck.yearStart || null,
            wreck.yearEnd || null,
            wreck.depth || null,
            wreck.description || null,
            'public'
          ]
        );
        inserted++;
      } catch (err) {
        errors++;
        if (process.env.DEBUG === 'true') {
          console.error(`Failed to insert wreck "${wreck.name}":`, err.message);
        }
      }
    }

    // Progress update
    const progress = Math.min(i + batchSize, wrecks.length);
    process.stdout.write(`\rProgress: ${progress}/${wrecks.length} (${Math.round(progress/wrecks.length*100)}%)`);
  }
  console.log(); // New line after progress

  return { inserted, skipped, errors };
}

/**
 * Clear all wrecks from the database
 */
async function clearWrecks() {
  const result = await query('DELETE FROM wrecks');
  return result.rowCount;
}

async function main() {
  log('\nShipwreck Database Import Tool\n', 'bright');

  const args = process.argv.slice(2);
  let csvFile = './public/wrecks_merged.csv';
  let shouldClear = false;

  // Parse arguments
  for (const arg of args) {
    if (arg === '--clear') {
      shouldClear = true;
    } else if (!arg.startsWith('--')) {
      csvFile = arg;
    }
  }

  try {
    // Read and parse CSV
    info(`Reading: ${csvFile}`);
    const csvContent = readFileSync(csvFile, 'utf8');
    const result = parseCSV(csvContent);

    if (!result.wrecks || result.wrecks.length === 0) {
      error('No wrecks found in CSV file');
      process.exit(1);
    }

    info(`Parsed ${result.wrecks.length} wrecks from CSV`);

    // Filter out wrecks without valid coordinates
    const validWrecks = result.wrecks.filter(w =>
      w.latitude !== null && w.longitude !== null &&
      !isNaN(w.latitude) && !isNaN(w.longitude)
    );

    info(`Valid wrecks with coordinates: ${validWrecks.length}`);

    // Clear existing data if requested
    if (shouldClear) {
      info('Clearing existing wrecks...');
      const deleted = await clearWrecks();
      info(`Deleted ${deleted} existing wrecks`);
    }

    // Insert wrecks
    info('\nImporting wrecks to database...');
    const { inserted, skipped, errors: insertErrors } = await insertWrecks(validWrecks);

    // Summary
    log('\nImport Summary:', 'bright');
    log(`  Total in CSV:  ${result.wrecks.length}`);
    log(`  Valid coords:  ${validWrecks.length}`);
    success(`  Inserted:      ${inserted}`);
    if (skipped > 0) {
      log(`  Skipped:       ${skipped} (already exist)`, 'yellow');
    }
    if (insertErrors > 0) {
      log(`  Errors:        ${insertErrors}`, 'red');
    }

    // Get final count
    const countResult = await query('SELECT COUNT(*) FROM wrecks');
    log(`\n  Total in DB:   ${countResult.rows[0].count}`);

    success('\nImport complete!\n');

  } catch (err) {
    error(`Import failed: ${err.message}`);
    console.error(err.stack);
    process.exit(1);
  } finally {
    await closePool();
  }
}

main();
