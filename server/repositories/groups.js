/**
 * Group Repository
 * Database operations for groups
 */

import { query } from '../database.js';

/**
 * Find all groups
 * @returns {Promise<Array>}
 */
export async function findAll() {
  const result = await query(
    'SELECT * FROM groups ORDER BY name'
  );
  return result.rows;
}

/**
 * Find group by ID
 * @param {string} groupId
 * @returns {Promise<Object|null>}
 */
export async function findById(groupId) {
  const result = await query(
    'SELECT * FROM groups WHERE id = $1',
    [groupId]
  );
  return result.rows[0] || null;
}

/**
 * Create a new group
 * @param {Object} groupData
 * @returns {Promise<Object>}
 */
export async function create(groupData) {
  const { id, name, description = null } = groupData;

  const result = await query(
    `INSERT INTO groups (id, name, description)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [id, name, description]
  );

  return result.rows[0];
}

/**
 * Update group
 * @param {string} groupId
 * @param {Object} updates
 * @returns {Promise<Object>}
 */
export async function update(groupId, updates) {
  const allowedFields = ['name', 'description'];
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

  values.push(groupId);
  const result = await query(
    `UPDATE groups SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    values
  );

  return result.rows[0];
}

/**
 * Delete group
 * @param {string} groupId
 * @returns {Promise<boolean>}
 */
export async function deleteGroup(groupId) {
  const result = await query(
    'DELETE FROM groups WHERE id = $1',
    [groupId]
  );
  return result.rowCount > 0;
}

export default {
  findAll,
  findById,
  create,
  update,
  deleteGroup
};
