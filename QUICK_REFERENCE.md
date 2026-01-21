# Quick Reference - Swedish Shipwreck Explorer

## 🚀 Quick Start
```bash
cd Y:\shipwreck
npm install
npm run dev
```
Open browser to `http://localhost:3000`

## 📁 Project Files

```
Y:\shipwreck/
├── .gitignore              # Git ignore rules
├── index.html              # HTML entry point
├── package.json            # Dependencies & scripts
├── postcss.config.js       # PostCSS configuration
├── tailwind.config.js      # Tailwind CSS config
├── vite.config.js          # Vite build config
├── README.md               # Quick overview
├── SETUP.md                # Detailed setup guide
├── Project.md              # Technical documentation
└── src/
    ├── App.jsx             # Main application (600+ lines)
    ├── main.jsx            # React entry point
    └── index.css           # Global styles + Tailwind
```

## 🎯 Key Features

| Feature | Location | Description |
|---------|----------|-------------|
| Map View | Click "Map" button | Interactive Leaflet map |
| List View | Click "List" button | Card-based wreck listing |
| Filters | Top header | All/With Notes/Without Notes |
| Themes | Theme dropdown | 5 color schemes |
| Notes | Sidebar → Edit | Add personal observations |
| Images | Sidebar → Upload | Attach photographs |
| Copy Coords | Sidebar → Copy | Clipboard copy lat/lng |

## 🗺️ Sample Wrecks

1. **Vasa** (1628) - 59.3293°N, 18.0686°E - Stockholm
2. **Kronan** (1676) - 57.7089°N, 11.9746°E - Öland
3. **Sveaborg** (1742) - 58.5877°N, 16.1829°E - Gotland
4. **Baltic Star** (1892) - 60.1282°N, 19.5426°E - Archipelago
5. **Malmö Trader** (1943) - 56.8770°N, 14.1618°E - Malmö

## 🎨 Themes

- **Light** - Default bright theme
- **Dark** - Dark mode
- **Solarized Light** - Warm cream colors
- **Solarized Dark** - Classic terminal style
- **Gruvbox** - Warm brown/orange palette

## ⌨️ NPM Commands

```bash
npm run dev      # Start development server (port 3000)
npm run build    # Build for production (→ dist/)
npm run preview  # Preview production build
```

## 🔧 Tech Stack

- React 18.2.0
- Vite 7.3.1
- Tailwind CSS 3.4.0
- Leaflet 1.9.4 (CDN)
- Lucide React 0.263.1

## 📊 Data Structure

```javascript
{
  id: 1,
  longitude: 18.0686,
  latitude: 59.3293,
  name: "Vasa",
  year: 1628,
  description: "Swedish warship...",
  miscellaneous: "Salvaged and...",
  userNote: "",           // User-added notes
  images: []              // Base64 image array
}
```

## 🎮 User Interactions

### Add Note
1. Click wreck marker/card
2. Click "Edit" button
3. Type note
4. Click "Save"

### Upload Image
1. Open wreck sidebar
2. Click "Upload"
3. Select image file
4. Image appears in grid

### Copy Coordinates
1. Open wreck sidebar
2. Click "Copy" button
3. Coordinates copied to clipboard

### Change Theme
1. Click theme dropdown
2. Select theme
3. UI updates instantly

### Filter Wrecks
1. Click filter dropdown
2. Choose filter type
3. Map/list updates

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| Map not loading | Check internet, reload page |
| Port in use | Change port in vite.config.js |
| Module errors | `rm -rf node_modules && npm install` |
| Styles not working | Check tailwind.config.js |
| Images too large | Use < 5MB files |

## 📝 Component Hierarchy

```
ShipwreckExplorer (App.jsx)
├── Header
│   ├── Theme Selector
│   ├── Filter Dropdown
│   └── View Toggle
└── Main Content
    ├── MapView (Leaflet)
    │   ├── Map Instance
    │   └── Markers
    ├── ListView
    │   └── Wreck Cards
    └── Sidebar (conditional)
        ├── Wreck Details
        ├── Notes Editor
        └── Image Gallery
```

## 🔐 Data Persistence

- **Current**: In-memory only (session-based)
- **Lost on**: Page refresh, browser close
- **Stored**: React state (useState)

## 🌐 Browser Support

✅ Chrome 90+
✅ Firefox 88+
✅ Safari 14+
✅ Edge 90+
❌ IE (not supported)

## 📚 Documentation

- **README.md** - Quick overview
- **SETUP.md** - Installation guide
- **Project.md** - Full technical docs
- **THIS FILE** - Quick reference

## 💡 Pro Tips

1. Add notes before filtering to see it work
2. Use Gruvbox theme for maritime aesthetic
3. Right-click map for native browser context menu
4. Images stored as base64 (memory intensive)
5. Filter applies to both map and list views
6. Leaflet takes 2-3 seconds to load initially
7. Markers clickable even when zoomed out
8. Copy coordinates works even without notes

## 🚧 Known Limitations

- No data persistence (yet)
- No backend integration
- Base64 images increase memory
- Requires internet for map tiles
- Single-page app (no routing)

## ✨ Future Ideas

- LocalStorage persistence
- Export to JSON
- Search functionality
- Depth information
- Weather integration
- Multi-language support
- PDF reports
- Marker clustering

---

**Quick Start**: `npm install && npm run dev`
**Documentation**: See Project.md for details
**Version**: 1.0.0
