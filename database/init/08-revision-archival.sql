/**
 * Revision Archival Strategy
 *
 * Implements a strategy for archiving old revisions to:
 * 1. Keep the main wreck_revisions table performant
 * 2. Preserve historical data for compliance/audit
 * 3. Allow optional compression of archived data
 *
 * Revisions are archived when:
 * - They are older than a configurable threshold (default: 2 years)
 * - They have been soft-deleted (is_active = FALSE) for more than 30 days
 * - The wreck has been deleted (orphaned revisions older than 90 days)
 */

-- ============================================================================
-- ARCHIVE TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS wreck_revisions_archive (
    -- Same structure as wreck_revisions
    id INTEGER PRIMARY KEY,
    wreck_id VARCHAR(255),
    user_id VARCHAR(255),
    group_id VARCHAR(255),
    revision_type VARCHAR(50),
    changes JSONB,
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN,
    original_wreck_name VARCHAR(255),
    original_wreck_lat DECIMAL(10, 6),
    original_wreck_lon DECIMAL(10, 6),

    -- Archive metadata
    archived_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    archive_reason VARCHAR(50) NOT NULL CHECK (archive_reason IN (
        'age',           -- Archived due to age threshold
        'soft_deleted',  -- Archived because it was soft-deleted for too long
        'orphaned',      -- Archived because the wreck was deleted
        'manual'         -- Manually archived by admin
    ))
);

-- Indexes for archive table
CREATE INDEX IF NOT EXISTS idx_revisions_archive_wreck_id
    ON wreck_revisions_archive(wreck_id);
CREATE INDEX IF NOT EXISTS idx_revisions_archive_user_id
    ON wreck_revisions_archive(user_id);
CREATE INDEX IF NOT EXISTS idx_revisions_archive_created_at
    ON wreck_revisions_archive(created_at);
CREATE INDEX IF NOT EXISTS idx_revisions_archive_archived_at
    ON wreck_revisions_archive(archived_at);
CREATE INDEX IF NOT EXISTS idx_revisions_archive_reason
    ON wreck_revisions_archive(archive_reason);

