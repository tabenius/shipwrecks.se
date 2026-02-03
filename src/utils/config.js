/**
 * Application configuration
 */

// API URL - defaults to production URL if not set
export const API_URL = import.meta.env.VITE_API_URL || 'https://wreck.survivors.se';

// Session timeout (30 minutes in milliseconds)
export const SESSION_TIMEOUT = 30 * 60 * 1000;

// Default map center (Sweden)
export const DEFAULT_MAP_CENTER = [62.0, 17.0];

// Default map zoom level
export const DEFAULT_MAP_ZOOM = 5;
