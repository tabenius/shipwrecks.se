# ✅ Import Script Enhanced - Flexible Format Support

## 🎉 What's New

The import script now **automatically handles various coordinate and date formats**, making it much easier to import data from different sources!

## 📍 Coordinate Formats Supported

### Before (Strict)
```csv
59.3293, 18.0686  ✅ Only this worked
```

### After (Flexible)
```csv
59.3293, 18.0686              ✅ Decimal
59°19'45"N, 18°4'6"E         ✅ DMS (Degrees Minutes Seconds)
59°19.75'N, 18°4.1'E         ✅ DDM (Degrees Decimal Minutes)
59.3293N, 18.0686E           ✅ Decimal with direction
-59.3293, -18.0686           ✅ Negative coordinates
57d 19m 45s N                ✅ Alternative notation
```

## 📅 Year/Date Formats Supported

### Before (Strict)
```csv
1628  ✅ Only plain numbers worked
```

### After (Flexible)
```csv
1628                    ✅ Simple year
Year 1628               ✅ With text prefix
c. 1628                 ✅ Circa notation
1628-05-15              ✅ Full date (extracts year)
05/15/1628              ✅ US date format
15.05.1628              ✅ European date format
1628 AD                 ✅ Historical notation
500 BC                  ✅ BC dates (stored as -500)
early 17th century      ✅ Century approximation → 1625
mid 17th century        ✅ Century approximation → 1650
late 17th century       ✅ Century approximation → 1675
17th century            ✅ Century approximation → 1650
```

## 🚀 Quick Test

### 1. Use the Sample File

A test file with various formats is ready:
```bash
npm run import -- data/wrecks.csv
```

This file includes:
- Decimal coordinates
- DMS coordinates  
- DDM coordinates
- Various year formats
- Century notations
- Full dates

### 2. Check the Output

```bash
✅ Validated 10 wrecks

📊 Summary:
   Total rows:    10
   Valid wrecks:  10
   Skipped:       0
   Output file:   src/data/wrecks.json
```

## 📝 Example CSV

```csv
name,latitude,longitude,year,description,miscellaneous
Vasa,59.3293,18.0686,1628,"Swedish warship","Salvaged 1961"
Kronan,57°42'32"N,16°58'28"E,1676,"Exploded in battle","800 lives lost"
Mars,"59° 19.75'N","18° 4.1'E",1564,"King Erik XIV era","Lost in war"
Riksäpplet,59.3293N,18.0686E,"c. 1676","Royal warship","Sister of Kronan"
Svärdet,57.7089,11.9746,"early 17th century","Naval vessel","Found 2003"
```

## 🔧 How It Works

### Coordinate Parsing
1. Tries simple decimal first (fastest)
2. Detects DMS format with degree symbols
3. Detects DDM format  
4. Handles directional suffixes (N/S/E/W)
5. Automatically converts all to decimal degrees

### Year Parsing
1. Tries simple integer first (fastest)
2. Extracts 4-digit years from text
3. Parses full date strings
4. Handles BC/AD notation
5. Converts century descriptions to approximate years

## ✅ Validation

### Coordinates
- **Latitude**: -90 to 90 (validated after parsing)
- **Longitude**: -180 to 180 (validated after parsing)
- Invalid formats show helpful error messages

### Years
- **Range**: Year 1 to current year + 100
- **BC years**: Stored as negative numbers
- **Century**: Early=+25, Mid=+50, Late=+75

## 🎯 Benefits

### For You
- ✅ No manual data cleanup needed
- ✅ Import from various sources directly
- ✅ Historical data with century dates works
- ✅ Copy-paste from navigation charts works
- ✅ Helpful error messages

### Examples That Now Work

```csv
# From navigation charts
"Wreck A",59°19'45"N,18°4'6"E,1628,"Description","Notes"

# From historical records  
"Wreck B",59.3293,18.0686,"early 17th century","Description","Notes"

# From modern databases
"Wreck C",59.3293N,18.0686E,1628-05-15,"Description","Notes"

# Mixed formats in same file
"Wreck D",57°42.533'N,16.97,"c. 1676","Description","Notes"
```

## 🔄 Server API

The same flexible parsing works in the server API:

```javascript
// Upload flexible format CSV
const formData = new FormData();
formData.append('file', csvFile);

await fetch('http://localhost:3001/api/import/upload', {
  method: 'POST',
  body: formData
});
```

Response includes validation:
```json
{
  "success": true,
  "total": 10,
  "valid": 9,
  "invalid": 1,
  "wrecks": [...],
  "errors": [
    {
      "row": 5,
      "errors": ["Invalid latitude: \"999\""]
    }
  ]
}
```

## 📚 Documentation

- **FLEXIBLE_IMPORT.md** - Complete format guide
- **IMPORT.md** - Original import documentation  
- **data/wrecks.csv** - Sample file with various formats

## 🧪 Testing

Try these commands to test:

```bash
# Test decimal coordinates
npm run import -- data/wrecks.csv

# View the output
cat src/data/wrecks.json
```

## 💡 Tips

### Best Practices
1. **Use consistent format per column** - All latitudes in same format
2. **Quote text with commas** - "Description with, commas"
3. **Test small batches first** - Import 5-10 rows to verify
4. **Check the summary** - Review skipped rows

### Common Patterns

**Navigation charts to CSV:**
```
59°19'45"N, 18°4'6"E  → Works directly!
```

**Historical records:**
```
"circa 1650" → Converts to 1650
"early 18th century" → Converts to 1725
```

**Modern databases:**
```
2024-01-15 → Extracts 2024
```

## 🎉 Ready to Use!

The sample file is ready:
```bash
npm run import -- data/wrecks.csv
```

Or create your own CSV with any format combinations!

---

**Status**: ✅ Complete  
**Version**: 2.1.0  
**Enhancement**: Flexible Format Parsing  
**Last Updated**: 2025-01-21
