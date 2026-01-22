# Search & Optional Fields Guide

## 🎉 What's New

### 1. **All Fields Optional (Except Name)**
Only the `name` field is required. All other fields can be empty:
- ✅ **Required**: `name`
- ⭕ **Optional**: `latitude`, `longitude`, `year`, `description`, `miscellaneous`

### 2. **Comprehensive Search**
Search across all fields with smart features:
- 🔍 Name search
- 📅 Year search (exact or range)
- 📝 Description search  
- 📋 Miscellaneous search
- 📄 User notes search

---

## 📝 Optional Fields

### Importing Data

**Minimal CSV:**
```csv
name
Vasa
Kronan
Mars
```

**Partial Data:**
```csv
name,year
Vasa,1628
Mystery Wreck,
Unknown Ship,
```

**With Some Coordinates:**
```csv
name,latitude,longitude,year
Vasa,59.3293,18.0686,1628
Unknown Wreck,,,
Partial Data,59.3293,,1650
```

### What Happens

- **Empty coordinates**: Wreck won't show on map, but will appear in list view
- **Empty year**: Year field shows "Unknown" in UI
- **Empty description**: Description shows as empty
- **Empty miscellaneous**: No additional info shown

---

## 🔍 Search Features

### Name Search

Search by ship name (case-insensitive):

```
"vasa"        → Finds "Vasa"
"kronan"      → Finds "Kronan"
"wreck"       → Finds any wreck with "wreck" in name
```

### Year Search

**Exact Year:**
```
"1628"        → Finds wrecks from 1628
"16"          → Finds any wreck with "16" in year (1600s, 2016, etc.)
```

**Year Ranges:**
```
"1600-1700"   → Finds wrecks between 1600 and 1700
"1500 - 1600" → Spaces are OK
"1940-1945"   → WWII era wrecks
```

### Description Search

Search in wreck descriptions:

```
"warship"     → Finds wrecks described as warships
"swedish"     → Finds Swedish vessels
"battle"      → Finds wrecks lost in battle
"merchant"    → Finds merchant vessels
```

### Miscellaneous Search

Search in additional info:

```
"salvaged"    → Finds salvaged wrecks
"museum"      → Finds wrecks now in museums
"discovered"  → Finds recently discovered wrecks
```

### Notes Search

Search your personal notes:

```
"visit"       → Finds wrecks you want to visit
"research"    → Finds wrecks to research
"interesting" → Finds interesting wrecks
```

---

## 💡 Search Examples

### Find All 17th Century Wrecks
```
Search: 1600-1699
Result: All wrecks from 1600-1699
```

### Find Swedish Warships
```
Search: swedish warship
Result: Wrecks with both words in any field
```

### Find Unknown/Mysterious Wrecks
```
Search: unknown
Result: Wrecks with "unknown" in any field
```

### Find Specific Ship
```
Search: vasa
Result: The Vasa wreck
```

### Find WWII Era
```
Search: 1939-1945
Result: All WWII wrecks
```

### Find Recently Added Notes
```
Search: TODO
Result: Wrecks with "TODO" in notes
```

---

## 🎨 UI Features

### Search Box

**Location**: Top of page, below header controls

**Features**:
- 🔍 Search icon on left
- ✖️ Clear button on right (when searching)
- 📊 Result count on right side
- 💡 Helpful placeholder text

**Placeholder Text**:
```
"Search wrecks by name, year, year range (1600-1700), or description..."
```

### Result Counter

Shows filtered results:
```
"5 wrecks"      → Multiple results
"1 wreck"       → Single result (proper grammar)
"0 wrecks"      → No results
```

### Combined with Filters

Search works with note filters:
- **All Wrecks** + Search → Search all wrecks
- **With Notes** + Search → Search only wrecks with notes
- **Without Notes** + Search → Search only wrecks without notes

---

## 📊 Import Examples

### Minimal Import (Name Only)

**CSV:**
```csv
name
Mystery Wreck 1
Mystery Wreck 2
Unknown Vessel
```

**Result:**
```json
[
  {
    "id": 1,
    "name": "Mystery Wreck 1",
    "latitude": null,
    "longitude": null,
    "year": null,
    "description": "",
    "miscellaneous": "",
    "userNote": "",
    "images": []
  }
]
```

### Partial Data Import

**CSV:**
```csv
name,year,description
Vasa,1628,"Swedish warship"
Mystery Wreck,,"Found in 2020"
Ancient Vessel,1200,
```

