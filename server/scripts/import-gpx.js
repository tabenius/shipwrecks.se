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

async function clearAllWrecks() {
  console.log('\n⚠️  WARNING: This will delete ALL wrecks from the database!');
  const confirm = await askQuestion('Are you sure you want to clear all data? (yes/no): ');

  if (confirm.toLowerCase() === 'yes') {
    console.log('Clearing all wrecks...');
    await query('TRUNCATE TABLE wrecks CASCADE');
    console.log('✓ All wrecks cleared from database');
    return true;
  } else {
    console.log('Skipping data clear');
    return false;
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

  // Ask if user wants to clear existing data
  const shouldClear = await askQuestion('\nDo you want to clear all existing wrecks before import? (yes/no): ');

  if (shouldClear.toLowerCase() === 'yes') {
    await clearAllWrecks();
  } else {
    console.log('Keeping existing data, will append new wrecks');
  }

  // Import GPX files
  console.log('\n─────────────────────────────────────');
  console.log('Starting import...');
  console.log('─────────────────────────────────────');

  const totalImported = await importFromPath(inputPath);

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
