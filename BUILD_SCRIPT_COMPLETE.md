# Build Script Complete! ✅

I've added a comprehensive data import system to your Swedish Shipwreck Explorer project.

## What's New

### 🔧 Import Script (`scripts/import.mjs`)
- Converts Excel, CSV, TSV, or JSON files to standardized wreck data
- Full validation of required fields and data types
- Helpful error messages and progress reporting
- Generates `src/data/wrecks.json` for the app to load

### 📊 Example Data Files (`data/`)
- `example-wrecks.csv` - CSV format template
- `example-wrecks.json` - JSON format template

### 📚 New Documentation (`IMPORT.md`)
- Complete guide to importing data
- Field requirements and validation rules
- Examples for all supported formats
- Troubleshooting section

### 📁 Data Directory Structure
```
src/data/wrecks.json          # App loads from here (auto-generated)
data/example-wrecks.csv       # CSV template
data/example-wrecks.json      # JSON template
data/your-wrecks.xlsx         # Place your files here
```

## Usage

### 1. Prepare Your Data File

Create an Excel, CSV, TSV, or JSON file with these required columns:

| Column | Type | Example |
|--------|------|---------|
| name | string | "Vasa" |
| latitude | number | 59.3293 |
| longitude | number | 18.0686 |
| year | number | 1628 |
| description | string | "Swedish warship..." |
| miscellaneous | string | "Salvaged and in museum" |

### 2. Run the Import

```bash
npm run import -- data/your-wrecks.xlsx
```

Or with other formats:
```bash
npm run import -- data/your-wrecks.csv
npm run import -- data/your-wrecks.tsv
npm run import -- data/your-wrecks.json
```

### 3. Restart Development Server

```bash
npm run dev
```

Your wrecks now appear on the map!

## Features

✅ **Multi-Format Support**: Excel (.xlsx, .xls, .xlsm), CSV, TSV, JSON  
✅ **Smart Validation**: Checks required fields, data types, coordinate ranges  
✅ **Error Reporting**: Detailed warnings for invalid rows  
✅ **Auto-ID Generation**: Assigns unique IDs to each wreck  
✅ **Progress Display**: Shows import statistics and sample data  
✅ **Template Files**: Example files to get started quickly  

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

✨ Import complete!
```

## Files Added/Modified

### New Files
- `scripts/import.mjs` - Import script (350 lines)
- `data/example-wrecks.csv` - CSV template
- `data/example-wrecks.json` - JSON template
- `src/data/wrecks.json` - Generated wreck data
- `IMPORT.md` - Import documentation
- `INDEX.md` - Documentation index

### Modified Files
- `package.json` - Added `xlsx` dependency and `import` script
- `src/App.jsx` - Now imports from `wrecks.json`
- `README.md` - Added import quickstart

## Documentation

| File | Purpose |
|------|---------|
| **IMPORT.md** | Complete import guide with examples |
| **INDEX.md** | Master documentation index |
| **README.md** | Project overview (updated) |
| **SETUP.md** | Installation guide |
| **Project.md** | Technical documentation |
| **QUICK_REFERENCE.md** | Quick reference card |

## Next Steps

1. **Try the Example**: `npm run import -- data/example-wrecks.csv`
2. **Create Your Data**: Use Excel or CSV with required columns
3. **Import Your Wrecks**: `npm run import -- data/your-file.xlsx`
4. **View Results**: `npm run dev`

## Validation Rules

The import script validates:
- ✅ All required fields present
- ✅ Latitude between -90 and 90
- ✅ Longitude between -180 and 180
- ✅ Year is a valid integer
- ✅ Name and description are non-empty strings

Invalid rows are skipped with warning messages.

## Tips

💡 Start with the example files as templates  
💡 Test with a few wrecks first  
💡 Check coordinates using Google Maps  
💡 Keep backups of your data files  
💡 Watch the console for validation messages  

## Troubleshooting

**"Module not found: xlsx"**
→ Run `npm install` to install dependencies

**"Missing required fields"**
→ Check column names match exactly: name, latitude, longitude, year, description

**"latitude must be a number"**
→ Ensure coordinates are numbers, not text

See [IMPORT.md](./IMPORT.md) for more troubleshooting.

---

**Your data import system is ready!** 🎉

Place your wreck data in any supported format and run the import script.  
The app will automatically load your wrecks from `src/data/wrecks.json`.
