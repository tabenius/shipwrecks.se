/**
 * GPX (GPS Exchange Format) Parser and Generator
 *
 * Re-exports from unified import module for backwards compatibility.
 * @deprecated Use import.js directly for new code.
 */

import { parseGPX, generateGPX } from './import.js';

/**
 * Validate GPX content
 * @param {string} content - GPX content to validate
 * @returns {Object} Validation result
 */
export function validateGPX(content) {
  const errors = [];

  if (!content.trim().startsWith('<?xml')) {
    errors.push('Missing XML declaration');
  }

  if (!/<gpx[\s>]/.test(content)) {
    errors.push('Missing GPX root element');
  }

  const wptRegex = /<wpt\s+lat="([^"]+)"\s+lon="([^"]+)"/g;
  let match, wptCount = 0;
  while ((match = wptRegex.exec(content)) !== null) {
    wptCount++;
  }

  if (wptCount === 0 && !/<trk\s/.test(content)) {
    errors.push('No waypoints or tracks found');
  }

  return {
    valid: errors.length === 0,
    errors,
    waypoints: wptCount
  };
}

// Re-export from unified module
export { parseGPX, generateGPX };

export default {
  parseGPX,
  generateGPX,
  validateGPX
};
