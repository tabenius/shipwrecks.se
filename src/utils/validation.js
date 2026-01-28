// Validation utilities for import data

// Allowed values
const ALLOWED_THEMES = ['light', 'dark', 'solarizedLight', 'solarizedDark', 'nord', 'oceanBlue', 'forestGreen', 'sunsetOrange', 'lavender', 'custom'];
const ALLOWED_LANGUAGES = ['en', 'sv'];
const ALLOWED_VIEWS = ['map', 'list'];
const ALLOWED_FILTERS = ['all', 'starred', 'withNotes', 'withoutNotes'];
const ALLOWED_MAP_LAYERS = ['satellite', 'street', 'terrain', 'nautical', 'historic'];
const ALLOWED_VISIBILITY = ['private', 'public', 'group'];

// Coordinate validation
const isValidLatitude = (lat) => {
  return typeof lat === 'number' && !isNaN(lat) && lat >= -90 && lat <= 90;
};

const isValidLongitude = (lon) => {
  return typeof lon === 'number' && !isNaN(lon) && lon >= -180 && lon <= 180;
};

// String sanitization - remove potentially dangerous characters
const sanitizeString = (str, maxLength = 1000) => {
  if (typeof str !== 'string') return '';

  // Limit length to prevent memory issues
  let sanitized = str.substring(0, maxLength);

  // Remove null bytes and other control characters except newlines and tabs
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

  return sanitized.trim();
};

// Number validation
const isValidNumber = (num, min = -Infinity, max = Infinity) => {
  return typeof num === 'number' && !isNaN(num) && num >= min && num <= max;
};

// Year validation
const isValidYear = (year) => {
  if (year === null || year === undefined) return true; // Optional field
  return isValidNumber(year, 1000, 9999); // Reasonable year range
};

