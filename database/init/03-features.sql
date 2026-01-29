-- 03-features.sql
-- Additional database schema for weather, routes, and external documentation features
-- This migration adds support for SMHI weather caching, route planning, and external resources

-- Weather data caching table (15-minute TTL for weather forecasts)
CREATE TABLE IF NOT EXISTS weather_cache (
    id SERIAL PRIMARY KEY,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    weather_data JSONB NOT NULL,
    fetched_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT unique_weather_location UNIQUE (latitude, longitude)
);

-- Create index for efficient location-based weather queries
CREATE INDEX IF NOT EXISTS idx_weather_cache_location ON weather_cache(latitude, longitude);

-- Create index for automatic cleanup of expired cache entries
CREATE INDEX IF NOT EXISTS idx_weather_cache_expires ON weather_cache(expires_at);

-- User-created dive routes table
CREATE TABLE IF NOT EXISTS route_plans (
    id VARCHAR(255) PRIMARY KEY,
    user_id VARCHAR(255) REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(500) NOT NULL,
    wreck_ids JSONB NOT NULL,
    total_distance DECIMAL(10, 2),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create index for user's routes
CREATE INDEX IF NOT EXISTS idx_route_plans_user_id ON route_plans(user_id);

-- Add external resources columns to wrecks table
-- external_images: Array of {url, title, source} objects
-- documentation_links: Array of {url, title, type} objects
ALTER TABLE wrecks ADD COLUMN IF NOT EXISTS external_images JSONB;
ALTER TABLE wrecks ADD COLUMN IF NOT EXISTS documentation_links JSONB;

-- Create indexes for JSONB columns to enable efficient queries
CREATE INDEX IF NOT EXISTS idx_wrecks_external_images ON wrecks USING GIN (external_images);
CREATE INDEX IF NOT EXISTS idx_wrecks_documentation_links ON wrecks USING GIN (documentation_links);

-- Add comment documentation for the tables
COMMENT ON TABLE weather_cache IS 'Caches weather forecast data from SMHI API with 15-minute expiration';
COMMENT ON COLUMN weather_cache.weather_data IS 'JSONB object containing temperature, windSpeed, windDirection, visibility';
COMMENT ON COLUMN weather_cache.expires_at IS 'Timestamp when this cache entry should be refreshed';

COMMENT ON TABLE route_plans IS 'User-defined dive routes with multiple waypoints';
COMMENT ON COLUMN route_plans.wreck_ids IS 'Array of wreck IDs in route order';
COMMENT ON COLUMN route_plans.total_distance IS 'Total distance in kilometers between all waypoints';

COMMENT ON COLUMN wrecks.external_images IS 'Array of external image URLs with metadata {url, title, source}';
COMMENT ON COLUMN wrecks.documentation_links IS 'Array of external documentation links {url, title, type}';

-- Create a function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for route_plans updated_at
CREATE TRIGGER update_route_plans_modtime
    BEFORE UPDATE ON route_plans
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();

-- Create a view for routes with wreck details (useful for API queries)
CREATE OR REPLACE VIEW route_plans_with_wrecks AS
SELECT
    rp.id,
    rp.user_id,
    rp.name,
    rp.wreck_ids,
    rp.total_distance,
    rp.notes,
    rp.created_at,
    rp.updated_at,
    jsonb_agg(
        jsonb_build_object(
            'id', w.id,
            'name', w.name,
            'latitude', w.latitude,
            'longitude', w.longitude,
            'depth', w.depth
        ) ORDER BY array_position(
            ARRAY(SELECT jsonb_array_elements_text(rp.wreck_ids)),
            w.id
        )
    ) as wrecks
FROM route_plans rp
LEFT JOIN wrecks w ON w.id = ANY(
    ARRAY(SELECT jsonb_array_elements_text(rp.wreck_ids))::VARCHAR[]
)
GROUP BY rp.id, rp.user_id, rp.name, rp.wreck_ids, rp.total_distance, rp.notes, rp.created_at, rp.updated_at;

COMMENT ON VIEW route_plans_with_wrecks IS 'Routes with embedded wreck details for efficient API responses';
