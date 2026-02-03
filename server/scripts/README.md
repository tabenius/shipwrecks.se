# Server Scripts

## GPX Import Script

Import GPX files into the database with optional data clearing.

### Usage

```bash
# From the server directory
npm run import-gpx <file-or-directory>

# Or run directly
node scripts/import-gpx.js <file-or-directory>
```

### Examples

```bash
# Import a single GPX file
npm run import-gpx data/wrecks.gpx

# Import all GPX files from a directory
npm run import-gpx data/gpx/

# Import with clearing existing data
npm run import-gpx data/wrecks.gpx
# When prompted, answer "yes" to clear all data
```

### Features

- **Interactive prompts**: Asks whether to clear all existing wrecks before import
- **Batch import**: Can import all `.gpx` files from a directory
- **Safe defaults**: Will not clear data unless explicitly confirmed with "yes"
- **Progress feedback**: Shows import progress for each file
- **Error handling**: Continues processing even if individual waypoints fail

### GPX Format

The script expects standard GPX 1.1 format with waypoints:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1">
  <wpt lat="59.3293" lon="18.0686">
    <name>Vasa</name>
    <desc>Famous Swedish warship</desc>
    <cmt>Additional notes</cmt>
    <ele>-32</ele>
    <time>1628-08-10T12:00:00Z</time>
  </wpt>
</gpx>
```

### Field Mapping

- `<name>` → wreck name
- `<desc>` → wreck description
- `<cmt>` → miscellaneous notes
- `<ele>` → depth (negative elevation = depth below sea level)
- `<time>` → year (extracted from timestamp)
- `lat` attribute → latitude
- `lon` attribute → longitude

### Database Connection

The script uses the same database configuration as the main server, reading from environment variables:

- `DATABASE_URL` (if set, takes precedence)
- Or: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`

Make sure your `.env` file is properly configured before running.

### Safety

⚠️ **Warning**: The clear data option (`TRUNCATE TABLE wrecks CASCADE`) is irreversible. Make sure you have a backup before clearing data.

The script requires explicit "yes" confirmation (not "y" or "Yes") to clear data, providing an extra layer of safety.