**Result**: All import successfully with empty fields as `null` or `""`

### Research Database

Perfect for ongoing research:

```csv
name,year,latitude,longitude,description
Confirmed Wreck,1650,59.3293,18.0686,"Fully documented"
Possible Site,1600-1650,,,  "Needs investigation"
Historical Record,1550,,,"Mentioned in archives"
Recent Discovery,,,59.1234,18.5678,"GPS confirmed, year unknown"
```

---

## 🔧 Technical Details

### Validation Rules

**Server & Client:**
- Only `name` is required (must not be empty string)
- Empty strings converted to `null` for coordinates/year
- Invalid coordinates show error and skip row
- Invalid years show error and skip row

**Valid Examples:**
```csv
✅ "Ship Name",,,, → Name only
✅ "Ship",1628,,, → Name + Year
✅ "Ship",59.32,18.07,, → Name + Coordinates
❌ "",1628,59.32,18.07 → Missing name (INVALID)
```

### Search Algorithm

```javascript
// Pseudocode
for each wreck:
  if note_filter matches:
    if search_query is empty:
      include wreck
    else:
      if query in name: include
      if query in year: include
      if query matches year_range: include
      if query in description: include
      if query in miscellaneous: include
      if query in user_notes: include
```

### Year Range Parsing

```javascript
// Regex: /(\d+)\s*-\s*(\d+)/
"1600-1700"   → startYear: 1600, endYear: 1700
"1600 - 1700" → Same (whitespace OK)
"1600"        → Exact match only
```

---

## 📚 Use Cases

### Archaeological Research

**Import incomplete data:**
```csv
name,description
Site A,"Possible medieval wreck"
Site B,"18th century artifact found"
Site C,"Needs excavation"
```

**Search by keyword:**
```
Search: "medieval" → Find Site A
Search: "18th" → Find Site B
```

### Museum Catalog

**Mixed completeness:**
```csv
name,year,description
Vasa,1628,"Fully preserved warship"
Unknown,,"Fragment collection"
Kronan,1676,"Partially salvaged"
```

**Search by status:**
```
Search: "fully" → Vasa
Search: "fragment" → Unknown
```

### Historical Records

**Document mentions:**
```csv
name,year,description
HMS Victory,,,  "Mentioned in battle log"
Le Griffon,1679,"Last seen on Lake Michigan"
Santa Maria,1492,"Columbus flagship"
```

**Search contextually:**
```
Search: "columbus" → Santa Maria
Search: "battle" → HMS Victory
```

---

## ⚙️ Configuration

### Default Map Layer

With optional coordinates, set a sensible default:

**App.jsx:**
```javascript
const [mapLayer, setMapLayer] = useState('osm');
```

### Handling Missing Coordinates

**In List View:** Show all wrecks
**In Map View:** Skip wrecks without coordinates

```javascript
filteredWrecks.forEach(wreck => {
  if (wreck.latitude && wreck.longitude) {
    addMarkerToMap(wreck);
  }
});
```

---

## 🎯 Benefits

### For Users
- ✅ Import incomplete data immediately
- ✅ Add details gradually
- ✅ Search across everything
- ✅ Find wrecks by any criteria
- ✅ Year range searches
- ✅ Fast keyword searches

### For Researchers
- ✅ Document unknowns
- ✅ Track research progress
- ✅ Search notes and descriptions
- ✅ Flexible data entry
- ✅ No forced completeness

### For Curators
- ✅ Catalog incomplete artifacts
- ✅ Search by keywords
- ✅ Track investigation status
- ✅ Group by time periods

---

## 🚀 Quick Start

### 1. Try the Search

**Start the app:**
```bash
npm run dev
```

**Try these searches:**
- `vasa` → Find Vasa
- `1600-1700` → 17th century wrecks
- `warship` → All warships
- `swedish` → Swedish vessels

### 2. Import Minimal Data

**Create test.csv:**
```csv
name
Test Wreck 1
Test Wreck 2
```

**Import:**
```bash
npm run import -- test.csv
```

### 3. Add Details Later

Open the app, select a wreck, add notes, coordinates, etc.

---

## 📖 Documentation

- **FLEXIBLE_IMPORT.md** - Coordinate/year format guide
- **IMPORT_ENHANCED.md** - Import quick reference
- **IMPORT.md** - Original import guide
- **This file** - Search and optional fields

---

**Version**: 2.2.0  
**Features**: Optional Fields + Comprehensive Search  
**Last Updated**: 2025-01-21
