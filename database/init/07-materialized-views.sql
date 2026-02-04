/**
 * Materialized Views for Performance
 *
 * Creates materialized views to cache expensive computations:
 * 1. Wreck current state (with all revisions applied)
 * 2. User wreck preferences (stars, notes count)
 * 3. Popular wrecks (by revision count)
 *
 * These views should be refreshed periodically or after bulk operations.
 */

-- ============================================================================
-- WRECK CURRENT STATE MATERIALIZED VIEW
-- ============================================================================

/**
 * Materialized view that pre-computes the current state of each wreck
 * with all active revisions applied.
 *
 * This avoids recalculating revisions on every read.
 */
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_wreck_current_state AS
SELECT
    w.id,
    -- Apply name revisions (get latest)
    COALESCE(
        (SELECT changes->>'new_value'
         FROM wreck_revisions
         WHERE wreck_id = w.id
           AND revision_type = 'field_edit'
           AND changes->>'field' = 'name'
           AND is_active = TRUE
         ORDER BY created_at DESC
         LIMIT 1),
        w.name
    ) AS name,
    w.latitude,
    w.longitude,
    -- Apply year revisions
    COALESCE(
        (SELECT (changes->>'new_value')::INTEGER
         FROM wreck_revisions
         WHERE wreck_id = w.id
           AND revision_type = 'field_edit'
           AND changes->>'field' = 'year_start'
           AND is_active = TRUE
         ORDER BY created_at DESC
         LIMIT 1),
        w.year_start
    ) AS year_start,
    COALESCE(
        (SELECT (changes->>'new_value')::INTEGER
         FROM wreck_revisions
         WHERE wreck_id = w.id
           AND revision_type = 'field_edit'
           AND changes->>'field' = 'year_end'
           AND is_active = TRUE
         ORDER BY created_at DESC
         LIMIT 1),
        w.year_end
    ) AS year_end,
    -- Apply depth revisions
    COALESCE(
        (SELECT (changes->>'new_value')::DECIMAL
         FROM wreck_revisions
         WHERE wreck_id = w.id
           AND revision_type = 'field_edit'
           AND changes->>'field' = 'depth'
           AND is_active = TRUE
         ORDER BY created_at DESC
         LIMIT 1),
        w.depth
    ) AS depth,
    -- Apply description revisions
    COALESCE(
        (SELECT changes->>'new_value'
         FROM wreck_revisions
         WHERE wreck_id = w.id
           AND revision_type = 'field_edit'
           AND changes->>'field' = 'description'
           AND is_active = TRUE
         ORDER BY created_at DESC
         LIMIT 1),
        w.description
    ) AS description,
    w.miscellaneous,
    w.visibility,
    w.user_id,
    w.group_id,
    w.external_images,
    w.documentation_links,
    w.created_at,
    -- Aggregated revision stats
    (SELECT COUNT(*)
     FROM wreck_revisions
     WHERE wreck_id = w.id AND is_active = TRUE
    ) AS revision_count,
    (SELECT MAX(created_at)
     FROM wreck_revisions
     WHERE wreck_id = w.id AND is_active = TRUE
    ) AS last_revision_at,
    -- Note count
    (SELECT COUNT(*)
     FROM wreck_revisions
     WHERE wreck_id = w.id
       AND revision_type = 'note_add'
       AND is_active = TRUE
    ) AS note_count,
    -- Image count from revisions
    (SELECT COUNT(*)
     FROM wreck_revisions
     WHERE wreck_id = w.id
       AND revision_type = 'image_add'
       AND is_active = TRUE
    ) AS image_count
FROM wrecks w;

-- Create unique index for concurrent refresh
CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_wreck_current_state_id
    ON mv_wreck_current_state(id);

-- Additional indexes for common queries
CREATE INDEX IF NOT EXISTS idx_mv_wreck_current_state_name
    ON mv_wreck_current_state(name);
