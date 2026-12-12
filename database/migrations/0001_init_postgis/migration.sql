-- Enable PostGIS for spatial radius and bounding-box discovery
CREATE EXTENSION IF NOT EXISTS postgis;

-- Note: Prisma `db push` or `migrate` creates tables from schema.prisma.
-- This migration adds the GIST spatial index and trigger to keep `location_geog` synced with (longitude, latitude).

CREATE OR REPLACE FUNCTION sync_hoarding_location_geog()
RETURNS TRIGGER AS $$
BEGIN
  NEW.location_geog := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_hoarding_location_geog ON hoardings;
CREATE TRIGGER trg_sync_hoarding_location_geog
BEFORE INSERT OR UPDATE OF latitude, longitude ON hoardings
FOR EACH ROW
EXECUTE FUNCTION sync_hoarding_location_geog();

CREATE INDEX IF NOT EXISTS idx_hoardings_location_geog_gist
ON hoardings USING GIST (location_geog);
