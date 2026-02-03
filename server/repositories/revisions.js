/**
 * Wreck Revisions Repository
 * Database operations for wreck revisions
 */

import { query } from '../database.js';

/**
 * Create a new revision
 * @param {Object} revisionData
 * @returns {Promise<Object>}
 */
export async function createRevision(revisionData) {
  const {
    wreckId,
    userId = null,
    groupId = null,
    revisionType,
    changes,
    comment = null
  } = revisionData;

  const result = await query(
    `INSERT INTO wreck_revisions
     (wreck_id, user_id, group_id, revision_type, changes, comment)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [wreckId, userId, groupId, revisionType, JSON.stringify(changes), comment]
  );

  return result.rows[0];
}

/**
 * Get all revisions for a wreck
 * @param {string} wreckId
 * @param {Object} options
 * @returns {Promise<Array>}
 */
export async function getWreckRevisions(wreckId, options = {}) {
  const { includeInactive = false, revisionType = null, userId = null } = options;

  let queryText = `
    SELECT r.*, u.display_name as user_name
    FROM wreck_revisions r
    LEFT JOIN users u ON r.user_id = u.id
    WHERE r.wreck_id = $1
  `;
  const params = [wreckId];
  let paramCount = 2;

  if (!includeInactive) {
    queryText += ` AND r.is_active = TRUE`;
  }

  if (revisionType) {
    queryText += ` AND r.revision_type = $${paramCount}`;
    params.push(revisionType);
    paramCount++;
  }

  if (userId) {
    queryText += ` AND r.user_id = $${paramCount}`;
    params.push(userId);
    paramCount++;
  }

  queryText += ` ORDER BY r.created_at DESC`;

  const result = await query(queryText, params);
  return result.rows;
}

/**
 * Get a specific revision by ID
 * @param {number} revisionId
 * @returns {Promise<Object|null>}
 */
export async function getRevisionById(revisionId) {
  const result = await query(
    `SELECT r.*, u.display_name as user_name
     FROM wreck_revisions r
     LEFT JOIN users u ON r.user_id = u.id
     WHERE r.id = $1`,
    [revisionId]
  );
  return result.rows[0] || null;
}

/**
 * Soft delete a revision (set is_active to false)
 * @param {number} revisionId
 * @param {string} userId - User requesting the deletion
 * @returns {Promise<boolean>}
 */
export async function deactivateRevision(revisionId, userId) {
  // Only allow users to deactivate their own revisions
  const result = await query(
    `UPDATE wreck_revisions
     SET is_active = FALSE
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [revisionId, userId]
  );

  return result.rows.length > 0;
}

/**
 * Reactivate a previously deactivated revision
 * @param {number} revisionId
 * @param {string} userId - User requesting the reactivation
 * @returns {Promise<boolean>}
 */
export async function reactivateRevision(revisionId, userId) {
  const result = await query(
    `UPDATE wreck_revisions
     SET is_active = TRUE
     WHERE id = $1 AND user_id = $2
     RETURNING *`,
    [revisionId, userId]
  );

  return result.rows.length > 0;
}

/**
 * Get revision statistics for a wreck
 * @param {string} wreckId
 * @returns {Promise<Object>}
 */
export async function getRevisionStats(wreckId) {
  const result = await query(
    `SELECT
       COUNT(*) FILTER (WHERE is_active = TRUE) as active_count,
       COUNT(*) as total_count,
       MAX(created_at) as last_revision_at,
       COUNT(DISTINCT user_id) as contributor_count
     FROM wreck_revisions
     WHERE wreck_id = $1`,
    [wreckId]
  );

  return result.rows[0];
}

/**
 * Get all wrecks with their revisions applied
 * @param {Object} options
 * @returns {Promise<Array>}
 */
