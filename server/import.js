/**
 * Unified Import Module for Wreck Data
 *
 * Supports multiple file formats:
 * - GPX (GPS Exchange Format)
 * - Excel (XLS/XLSX)
 * - CSV (Comma-Separated Values)
 * - JSON
 */

import XLSX from 'xlsx';

// ============================================================================
// SHARED UTILITIES
// ============================================================================

/**
 * Clean up wreck name (remove DOS 8.3 artifacts, trim whitespace)
 * @param {string} name - Raw name
 * @returns {string} Cleaned name
 */
function cleanName(name) {
  if (!name) return '';
  return String(name)
    .trim()
    .replace(/~\d+$/, ''); // Remove DOS 8.3 suffixes like ~1
}

/**
 * Parse year value - handles direct years and Excel serial dates
 * @param {number|string} value - Raw value
 * @returns {number|null} Parsed year or null
 */
function parseYear(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'string' && value.trim() === '') return null;

  const num = typeof value === 'number' ? value : parseInt(value);
  if (isNaN(num)) return null;

  // Direct year (1700-2024)
  if (num >= 1700 && num <= 2024) {
    return num;
  }

  // Excel serial date (days since 1900-01-01)
  if (num > 2024) {
    const date = new Date((num - 25569) * 86400000);
    const year = date.getFullYear();
    if (year >= 1800 && year <= new Date().getFullYear()) {
      return year;
    }
  }

  return null;
}

/**
 * Parse coordinate from various formats
 * @param {string|number} coord - Coordinate value
 * @param {string} type - 'lat' or 'lon'
 * @returns {number|null} Parsed coordinate or null
 */
function parseCoordinate(coord, type) {
  if (coord === undefined || coord === null) return null;

  // Already a number
  if (typeof coord === 'number') {
    return isNaN(coord) ? null : coord;
  }

  const str = String(coord).trim();
  if (!str) return null;

  // Handle N/S/E/W prefix format (e.g., "N57.63967", "E11.63917")
  const prefixMatch = str.match(/^([NSEW])?(-?\d+\.?\d*)$/i);
  if (prefixMatch) {
    let value = parseFloat(prefixMatch[2]);
    const prefix = prefixMatch[1]?.toUpperCase();
    if (prefix === 'S' || prefix === 'W') {
      value = -Math.abs(value);
    }
    return value;
  }

  // Plain number
  const value = parseFloat(str);
  return isNaN(value) ? null : value;
}

/**
 * Parse depth from text
 * @param {string} text - Text that may contain depth info
 * @returns {number|null} Depth in meters or null
 */
function parseDepthFromText(text) {
  if (!text) return null;
  const match = String(text).match(/Depth\s*[=:]\s*(\d+(?:\.\d+)?)\s*m/i);
  return match ? parseFloat(match[1]) : null;
}

/**
 * Parse year from text description
 * @param {string} text - Text that may contain year info
 * @returns {number|null} Year or null
 */
function parseYearFromText(text) {
  if (!text) return null;

  // Try explicit patterns first
  const explicit = String(text).match(/(?:sunk|year|sjönk|år)\s*[=:]?\s*(\d{4})/i);
  if (explicit) return parseInt(explicit[1]);

  // Try any 4-digit year in valid range
  const anyYear = String(text).match(/\b(1[789]\d{2}|20[0-2]\d)\b/);
  return anyYear ? parseInt(anyYear[1]) : null;
}

/**
 * Validate coordinates
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @returns {boolean} True if valid
 */
function isValidCoordinate(lat, lon) {
  return lat !== null && lon !== null &&
         !isNaN(lat) && !isNaN(lon) &&
         lat >= -90 && lat <= 90 &&
         lon >= -180 && lon <= 180;
}

/**
 * Escape XML special characters
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeXml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// ============================================================================
// GPX PARSER
// ============================================================================

/**
 * Parse GPX XML string and extract waypoints
 * @param {string} content - GPX XML content
 * @returns {Object} Result with wrecks array and stats
 */
