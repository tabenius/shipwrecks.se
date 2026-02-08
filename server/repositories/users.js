/**
 * User Repository
 * Database operations for users
 */

import { query } from '../database.js';

/**
 * Find user by username
 * @param {string} username
 * @returns {Promise<Object|null>}
 */
export async function findByUsername(username) {
  const result = await query(
    'SELECT * FROM users WHERE username = $1',
    [username.toLowerCase()]
  );
  return result.rows[0] || null;
}

/**
 * Find user by ID
 * @param {string} userId
 * @returns {Promise<Object|null>}
 */
export async function findById(userId) {
  const result = await query(
    'SELECT * FROM users WHERE id = $1',
    [userId]
  );
  return result.rows[0] || null;
}

/**
 * Create a new user
 * @param {Object} userData
 * @returns {Promise<Object>}
 */
export async function create(userData) {
  const {
    id,
    username,
    passwordHash,
    displayName,
    groupId = 'group-default',
    email = null,
    isAdmin = false
  } = userData;

  const result = await query(
    `INSERT INTO users (id, username, password_hash, display_name, group_id, email, is_admin)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [id, username.toLowerCase(), passwordHash, displayName, groupId, email, isAdmin]
  );

  return result.rows[0];
}

/**
 * Update user
 * @param {string} userId
 * @param {Object} updates
 * @returns {Promise<Object>}
 */
export async function update(userId, updates) {
  const allowedFields = ['display_name', 'group_id', 'email', 'password_hash', 'avatar_url', 'bio'];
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

  values.push(userId);
  const result = await query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    values
  );

  return result.rows[0];
}

/**
 * Delete user
 * @param {string} userId
 * @returns {Promise<boolean>}
 */
export async function deleteUser(userId) {
  const result = await query(
    'DELETE FROM users WHERE id = $1',
    [userId]
  );
  return result.rowCount > 0;
}

/**
 * Get all users (admin only)
 * @returns {Promise<Array>}
 */
export async function findAll() {
  const result = await query(
    `SELECT id, username, display_name, group_id, email, is_admin, created_at, updated_at
     FROM users
     ORDER BY created_at DESC`
  );
  return result.rows;
}

/**
 * Get users by group ID
 * @param {string} groupId
 * @returns {Promise<Array>}
 */
export async function findByGroupId(groupId) {
  const result = await query(
    `SELECT id, username, display_name, group_id, created_at
     FROM users
     WHERE group_id = $1
     ORDER BY username`,
    [groupId]
  );
  return result.rows;
}

export default {
  findByUsername,
  findById,
  create,
  update,
  deleteUser,
  findAll,
  findByGroupId
};
