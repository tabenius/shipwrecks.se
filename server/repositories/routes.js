// Route plans repository
// Handles database operations for user-created dive routes

import { query } from '../database.js';

/**
 * Create a new route plan
 * @param {Object} route - Route data
 * @param {string} route.id - Unique route ID (UUID)
 * @param {string} route.userId - User ID who created the route
 * @param {string} route.name - Route name
 * @param {Array<string>} route.wreckIds - Array of wreck IDs in route order
 * @param {number} route.totalDistance - Total distance in kilometers
 * @param {string} route.notes - Optional notes about the route
 * @returns {Object} Created route
 */
export async function createRoute({ id, userId, name, wreckIds, totalDistance, notes = null }) {
  const result = await query(
    `INSERT INTO route_plans (id, user_id, name, wreck_ids, total_distance, notes)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [id, userId, name, JSON.stringify(wreckIds), totalDistance, notes]
  );

  return result.rows[0];
}

/**
 * Find a route by ID
 * @param {string} id - Route ID
 * @returns {Object|null} Route if found, null otherwise
 */
export async function findById(id) {
  const result = await query(
    `SELECT * FROM route_plans WHERE id = $1`,
    [id]
  );

  return result.rows.length > 0 ? result.rows[0] : null;
}

/**
 * Find route with wreck details using the view
 * @param {string} id - Route ID
 * @returns {Object|null} Route with embedded wreck data
 */
export async function findByIdWithWrecks(id) {
  const result = await query(
    `SELECT * FROM route_plans_with_wrecks WHERE id = $1`,
    [id]
  );

  return result.rows.length > 0 ? result.rows[0] : null;
}

/**
 * Get all routes for a specific user
 * @param {string} userId - User ID
 * @returns {Array<Object>} Array of routes
 */
export async function getUserRoutes(userId) {
  const result = await query(
    `SELECT * FROM route_plans
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId]
  );

  return result.rows;
}

/**
 * Get all routes for a user with wreck details
 * @param {string} userId - User ID
 * @returns {Array<Object>} Array of routes with embedded wreck data
 */
export async function getUserRoutesWithWrecks(userId) {
  const result = await query(
    `SELECT * FROM route_plans_with_wrecks
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId]
  );

  return result.rows;
}

/**
 * Update a route
 * @param {string} id - Route ID
 * @param {Object} updates - Fields to update
 * @returns {Object|null} Updated route if found
 */
export async function updateRoute(id, updates) {
  const { name, wreckIds, totalDistance, notes } = updates;

  const result = await query(
    `UPDATE route_plans
     SET name = COALESCE($2, name),
         wreck_ids = COALESCE($3, wreck_ids),
         total_distance = COALESCE($4, total_distance),
         notes = COALESCE($5, notes)
     WHERE id = $1
     RETURNING *`,
    [
      id,
      name || null,
      wreckIds ? JSON.stringify(wreckIds) : null,
      totalDistance !== undefined ? totalDistance : null,
      notes !== undefined ? notes : null
    ]
  );

  return result.rows.length > 0 ? result.rows[0] : null;
}

/**
 * Delete a route
 * @param {string} id - Route ID
 * @returns {boolean} True if deleted, false if not found
 */
export async function deleteRoute(id) {
  const result = await query(
    `DELETE FROM route_plans WHERE id = $1`,
    [id]
  );

  return result.rowCount > 0;
}

/**
 * Check if user owns a route
 * @param {string} routeId - Route ID
 * @param {string} userId - User ID
 * @returns {boolean} True if user owns the route
 */
export async function isRouteOwner(routeId, userId) {
  const result = await query(
    `SELECT 1 FROM route_plans WHERE id = $1 AND user_id = $2`,
    [routeId, userId]
  );

  return result.rows.length > 0;
}

/**
 * Get routes that include a specific wreck
 * @param {string} wreckId - Wreck ID
 * @returns {Array<Object>} Routes that include this wreck
 */
export async function getRoutesWithWreck(wreckId) {
  const result = await query(
    `SELECT * FROM route_plans
     WHERE wreck_ids @> $1
     ORDER BY created_at DESC`,
    [JSON.stringify([wreckId])]
  );

  return result.rows;
}

/**
 * Get route statistics for a user
 * @param {string} userId - User ID
 * @returns {Object} Statistics about user's routes
 */
export async function getUserRouteStats(userId) {
  const result = await query(
    `SELECT
       COUNT(*) as total_routes,
       SUM(jsonb_array_length(wreck_ids)) as total_waypoints,
       SUM(total_distance) as total_distance_km,
       AVG(total_distance) as avg_distance_km,
       MIN(created_at) as first_route_created,
       MAX(created_at) as last_route_created
     FROM route_plans
     WHERE user_id = $1`,
    [userId]
  );

  return result.rows[0];
}