export function parseGPX(content) {
  const wrecks = [];
  const errors = [];
  let skipped = 0;

  const wptRegex = /<wpt\s+lat="([^"]+)"\s+lon="([^"]+)"[^>]*>([\s\S]*?)<\/wpt>/gi;
  let match;

  while ((match = wptRegex.exec(content)) !== null) {
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[2]);
    const wptContent = match[3];

    // Extract fields
    const nameMatch = wptContent.match(/<name>([\s\S]*?)<\/name>/i);
    const name = cleanName(nameMatch ? nameMatch[1] : '');

    const descMatch = wptContent.match(/<desc>([\s\S]*?)<\/desc>/i);
    const description = descMatch ? descMatch[1].trim() : '';

    const cmtMatch = wptContent.match(/<cmt>([\s\S]*?)<\/cmt>/i);
    const comment = cmtMatch ? cmtMatch[1].trim() : '';

    // Extract depth
    let depth = null;
    const eleMatch = wptContent.match(/<ele>([\s\S]*?)<\/ele>/i);
    if (eleMatch) {
      const elevation = parseFloat(eleMatch[1]);
      if (elevation < 0) depth = Math.abs(elevation);
    }
    if (depth === null) depth = parseDepthFromText(description);
    if (depth === null) depth = parseDepthFromText(comment);

    // Extract year
    let year = null;
    const timeMatch = wptContent.match(/<time>([\s\S]*?)<\/time>/i);
    if (timeMatch) {
      const yearMatch = timeMatch[1].match(/(\d{4})/);
      if (yearMatch) year = parseInt(yearMatch[1]);
    }
    if (year === null) year = parseYearFromText(description);

    // Determine final description
    let finalDescription = description;
    if (description && /^Depth\s*[=:]\s*\d+\s*m$/i.test(description)) {
      finalDescription = comment || '';
    }

    // Validate
    if (!isValidCoordinate(lat, lon)) {
      skipped++;
      continue;
    }

    wrecks.push({
      name: name || 'Unknown Waypoint',
      latitude: lat,
      longitude: lon,
      yearStart: year,
      yearEnd: year,
      depth,
      description: finalDescription || comment || ''
    });
  }

  return {
    wrecks,
    stats: {
      total: wrecks.length,
      withYear: wrecks.filter(w => w.yearStart !== null).length,
      withDepth: wrecks.filter(w => w.depth !== null).length,
      skipped
    },
    errors
  };
}

// ============================================================================
// EXCEL PARSER
// ============================================================================

/**
 * Parse year and depth from mixed text field
 * Handles formats like: "1917  Depth = 26 m", "1834  Depth = 9 m", "Depth = 20 m"
 * @param {string|number} value - Raw value from column
 * @returns {Object} { year: number|null, depth: number|null }
 */
function parseYearAndDepthFromMixed(value) {
  let year = null;
  let depth = null;

  // If it's a number, check if it's a year
  if (typeof value === 'number') {
    const parsedYear = parseYear(value);
    if (parsedYear) {
      return { year: parsedYear, depth: null };
    }
    return { year: null, depth: null };
  }

  if (!value || typeof value !== 'string') {
    return { year: null, depth: null };
  }

  const text = value.trim();
  if (!text) return { year: null, depth: null };

  // Extract year - look for 4-digit year at start or anywhere
  // Handle patterns like "1917  Depth = 26 m" or "1700-talet  Depth = 5 m"
  const yearMatch = text.match(/^(\d{4})\b/);
  if (yearMatch) {
    const yr = parseInt(yearMatch[1]);
    if (yr >= 1700 && yr <= 2024) {
      year = yr;
    }
  }

  // Extract depth - look for "Depth = X m" or "Depth = X.X m" patterns
  const depthMatch = text.match(/Depth\s*=\s*(\d+(?:\.\d+)?)\s*m/i);
  if (depthMatch) {
    depth = parseFloat(depthMatch[1]);
  }

  return { year, depth };
}

/**
 * Parse Excel file (XLS/XLSX)
 * @param {Buffer|string} content - File content or path
 * @returns {Object} Result with wrecks array and stats
 */
