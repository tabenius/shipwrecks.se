/**
 * GPX (GPS Exchange Format) Parser and Generator
 *
 * Lightweight GPX handling without external dependencies.
 * Parses waypoints from GPX files and generates GPX from wreck data.
 */

/**
 * Parse GPX XML string and extract waypoints
 * @param {string} gpxContent - GPX XML content
 * @returns {Array} Array of waypoint objects
 */
export function parseGPX(gpxContent) {
  const waypoints = [];

  // Extract all <wpt> elements using regex
  // GPX format: <wpt lat="59.3293" lon="18.0686">
  const wptRegex = /<wpt\s+lat="([^"]+)"\s+lon="([^"]+)"[^>]*>([\s\S]*?)<\/wpt>/gi;
  let match;

  while ((match = wptRegex.exec(gpxContent)) !== null) {
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[2]);
    const wptContent = match[3];

    // Extract name
    const nameMatch = wptContent.match(/<name>([\s\S]*?)<\/name>/i);
    let name = nameMatch ? nameMatch[1].trim() : '';

    // Clean up DOS 8.3 filename artifacts (e.g., "ANDREA~1" -> "ANDREA")
    // These are truncated names from old file systems
    name = name.replace(/~\d+$/, '');

    // Extract description
    const descMatch = wptContent.match(/<desc>([\s\S]*?)<\/desc>/i);
    const description = descMatch ? descMatch[1].trim() : '';

    // Extract comment
    const cmtMatch = wptContent.match(/<cmt>([\s\S]*?)<\/cmt>/i);
    const comment = cmtMatch ? cmtMatch[1].trim() : '';

    // Extract depth from multiple sources
    let depth = null;

    // 1. Try elevation tag (negative elevation = depth below sea level)
    const eleMatch = wptContent.match(/<ele>([\s\S]*?)<\/ele>/i);
    if (eleMatch) {
      const elevation = parseFloat(eleMatch[1]);
      if (elevation < 0) {
        depth = Math.abs(elevation);
      }
    }

    // 2. Try parsing depth from description (e.g., "Depth = 5 m" or "Depth: 10m")
    if (depth === null && description) {
      const depthFromDesc = description.match(/Depth\s*[=:]\s*(\d+(?:\.\d+)?)\s*m/i);
      if (depthFromDesc) {
        depth = parseFloat(depthFromDesc[1]);
      }
    }

    // 3. Try parsing depth from comment
    if (depth === null && comment) {
      const depthFromCmt = comment.match(/Depth\s*[=:]\s*(\d+(?:\.\d+)?)\s*m/i);
      if (depthFromCmt) {
        depth = parseFloat(depthFromCmt[1]);
      }
    }

    // Extract year from multiple sources
    let year = null;

    // 1. Try time tag
    const timeMatch = wptContent.match(/<time>([\s\S]*?)<\/time>/i);
    if (timeMatch) {
      const timeStr = timeMatch[1].trim();
      const yearMatch = timeStr.match(/(\d{4})/);
      if (yearMatch) {
        year = parseInt(yearMatch[1]);
      }
    }

    // 2. Try parsing year from description (e.g., "Sunk 1942" or "Year: 1890")
    if (year === null && description) {
      const yearFromDesc = description.match(/(?:sunk|year|sjönk|år)\s*[=:]?\s*(\d{4})/i);
      if (yearFromDesc) {
        year = parseInt(yearFromDesc[1]);
      }
    }

    // 3. Try finding any 4-digit year in description (1700-2100 range)
    if (year === null && description) {
      const anyYear = description.match(/\b(1[789]\d{2}|20[0-2]\d)\b/);
      if (anyYear) {
        year = parseInt(anyYear[1]);
      }
    }

    // Determine the actual description to use
    // If description only contains depth info, use comment instead or leave empty
    let finalDescription = description;
    if (description && /^Depth\s*[=:]\s*\d+\s*m$/i.test(description)) {
      // Description is only depth info, use comment or country instead
      finalDescription = comment || '';
    }

    // Validate coordinates
    if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      continue; // Skip invalid waypoints
    }

    waypoints.push({
      name: name || 'Unknown Waypoint',
      latitude: lat,
      longitude: lon,
      description: finalDescription || comment || '',
      depth,
      yearStart: year,
      yearEnd: year
    });
  }

  return waypoints;
}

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

  // XML header and GPX root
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

  // Add waypoints for each wreck
  wrecks.forEach(wreck => {
    // Skip wrecks without valid coordinates
    if (!wreck.latitude || !wreck.longitude ||
        wreck.latitude < -90 || wreck.latitude > 90 ||
        wreck.longitude < -180 || wreck.longitude > 180) {
      return;
    }

    gpx += `  <wpt lat="${wreck.latitude}" lon="${wreck.longitude}">
    <name>${escapeXml(wreck.name || 'Unknown')}</name>
`;

    // Add elevation as negative depth (depth below sea level)
    if (wreck.depth !== null && wreck.depth !== undefined) {
      gpx += `    <ele>${-Math.abs(wreck.depth)}</ele>
`;
    }

    // Add time from year if available
    if (wreck.yearStart || wreck.year) {
      const year = wreck.yearStart || wreck.year;
      gpx += `    <time>${year}-01-01T00:00:00Z</time>
`;
    }

    // Add description combining all available info
    const descParts = [];

    if (wreck.description) {
      descParts.push(wreck.description);
    }

    if (wreck.yearStart && wreck.yearEnd) {
      if (wreck.yearStart === wreck.yearEnd) {
        descParts.push(`Year: ${wreck.yearStart}`);
      } else {
        descParts.push(`Year: ${wreck.yearStart}-${wreck.yearEnd}`);
      }
    } else if (wreck.year) {
      descParts.push(`Year: ${wreck.year}`);
    }

    if (wreck.depth) {
      descParts.push(`Depth: ${wreck.depth}m`);
    }

    if (wreck.miscellaneous) {
      descParts.push(wreck.miscellaneous);
    }

    if (descParts.length > 0) {
      const fullDesc = descParts.join(' | ');
      gpx += `    <desc>${escapeXml(fullDesc)}</desc>
`;
    }

    // Add comment with notes if available
    if (wreck.userNote) {
      gpx += `    <cmt>${escapeXml(wreck.userNote)}</cmt>
`;
    }

    // Add symbol for marine wreck
    gpx += `    <sym>Shipwreck</sym>
    <type>Wreck</type>
  </wpt>
`;
  });

  gpx += `</gpx>`;

  return gpx;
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

