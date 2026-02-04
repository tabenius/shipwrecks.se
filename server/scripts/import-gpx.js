#!/usr/bin/env node
/**
 * GPX Import Script
 *
 * Imports GPX files into the database.
 * Can optionally clear all existing wrecks before import.
 *
 * Usage:
 *   node server/scripts/import-gpx.js <file-or-directory>
 *   node server/scripts/import-gpx.js data/gpx/wrecks.gpx
 *   node server/scripts/import-gpx.js data/gpx/
 */

import readline from 'readline';
import fs from 'fs/promises';
import path from 'path';
import { parseGPX } from '../gpx.js';
import * as wrecksRepo from '../repositories/wrecks.js';
import { query, closePool } from '../database.js';
import crypto from 'crypto';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

async function clearAllData() {
  console.log('\n⚠️  WARNING: This will delete ALL wrecks AND revisions from the database!');
  const confirm = await askQuestion('Are you absolutely sure? (yes/no): ');

  if (confirm.toLowerCase() === 'yes') {
    console.log('Clearing all wrecks and revisions...');
    await query('TRUNCATE TABLE wrecks CASCADE');
    console.log('✓ All wrecks and revisions cleared from database');
    return true;
  } else {
    console.log('Skipping full clean');
    return false;
  }
}

async function clearBaseWrecksOnly() {
  console.log('\n⚠️  WARNING: This will delete ALL wrecks but keep revisions!');
  console.log('Revisions will become orphaned and can be re-linked after import.');
  const confirm = await askQuestion('Are you sure? (yes/no): ');

  if (confirm.toLowerCase() === 'yes') {
    console.log('Clearing base wrecks only...');

    // Check if the schema supports orphaned revisions
    try {
      const schemaCheck = await query(`
        SELECT column_name FROM information_schema.columns
        WHERE table_name = 'wreck_revisions'
        AND column_name = 'original_wreck_name'
      `);

      if (schemaCheck.rows.length === 0) {
        console.log('\n⚠️  ERROR: Database schema does not support base-only import.');
        console.log('Please run the migration: database/init/06-base-only-import.sql');
        console.log('\nRun this command:');
        console.log('  docker exec shipwrecks-db psql -U shipwrecks -d shipwrecks -f /docker-entrypoint-initdb.d/06-base-only-import.sql');
        return false;
      }
    } catch (err) {
      console.error('Error checking schema:', err.message);
      return false;
    }

    // Count existing revisions
    const revisionsResult = await query('SELECT COUNT(*) as count FROM wreck_revisions');
    const revisionsCount = parseInt(revisionsResult.rows[0].count);
    console.log(`  Found ${revisionsCount} revision(s) to preserve`);

    // Delete all wrecks (revisions will become orphaned with SET NULL)
    const deleteResult = await query('DELETE FROM wrecks');
    console.log(`  ✓ Deleted ${deleteResult.rowCount} wreck(s)`);

    // Count orphaned revisions
    const orphanedResult = await query('SELECT COUNT(*) as count FROM wreck_revisions WHERE wreck_id IS NULL');
    console.log(`  ✓ ${orphanedResult.rows[0].count} revision(s) now orphaned (will re-link after import)`);

    return true;
  } else {
    console.log('Skipping base wreck clear');
    return false;
  }
}

async function relinkOrphanedRevisions() {
  console.log('\nRe-linking orphaned revisions...');

  try {
    const result = await query('SELECT relink_orphaned_revisions(TRUE, TRUE, 0.001) as count');
    const relinkedCount = result.rows[0].count;
    console.log(`  ✓ Re-linked ${relinkedCount} revision(s) to matching wrecks`);

    // Count remaining orphans
    const orphanedResult = await query('SELECT COUNT(*) as count FROM wreck_revisions WHERE wreck_id IS NULL');
    const remainingOrphans = parseInt(orphanedResult.rows[0].count);

    if (remainingOrphans > 0) {
      console.log(`  ⚠️  ${remainingOrphans} revision(s) could not be re-linked (no matching wreck found)`);
    }

    return relinkedCount;
  } catch (err) {
    console.error('Error re-linking revisions:', err.message);
    return 0;
  }
}