export function parseExcel(content) {
  const workbook = typeof content === 'string'
    ? XLSX.readFile(content)
    : XLSX.read(content, { type: 'buffer' });

  const wrecks = [];
  const errors = [];
  let skipped = 0;

  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

  data.forEach((row, index) => {
    if (!row || row.length === 0) {
      skipped++;
      return;
    }

    // Column 0: Name, Column 1: Year/Depth mixed, Column 2: Lat, Column 3: Lon
    const name = cleanName(row[0]);
    const { year, depth } = parseYearAndDepthFromMixed(row[1]);
    const latitude = parseCoordinate(row[2], 'lat');
    const longitude = parseCoordinate(row[3], 'lon');

    if (!name) {
      skipped++;
      return;
    }

    if (!isValidCoordinate(latitude, longitude)) {
      errors.push(`Row ${index + 1}: Invalid coordinates for "${name}"`);
      skipped++;
      return;
    }

    wrecks.push({
      name,
      latitude,
      longitude,
      yearStart: year,
      yearEnd: year,
      depth,
      description: ''
    });
  });

  return {
    wrecks,
    stats: {
      total: wrecks.length,
      withYear: wrecks.filter(w => w.yearStart !== null).length,
      withDepth: wrecks.filter(w => w.depth !== null).length,
      skipped
    },
    errors,
    sheetName
  };
}

// ============================================================================
// CSV PARSER
// ============================================================================

/**
 * Parse CSV content
 * @param {string} content - CSV content
 * @param {Object} options - Parser options
 * @returns {Object} Result with wrecks array and stats
 */
export function parseCSV(content, options = {}) {
  const {
    delimiter = ',',
    hasHeader = true
  } = options;

  const wrecks = [];
  const errors = [];
  let skipped = 0;

  const lines = content.split(/\r?\n/).filter(line => line.trim());
  if (lines.length === 0) {
    return { wrecks: [], stats: { total: 0, withYear: 0, withDepth: 0, skipped: 0 }, errors: ['Empty file'] };
  }

  // Parse header to find column indices
  const headerLine = hasHeader ? lines[0] : null;
  const dataLines = hasHeader ? lines.slice(1) : lines;

  // Try to auto-detect columns from header
  let colMap = { name: 0, lat: 1, lon: 2, yearStart: -1, yearEnd: -1, depth: -1, desc: -1, source: -1 };

  if (headerLine) {
    const headers = parseCSVLine(headerLine, delimiter).map(h => h.toLowerCase().trim());
    headers.forEach((h, i) => {
      if (/^name/.test(h)) colMap.name = i;
      else if (/^lat/.test(h)) colMap.lat = i;
      else if (/^lon/.test(h)) colMap.lon = i;
      else if (/year_?start/.test(h)) colMap.yearStart = i;
      else if (/year_?end/.test(h)) colMap.yearEnd = i;
      else if (/^year$/.test(h)) { colMap.yearStart = i; colMap.yearEnd = i; }
      else if (/depth/.test(h)) colMap.depth = i;
      else if (/desc/.test(h)) colMap.desc = i;
      else if (/source/.test(h)) colMap.source = i;
    });
  }

  dataLines.forEach((line, index) => {
    const cols = parseCSVLine(line, delimiter);

    const name = cleanName(cols[colMap.name]);
    const latitude = parseCoordinate(cols[colMap.lat], 'lat');
    const longitude = parseCoordinate(cols[colMap.lon], 'lon');

    // Parse year - support both single year and year_start/year_end columns
    const yearStart = colMap.yearStart >= 0 ? parseYear(cols[colMap.yearStart]) : null;
    const yearEnd = colMap.yearEnd >= 0 ? parseYear(cols[colMap.yearEnd]) : yearStart;

    // Parse depth
    const depthRaw = colMap.depth >= 0 ? cols[colMap.depth] : null;
    const depth = depthRaw ? parseFloat(depthRaw) : null;

    // Parse description
    const description = colMap.desc >= 0 ? (cols[colMap.desc] || '') : '';

    if (!name) {
      skipped++;
      return;
    }

    if (!isValidCoordinate(latitude, longitude)) {
      errors.push(`Row ${index + 1}: Invalid coordinates for "${name}"`);
      skipped++;
      return;
    }

    wrecks.push({
      name,
      latitude,
      longitude,
      yearStart,
      yearEnd: yearEnd || yearStart,
      depth: isNaN(depth) ? null : depth,
      description
    });
  });

  return {
    wrecks,
    stats: {
      total: wrecks.length,
      withYear: wrecks.filter(w => w.yearStart !== null).length,
      withDepth: wrecks.filter(w => w.depth !== null).length,
      skipped
    },
    errors
  };
}

