// SMHI Weather Service
// Integrates with Swedish Meteorological and Hydrological Institute Open Data API
// Provides weather forecasts and tide information for Swedish waters

import axios from 'axios';
import * as weatherRepo from '../repositories/weather.js';
import { logger } from '../index.js';

// SMHI API endpoints
const SMHI_FORECAST_BASE = 'https://opendata-download-metfcst.smhi.se/api/category/pmp3g/version/2/geotype/point';
// Parameter 6 = Havsvattenstånd (sea water level in cm)
const SMHI_TIDE_BASE = 'https://opendata-download-ocobs.smhi.se/api/version/latest/parameter/6';

// Major Swedish tide stations for parameter 6 (Havsvattenstånd)
// Station IDs are specific to each SMHI parameter type
const TIDE_STATIONS = [
  { id: 2069, name: 'Stockholm', lat: 59.3242, lon: 18.0817 },
  { id: 2507, name: 'Landsort Norra', lat: 58.7687, lon: 17.8589 },
  { id: 2088, name: 'Kungsholmsfort', lat: 56.1052, lon: 15.5893 },
  { id: 2095, name: 'Klagshamn', lat: 55.5222, lon: 12.8936 },
  { id: 33089, name: 'Göteborg-Krossholmen', lat: 57.6913, lon: 11.7712 },
  { id: 2111, name: 'Smögen', lat: 58.3536, lon: 11.2178 }
];

/**
 * Calculate distance between two coordinates in kilometers
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  // Convert to numbers in case strings are passed
  lat1 = parseFloat(lat1);
  lon1 = parseFloat(lon1);
  lat2 = parseFloat(lat2);
  lon2 = parseFloat(lon2);

  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * Find nearest tide station to given coordinates
 */
function findNearestTideStation(latitude, longitude) {
  let nearest = TIDE_STATIONS[0];
  let minDistance = calculateDistance(latitude, longitude, nearest.lat, nearest.lon);

  for (const station of TIDE_STATIONS.slice(1)) {
    const distance = calculateDistance(latitude, longitude, station.lat, station.lon);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = station;
    }
  }

  return { ...nearest, distance: minDistance };
}

/**
 * Parse SMHI forecast data and extract relevant parameters
 */
function parseForecastData(data) {
  try {
    // Get the first forecast time (current/nearest)
    const timeSeries = data.timeSeries;
    if (!timeSeries || timeSeries.length === 0) {
      return null;
    }

    const current = timeSeries[0];
    const parameters = current.parameters;

    // Extract weather parameters
    const temp = parameters.find(p => p.name === 't')?.values[0]; // Temperature (°C)
    const windSpeed = parameters.find(p => p.name === 'ws')?.values[0]; // Wind speed (m/s)
    const windDirection = parameters.find(p => p.name === 'wd')?.values[0]; // Wind direction (degrees)
    const visibility = parameters.find(p => p.name === 'vis')?.values[0]; // Visibility (km)
    const precipIntensity = parameters.find(p => p.name === 'pmin')?.values[0]; // Precipitation (mm/h)
    const weatherSymbol = parameters.find(p => p.name === 'Wsymb2')?.values[0]; // Weather symbol code

    return {
      temperature: temp !== undefined ? Math.round(temp * 10) / 10 : null,
      windSpeed: windSpeed !== undefined ? Math.round(windSpeed * 10) / 10 : null,
      windDirection: windDirection !== undefined ? Math.round(windDirection) : null,
      visibility: visibility !== undefined ? Math.round(visibility * 10) / 10 : null,
      precipitation: precipIntensity !== undefined ? Math.round(precipIntensity * 10) / 10 : null,
      weatherSymbol: weatherSymbol || null,
      timestamp: current.validTime
    };
  } catch (error) {
    logger.error('Error parsing SMHI forecast data:', error);
    return null;
  }
}

/**
 * Fetch weather forecast from SMHI API
 */
async function fetchWeatherFromSMHI(latitude, longitude) {
  try {
    // Convert to numbers and round coordinates to 6 decimals for SMHI API
    const lat = parseFloat(parseFloat(latitude).toFixed(6));
    const lon = parseFloat(parseFloat(longitude).toFixed(6));

    const url = `${SMHI_FORECAST_BASE}/lon/${lon}/lat/${lat}/data.json`;
    logger.info(`Fetching weather from SMHI: ${url}`);

    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'SwedishShipwreckExplorer/1.0'
      }
    });

    if (response.status !== 200) {
      throw new Error(`SMHI API returned status ${response.status}`);
    }

    return parseForecastData(response.data);
  } catch (error) {
    if (error.response) {
      logger.error(`SMHI API error: ${error.response.status} - ${error.response.statusText}`);
    } else if (error.request) {
      logger.error('SMHI API timeout or network error');
    } else {
      logger.error('Error fetching from SMHI:', error.message);
    }
    throw error;
  }
}

