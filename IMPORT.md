# Data Import Documentation

## Overview

The Swedish Shipwreck Explorer includes a powerful data import script that allows you to load wreck data from various file formats (Excel, CSV, TSV, JSON) into the application.

## Supported File Formats

- **Excel**: `.xlsx`, `.xls`, `.xlsm`
- **CSV**: `.csv` (comma-separated values)
- **TSV**: `.tsv`, `.tab` (tab-separated values)
- **JSON**: `.json` (JSON array of objects)

## Required Fields

Your data file must include these columns/fields:

| Field | Type | Range | Required | Description |
|-------|------|-------|----------|-------------|
| name | string | - | ✅ Yes | Name of the shipwreck |
| latitude | number | -90 to 90 | ✅ Yes | Latitude coordinate |
| longitude | number | -180 to 180 | ✅ Yes | Longitude coordinate |
| year | number | - | ✅ Yes | Year the ship sank |
| description | string | - | ✅ Yes | Description of the wreck |
| miscellaneous | string | - | ❌ No | Additional information |

## Usage

### 1. Prepare Your Data File

**Excel Example** (`wrecks.xlsx`):
```
| name         | latitude | longitude | year | description                    | miscellaneous           |
|--------------|----------|-----------|------|--------------------------------|-------------------------|
| Vasa         | 59.3293  | 18.0686   | 1628 | Swedish warship...             | Salvaged and in museum  |
| Kronan       | 57.7089  | 11.9746   | 1676 | Exploded during battle...      | Largest warship         |
```

**CSV Example** (`wrecks.csv`):
```csv
name,latitude,longitude,year,description,miscellaneous
Vasa,59.3293,18.0686,1628,Swedish warship that sank...,Salvaged and now in museum
Kronan,57.7089,11.9746,1676,Swedish warship that exploded...,One of the largest warships
```

**JSON Example** (`wrecks.json`):
```json
[
  {
    "name": "Vasa",
    "latitude": 59.3293,
    "longitude": 18.0686,
    "year": 1628,
    "description": "Swedish warship that sank...",
    "miscellaneous": "Salvaged and now in museum"
  }
]
```

### 2. Run the Import Script

Place your data file in the `data/` directory and run:

```bash
npm run import -- data/your-wrecks.xlsx
```

Or with other formats:
```bash
npm run import -- data/your-wrecks.csv
npm run import -- data/your-wrecks.tsv
npm run import -- data/your-wrecks.json
```

### 3. The Script Will:

1. ✅ Validate all required fields
2. ✅ Check data types and ranges
3. ✅ Skip invalid rows with warnings
4. ✅ Generate unique IDs for each wreck
5. ✅ Add empty `userNote` and `images` fields
6. ✅ Save to `src/data/wrecks.json`

### 4. Restart the Development Server

```bash
npm run dev
```

Your new wrecks will appear on the map!

## Example Import Session

```bash
$ npm run import -- data/swedish-wrecks.xlsx

🚢 Shipwreck Data Import Tool

ℹ️  Reading file: swedish-wrecks.xlsx
ℹ️  Reading sheet: Sheet1
ℹ️  Found 25 rows
✅ Validated 23 wrecks
⚠️  Skipped 2 invalid rows

✅ Wrote 23 wrecks to: src/data/wrecks.json

📊 Summary:
   Total rows:    25
   Valid wrecks:  23
   Skipped:       2
   Output file:   src/data/wrecks.json

🔍 Sample wreck:
{
  "id": 1,
  "name": "Vasa",
  "latitude": 59.3293,
  "longitude": 18.0686,
  "year": 1628,
  "description": "Swedish warship that sank on her maiden voyage...",
  "miscellaneous": "Salvaged and now in museum",
  "userNote": "",
  "images": []
}

✨ Import complete!
```

## Validation Rules

The import script validates:

- **Required fields**: All required fields must be present
- **Data types**: Numbers must be valid numbers, strings must be strings
- **Latitude range**: Must be between -90 and 90
- **Longitude range**: Must be between -180 and 180
- **Year**: Must be a valid integer

Rows that fail validation are skipped with warning messages.

## Common Issues

### Issue: "Missing required fields"
**Solution**: Ensure your file has columns named exactly: `name`, `latitude`, `longitude`, `year`, `description`

### Issue: "latitude must be a number"
**Solution**: Check that latitude values are numbers, not text (e.g., `59.3293` not `"59.3293"`)

### Issue: "File must contain header row"
**Solution**: CSV/TSV files must have a header row with column names

### Issue: "Unsupported file format"
**Solution**: Use `.xlsx`, `.csv`, `.tsv`, or `.json` file extension

## Tips

1. **Use Example Files**: Start with the example files in `data/` directory
2. **Check Coordinates**: Verify latitude/longitude are correct (use Google Maps)
3. **Test Small First**: Import a few wrecks first to test the format
4. **Keep Backups**: Save your original data file before importing
5. **Watch Console**: The script shows helpful validation messages

## Example Data Files

The project includes example data files:

- `data/example-wrecks.csv` - CSV format with 5 wrecks
- `data/example-wrecks.json` - JSON format with 5 wrecks

Use these as templates for your own data!

## Advanced: Custom Data Sources

You can import from any source by converting to one of the supported formats:

```bash
# From database export
mysql -e "SELECT name, latitude, longitude..." > wrecks.csv
npm run import -- wrecks.csv

# From API response
curl https://api.example.com/wrecks > wrecks.json
npm run import -- wrecks.json
```

## Output Format

The generated `src/data/wrecks.json` file follows this structure:

```json
[
  {
    "id": 1,
    "name": "Wreck Name",
    "latitude": 59.3293,
    "longitude": 18.0686,
    "year": 1628,
    "description": "Full description...",
    "miscellaneous": "Additional info...",
    "userNote": "",
    "images": []
  }
]
```

The `userNote` and `images` fields are added automatically for user customization.

## Troubleshooting

### Script Won't Run
```bash
# Ensure dependencies are installed
npm install

# Check Node version (requires v16+)
node --version
```

### Import Fails Silently
```bash
# Run with verbose output
node scripts/import.mjs data/your-file.xlsx
```

### Invalid JSON Output
```bash
# Validate the JSON file
node -e "JSON.parse(require('fs').readFileSync('src/data/wrecks.json'))"
```

## Next Steps

After importing your wrecks:

1. Start the dev server: `npm run dev`
2. View your wrecks on the map
3. Add personal notes and images
4. Filter and explore your collection

---

**Need Help?** Check example files in `data/` directory or see [SETUP.md](./SETUP.md)
