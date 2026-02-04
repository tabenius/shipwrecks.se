/**
 * Base-Only Import Support Migration
 *
 * This migration enables the "base-only" import mode by:
 * 1. Making wreck_id nullable in wreck_revisions
 * 2. Changing ON DELETE CASCADE to ON DELETE SET NULL
 * 3. Adding columns for revision re-linking after import
 * 4. Adding a function to re-link orphaned revisions
 */

-- ============================================================================
-- MODIFY WRECK_REVISIONS TABLE
-- ============================================================================

-- Add columns to help with re-linking orphaned revisions
ALTER TABLE wreck_revisions
    ADD COLUMN IF NOT EXISTS original_wreck_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS original_wreck_lat DECIMAL(10, 6),
    ADD COLUMN IF NOT EXISTS original_wreck_lon DECIMAL(10, 6);

-- Create a function to store wreck info before deletion
CREATE OR REPLACE FUNCTION store_wreck_info_on_revision()
RETURNS TRIGGER AS $$
BEGIN
    -- Only update if wreck info isn't already stored
    IF NEW.original_wreck_name IS NULL THEN
        SELECT name, latitude, longitude
        INTO NEW.original_wreck_name, NEW.original_wreck_lat, NEW.original_wreck_lon
        FROM wrecks
        WHERE id = NEW.wreck_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-populate wreck info on new revisions
DROP TRIGGER IF EXISTS trg_store_wreck_info ON wreck_revisions;
CREATE TRIGGER trg_store_wreck_info
    BEFORE INSERT ON wreck_revisions
    FOR EACH ROW
    EXECUTE FUNCTION store_wreck_info_on_revision();

-- Populate existing revisions with wreck info (for re-linking capability)
UPDATE wreck_revisions r
SET
    original_wreck_name = w.name,
    original_wreck_lat = w.latitude,
    original_wreck_lon = w.longitude
FROM wrecks w
WHERE r.wreck_id = w.id
    AND r.original_wreck_name IS NULL;

-- Drop the existing foreign key constraint
ALTER TABLE wreck_revisions
    DROP CONSTRAINT IF EXISTS wreck_revisions_wreck_id_fkey;

-- Make wreck_id nullable
ALTER TABLE wreck_revisions
    ALTER COLUMN wreck_id DROP NOT NULL;

-- Add the new foreign key constraint with SET NULL on delete
ALTER TABLE wreck_revisions
    ADD CONSTRAINT wreck_revisions_wreck_id_fkey
    FOREIGN KEY (wreck_id)
    REFERENCES wrecks(id)
    ON DELETE SET NULL;

-- ============================================================================
-- RE-LINKING FUNCTION
-- ============================================================================

/**
 * Re-link orphaned revisions to new wrecks based on name and/or coordinates
 *
 * This function finds orphaned revisions (wreck_id IS NULL) and tries to
 * match them to existing wrecks based on:
 * 1. Exact name match
 * 2. Coordinate proximity (within 0.001 degrees, ~111 meters)
 *
 * Returns the number of revisions re-linked.
 */
CREATE OR REPLACE FUNCTION relink_orphaned_revisions(
    p_match_by_name BOOLEAN DEFAULT TRUE,
    p_match_by_coords BOOLEAN DEFAULT TRUE,
    p_coord_tolerance DECIMAL DEFAULT 0.001
) RETURNS INTEGER AS $$
DECLARE
    v_relinked_count INTEGER := 0;
    v_revision RECORD;
    v_new_wreck_id VARCHAR(255);
BEGIN
    FOR v_revision IN
        SELECT id, original_wreck_name, original_wreck_lat, original_wreck_lon
        FROM wreck_revisions
        WHERE wreck_id IS NULL
            AND (original_wreck_name IS NOT NULL OR original_wreck_lat IS NOT NULL)
    LOOP
        v_new_wreck_id := NULL;

        -- Try to match by name first
        IF p_match_by_name AND v_revision.original_wreck_name IS NOT NULL THEN
            SELECT id INTO v_new_wreck_id
            FROM wrecks
            WHERE LOWER(name) = LOWER(v_revision.original_wreck_name)
            LIMIT 1;
        END IF;

        -- If no name match, try coordinates
        IF v_new_wreck_id IS NULL AND p_match_by_coords
           AND v_revision.original_wreck_lat IS NOT NULL
           AND v_revision.original_wreck_lon IS NOT NULL THEN
            SELECT id INTO v_new_wreck_id
            FROM wrecks
            WHERE ABS(latitude - v_revision.original_wreck_lat) < p_coord_tolerance
              AND ABS(longitude - v_revision.original_wreck_lon) < p_coord_tolerance
            LIMIT 1;
        END IF;

        -- Re-link if we found a match
        IF v_new_wreck_id IS NOT NULL THEN
            UPDATE wreck_revisions
            SET wreck_id = v_new_wreck_id
            WHERE id = v_revision.id;

            v_relinked_count := v_relinked_count + 1;
        END IF;
    END LOOP;

    RETURN v_relinked_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- ORPHANED REVISIONS VIEW
-- ============================================================================

-- View to see orphaned revisions that need re-linking
CREATE OR REPLACE VIEW orphaned_revisions AS
SELECT
    id,
    original_wreck_name,
    original_wreck_lat,
    original_wreck_lon,
    revision_type,
    user_id,
    created_at,
    changes
FROM wreck_revisions
WHERE wreck_id IS NULL;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON COLUMN wreck_revisions.original_wreck_name IS 'Stores the wreck name at time of revision creation, for re-linking after base-only import';
COMMENT ON COLUMN wreck_revisions.original_wreck_lat IS 'Stores the wreck latitude at time of revision creation';
COMMENT ON COLUMN wreck_revisions.original_wreck_lon IS 'Stores the wreck longitude at time of revision creation';
COMMENT ON FUNCTION relink_orphaned_revisions IS 'Re-links orphaned revisions to new wrecks by matching name or coordinates';
COMMENT ON VIEW orphaned_revisions IS 'Shows revisions that have been orphaned and may need re-linking';