/**
 * Get weather forecast for a location with caching
 */
export async function getWeatherForLocation(latitude, longitude) {
  // Ensure coordinates are numbers
  latitude = parseFloat(latitude);
  longitude = parseFloat(longitude);

  try {
    // Check cache first
    const cached = await weatherRepo.findCachedWeather(latitude, longitude);
    if (cached) {
      logger.info(`Weather cache hit for ${latitude}, ${longitude}`);
      return {
        ...cached.weather_data,
        cached: true,
        fetchedAt: cached.fetched_at
      };
    }

    // Cache miss - fetch from SMHI
    logger.info(`Weather cache miss for ${latitude}, ${longitude} - fetching from SMHI`);
    const weatherData = await fetchWeatherFromSMHI(latitude, longitude);

    if (!weatherData) {
      throw new Error('Failed to parse weather data from SMHI');
    }

    // Cache the result
    await weatherRepo.cacheWeather(latitude, longitude, weatherData);

    return {
      ...weatherData,
      cached: false
    };
  } catch (error) {
    logger.error('Error getting weather:', error);

    // Try to return expired cache as fallback
    const expiredCache = await weatherRepo.findExpiredWeather(latitude, longitude);
    if (expiredCache) {
      logger.info('Returning expired weather cache as fallback');
      return {
        ...expiredCache.weather_data,
        cached: true,
        expired: true,
        fetchedAt: expiredCache.fetched_at
      };
    }

    throw error;
  }
}

/**
 * Parse SMHI tide/water level data
 */
function parseTideData(data) {
  try {
    const values = data.value;
    if (!values || values.length === 0) {
      return null;
    }

    // Get the most recent water level reading
    const latest = values[values.length - 1];

    return {
      waterLevel: latest.value,
      unit: 'cm',
      timestamp: latest.date,
      stationName: data.station?.name || 'Unknown'
    };
  } catch (error) {
    logger.error('Error parsing SMHI tide data:', error);
    return null;
  }
}

/**
 * Fetch tide information from SMHI API
 */
async function fetchTideFromSMHI(stationId) {
  try {
    const url = `${SMHI_TIDE_BASE}/station/${stationId}/period/latest-day/data.json`;
    logger.info(`Fetching tide data from SMHI station ${stationId}`);

    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'SwedishShipwreckExplorer/1.0'
      }
    });

    if (response.status !== 200) {
      throw new Error(`SMHI API returned status ${response.status}`);
    }

    return parseTideData(response.data);
  } catch (error) {
    if (error.response?.status === 404) {
      logger.warn(`SMHI station ${stationId} not found or has no data`);
      return null;
    }
    logger.error('Error fetching tide data:', error.message);
    throw error;
  }
}

/**
 * Get tide information for a location
 * Returns water level from nearest tide station
 */
export async function getTideForLocation(latitude, longitude) {
  // Ensure coordinates are numbers
  latitude = parseFloat(latitude);
  longitude = parseFloat(longitude);

  try {
    // Find nearest tide station
    const station = findNearestTideStation(latitude, longitude);
    logger.info(`Nearest tide station for ${latitude}, ${longitude}: ${station.name} (${station.distance.toFixed(1)}km away)`);

    // Fetch tide data
    const tideData = await fetchTideFromSMHI(station.id);

    if (!tideData) {
      return {
        available: false,
        message: 'No tide data available for this location'
      };
    }

    return {
      available: true,
      ...tideData,
      station: {
        id: station.id,
        name: station.name,
        distance: Math.round(station.distance * 10) / 10
      }
    };
  } catch (error) {
    logger.error('Error getting tide information:', error);
    return {
      available: false,
      error: 'Failed to fetch tide data'
    };
  }
}

/**
 * Cleanup expired weather cache (maintenance function)
 */
export async function cleanupExpiredCache() {
  try {
    const deletedCount = await weatherRepo.cleanupExpiredCache();
    logger.info(`Cleaned up ${deletedCount} expired weather cache entries`);
    return deletedCount;
  } catch (error) {
    logger.error('Error cleaning up weather cache:', error);
    throw error;
  }
}

export default {
  getWeatherForLocation,
  getTideForLocation,
  cleanupExpiredCache
};
