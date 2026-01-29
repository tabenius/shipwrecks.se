/**
 * Wreck Repository
 * Database operations for shipwrecks
 */

import { query } from '../database.js';

/**
 * Find all wrecks (with visibility filtering)
 * @param {Object} options - Filter options
 * @returns {Promise<Array>}
 */
export async function findAll(options = {}) {
  const { userId = null, groupId = null, includePrivate = false } = options;

  let queryText = 'SELECT * FROM wrecks WHERE 1=1';
  const params = [];
  let paramCount = 1;

  if (!includePrivate) {
    queryText += ' AND visibility = $' + paramCount;
    params.push('public');
    paramCount++;
  } else if (userId) {
    // Include public + user's private + group wrecks
    queryText += ' AND (visibility = $' + paramCount;
    params.push('public');
    paramCount++;

    queryText += ' OR (visibility = $' + paramCount + ' AND user_id = $' + (paramCount + 1) + ')';
    params.push('private', userId);
    paramCount += 2;

    if (groupId) {
      queryText += ' OR (visibility = $' + paramCount + ' AND group_id = $' + (paramCount + 1) + ')';
      params.push('group', groupId);
      paramCount += 2;
    }

    queryText += ')';
  }

  queryText += ' ORDER BY created_at DESC';

  const result = await query(queryText, params);
  return result.rows;
}

/**
 * Find wreck by ID
 * @param {string} wreckId
 * @returns {Promise<Object|null>}
 */
export async function findById(wreckId) {
  const result = await query(
    'SELECT * FROM wrecks WHERE id = $1',
    [wreckId]
  );
  return result.rows[0] || null;
}

/**
 * Create a new wreck
 * @param {Object} wreckData
 * @returns {Promise<Object>}
 */
export async function create(wreckData) {
  const {
    id,
    name,
    latitude,
    longitude,
    yearStart = null,
    yearEnd = null,
    depth = null,
    description = null,
    miscellaneous = null,
    userNote = null,
    visibility = 'public',
    userId = null,
    groupId = null
  } = wreckData;

  const result = await query(
    `INSERT INTO wrecks (
      id, name, latitude, longitude, year_start, year_end, depth,
      description, miscellaneous, user_note, visibility, user_id, group_id
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING *`,
    [
      id, name, latitude, longitude, yearStart, yearEnd, depth,
      description, miscellaneous, userNote, visibility, userId, groupId
    ]
  );

  return result.rows[0];
}

/**
 * Create multiple wrecks (bulk insert)
 * @param {Array<Object>} wrecksData
 * @returns {Promise<Array>}
 */
export async function createMany(wrecksData) {
  if (!wrecksData || wrecksData.length === 0) {
    return [];
  }

  const values = [];
  const placeholders = [];
  let paramCount = 1;

  wrecksData.forEach((wreck) => {
    const placeholder = `($${paramCount}, $${paramCount + 1}, $${paramCount + 2}, $${paramCount + 3},
      $${paramCount + 4}, $${paramCount + 5}, $${paramCount + 6}, $${paramCount + 7},
      $${paramCount + 8}, $${paramCount + 9}, $${paramCount + 10}, $${paramCount + 11}, $${paramCount + 12})`;

    placeholders.push(placeholder);

    values.push(
      wreck.id,
      wreck.name,
      wreck.latitude,
      wreck.longitude,
      wreck.yearStart || null,
      wreck.yearEnd || null,
      wreck.depth || null,
      wreck.description || null,
      wreck.miscellaneous || null,
      wreck.userNote || null,
      wreck.visibility || 'public',
      wreck.userId || null,
      wreck.groupId || null
    );

    paramCount += 13;
  });

  const result = await query(
    `INSERT INTO wrecks (
      id, name, latitude, longitude, year_start, year_end, depth,
      description, miscellaneous, user_note, visibility, user_id, group_id
    ) VALUES ${placeholders.join(', ')}
    RETURNING *`,
    values
  );

  return result.rows;
}

/**
 * Update wreck
 * @param {string} wreckId
 * @param {Object} updates
 * @returns {Promise<Object>}
 */
export async function update(wreckId, updates) {
  const allowedFields = [
    'name', 'latitude', 'longitude', 'year_start', 'year_end', 'depth',
    'description', 'miscellaneous', 'user_note', 'visibility'
  ];

  const fields = [];
  const values = [];
  let paramCount = 1;

  for (const [key, value] of Object.entries(updates)) {
    if (allowedFields.includes(key)) {
      fields.push(`${key} = $${paramCount}`);
      values.push(value);
      paramCount++;
    }
  }

  if (fields.length === 0) {
    throw new Error('No valid fields to update');
  }

  values.push(wreckId);
  const result = await query(
    `UPDATE wrecks SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    values
  );

  return result.rows[0];
}

/**
 * Delete wreck
 * @param {string} wreckId
 * @returns {Promise<boolean>}
 */
export async function deleteWreck(wreckId) {
  const result = await query(
    'DELETE FROM wrecks WHERE id = $1',
    [wreckId]
  );
  return result.rowCount > 0;
}

/**
 * Delete all wrecks (admin only)
 * @returns {Promise<number>} Number of deleted rows
 */
export async function deleteAll() {
  const result = await query('DELETE FROM wrecks');
  return result.rowCount;
}

/**
 * Update external resources for a wreck
 * @param {string} wreckId - Wreck ID
 * @param {Object} resources - External resources
 * @param {Array} resources.externalImages - Array of {url, title, source}
 * @param {Array} resources.documentationLinks - Array of {url, title, type}
 * @returns {Promise<Object>} Updated wreck
 */
export async function updateExternalResources(wreckId, resources) {
  const { externalImages, documentationLinks } = resources;

  const result = await query(
    `UPDATE wrecks
     SET external_images = COALESCE($1, external_images),
         documentation_links = COALESCE($2, documentation_links)
     WHERE id = $3
     RETURNING *`,
    [
      externalImages !== undefined ? JSON.stringify(externalImages) : null,
      documentationLinks !== undefined ? JSON.stringify(documentationLinks) : null,
      wreckId
    ]
  );

  return result.rows[0];
}

/**
 * Search wrecks by name or description
 * @param {string} searchTerm
 * @param {Object} options
 * @returns {Promise<Array>}
 */
export async function search(searchTerm, options = {}) {
  const { userId = null, groupId = null } = options;
  const searchPattern = `%${searchTerm}%`;

  let queryText = `
    SELECT * FROM wrecks
    WHERE (name ILIKE $1 OR description ILIKE $1 OR miscellaneous ILIKE $1)
    AND (visibility = 'public'`;

  const params = [searchPattern];
  let paramCount = 2;

  if (userId) {
    queryText += ` OR (visibility = 'private' AND user_id = $${paramCount})`;
    params.push(userId);
    paramCount++;

    if (groupId) {
      queryText += ` OR (visibility = 'group' AND group_id = $${paramCount})`;
      params.push(groupId);
      paramCount++;
    }
  }

  queryText += ') ORDER BY name';

  const result = await query(queryText, params);
  return result.rows;
}

export default {
  findAll,
  findById,
  create,
  createMany,
  update,
  deleteWreck,
  deleteAll,
  search
};
