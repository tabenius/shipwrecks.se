#!/usr/bin/env node

/**
 * Shipwreck Data Import Script
 * 
 * Converts Excel, CSV, TSV, or JSON files into the standard wrecks.json format.
 * Handles various coordinate and date formats flexibly.
 * 
 * Usage:
 *   npm run import -- <input-file>
 *   npm run import -- data/wrecks.xlsx
 *   npm run import -- data/wrecks.csv
 *   npm run import -- data/wrecks.tsv
 *   npm run import -- data/wrecks.json
 * 
 * Supported coordinate formats:
 *   - Decimal: 59.3293, -18.0686
 *   - DMS: 59°19'45"N, 18°4'6"E
 *   - DM: 59°19.75'N, 18°4.1'E
 *   - With direction: 59.3293N, 18.0686E
 * 
 * Supported year formats:
 *   - Simple: 1628
 *   - With text: "Year 1628", "c. 1628"
 *   - Dates: 1628-05-15, 05/15/1628
 *   - Century: "early 17th century"
 *   - BC/AD: "500 BC", "1628 AD"
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import ExcelJS from 'exceljs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function error(message) {
  log(`❌ ERROR: ${message}`, 'red');
  process.exit(1);
}

function success(message) {
  log(`✅ ${message}`, 'green');
}

function info(message) {
  log(`ℹ️  ${message}`, 'cyan');
}

function warning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

// Parse coordinate in various formats
function parseCoordinate(coord) {
  if (coord === null || coord === undefined || coord === '') {
    return null;
  }

  let coordStr = String(coord).trim();
  if (!coordStr) return null;

  // Security: Limit input length to prevent ReDoS attacks
  if (coordStr.length > 100) {
    warning(`Coordinate string too long (${coordStr.length} chars), rejecting`);
    return null;
  }

  // Try simple decimal format first
  let simple = parseFloat(coordStr);
  if (!isNaN(simple)) {
    return simple;
  }

  // Handle direction prefix format (e.g., "N57.63967", "E11.63917")
  // Security: Fixed typos and added constraints
  const prefixMatch = coordStr.match(/^([NSEW])\s{0,3}(-?\d{1,3}\.?\d{0,10})$/i);
  if (prefixMatch) {
    const direction = prefixMatch[1].toUpperCase();
    let decimal = parseFloat(prefixMatch[2]);
    if (!isNaN(decimal)) {
      if (direction === 'S' || direction === 'W') {
        decimal = Math.abs(decimal) * -1;
      } else {
        decimal = Math.abs(decimal);
      }
      return decimal;
    }
  }
  // Remove common non-numeric characters but keep minus, decimal, and degree symbols
  // Limit consecutive spaces to prevent backtracking
  coordStr = coordStr.replace(/[^0-9.\-°′'"NSEW]/gi, ' ').replace(/\s{4,}/g, '   ');

  // Handle DMS (Degrees Minutes Seconds) format
  // Security: Constrained regex with max lengths to prevent backtracking
  const dmsMatch = coordStr.match(/^(\d{1,3})[°d]\s{0,3}(\d{1,2})?['′m]?\s{0,3}(\d{1,2}(?:\.\d{1,6})?)?["″s]?\s{0,3}([NSEW])?$/i);
  if (dmsMatch) {
    const degrees = parseFloat(dmsMatch[1]) || 0;
    const minutes = parseFloat(dmsMatch[2]) || 0;
    const seconds = parseFloat(dmsMatch[3]) || 0;
    const direction = dmsMatch[4]?.toUpperCase();
    
    let decimal = degrees + (minutes / 60) + (seconds / 3600);
    if (direction === 'S' || direction === 'W') decimal = -decimal;
    return decimal;
  }
  
  // Handle DM (Degrees Minutes) format
  // Security: Constrained regex with max lengths to prevent backtracking
  const dmMatch = coordStr.match(/^(\d{1,3})[°d]\s{0,3}(\d{1,2}(?:\.\d{1,6})?)?['′m]?\s{0,3}([NSEW])?$/i);
  if (dmMatch) {
    const degrees = parseFloat(dmMatch[1]) || 0;
    const minutes = parseFloat(dmMatch[2]) || 0;
    const direction = dmMatch[3]?.toUpperCase();

    let decimal = degrees + (minutes / 60);
    if (direction === 'S' || direction === 'W') decimal = -decimal;
    return decimal;
  }

  // Handle decimal with direction suffix
  // Security: Constrained regex with anchors and max lengths
  const decimalMatch = coordStr.match(/^(\-?\d{1,3}\.\d{1,10})\s{0,3}([NSEW])?$/i);
  if (decimalMatch) {
    let decimal = parseFloat(decimalMatch[1]);
    const direction = decimalMatch[2]?.toUpperCase();
    if (direction === 'S' || direction === 'W') {
      decimal = Math.abs(decimal) * -1;
    }
    return decimal;
  }
  
  return null;
}

// Parse year in various formats
function parseYear(yearInput) {
  if (yearInput === null || yearInput === undefined || yearInput === '') {
    return null;
  }
  
  let yearStr = String(yearInput).trim();
  if (!yearStr) return null;
  
  // Try simple integer parse first
  let simple = parseInt(yearStr);
  if (!isNaN(simple) && simple > 0 && simple >= 1 && simple <= new Date().getFullYear() + 100) {
    return simple;
  }
  
  // Extract 4-digit year from text
  const yearMatch = yearStr.match(/\b(\d{3,4})\b/);
  if (yearMatch) {
    const year = parseInt(yearMatch[1]);
    if (year >= 1 && year <= new Date().getFullYear() + 100) return year;
  }
  
  // Handle date formats
  const dateMatch = yearStr.match(/\b(\d{4})[-\/\.]\d{1,2}[-\/\.]\d{1,2}\b|\b\d{1,2}[-\/\.]\d{1,2}[-\/\.](\d{4})\b/);
  if (dateMatch) {
    const year = parseInt(dateMatch[1] || dateMatch[2]);
    if (year >= 1 && year <= new Date().getFullYear() + 100) return year;
  }
  
  // Handle BC/AD notation
  const bcMatch = yearStr.match(/(\d+)\s*(?:BC|BCE)/i);
  if (bcMatch) return -parseInt(bcMatch[1]);
  
  const adMatch = yearStr.match(/(\d+)\s*(?:AD|CE)/i);
  if (adMatch) return parseInt(adMatch[1]);
  
  // Handle century notation
  const centuryMatch = yearStr.match(/(early|mid|late)?\s*(\d{1,2})(?:st|nd|rd|th)?\s*century/i);
  if (centuryMatch) {
    const century = parseInt(centuryMatch[2]);
    const period = centuryMatch[1]?.toLowerCase();
    let baseYear = (century - 1) * 100;
    if (period === 'early') baseYear += 25;
    else if (period === 'mid') baseYear += 50;
    else if (period === 'late') baseYear += 75;
    else baseYear += 50;
    return baseYear;
  }
  
  return null;
}

// Validate required fields
function validateWreck(wreck, index) {
  // Only name is required
  if (wreck.name === null || String(wreck.name).trim() === '') {
    warning(`Row ${index + 1}: Missing name (required field)`);
    return false;
  }
  
  // Parse and validate coordinates if provided
  if (wreck.latitude !== null && wreck.latitude !== undefined && wreck.latitude !== '') {
    const lat = parseCoordinate(wreck.latitude);
    if (lat === null || lat < -90 || lat > 90) {
      warning(`Row ${index + 1}: Invalid latitude "${wreck.latitude}"`);
      return false;
    }
  }
  
  if (wreck.longitude !== null && wreck.longitude !== undefined && wreck.longitude !== '') {
    const lng = parseCoordinate(wreck.longitude);
    if (lng === null || lng < -180 || lng > 180) {
      warning(`Row ${index + 1}: Invalid longitude "${wreck.longitude}"`);
      return false;
    }
  }
  
  // Parse and validate year if provided
  if (wreck.year !== null && wreck.year !== undefined && wreck.year !== '') {
    const year = parseYear(wreck.year);
    if (year === null) {
      warning(`Row ${index + 1}: Invalid year "${wreck.year}"`);
      return false;
    }
  }
  
  return true;
}

// Normalize wreck data to standard format
function normalizeWreck(wreck, id) {
  // Parse optional fields
  let latitude = null;
  if (wreck.latitude !== null && wreck.latitude !== undefined && wreck.latitude !== '') {
    latitude = parseCoordinate(wreck.latitude);
  }
  
  let longitude = null;
  if (wreck.longitude !== null && wreck.longitude !== undefined && wreck.longitude !== '') {
    longitude = parseCoordinate(wreck.longitude);
  }
  
  let year = null;
  if (wreck.year !== null && wreck.year !== undefined && wreck.year !== '') {
    year = parseYear(wreck.year);
  }
  
  return {
    id,
    name: String(wreck.name).trim(),
    latitude,
    longitude,
    year,
    description: String(wreck.description || '').trim(),
    userNote: '',
    images: []
  };
}

// Parse CSV/TSV
function parseDelimited(content, delimiter) {
  const lines = content.split('\n').filter(line => line.trim());
  if (lines.length < 2) {
    error('File must contain header row and at least one data row');
  }
  
  const headers = lines[0].split(delimiter).map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());
  const data = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(delimiter);
    const row = {};
    
    headers.forEach((header, index) => {
      row[header] = values[index]?.trim().replace(/^"|"$/g, '') || '';
    });
    
    data.push(row);
  }
  
  return data;
}

// Parse Excel file
async function parseExcel(filePath) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);

  const worksheet = workbook.worksheets[0];
  const sheetName = worksheet.name;

  info(`Reading sheet: ${sheetName}`);

  const data = [];
  const headers = [];

  // Get headers from first row
  worksheet.getRow(1).eachCell((cell, colNumber) => {
    headers[colNumber] = String(cell.value || '').toLowerCase().trim();
  });

  // Get data rows
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return; // Skip header row

    const rowData = {};
    row.eachCell((cell, colNumber) => {
      const header = headers[colNumber];
      if (header) {
        // Convert cell value to string, handling various types
        let value = '';
        if (cell.value !== null && cell.value !== undefined) {
          if (typeof cell.value === 'object' && cell.value.text) {
            value = cell.value.text;
          } else if (typeof cell.value === 'object' && cell.value.result !== undefined) {
            value = String(cell.value.result);
          } else {
            value = String(cell.value);
          }
        }
        rowData[header] = value;
      }
    });

    data.push(rowData);
  });

  return data;
}

// Parse JSON file
function parseJSON(content) {
  try {
    const data = JSON.parse(content);
    if (!Array.isArray(data)) {
      error('JSON file must contain an array of wreck objects');
    }
    return data;
  } catch (err) {
    error(`Invalid JSON format: ${err.message}`);
  }
}

// Main import function
async function importWrecks(inputFile) {
  log('\n🚢 Shipwreck Data Import Tool\n', 'bright');

  // Check if file exists
  if (!fs.existsSync(inputFile)) {
    error(`Input file not found: ${inputFile}`);
  }

  const ext = path.extname(inputFile).toLowerCase();
  const fileName = path.basename(inputFile);

  info(`Reading file: ${fileName}`);

  let rawData;

  // Parse based on file extension
  switch (ext) {
    case '.xlsx':
    case '.xls':
    case '.xlsm':
      rawData = await parseExcel(inputFile);
      break;
      
    case '.csv': {
      const content = fs.readFileSync(inputFile, 'utf-8');
      rawData = parseDelimited(content, ',');
      break;
    }
      
    case '.tsv':
    case '.tab': {
      const content = fs.readFileSync(inputFile, 'utf-8');
      rawData = parseDelimited(content, '\t');
      break;
    }
      
    case '.json': {
      const content = fs.readFileSync(inputFile, 'utf-8');
      rawData = parseJSON(content);
      break;
    }
      
    default:
      error(`Unsupported file format: ${ext}\nSupported formats: .xlsx, .xls, .csv, .tsv, .json`);
  }
  
  info(`Found ${rawData.length} rows`);
  
  // Validate and normalize data
  const wrecks = [];
  let skipped = 0;
  
  rawData.forEach((row, index) => {
    if (validateWreck(row, index)) {
      wrecks.push(normalizeWreck(row, index + 1));
    } else {
      skipped++;
    }
  });
  
  if (wrecks.length === 0) {
    error('No valid wrecks found in input file');
  }
  
  if (skipped > 0) {
    warning(`Skipped ${skipped} invalid rows`);
  }
  
  success(`Validated ${wrecks.length} wrecks`);
  
  // Write output file
  const outputDir = path.join(__dirname, '..', 'src', 'data');
  const outputFile = path.join(outputDir, 'wrecks.json');
  
  // Create data directory if it doesn't exist
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  fs.writeFileSync(outputFile, JSON.stringify(wrecks, null, 2));
  
  success(`\nWrote ${wrecks.length} wrecks to: src/data/wrecks.json`);
  
  // Show summary
  log('\n📊 Summary:', 'bright');
  log(`   Total rows:    ${rawData.length}`);
  log(`   Valid wrecks:  ${wrecks.length}`);
  log(`   Skipped:       ${skipped}`);
  log(`   Output file:   ${path.relative(process.cwd(), outputFile)}`);
  
  // Show sample
  if (wrecks.length > 0) {
    log('\n🔍 Sample wreck:', 'bright');
    console.log(JSON.stringify(wrecks[0], null, 2));
  }
  
  log('\n✨ Import complete!\n', 'green');
}

// CLI
const args = process.argv.slice(2);

if (args.length === 0) {
  log('\n🚢 Shipwreck Data Import Tool\n', 'bright');
  log('Usage:', 'cyan');
  log('  npm run import -- <input-file>\n');
  log('Examples:', 'cyan');
  log('  npm run import -- data/wrecks.xlsx');
  log('  npm run import -- data/wrecks.csv');
  log('  npm run import -- data/wrecks.tsv');
  log('  npm run import -- data/wrecks.json\n');
  log('Required columns/fields:', 'cyan');
  log('  - name (string)');
  log('  - latitude (number, -90 to 90)');
  log('  - longitude (number, -180 to 180)');
  log('  - year (number)');
  log('  - description (string)');
  process.exit(0);
}

const inputFile = path.resolve(args[0]);
await importWrecks(inputFile);