/**
 * Parse a single CSV line handling quoted fields
 * @param {string} line - CSV line
 * @param {string} delimiter - Field delimiter
 * @returns {Array} Array of field values
 */
function parseCSVLine(line, delimiter = ',') {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const next = line[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === delimiter) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
  }
  result.push(current);

  return result;
}

// ============================================================================
// JSON PARSER
// ============================================================================

/**
 * Parse JSON content
 * @param {string} content - JSON content
 * @returns {Object} Result with wrecks array and stats
 */
export function parseJSON(content) {
  const wrecks = [];
  const errors = [];
  let skipped = 0;

  let data;
  try {
    data = JSON.parse(content);
  } catch (e) {
    return { wrecks: [], stats: { total: 0, withYear: 0, withDepth: 0, skipped: 0 }, errors: ['Invalid JSON'] };
  }

  // Handle both array and { wrecks: [...] } formats
  const items = Array.isArray(data) ? data : (data.wrecks || []);

  items.forEach((item, index) => {
    const name = cleanName(item.name);
    const latitude = parseCoordinate(item.latitude || item.lat, 'lat');
    const longitude = parseCoordinate(item.longitude || item.lon || item.lng, 'lon');
    const year = parseYear(item.yearStart || item.year);
    const depth = item.depth ? parseFloat(item.depth) : null;

    if (!name) {
      skipped++;
      return;
    }

    if (!isValidCoordinate(latitude, longitude)) {
      errors.push(`Item ${index + 1}: Invalid coordinates for "${name}"`);
      skipped++;
      return;
    }

    wrecks.push({
      name,
      latitude,
      longitude,
      yearStart: year,
      yearEnd: parseYear(item.yearEnd) || year,
      depth: isNaN(depth) ? null : depth,
      description: item.description || ''
    });
  });

  return {
    wrecks,
    stats: {
      total: wrecks.length,
      withYear: wrecks.filter(w => w.yearStart !== null).length,
      withDepth: wrecks.filter(w => w.depth !== null).length,
      skipped
    },
    errors
  };
}

// ============================================================================
// GPX GENERATOR
// ============================================================================

/**
 * Generate GPX XML from wrecks data
 * @param {Array} wrecks - Array of wreck objects
 * @param {Object} options - Generation options
 * @returns {string} GPX XML content
 */
