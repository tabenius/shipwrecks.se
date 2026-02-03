/**
 * Wreck Revisions Schema
 *
 * Implements a revision system where wreck data is never deleted or updated.
 * Instead, all changes are stored as revisions connected to users and groups.
 * This allows tracking history, reverting changes, and showing who made what changes.
 */

-- ============================================================================
-- WRECK REVISIONS TABLE
-- ============================================================================

CREATE TABLE wreck_revisions (
    id SERIAL PRIMARY KEY,
    wreck_id VARCHAR(255) NOT NULL REFERENCES wrecks(id) ON DELETE CASCADE,
    user_id VARCHAR(255) REFERENCES users(id) ON DELETE SET NULL,
    group_id VARCHAR(255) REFERENCES groups(id) ON DELETE SET NULL,

    -- What type of change was made
    revision_type VARCHAR(50) NOT NULL CHECK (revision_type IN (
        'field_edit',    -- Changed a field (name, year, depth, coords, description, misc)
        'note_add',      -- Added or updated a note
        'note_delete',   -- Deleted a note
        'image_add',     -- Added an image
        'image_delete',  -- Deleted an image
        'star_toggle',   -- Toggled star status
        'visibility_change' -- Changed note visibility
    )),

    -- The changes made (stored as JSONB for flexibility)
    -- For field_edit: { "field": "name", "old_value": "Old Name", "new_value": "New Name" }
    -- For note_add: { "note": "text content", "visibility": "private" }
    -- For image_add: { "image_url": "...", "image_name": "..." }
    -- For star_toggle: { "starred": true }
    changes JSONB NOT NULL,

    -- Optional comment explaining the change
    comment TEXT,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Soft delete flag (allows "undoing" a revision)
    is_active BOOLEAN DEFAULT TRUE
);

-- Indexes for performance
CREATE INDEX idx_wreck_revisions_wreck_id ON wreck_revisions(wreck_id);
CREATE INDEX idx_wreck_revisions_user_id ON wreck_revisions(user_id);
CREATE INDEX idx_wreck_revisions_group_id ON wreck_revisions(group_id);
CREATE INDEX idx_wreck_revisions_created_at ON wreck_revisions(created_at DESC);
CREATE INDEX idx_wreck_revisions_type ON wreck_revisions(revision_type);
CREATE INDEX idx_wreck_revisions_active ON wreck_revisions(is_active) WHERE is_active = TRUE;

-- ============================================================================
-- HELPER VIEWS
-- ============================================================================

-- View to get the current state of each wreck with all active revisions applied
CREATE OR REPLACE VIEW wrecks_with_revisions AS
SELECT
    w.*,
    (
        SELECT json_agg(
            json_build_object(
                'id', r.id,
                'revision_type', r.revision_type,
                'changes', r.changes,
                'user_id', r.user_id,
                'group_id', r.group_id,
                'comment', r.comment,
                'created_at', r.created_at
            ) ORDER BY r.created_at ASC
        )
        FROM wreck_revisions r
        WHERE r.wreck_id = w.id AND r.is_active = TRUE
    ) AS revisions
FROM wrecks w;

-- View to get revision count per wreck
CREATE OR REPLACE VIEW wreck_revision_counts AS
SELECT
    wreck_id,
    COUNT(*) FILTER (WHERE is_active = TRUE) as active_revision_count,
    COUNT(*) as total_revision_count,
    MAX(created_at) as last_revision_at
FROM wreck_revisions
GROUP BY wreck_id;

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

/**
 * Get the current effective value for a wreck field after applying all revisions
 */
CREATE OR REPLACE FUNCTION get_wreck_current_value(
    p_wreck_id VARCHAR(255),
    p_field VARCHAR(100)
) RETURNS TEXT AS $$
DECLARE
    v_current_value TEXT;
    v_revision RECORD;
BEGIN
    -- Get the original value from wrecks table
    EXECUTE format('SELECT %I::TEXT FROM wrecks WHERE id = $1', p_field)
    INTO v_current_value
    USING p_wreck_id;

    -- Apply each field_edit revision in chronological order
    FOR v_revision IN
        SELECT changes
        FROM wreck_revisions
        WHERE wreck_id = p_wreck_id
            AND revision_type = 'field_edit'
            AND is_active = TRUE
            AND changes->>'field' = p_field
        ORDER BY created_at ASC
    LOOP
        v_current_value := v_revision.changes->>'new_value';
    END LOOP;

    RETURN v_current_value;
END;
$$ LANGUAGE plpgsql;

/**
 * Get all notes for a wreck (from revisions)
 */
CREATE OR REPLACE FUNCTION get_wreck_notes(
    p_wreck_id VARCHAR(255),
    p_user_id VARCHAR(255) DEFAULT NULL,
    p_include_private BOOLEAN DEFAULT FALSE
) RETURNS TABLE(
    note_text TEXT,
    visibility VARCHAR(50),
    user_id VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE,
    revision_id INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        r.changes->>'note' AS note_text,
        r.changes->>'visibility' AS visibility,
        r.user_id,
        r.created_at,
        r.id AS revision_id
    FROM wreck_revisions r
    WHERE r.wreck_id = p_wreck_id
        AND r.revision_type = 'note_add'
        AND r.is_active = TRUE
        AND (
            p_include_private = TRUE
            OR r.changes->>'visibility' = 'public'
            OR (r.changes->>'visibility' = 'private' AND r.user_id = p_user_id)
        )
    ORDER BY r.created_at DESC;
END;
$$ LANGUAGE plpgsql;

/**
 * Check if a wreck is starred by a user (from revisions)
 */
CREATE OR REPLACE FUNCTION is_wreck_starred(
    p_wreck_id VARCHAR(255),
    p_user_id VARCHAR(255)
) RETURNS BOOLEAN AS $$
DECLARE
    v_starred BOOLEAN := FALSE;
    v_revision RECORD;
BEGIN
    -- Apply star_toggle revisions in chronological order
    FOR v_revision IN
        SELECT changes
        FROM wreck_revisions
        WHERE wreck_id = p_wreck_id
            AND user_id = p_user_id
            AND revision_type = 'star_toggle'
            AND is_active = TRUE
        ORDER BY created_at ASC
    LOOP
        v_starred := (v_revision.changes->>'starred')::BOOLEAN;
    END LOOP;

    RETURN v_starred;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE wreck_revisions IS 'Stores all changes to wrecks as immutable revisions';
COMMENT ON COLUMN wreck_revisions.revision_type IS 'Type of change: field_edit, note_add, note_delete, image_add, image_delete, star_toggle, visibility_change';
COMMENT ON COLUMN wreck_revisions.changes IS 'JSONB containing the details of the change';
COMMENT ON COLUMN wreck_revisions.is_active IS 'Set to FALSE to soft-delete a revision (undo)';
COMMENT ON FUNCTION get_wreck_current_value IS 'Get the current effective value for a field after applying revisions';
COMMENT ON FUNCTION get_wreck_notes IS 'Get all active notes for a wreck with visibility filtering';
COMMENT ON FUNCTION is_wreck_starred IS 'Check if a wreck is starred by a user';
