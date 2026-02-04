// Weather cache repository
// Handles database operations for cached weather data from SMHI API

import { query } from '../database.js';

/**
 * Find cached weather data for a specific location
 * @param {number} latitude - Latitude coordinate
 * @param {number} longitude - Longitude coordinate
 * @returns {Object|null} Cached weather data if found and not expired, null otherwise
 */
export async function findCachedWeather(latitude, longitude) {
  const result = await query(
    `SELECT id, latitude, longitude, weather_data, fetched_at, expires_at
     FROM weather_cache
     WHERE latitude = $1 AND longitude = $2 AND expires_at > NOW()
     LIMIT 1`,
    [latitude, longitude]
  );

  return result.rows.length > 0 ? result.rows[0] : null;
}

/**
 * Find cached weather data even if expired (fallback when API fails)
 * @param {number} latitude - Latitude coordinate
 * @param {number} longitude - Longitude coordinate
 * @returns {Object|null} Most recent cached weather data, regardless of expiration
 */
export async function findExpiredWeather(latitude, longitude) {
  const result = await query(
    `SELECT id, latitude, longitude, weather_data, fetched_at, expires_at
     FROM weather_cache
     WHERE latitude = $1 AND longitude = $2
     ORDER BY fetched_at DESC
     LIMIT 1`,
    [latitude, longitude]
  );

  return result.rows.length > 0 ? result.rows[0] : null;
}

/**
 * Cache weather data for a location with 15-minute expiration
 * Uses UPSERT to update existing cache or insert new entry
 * @param {number} latitude - Latitude coordinate
 * @param {number} longitude - Longitude coordinate
 * @param {Object} weatherData - Weather data object from SMHI API
 * @returns {Object} The cached weather entry
 */
export async function cacheWeather(latitude, longitude, weatherData) {
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes from now

  const result = await query(
    `INSERT INTO weather_cache (latitude, longitude, weather_data, expires_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (latitude, longitude)
     DO UPDATE SET
       weather_data = EXCLUDED.weather_data,
       fetched_at = CURRENT_TIMESTAMP,
       expires_at = EXCLUDED.expires_at
     RETURNING *`,
    [latitude, longitude, JSON.stringify(weatherData), expiresAt]
  );

  return result.rows[0];
}

/**
 * Delete expired weather cache entries (maintenance function)
 * Should be called periodically to clean up old data
 * @returns {number} Number of deleted entries
 */
export async function cleanupExpiredCache() {
  const result = await query(
    `DELETE FROM weather_cache WHERE expires_at < NOW()`,
    []
  );

  return result.rowCount;
}

/**
 * Get cache statistics for monitoring
 * @returns {Object} Statistics about cache usage
 */
export async function getCacheStats() {
  const result = await query(
    `SELECT
       COUNT(*) as total_entries,
       COUNT(*) FILTER (WHERE expires_at > NOW()) as active_entries,
       COUNT(*) FILTER (WHERE expires_at <= NOW()) as expired_entries,
       MIN(fetched_at) as oldest_entry,
       MAX(fetched_at) as newest_entry
     FROM weather_cache`,
    []
  );

  return result.rows[0];
}