// Validate imported settings
export const validateImportedSettings = (settings) => {
  const errors = [];
  const validated = {};

  if (!settings || typeof settings !== 'object') {
    return { valid: false, errors: ['Settings must be an object'], data: null };
  }

  // Validate theme
  if (settings.theme !== undefined) {
    if (ALLOWED_THEMES.includes(settings.theme)) {
      validated.theme = settings.theme;
    } else {
      errors.push(`Invalid theme: ${settings.theme}. Allowed: ${ALLOWED_THEMES.join(', ')}`);
    }
  }

  // Validate language
  if (settings.language !== undefined) {
    if (ALLOWED_LANGUAGES.includes(settings.language)) {
      validated.language = settings.language;
    } else {
      errors.push(`Invalid language: ${settings.language}. Allowed: ${ALLOWED_LANGUAGES.join(', ')}`);
    }
  }

  // Validate filter
  if (settings.filter !== undefined) {
    if (ALLOWED_FILTERS.includes(settings.filter)) {
      validated.filter = settings.filter;
    } else {
      errors.push(`Invalid filter: ${settings.filter}. Allowed: ${ALLOWED_FILTERS.join(', ')}`);
    }
  }

  // Validate currentView
  if (settings.currentView !== undefined) {
    if (ALLOWED_VIEWS.includes(settings.currentView)) {
      validated.currentView = settings.currentView;
    } else {
      errors.push(`Invalid view: ${settings.currentView}. Allowed: ${ALLOWED_VIEWS.join(', ')}`);
    }
  }

  // Validate mapLayer
  if (settings.mapLayer !== undefined) {
    if (ALLOWED_MAP_LAYERS.includes(settings.mapLayer)) {
      validated.mapLayer = settings.mapLayer;
    } else {
      errors.push(`Invalid mapLayer: ${settings.mapLayer}. Allowed: ${ALLOWED_MAP_LAYERS.join(', ')}`);
    }
  }

  // Validate mapState
  if (settings.mapState !== undefined) {
    if (typeof settings.mapState === 'object' && settings.mapState !== null) {
      const mapState = {};

      // Validate center coordinates
      if (settings.mapState.center) {
        const { lat, lng } = settings.mapState.center;
        if (isValidLatitude(lat) && isValidLongitude(lng)) {
          mapState.center = { lat, lng };
        } else {
          errors.push('Invalid map center coordinates');
        }
      }

      // Validate zoom level
      if (settings.mapState.zoom !== undefined) {
        if (isValidNumber(settings.mapState.zoom, 1, 20)) {
          mapState.zoom = settings.mapState.zoom;
        } else {
          errors.push('Invalid map zoom level (must be 1-20)');
        }
      }

      if (Object.keys(mapState).length > 0) {
        validated.mapState = mapState;
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    data: validated
  };
};

// Validate a single wreck object
export const validateWreck = (wreck, wreckId) => {
  const errors = [];
  const validated = { id: wreckId };

  if (!wreck || typeof wreck !== 'object') {
    return { valid: false, errors: [`Wreck ${wreckId}: Invalid wreck object`] };
  }

  // Validate coordinates
  if (wreck.latitude !== undefined) {
    if (isValidLatitude(wreck.latitude)) {
      validated.latitude = wreck.latitude;
    } else {
      errors.push(`Wreck ${wreckId}: Invalid latitude ${wreck.latitude}`);
    }
  }

  if (wreck.longitude !== undefined) {
    if (isValidLongitude(wreck.longitude)) {
      validated.longitude = wreck.longitude;
    } else {
      errors.push(`Wreck ${wreckId}: Invalid longitude ${wreck.longitude}`);
    }
  }

  // Validate years
  if (wreck.yearStart !== undefined) {
    if (isValidYear(wreck.yearStart)) {
      validated.yearStart = wreck.yearStart;
    } else {
      errors.push(`Wreck ${wreckId}: Invalid yearStart ${wreck.yearStart}`);
    }
  }

  if (wreck.yearEnd !== undefined) {
    if (isValidYear(wreck.yearEnd)) {
      validated.yearEnd = wreck.yearEnd;
    } else {
      errors.push(`Wreck ${wreckId}: Invalid yearEnd ${wreck.yearEnd}`);
    }
  }

  // Validate depth
  if (wreck.depth !== undefined && wreck.depth !== null) {
    if (isValidNumber(wreck.depth, 0, 12000)) { // Max ocean depth ~11km
      validated.depth = wreck.depth;
    } else {
      errors.push(`Wreck ${wreckId}: Invalid depth ${wreck.depth}`);
    }
  }

  // Sanitize string fields
  const stringFields = ['name', 'description', 'miscellaneous', 'userNote'];
  stringFields.forEach(field => {
    if (wreck[field] !== undefined) {
      validated[field] = sanitizeString(wreck[field], field === 'userNote' ? 5000 : 2000);
    }
  });

  // Validate boolean fields
  if (wreck.starred !== undefined) {
    validated.starred = Boolean(wreck.starred);
  }

  // Validate visibility
  if (wreck.noteVisibility !== undefined) {
    if (ALLOWED_VISIBILITY.includes(wreck.noteVisibility)) {
      validated.noteVisibility = wreck.noteVisibility;
    } else {
      errors.push(`Wreck ${wreckId}: Invalid noteVisibility ${wreck.noteVisibility}`);
    }
  }

  // Validate images array
  if (wreck.images !== undefined) {
    if (Array.isArray(wreck.images)) {
      // Validate each image URL and limit array size
      validated.images = wreck.images
        .slice(0, 20) // Max 20 images per wreck
        .filter(img => typeof img === 'string' && img.length < 10000) // Basic URL validation
        .map(img => sanitizeString(img, 10000));
    } else {
      errors.push(`Wreck ${wreckId}: Images must be an array`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    data: validated
  };
};

// Validate entire import object
export const validateImportData = (importObj) => {
  const errors = [];
  const validated = {};

  if (!importObj || typeof importObj !== 'object') {
    return {
      valid: false,
      errors: ['Import data must be a valid JSON object'],
      data: null
    };
  }

  // Validate settings
  if (importObj.settings) {
    const settingsResult = validateImportedSettings(importObj.settings);
    if (!settingsResult.valid) {
      errors.push(...settingsResult.errors);
    } else {
      validated.settings = settingsResult.data;
    }
  }

  // Validate wrecks array
  if (importObj.wrecks) {
    if (!Array.isArray(importObj.wrecks)) {
      errors.push('Wrecks must be an array');
    } else {
      // Limit number of wrecks to prevent memory issues
      if (importObj.wrecks.length > 10000) {
        errors.push(`Too many wrecks: ${importObj.wrecks.length} (max 10000)`);
      } else {
        validated.wrecks = [];

        // Validate each wreck
        importObj.wrecks.forEach((wreck, index) => {
          if (wreck && wreck.id !== undefined) {
            const wreckResult = validateWreck(wreck, wreck.id);
            if (wreckResult.valid) {
              validated.wrecks.push(wreckResult.data);
            } else {
              errors.push(...wreckResult.errors);
            }
          }
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    data: validated
  };
};

export { sanitizeString, isValidLatitude, isValidLongitude, isValidYear };