/**
 * Validate GPX content
 * @param {string} content - GPX content to validate
 * @returns {Object} Validation result
 */
export function validateGPX(content) {
  const errors = [];

  // Check XML declaration
  if (!content.trim().startsWith('<?xml')) {
    errors.push('Missing XML declaration');
  }

  // Check GPX root with namespace
  if (!/<gpx[\s>]/.test(content)) {
    errors.push('Missing GPX root element');
  }

  if (!content.includes('xmlns="http://www.topografix.com/GPX/1/1"')) {
    errors.push('Missing or incorrect GPX namespace (must be GPX 1.1)');
  }

  // Validate waypoints or tracks exist
  if (!/<wpt\s/.test(content) && !/<trk\s/.test(content)) {
    errors.push('No waypoints or tracks found');
  }

  // Validate coordinate ranges
  const wptRegex = /<wpt\s+lat="([^"]+)"\s+lon="([^"]+)"/g;
  let match, wptCount = 0;
  while ((match = wptRegex.exec(content)) !== null) {
    wptCount++;
    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[2]);

    if (isNaN(lat) || lat < -90 || lat > 90) {
      errors.push(`Invalid latitude at waypoint ${wptCount}: ${match[1]} (must be -90 to 90)`);
    }
    if (isNaN(lon) || lon < -180 || lon > 180) {
      errors.push(`Invalid longitude at waypoint ${wptCount}: ${match[2]} (must be -180 to 180)`);
    }
  }

  // Check balanced tags
  const openTags = (content.match(/<wpt/g) || []).length;
  const closeTags = (content.match(/<\/wpt>/g) || []).length;
  if (openTags !== closeTags) {
    errors.push(`Unbalanced wpt tags: ${openTags} opening, ${closeTags} closing`);
  }

  // Check closing GPX tag
  if (!content.includes('</gpx>')) {
    errors.push('Missing closing </gpx> tag');
  }

  return {
    valid: errors.length === 0,
    errors,
    waypoints: wptCount
  };
}

export default {
  parseGPX,
  generateGPX,
  validateGPX
};
