-- Seed Data for Shipwrecks Database
-- Initial groups, users, and sample data

-- Insert default groups
INSERT INTO groups (id, name, description) VALUES
    ('group-default', 'Default Group', 'Default group for new users'),
    ('group-admin', 'Administrators', 'Administrator group with full access'),
    ('group-divers', 'Divers', 'Professional divers group');

-- Insert demo users (passwords must be hashed with bcrypt before inserting)
-- Note: These are placeholder hashes. Use the create-user.mjs script to create real users.
-- Password for all demo users: "Demo1234"
-- Hash generated with: bcrypt.hash("Demo1234", 10)
INSERT INTO users (id, username, password_hash, display_name, group_id, is_admin) VALUES
    ('user-001', 'admin', '$2b$10$Jb/R4FZPUCsx5DJlJ8EQ9.YqZ3F5x5qZ3F5x5qZ3F5x5qZ3F5x5qO', 'Administrator', 'group-admin', TRUE),
    ('user-002', 'diver1', '$2b$10$Jb/R4FZPUCsx5DJlJ8EQ9.YqZ3F5x5qZ3F5x5qZ3F5x5qZ3F5x5qO', 'Diver One', 'group-divers', FALSE),
    ('user-003', 'diver2', '$2b$10$Jb/R4FZPUCsx5DJlJ8EQ9.YqZ3F5x5qZ3F5x5qZ3F5x5qZ3F5x5qO', 'Diver Two', 'group-divers', FALSE);

-- Note: Sample wrecks will be loaded from the existing wrecks.json file
-- or can be imported via CSV/GPX import functionality

-- Grant sequences permissions (if needed for migrations)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO shipwrecks;
