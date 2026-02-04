/**
 * Excel (XLS/XLSX) Parser for Shipwreck Data
 *
 * Re-exports from unified import module for backwards compatibility.
 * @deprecated Use import.js directly for new code.
 */

import { parseExcel, mergeWreckData } from './import.js';

// Re-export from unified module
export { parseExcel, mergeWreckData };

export default {
  parseExcel,
  mergeWreckData
};

// Legacy code below kept for reference but not used
/*
import XLSX from 'xlsx';

/**
 * Parse year value from Excel cell
 * Handles both direct year values and Excel serial date numbers
 * @param {number|string} value - Cell value
 * @returns {number|null} Parsed year or null
 */
function parseYearValue(value) {
  if (value === undefined || value === null || value === '') return null;

  // Handle whitespace-only strings
  if (typeof value === 'string' && value.trim() === '') return null;

  const num = typeof value === 'number' ? value : parseInt(value);
  if (isNaN(num)) return null;

  // If it looks like a direct year (1700-2024)
  if (num >= 1700 && num <= 2024) {
    return num;
  }

  // If it's larger, might be an Excel serial date
  if (num > 2024) {
    // Convert Excel serial date to JavaScript date
    // Excel uses 1900-01-01 as day 1 (with leap year bug)
    const date = new Date((num - 25569) * 86400000);
    const year = date.getFullYear();

    // Sanity check: result should be between 1800 and current year
    if (year >= 1800 && year <= new Date().getFullYear()) {
      return year;
    }
  }

  return null;
}

/**
 * Parse coordinate from string format
 * Handles formats like "N57.63967", "E11.63917", "57.63967", "-11.63917"
 * @param {string} coord - Coordinate string
 * @param {string} type - 'lat' or 'lon'
 * @returns {number|null} Parsed coordinate or null
 */
function parseCoordinate(coord, type) {
  if (!coord) return null;

  const str = String(coord).trim();

  // Handle N/S/E/W prefix format (e.g., "N57.63967", "E11.63917")
  const match = str.match(/^([NSEW])?(-?\d+\.?\d*)$/i);
  if (match) {
    let value = parseFloat(match[2]);
    const prefix = match[1]?.toUpperCase();

    // Apply sign based on hemisphere
    if (prefix === 'S' || prefix === 'W') {
      value = -Math.abs(value);
    }

    return value;
  }

  // Try plain number
  const value = parseFloat(str);
  if (!isNaN(value)) {
    return value;
  }

  return null;
}

/**
 * Parse Excel file and extract wreck data
 * @param {Buffer|string} fileContent - File content as Buffer or path
 * @returns {Object} Result with wrecks array and metadata
 */
export function parseExcel(fileContent) {
  const workbook = typeof fileContent === 'string'
    ? XLSX.readFile(fileContent)
    : XLSX.read(fileContent, { type: 'buffer' });

  const wrecks = [];
  const errors = [];
  const stats = {
    totalRows: 0,
    validWrecks: 0,
    withYear: 0,
    skippedRows: 0
  };

  // Get the first sheet (usually contains the data)
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

  stats.totalRows = data.length;

  // Process each row
  data.forEach((row, index) => {
    // Skip empty rows
    if (!row || row.length === 0) {
      stats.skippedRows++;
      return;
    }

    // Expected columns:
    // 0: Name
    // 1: Year (direct or Excel serial date)
    // 2: Latitude (e.g., "N57.63967")
    // 3: Longitude (e.g., "E11.63917")
    // 4: Type (e.g., "Shipwreck")

    const name = row[0] ? String(row[0]).trim() : '';
    const yearRaw = row[1];
    const latRaw = row[2];
    const lonRaw = row[3];

    // Skip if no name
    if (!name) {
      stats.skippedRows++;
      return;
    }

    // Parse coordinates
    const latitude = parseCoordinate(latRaw, 'lat');
    const longitude = parseCoordinate(lonRaw, 'lon');

    // Validate coordinates
    if (latitude === null || longitude === null ||
        latitude < -90 || latitude > 90 ||
        longitude < -180 || longitude > 180) {
      errors.push(`Row ${index + 1}: Invalid coordinates for "${name}"`);
      stats.skippedRows++;
      return;
    }

    // Parse year
    const year = parseYearValue(yearRaw);
    if (year) stats.withYear++;

    wrecks.push({
      name,
      latitude,
      longitude,
      yearStart: year,
      yearEnd: year,
      depth: null, // Not available in Excel data
      description: '',
      source: 'excel'
    });

    stats.validWrecks++;
  });

  return {
    wrecks,
    stats,
    errors,
    sheetName
  };
}

/**
 * Merge Excel data with GPX data to combine year and depth information
 * @param {Array} excelWrecks - Wrecks from Excel (with years)
 * @param {Array} gpxWrecks - Wrecks from GPX (with depths)
 * @param {Object} options - Merge options
 * @returns {Array} Merged wreck data
 */
export function mergeWreckData(excelWrecks, gpxWrecks, options = {}) {
  const {
    coordinateTolerance = 0.001, // ~100m tolerance for matching
    preferExcelYear = true,
    preferGpxDepth = true
  } = options;

  const merged = [];
  const gpxUsed = new Set();

  // For each Excel wreck, try to find matching GPX wreck
  excelWrecks.forEach(excel => {
    let bestMatch = null;
    let bestDistance = Infinity;

    gpxWrecks.forEach((gpx, gpxIndex) => {
      if (gpxUsed.has(gpxIndex)) return;

      const latDiff = Math.abs(excel.latitude - gpx.latitude);
      const lonDiff = Math.abs(excel.longitude - gpx.longitude);
      const distance = Math.sqrt(latDiff * latDiff + lonDiff * lonDiff);

      if (distance < coordinateTolerance && distance < bestDistance) {
        bestMatch = { gpx, index: gpxIndex };
        bestDistance = distance;
      }
    });

    if (bestMatch) {
      // Merge the data
      gpxUsed.add(bestMatch.index);
      merged.push({
        name: excel.name || bestMatch.gpx.name,
        latitude: excel.latitude,
        longitude: excel.longitude,
        yearStart: preferExcelYear ? (excel.yearStart || bestMatch.gpx.yearStart) : (bestMatch.gpx.yearStart || excel.yearStart),
        yearEnd: preferExcelYear ? (excel.yearEnd || bestMatch.gpx.yearEnd) : (bestMatch.gpx.yearEnd || excel.yearEnd),
        depth: preferGpxDepth ? (bestMatch.gpx.depth || excel.depth) : (excel.depth || bestMatch.gpx.depth),
        description: excel.description || bestMatch.gpx.description,
        source: 'merged'
      });
    } else {
      // No match found, use Excel data as-is
      merged.push({ ...excel, source: 'excel' });
    }
  });

  // Add remaining GPX wrecks that weren't matched
  gpxWrecks.forEach((gpx, index) => {
    if (!gpxUsed.has(index)) {
      merged.push({ ...gpx, source: 'gpx' });
    }
  });

  return merged;
}

export default {
  parseExcel,
  mergeWreckData
};

*/

