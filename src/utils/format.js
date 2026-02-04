/**
 * Formatting utilities for wreck data
 */

/**
 * Check if a year is valid (positive integer, not 0)
 * @param {any} year
 * @returns {boolean}
 */
export function isValidYear(year) {
  if (year === null || year === undefined) return false;
  if (year === 0) return false;
  const yearStr = String(year);
  return yearStr.length === 4 && !isNaN(parseInt(yearStr));
}

/**
 * Format year range for display
 * @param {number|null} yearStart
 * @param {number|null} yearEnd
 * @returns {string} Formatted year string
 */
export function formatYear(yearStart, yearEnd) {
  const validStart = isValidYear(yearStart);
  const validEnd = isValidYear(yearEnd);

  if (validStart && validEnd) {
    if (yearStart === yearEnd) {
      return String(yearStart);
    }
    return `${yearStart}–${yearEnd}`;
  } else if (validStart) {
    return String(yearStart);
  } else if (validEnd) {
    return String(yearEnd);
  }
  return '';
}

/**
 * Format depth for display
 * @param {number|null} depth
 * @param {string} unit - Unit string (e.g., 'm')
 * @returns {string}
 */
export function formatDepth(depth, unit = 'm') {
  if (depth === null || depth === undefined || depth === 0) {
    return '';
  }
  return `${depth}${unit}`;
}

/**
 * Get dive certification level required for a depth
 * @param {number|null} depth
 * @param {object} t - Translation object
 * @returns {string} Certification level
 */
export function getDiveCertification(depth, t) {
  if (!depth) return '';
  const d = parseFloat(depth);
  if (isNaN(d)) return '';

  if (d <= 18) return t.openWater;
  if (d <= 30) return t.advanced;
  if (d <= 40) return t.deep;
  return t.technical;
}

/**
 * Get CSS class for dive certification badge
 * @param {number|null} depth
 * @returns {string} CSS classes
 */
export function getDiveCertificationClass(depth) {
  if (!depth) return '';
  const d = parseFloat(depth);
  if (isNaN(d)) return '';

  if (d <= 18) return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
  if (d <= 30) return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
  if (d <= 40) return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
  return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
}