CREATE INDEX IF NOT EXISTS idx_mv_wreck_current_state_coords
    ON mv_wreck_current_state(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_mv_wreck_current_state_depth
    ON mv_wreck_current_state(depth);
CREATE INDEX IF NOT EXISTS idx_mv_wreck_current_state_year
    ON mv_wreck_current_state(year_start, year_end);

-- ============================================================================
-- USER WRECK PREFERENCES MATERIALIZED VIEW
-- ============================================================================

/**
 * Materialized view that pre-computes user-specific wreck data:
 * - Whether user has starred each wreck
 * - User's note count per wreck
 * - User's latest note per wreck
 */
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_user_wreck_prefs AS
SELECT
    r.user_id,
    r.wreck_id,
    -- Is starred (latest star_toggle value)
    COALESCE(
        (SELECT (changes->>'starred')::BOOLEAN
         FROM wreck_revisions
         WHERE wreck_id = r.wreck_id
           AND user_id = r.user_id
           AND revision_type = 'star_toggle'
           AND is_active = TRUE
         ORDER BY created_at DESC
         LIMIT 1),
        FALSE
    ) AS is_starred,
    -- User's note count for this wreck
    (SELECT COUNT(*)
     FROM wreck_revisions
     WHERE wreck_id = r.wreck_id
       AND user_id = r.user_id
       AND revision_type = 'note_add'
       AND is_active = TRUE
    ) AS user_note_count,
    -- Latest note text
    (SELECT changes->>'note'
     FROM wreck_revisions
     WHERE wreck_id = r.wreck_id
       AND user_id = r.user_id
       AND revision_type = 'note_add'
       AND is_active = TRUE
     ORDER BY created_at DESC
     LIMIT 1
    ) AS latest_note,
    -- Latest activity timestamp
    MAX(r.created_at) AS last_activity
FROM wreck_revisions r
WHERE r.user_id IS NOT NULL
GROUP BY r.user_id, r.wreck_id;

-- Create unique index for concurrent refresh
CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_user_wreck_prefs_pk
    ON mv_user_wreck_prefs(user_id, wreck_id);

-- Index for user-specific queries
CREATE INDEX IF NOT EXISTS idx_mv_user_wreck_prefs_user
    ON mv_user_wreck_prefs(user_id);

-- Index for starred wrecks
CREATE INDEX IF NOT EXISTS idx_mv_user_wreck_prefs_starred
    ON mv_user_wreck_prefs(user_id) WHERE is_starred = TRUE;

-- ============================================================================
-- POPULAR WRECKS MATERIALIZED VIEW
-- ============================================================================

/**
 * Materialized view showing popular wrecks ranked by activity
 */
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_popular_wrecks AS
SELECT
    w.id,
    w.name,
    w.latitude,
    w.longitude,
    COUNT(DISTINCT r.user_id) AS unique_contributors,
    COUNT(r.id) AS total_revisions,
    COUNT(r.id) FILTER (WHERE r.revision_type = 'note_add') AS note_count,
    COUNT(r.id) FILTER (WHERE r.revision_type = 'image_add') AS image_count,
    COUNT(r.id) FILTER (WHERE r.revision_type = 'star_toggle' AND (r.changes->>'starred')::BOOLEAN = TRUE) AS star_count,
    MAX(r.created_at) AS last_activity,
    -- Popularity score: weighted combination
    (COUNT(DISTINCT r.user_id) * 10 +
     COUNT(r.id) FILTER (WHERE r.revision_type = 'note_add') * 5 +
     COUNT(r.id) FILTER (WHERE r.revision_type = 'image_add') * 3 +
     COUNT(r.id) FILTER (WHERE r.revision_type = 'star_toggle') * 1
    ) AS popularity_score
FROM wrecks w
LEFT JOIN wreck_revisions r ON w.id = r.wreck_id AND r.is_active = TRUE
GROUP BY w.id, w.name, w.latitude, w.longitude
ORDER BY popularity_score DESC;

-- Create unique index for concurrent refresh
CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_popular_wrecks_id
    ON mv_popular_wrecks(id);

-- Index for popularity ranking
CREATE INDEX IF NOT EXISTS idx_mv_popular_wrecks_score
    ON mv_popular_wrecks(popularity_score DESC);

-- ============================================================================
-- REFRESH FUNCTIONS
-- ============================================================================

/**
 * Refresh all materialized views
 * Call this after bulk operations or on a schedule
 */
CREATE OR REPLACE FUNCTION refresh_all_materialized_views()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_wreck_current_state;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_user_wreck_prefs;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_popular_wrecks;
END;
$$ LANGUAGE plpgsql;

/**
 * Refresh only the wreck current state view
 * Call this after wreck or revision changes
 */
CREATE OR REPLACE FUNCTION refresh_wreck_state_view()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_wreck_current_state;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON MATERIALIZED VIEW mv_wreck_current_state IS
    'Pre-computed current state of each wreck with revisions applied. Refresh after changes.';

COMMENT ON MATERIALIZED VIEW mv_user_wreck_prefs IS
    'Pre-computed user preferences (stars, notes) per wreck. Refresh after user actions.';

COMMENT ON MATERIALIZED VIEW mv_popular_wrecks IS
    'Wrecks ranked by popularity score based on user activity. Refresh periodically.';

COMMENT ON FUNCTION refresh_all_materialized_views IS
    'Refreshes all materialized views. Call after bulk operations or on schedule.';

COMMENT ON FUNCTION refresh_wreck_state_view IS
    'Refreshes only the wreck current state view. Call after wreck/revision changes.';
