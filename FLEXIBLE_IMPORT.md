# Flexible Data Import Guide

## 🎯 Overview

The import script has been enhanced to handle **various coordinate and date formats** automatically. This makes it much easier to import data from different sources without manual conversion.

## 📍 Supported Coordinate Formats

### Decimal Degrees (DD)
The simplest and most common format:
```csv
59.3293, 18.0686
-12.5, 45.8
```

### Degrees Minutes Seconds (DMS)
Traditional navigation format:
```csv
59°19'45"N, 18°4'6"E
57°42'32"N, 16°58'28"E
59d 19m 45s N, 18d 4m 6s E
```

### Degrees Decimal Minutes (DDM)
Hybrid format:
```csv
59°19.75'N, 18°4.1'E
57°42.533'N, 16°58.467'E
```

### Decimal with Direction
Decimal numbers with compass directions:
```csv
59.3293N, 18.0686E
12.5S, 45.8W
```

### With Negative Numbers
Standard geographic notation:
```csv
-59.3293, -18.0686
```

## 📅 Supported Year/Date Formats

### Simple Year
Just the year:
```csv
1628
2024
```

### Year with Text
Years with surrounding text:
```csv
Year 1628
c. 1628
circa 1628
~1628
ca. 1628
```

### Full Dates
Complete dates (year will be extracted):
```csv
1628-05-15        # ISO format
05/15/1628        # US format
15.05.1628        # European format
15-05-1628        # Alternate
```

### Historical Notation
BC/AD or BCE/CE notation:
```csv
500 BC
1628 AD
300 BCE
2024 CE
```

### Century Notation
Approximate century dates:
```csv
early 17th century    → 1625
mid 17th century      → 1650
late 17th century     → 1675
17th century          → 1650 (defaults to mid)
```

### Range Notation
Year ranges (uses first year):
```csv
1628-1630
c. 1620-1625
```

## 📝 Complete Example CSV

Here's a CSV demonstrating all the flexible formats:

```csv
name,latitude,longitude,year,description,miscellaneous
Vasa,59.3293,18.0686,1628,"Swedish warship","Salvaged in 1961"
Kronan,57°42'32"N,16°58'28"E,1676,"Exploded during battle","Over 800 lives lost"
Mars,"59° 19.75'N","18° 4.1'E",1564,"From reign of King Erik XIV","Lost in war"
Riksäpplet,59.3293N,18.0686E,"c. 1676","Royal warship","Sister ship of Kronan"
Svärdet,57.7089,11.9746,"early 17th century","Naval vessel","Discovered 2003"
Äpplet,59.328,-18.068,"Year 1659","Built during Charles X Gustav","Baltic battles"
Solen,58°20'N,11°30'E,1559 AD,"One of earliest large warships","Built in Stockholm"
Lybska Svan,59.327,18.070,1525-08-14,"Merchant vessel","Sank near Dalarö"
Elefanten,58.5,16.5,"mid-16th century","Military transport","Lost during storm"
Lejonet,57.70,11.97,"late 1500s","Royal warship","Sank during battle"
```

## 🔧 Usage

### Import from CSV
```bash
npm run import -- data/wrecks.csv
```

### Import from Excel
```bash
npm run import -- data/wrecks.xlsx
```

### Import from TSV
```bash
npm run import -- data/wrecks.tsv
```

### Import from JSON
```bash
npm run import -- data/wrecks.json
```

## ✅ Validation Rules

### Coordinates
- **Latitude**: Must be between -90 and 90
- **Longitude**: Must be between -180 and 180
- Automatically converts all formats to decimal degrees
- Handles N/S/E/W directions correctly

### Years
- **Range**: Year 1 to current year + 100
- BC/BCE years stored as negative numbers
- Century approximations use:
  - Early: +25 years from century start
  - Mid: +50 years from century start  
  - Late: +75 years from century start
  - No qualifier: +50 years (mid-century)

### Required Fields
All rows must have:
- `name` - Ship name (string)
- `latitude` - Position (any supported format)
- `longitude` - Position (any supported format)
- `year` - When it sank (any supported format)
- `description` - Details about the ship (string)

Optional:
- `miscellaneous` - Additional notes (string)

## 🎨 Example Outputs

### DMS to Decimal
```
Input:  59°19'45"N
Output: 59.329166
```

### DDM to Decimal
```
Input:  59°19.75'N
Output: 59.329166
```

### Century to Year
```
Input:  early 17th century
Output: 1625
```

### Date to Year
```
Input:  1628-05-15
Output: 1628
```

### BC Notation
```
Input:  500 BC
Output: -500
```

## 🚨 Error Handling

The script will:
1. **Skip invalid rows** - Shows warning but continues
2. **Report specific errors** - Shows row number and issue
3. **Show summary** - Total processed, valid, and skipped

### Example Error Messages
```
⚠️  Row 5: Invalid latitude "99.9999"
⚠️  Row 8: Missing required fields: name, year
⚠️  Row 12: Invalid year "unknown"
```

## 📊 Import Summary

After import, you'll see:
```
✅ Validated 10 wrecks
⚠️  Skipped 2 invalid rows

📊 Summary:
   Total rows:    12
   Valid wrecks:  10
   Skipped:       2
   Output file:   src/data/wrecks.json

🔍 Sample wreck:
{
  "id": 1,
  "name": "Vasa",
  "latitude": 59.3293,
  "longitude": 18.0686,
  "year": 1628,
  "description": "Swedish warship...",
  "miscellaneous": "Salvaged in 1961",
  "userNote": "",
  "images": []
}

✨ Import complete!
```

## 💡 Tips

### For Best Results
1. **Use headers**: First row should be column names
2. **Quote text**: Use quotes for descriptions with commas
3. **Consistent format**: Pick one coordinate format per file
4. **Check output**: Review the summary and sample

### Common Issues

**Issue**: Coordinates not parsing
**Solution**: Check for special characters, use simple decimal format

**Issue**: Years not extracting
**Solution**: Ensure year is 3-4 digits, use "c. YYYY" format

**Issue**: Data in wrong columns
**Solution**: Verify header names match: name, latitude, longitude, year, description

## 🔄 Server API

The same flexible parsing is available via the server API:

### Upload CSV
```javascript
const formData = new FormData();
formData.append('file', csvFile);

fetch('http://localhost:3001/api/import/upload', {
  method: 'POST',
  body: formData
});
```

### Import from Server
```javascript
fetch('http://localhost:3001/api/import/server', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    filename: 'wrecks.csv',
    delimiter: ','
  })
});
```

## 📚 Additional Resources

- **IMPORT.md** - Original import documentation
- **STRIPE_GIT_INTEGRATION.md** - Server API guide
- **data/example-wrecks.csv** - Template file
- **data/wrecks.csv** - Sample with various formats

---

**Version**: 2.1.0  
**Feature**: Flexible Format Parsing  
**Last Updated**: 2025-01-21
