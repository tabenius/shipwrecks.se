/**
 * Distance calculation utilities
 */

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} Distance in meters
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => deg * Math.PI / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c * 1000; // Convert to meters
}

/**
 * Calculate total distance of a route
 * @param {string[]} wreckIds - Array of wreck IDs in route order
 * @param {object[]} wrecks - Array of wreck objects
 * @returns {number} Total distance in meters
 */
export function calculateTotalRouteDistance(wreckIds, wrecks) {
  if (wreckIds.length < 2) return 0;

  let total = 0;
  for (let i = 0; i < wreckIds.length - 1; i++) {
    const w1 = wrecks.find(w => w.id === wreckIds[i]);
    const w2 = wrecks.find(w => w.id === wreckIds[i + 1]);
    if (w1 && w2) {
      total += calculateDistance(w1.latitude, w1.longitude, w2.latitude, w2.longitude);
    }
  }
  return total;
}

/**
 * Format distance for display
 * @param {number} meters - Distance in meters
 * @returns {string} Formatted distance string
 */
export function formatDistance(meters) {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  } else {
    return `${(meters / 1000).toFixed(1)}km`;
  }
}

/**
 * Optimize route order using nearest neighbor algorithm
 * @param {string[]} wreckIds - Array of wreck IDs
 * @param {object[]} wrecks - Array of wreck objects
 * @returns {string[]} Optimized array of wreck IDs
 */
export function optimizeRouteOrder(wreckIds, wrecks) {
  if (wreckIds.length <= 2) return wreckIds;

  const unvisited = [...wreckIds];
  const optimized = [unvisited.shift()]; // Start with first wreck

  while (unvisited.length > 0) {
    const current = wrecks.find(w => w.id === optimized[optimized.length - 1]);
    let nearestIdx = 0;
    let nearestDist = Infinity;

    for (let i = 0; i < unvisited.length; i++) {
      const candidate = wrecks.find(w => w.id === unvisited[i]);
      if (current && candidate) {
        const dist = calculateDistance(
          current.latitude, current.longitude,
          candidate.latitude, candidate.longitude
        );
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIdx = i;
        }
      }
    }

    optimized.push(unvisited.splice(nearestIdx, 1)[0]);
  }

  return optimized;
}