-- ============================================================================
-- ARCHIVAL CONFIGURATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS archival_config (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Insert default configuration
INSERT INTO archival_config (key, value, description) VALUES
    ('age_threshold_days', '730', 'Archive revisions older than this many days (default: 2 years)'),
    ('soft_delete_threshold_days', '30', 'Archive soft-deleted revisions after this many days'),
    ('orphan_threshold_days', '90', 'Archive orphaned revisions after this many days'),
    ('batch_size', '1000', 'Number of revisions to archive per batch'),
    ('auto_archive_enabled', 'true', 'Enable automatic archival'),
    ('last_archive_run', '', 'Timestamp of last archival run')
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- ARCHIVAL FUNCTIONS
-- ============================================================================

/**
 * Get archival configuration value
 */
CREATE OR REPLACE FUNCTION get_archival_config(p_key VARCHAR)
RETURNS TEXT AS $$
DECLARE
    v_value TEXT;
BEGIN
    SELECT value INTO v_value FROM archival_config WHERE key = p_key;
    RETURN v_value;
END;
$$ LANGUAGE plpgsql;

/**
 * Archive old revisions based on age
 * Returns number of revisions archived
 */
CREATE OR REPLACE FUNCTION archive_old_revisions()
RETURNS INTEGER AS $$
DECLARE
    v_threshold_days INTEGER;
    v_batch_size INTEGER;
    v_archived_count INTEGER := 0;
BEGIN
    v_threshold_days := get_archival_config('age_threshold_days')::INTEGER;
    v_batch_size := get_archival_config('batch_size')::INTEGER;

    -- Move old revisions to archive
    WITH moved AS (
        INSERT INTO wreck_revisions_archive
            (id, wreck_id, user_id, group_id, revision_type, changes, comment,
             created_at, is_active, original_wreck_name, original_wreck_lat,
             original_wreck_lon, archive_reason)
        SELECT
            id, wreck_id, user_id, group_id, revision_type, changes, comment,
            created_at, is_active, original_wreck_name, original_wreck_lat,
            original_wreck_lon, 'age'
        FROM wreck_revisions
        WHERE created_at < NOW() - (v_threshold_days || ' days')::INTERVAL
        LIMIT v_batch_size
        RETURNING id
    )
    DELETE FROM wreck_revisions
    WHERE id IN (SELECT id FROM moved);

    GET DIAGNOSTICS v_archived_count = ROW_COUNT;
    RETURN v_archived_count;
END;
$$ LANGUAGE plpgsql;

/**
 * Archive soft-deleted revisions
 */
CREATE OR REPLACE FUNCTION archive_soft_deleted_revisions()
RETURNS INTEGER AS $$
DECLARE
    v_threshold_days INTEGER;
    v_batch_size INTEGER;
    v_archived_count INTEGER := 0;
BEGIN
    v_threshold_days := get_archival_config('soft_delete_threshold_days')::INTEGER;
    v_batch_size := get_archival_config('batch_size')::INTEGER;

    WITH moved AS (
        INSERT INTO wreck_revisions_archive
            (id, wreck_id, user_id, group_id, revision_type, changes, comment,
             created_at, is_active, original_wreck_name, original_wreck_lat,
             original_wreck_lon, archive_reason)
        SELECT
            id, wreck_id, user_id, group_id, revision_type, changes, comment,
            created_at, is_active, original_wreck_name, original_wreck_lat,
            original_wreck_lon, 'soft_deleted'
        FROM wreck_revisions
        WHERE is_active = FALSE
          AND created_at < NOW() - (v_threshold_days || ' days')::INTERVAL
        LIMIT v_batch_size
        RETURNING id
    )
    DELETE FROM wreck_revisions
    WHERE id IN (SELECT id FROM moved);

    GET DIAGNOSTICS v_archived_count = ROW_COUNT;
    RETURN v_archived_count;
END;
$$ LANGUAGE plpgsql;

/**
 * Archive orphaned revisions (wreck_id IS NULL)
 */
CREATE OR REPLACE FUNCTION archive_orphaned_revisions()
RETURNS INTEGER AS $$
DECLARE
    v_threshold_days INTEGER;
    v_batch_size INTEGER;
    v_archived_count INTEGER := 0;
BEGIN
    v_threshold_days := get_archival_config('orphan_threshold_days')::INTEGER;
    v_batch_size := get_archival_config('batch_size')::INTEGER;

    WITH moved AS (
        INSERT INTO wreck_revisions_archive
            (id, wreck_id, user_id, group_id, revision_type, changes, comment,
             created_at, is_active, original_wreck_name, original_wreck_lat,
             original_wreck_lon, archive_reason)
        SELECT
            id, wreck_id, user_id, group_id, revision_type, changes, comment,
            created_at, is_active, original_wreck_name, original_wreck_lat,
            original_wreck_lon, 'orphaned'
        FROM wreck_revisions
        WHERE wreck_id IS NULL
          AND created_at < NOW() - (v_threshold_days || ' days')::INTERVAL
        LIMIT v_batch_size
        RETURNING id
    )
    DELETE FROM wreck_revisions
    WHERE id IN (SELECT id FROM moved);

    GET DIAGNOSTICS v_archived_count = ROW_COUNT;
    RETURN v_archived_count;
END;
$$ LANGUAGE plpgsql;

/**
 * Run all archival operations
 * Returns total number of revisions archived
 */
CREATE OR REPLACE FUNCTION run_archival()
RETURNS TABLE(
    old_revisions INTEGER,
    soft_deleted INTEGER,
    orphaned INTEGER,
    total INTEGER
) AS $$
DECLARE
    v_old INTEGER;
    v_soft INTEGER;
    v_orphan INTEGER;
BEGIN
    -- Check if auto-archival is enabled
    IF get_archival_config('auto_archive_enabled') != 'true' THEN
        RETURN QUERY SELECT 0, 0, 0, 0;
        RETURN;
    END IF;

    v_old := archive_old_revisions();
    v_soft := archive_soft_deleted_revisions();
    v_orphan := archive_orphaned_revisions();

    -- Update last run timestamp
    UPDATE archival_config
    SET value = NOW()::TEXT, updated_at = NOW()
    WHERE key = 'last_archive_run';

    RETURN QUERY SELECT v_old, v_soft, v_orphan, v_old + v_soft + v_orphan;
END;
$$ LANGUAGE plpgsql;

/**
 * Restore a revision from archive
 */
CREATE OR REPLACE FUNCTION restore_revision_from_archive(p_revision_id INTEGER)
RETURNS BOOLEAN AS $$
DECLARE
    v_exists BOOLEAN;
BEGIN
    -- Check if revision exists in archive
    SELECT EXISTS(SELECT 1 FROM wreck_revisions_archive WHERE id = p_revision_id)
    INTO v_exists;

    IF NOT v_exists THEN
        RETURN FALSE;
    END IF;

    -- Move back to main table
    INSERT INTO wreck_revisions
        (id, wreck_id, user_id, group_id, revision_type, changes, comment,
         created_at, is_active, original_wreck_name, original_wreck_lat,
         original_wreck_lon)
    SELECT
        id, wreck_id, user_id, group_id, revision_type, changes, comment,
        created_at, is_active, original_wreck_name, original_wreck_lat,
        original_wreck_lon
    FROM wreck_revisions_archive
    WHERE id = p_revision_id;

    -- Remove from archive
    DELETE FROM wreck_revisions_archive WHERE id = p_revision_id;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- ARCHIVE STATISTICS VIEW
-- ============================================================================

CREATE OR REPLACE VIEW archival_stats AS
SELECT
    (SELECT COUNT(*) FROM wreck_revisions) AS active_revision_count,
    (SELECT COUNT(*) FROM wreck_revisions_archive) AS archived_revision_count,
    (SELECT COUNT(*) FROM wreck_revisions_archive WHERE archive_reason = 'age') AS archived_by_age,
    (SELECT COUNT(*) FROM wreck_revisions_archive WHERE archive_reason = 'soft_deleted') AS archived_soft_deleted,
    (SELECT COUNT(*) FROM wreck_revisions_archive WHERE archive_reason = 'orphaned') AS archived_orphaned,
    (SELECT COUNT(*) FROM wreck_revisions_archive WHERE archive_reason = 'manual') AS archived_manual,
    (SELECT value FROM archival_config WHERE key = 'last_archive_run') AS last_archive_run,
    (SELECT value FROM archival_config WHERE key = 'auto_archive_enabled') AS auto_archive_enabled;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE wreck_revisions_archive IS
    'Archive table for old, deleted, or orphaned revisions';

COMMENT ON TABLE archival_config IS
    'Configuration for revision archival thresholds and settings';

COMMENT ON FUNCTION run_archival IS
    'Run all archival operations and return counts. Call periodically (e.g., weekly).';

COMMENT ON FUNCTION restore_revision_from_archive IS
    'Restore a specific revision from the archive back to the main table';

COMMENT ON VIEW archival_stats IS
    'Statistics about active and archived revisions';