async function importGPXFile(filePath) {
  console.log(`\nImporting: ${filePath}`);

  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const waypoints = parseGPX(content);

    if (waypoints.length === 0) {
      console.log('  ⚠️  No waypoints found in file');
      return 0;
    }

    let imported = 0;
    for (const waypoint of waypoints) {
      try {
        const wreckData = {
          id: crypto.randomUUID(),
          name: waypoint.name || 'Unknown Wreck',
          latitude: waypoint.latitude,
          longitude: waypoint.longitude,
          yearStart: waypoint.year || null,
          yearEnd: waypoint.year || null,
          depth: waypoint.depth || null,
          description: waypoint.description || null,
          miscellaneous: waypoint.comment || null,
          userNote: null,
          visibility: 'public',
          userId: null,
          groupId: null,
          starred: false,
          noteVisibility: 'private'
        };

        await wrecksRepo.create(wreckData);
        imported++;
      } catch (err) {
        console.error(`  ✗ Failed to import waypoint "${waypoint.name}": ${err.message}`);
      }
    }

    console.log(`  ✓ Imported ${imported}/${waypoints.length} waypoints`);
    return imported;

  } catch (err) {
    console.error(`  ✗ Failed to read file: ${err.message}`);
    return 0;
  }
}

async function importFromPath(inputPath) {
  try {
    const stats = await fs.stat(inputPath);

    if (stats.isDirectory()) {
      console.log(`Scanning directory: ${inputPath}`);
      const files = await fs.readdir(inputPath);
      const gpxFiles = files.filter(f => f.toLowerCase().endsWith('.gpx'));

      if (gpxFiles.length === 0) {
        console.log('No GPX files found in directory');
        return 0;
      }

      console.log(`Found ${gpxFiles.length} GPX file(s)`);
      let totalImported = 0;

      for (const file of gpxFiles) {
        const filePath = path.join(inputPath, file);
        const count = await importGPXFile(filePath);
        totalImported += count;
      }

      return totalImported;

    } else if (stats.isFile()) {
      if (!inputPath.toLowerCase().endsWith('.gpx')) {
        console.error('Error: File must have .gpx extension');
        return 0;
      }
      return await importGPXFile(inputPath);

    } else {
      console.error('Error: Path is neither a file nor directory');
      return 0;
    }

  } catch (err) {
    if (err.code === 'ENOENT') {
      console.error(`Error: Path does not exist: ${inputPath}`);
    } else {
      console.error(`Error: ${err.message}`);
    }
    return 0;
  }
}

async function main() {
  console.log('═══════════════════════════════════════');
  console.log('  Swedish Shipwreck Explorer');
  console.log('  GPX Import Script');
  console.log('═══════════════════════════════════════\n');

  // Check for input path argument
  const inputPath = process.argv[2];

  if (!inputPath) {
    console.error('Error: Please provide a GPX file or directory path');
    console.error('\nUsage:');
    console.error('  node server/scripts/import-gpx.js <file-or-directory>');
    console.error('\nExamples:');
    console.error('  node server/scripts/import-gpx.js data/wrecks.gpx');
    console.error('  node server/scripts/import-gpx.js data/gpx/');
    rl.close();
    await closePool();
    process.exit(1);
  }

  // Ask what import mode to use
  console.log('\nImport mode options:');
  console.log('  1) full-clean  - Delete ALL wrecks and revisions, then import (⚠️  DESTRUCTIVE)');
  console.log('  2) append      - Keep existing data, add new wrecks');
  console.log('  3) base-only   - Replace base wrecks but keep revisions (⚠️  NOT SUPPORTED YET)');
  console.log('');

  const mode = await askQuestion('Select mode (1, 2, or 3): ');

  let baseOnlyMode = false;

  if (mode === '1') {
    await clearAllData();
  } else if (mode === '3') {
    const success = await clearBaseWrecksOnly();
    if (!success) {
      rl.close();
      await closePool();
      process.exit(1);
    }
    baseOnlyMode = true;
  } else {
    console.log('Append mode: Keeping existing data, will add new wrecks');
  }

  // Import GPX files
  console.log('\n─────────────────────────────────────');
  console.log('Starting import...');
  console.log('─────────────────────────────────────');

  const totalImported = await importFromPath(inputPath);

  // Re-link orphaned revisions if using base-only mode
  if (baseOnlyMode && totalImported > 0) {
    await relinkOrphanedRevisions();
  }

  console.log('\n═══════════════════════════════════════');
  console.log(`✓ Import complete: ${totalImported} wreck(s) imported`);
  console.log('═══════════════════════════════════════\n');

  rl.close();
  await closePool();
  process.exit(0);
}

// Handle errors
process.on('unhandledRejection', async (err) => {
  console.error('\n✗ Unhandled error:', err);
  rl.close();
  await closePool();
  process.exit(1);
});

// Run main function
main();