export async function getWrecksWithRevisions(options = {}) {
  const { userId = null, groupId = null, includePrivate = false } = options;

  let queryText = `
    SELECT
      w.*,
      (
        SELECT json_agg(
          json_build_object(
            'id', r.id,
            'revision_type', r.revision_type,
            'changes', r.changes,
            'user_id', r.user_id,
            'user_name', u.display_name,
            'group_id', r.group_id,
            'comment', r.comment,
            'created_at', r.created_at
          ) ORDER BY r.created_at ASC
        )
        FROM wreck_revisions r
        LEFT JOIN users u ON r.user_id = u.id
        WHERE r.wreck_id = w.id AND r.is_active = TRUE
      ) AS revisions
    FROM wrecks w
    WHERE 1=1
  `;

  const params = [];
  let paramCount = 1;

  if (!includePrivate) {
    queryText += ' AND w.visibility = $' + paramCount;
    params.push('public');
    paramCount++;
  } else if (userId) {
    queryText += ' AND (w.visibility = $' + paramCount;
    params.push('public');
    paramCount++;

    queryText += ' OR (w.visibility = $' + paramCount + ' AND w.user_id = $' + (paramCount + 1) + ')';
    params.push('private', userId);
    paramCount += 2;

    if (groupId) {
      queryText += ' OR (w.visibility = $' + paramCount + ' AND w.group_id = $' + (paramCount + 1) + ')';
      params.push('group', groupId);
      paramCount += 2;
    }

    queryText += ')';
  }

  queryText += ' ORDER BY w.created_at DESC';

  const result = await query(queryText, params);
  return result.rows;
}

/**
 * Get the current effective state of a wreck with all revisions applied
 * @param {string} wreckId
 * @param {Object} options
 * @returns {Promise<Object|null>}
 */
export async function getWreckWithRevisionsApplied(wreckId, options = {}) {
  const { userId = null } = options;

  // Get the base wreck
  const wreckResult = await query('SELECT * FROM wrecks WHERE id = $1', [wreckId]);
  if (wreckResult.rows.length === 0) return null;

  const wreck = wreckResult.rows[0];

  // Get all active revisions
  const revisions = await getWreckRevisions(wreckId, { includeInactive: false });

  // Apply revisions to build current state
  const currentState = {
    ...wreck,
    revisions: revisions,
    computed: {
      notes: [],
      images: [],
      starred: false,
      noteVisibility: 'private'
    }
  };

  // Apply field edits
  for (const revision of revisions) {
    if (revision.revision_type === 'field_edit') {
      const field = revision.changes.field;
      const newValue = revision.changes.new_value;
      currentState[field] = newValue;
    }
  }

  // Apply notes
  for (const revision of revisions) {
    if (revision.revision_type === 'note_add') {
      // Only include if user has permission
      const visibility = revision.changes.visibility;
      if (visibility === 'public' ||
          (visibility === 'private' && revision.user_id === userId)) {
        currentState.computed.notes.push({
          text: revision.changes.note,
          visibility: visibility,
          userId: revision.user_id,
          userName: revision.user_name,
          createdAt: revision.created_at,
          revisionId: revision.id
        });
      }
    }
  }

  // Apply images
  for (const revision of revisions) {
    if (revision.revision_type === 'image_add') {
      currentState.computed.images.push({
        url: revision.changes.image_url,
        name: revision.changes.image_name,
        userId: revision.user_id,
        createdAt: revision.created_at,
        revisionId: revision.id
      });
    } else if (revision.revision_type === 'image_delete') {
      const imageRevisionId = revision.changes.image_revision_id;
      currentState.computed.images = currentState.computed.images.filter(
        img => img.revisionId !== imageRevisionId
      );
    }
  }

  // Apply star status (for the specific user)
  if (userId) {
    for (const revision of revisions) {
      if (revision.revision_type === 'star_toggle' && revision.user_id === userId) {
        currentState.computed.starred = revision.changes.starred;
      }
    }
  }

  return currentState;
}

/**
 * Get revisions by user
 * @param {string} userId
 * @param {Object} options
 * @returns {Promise<Array>}
 */
export async function getUserRevisions(userId, options = {}) {
  const { limit = 50, offset = 0 } = options;

  const result = await query(
    `SELECT r.*, w.name as wreck_name
     FROM wreck_revisions r
     LEFT JOIN wrecks w ON r.wreck_id = w.id
     WHERE r.user_id = $1 AND r.is_active = TRUE
     ORDER BY r.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  return result.rows;
}

export default {
  createRevision,
  getWreckRevisions,
  getRevisionById,
  deactivateRevision,
  reactivateRevision,
  getRevisionStats,
  getWrecksWithRevisions,
  getWreckWithRevisionsApplied,
  getUserRevisions
};