export function generateGPX(wrecks, options = {}) {
  const {
    creator = 'Shipwreck Explorer',
    name = 'Swedish Shipwrecks',
    description = 'Exported shipwreck locations'
  } = options;

  const timestamp = new Date().toISOString();

  let gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="${escapeXml(creator)}"
  xmlns="http://www.topografix.com/GPX/1/1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">
  <metadata>
    <name>${escapeXml(name)}</name>
    <desc>${escapeXml(description)}</desc>
    <time>${timestamp}</time>
  </metadata>
`;

  wrecks.forEach(wreck => {
    if (!isValidCoordinate(wreck.latitude, wreck.longitude)) return;

    gpx += `  <wpt lat="${wreck.latitude}" lon="${wreck.longitude}">
    <name>${escapeXml(wreck.name || 'Unknown')}</name>
`;

    if (wreck.depth !== null && wreck.depth !== undefined) {
      gpx += `    <ele>${-Math.abs(wreck.depth)}</ele>
`;
    }

    if (wreck.yearStart) {
      gpx += `    <time>${wreck.yearStart}-01-01T00:00:00Z</time>
`;
    }

    const descParts = [];
    if (wreck.description) descParts.push(wreck.description);
    if (wreck.yearStart) {
      descParts.push(wreck.yearStart === wreck.yearEnd
        ? `Year: ${wreck.yearStart}`
        : `Year: ${wreck.yearStart}-${wreck.yearEnd}`);
    }
    if (wreck.depth) descParts.push(`Depth: ${wreck.depth}m`);

    if (descParts.length > 0) {
      gpx += `    <desc>${escapeXml(descParts.join(' | '))}</desc>
`;
    }

    gpx += `    <sym>Shipwreck</sym>
    <type>Wreck</type>
  </wpt>
`;
  });

  gpx += `</gpx>`;
  return gpx;
}

// ============================================================================
// CSV GENERATOR
// ============================================================================

/**
 * Generate CSV from wrecks data
 * @param {Array} wrecks - Array of wreck objects
 * @returns {string} CSV content
 */
export function generateCSV(wrecks) {
  const headers = ['name', 'latitude', 'longitude', 'year_start', 'year_end', 'depth_m', 'description'];
  const rows = [headers.join(',')];

  wrecks.forEach(w => {
    const row = [
      '"' + (w.name || '').replace(/"/g, '""') + '"',
      w.latitude,
      w.longitude,
      w.yearStart || '',
      w.yearEnd || '',
      w.depth || '',
      '"' + (w.description || '').replace(/"/g, '""') + '"'
    ];
    rows.push(row.join(','));
  });

  return rows.join('\n');
}

// ============================================================================
// DATA MERGER
// ============================================================================

/**
 * Merge wreck data from multiple sources
 * @param {Array} primaryWrecks - Primary source (usually has names/years)
 * @param {Array} secondaryWrecks - Secondary source (usually has depths)
 * @param {Object} options - Merge options
 * @returns {Array} Merged wreck data
 */
export function mergeWreckData(primaryWrecks, secondaryWrecks, options = {}) {
  const {
    coordinateTolerance = 0.0001, // ~10m
    preferPrimaryYear = true,
    preferSecondaryDepth = true
  } = options;

  const merged = [];
  const secondaryUsed = new Set();

  primaryWrecks.forEach(primary => {
    let bestMatch = null;
    let bestDistance = Infinity;

    secondaryWrecks.forEach((secondary, idx) => {
      if (secondaryUsed.has(idx)) return;

      const latDiff = Math.abs(primary.latitude - secondary.latitude);
      const lonDiff = Math.abs(primary.longitude - secondary.longitude);
      const distance = Math.sqrt(latDiff * latDiff + lonDiff * lonDiff);

      if (distance < coordinateTolerance && distance < bestDistance) {
        bestMatch = { data: secondary, index: idx };
        bestDistance = distance;
      }
    });

    if (bestMatch) {
      secondaryUsed.add(bestMatch.index);
      merged.push({
        name: primary.name || bestMatch.data.name,
        latitude: primary.latitude,
        longitude: primary.longitude,
        yearStart: preferPrimaryYear
          ? (primary.yearStart || bestMatch.data.yearStart)
          : (bestMatch.data.yearStart || primary.yearStart),
        yearEnd: preferPrimaryYear
          ? (primary.yearEnd || bestMatch.data.yearEnd)
          : (bestMatch.data.yearEnd || primary.yearEnd),
        depth: preferSecondaryDepth
          ? (bestMatch.data.depth || primary.depth)
          : (primary.depth || bestMatch.data.depth),
        description: primary.description || bestMatch.data.description
      });
    } else {
      merged.push({ ...primary });
    }
  });

  // Add unmatched secondary wrecks
  secondaryWrecks.forEach((secondary, idx) => {
    if (!secondaryUsed.has(idx)) {
      merged.push({ ...secondary });
    }
  });

  return merged;
}

// ============================================================================
// AUTO-DETECT PARSER
// ============================================================================

/**
 * Auto-detect file type and parse accordingly
 * @param {string|Buffer} content - File content
 * @param {string} filename - Original filename (for extension detection)
 * @returns {Object} Result with wrecks array and stats
 */
export function parseAuto(content, filename = '') {
  const ext = filename.toLowerCase().split('.').pop();

  switch (ext) {
    case 'gpx':
    case 'xml':
      return parseGPX(typeof content === 'string' ? content : content.toString('utf8'));

    case 'xls':
    case 'xlsx':
      return parseExcel(content);

    case 'csv':
      return parseCSV(typeof content === 'string' ? content : content.toString('utf8'));

    case 'json':
      return parseJSON(typeof content === 'string' ? content : content.toString('utf8'));

    default:
      // Try to auto-detect from content
      const str = typeof content === 'string' ? content : content.toString('utf8');
      if (str.trim().startsWith('<?xml') || str.includes('<gpx')) {
        return parseGPX(str);
      }
      if (str.trim().startsWith('{') || str.trim().startsWith('[')) {
        return parseJSON(str);
      }
      // Assume CSV
      return parseCSV(str);
  }
}

export default {
  // Parsers
  parseGPX,
  parseExcel,
  parseCSV,
  parseJSON,
  parseAuto,

  // Generators
  generateGPX,
  generateCSV,

  // Utilities
  mergeWreckData
};
