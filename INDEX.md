# Swedish Shipwreck Explorer - Complete Documentation Index

## 📚 Documentation Files

| File | Purpose | Audience |
|------|---------|----------|
| [README.md](./README.md) | Quick project overview | Everyone |
| [SETUP.md](./SETUP.md) | Installation & troubleshooting | New users |
| [Project.md](./Project.md) | Technical documentation | Developers |
| [IMPORT.md](./IMPORT.md) | Data import guide | Data managers |
| [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) | Quick reference card | Regular users |
| **THIS FILE** | Documentation index | Everyone |

## 🚀 Getting Started Path

1. **First Time Setup**: Read [SETUP.md](./SETUP.md)
2. **Using the App**: See [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)
3. **Importing Data**: Read [IMPORT.md](./IMPORT.md)
4. **Understanding Code**: See [Project.md](./Project.md)

## 📁 Project Structure

```
Y:\shipwreck/
├── 📄 Documentation
│   ├── README.md                 # Quick overview
│   ├── SETUP.md                  # Installation guide
│   ├── Project.md                # Technical docs
│   ├── IMPORT.md                 # Data import guide
│   ├── QUICK_REFERENCE.md        # Quick reference
│   └── INDEX.md                  # This file
│
├── ⚙️ Configuration
│   ├── package.json              # Dependencies & scripts
│   ├── vite.config.js            # Vite configuration
│   ├── tailwind.config.js        # Tailwind CSS
│   ├── postcss.config.js         # PostCSS
│   └── .gitignore                # Git ignore rules
│
├── 🌐 Application
│   ├── index.html                # HTML entry point
│   └── src/
│       ├── App.jsx               # Main component (600+ lines)
│       ├── main.jsx              # React entry point
│       ├── index.css             # Global styles
│       └── data/
│           └── wrecks.json       # Wreck data (generated)
│
├── 🔧 Scripts
│   └── scripts/
│       └── import.mjs            # Data import script
│
└── 📊 Data Examples
    └── data/
        ├── example-wrecks.csv    # CSV example
        └── example-wrecks.json   # JSON example
```

## 🛠️ NPM Scripts

```bash
npm install          # Install dependencies
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run import       # Import wreck data
```

## 📖 Feature Documentation

### Core Features
- **Interactive Map**: Leaflet-powered map of Sweden
- **Data Management**: Import from Excel/CSV/TSV/JSON
- **Notes System**: Personal observations for each wreck
- **Image Attachments**: Upload and manage photos
- **Theming**: 5 color schemes
- **Filtering**: Show all, with notes, or without notes

### File Format Support
| Format | Extension | Example File |
|--------|-----------|--------------|
| Excel | `.xlsx`, `.xls`, `.xlsm` | `data/example-wrecks.xlsx` |
| CSV | `.csv` | `data/example-wrecks.csv` |
| TSV | `.tsv`, `.tab` | `data/example-wrecks.tsv` |
| JSON | `.json` | `data/example-wrecks.json` |

## 🎯 Common Tasks

### Task: Add New Wrecks
1. Create Excel/CSV file with wreck data
2. Run `npm run import -- your-file.xlsx`
3. Restart dev server
4. View new wrecks on map

See [IMPORT.md](./IMPORT.md) for details.

### Task: Modify Appearance
1. Edit theme definitions in `src/App.jsx`
2. Modify Tailwind classes
3. Update `src/index.css` for global styles

See [Project.md](./Project.md) for architecture details.

### Task: Deploy to Production
1. Run `npm run build`
2. Upload `dist/` folder to web server
3. Configure server for SPA routing

See [SETUP.md](./SETUP.md) for deployment tips.

### Task: Add New Features
1. Read [Project.md](./Project.md) for architecture
2. Modify `src/App.jsx`
3. Test with `npm run dev`
4. Document your changes

## 🔍 Finding Information

### "How do I install this?"
→ See [SETUP.md](./SETUP.md)

### "How do I import my wreck data?"
→ See [IMPORT.md](./IMPORT.md)

### "How does the map work?"
→ See [Project.md](./Project.md) - Leaflet Integration

### "What keyboard shortcuts exist?"
→ See [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)

### "How do I change themes?"
→ See [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) - Themes section

### "Where is data stored?"
→ Data is in-memory only (not persistent)
→ Import data from `src/data/wrecks.json`

### "Can I export my notes?"
→ Not currently implemented
→ See [Project.md](./Project.md) - Future Enhancements

## 🐛 Troubleshooting

| Problem | Solution Document |
|---------|------------------|
| Installation fails | [SETUP.md](./SETUP.md) - Common Issues |
| Map not loading | [SETUP.md](./SETUP.md) - Map Issues |
| Import errors | [IMPORT.md](./IMPORT.md) - Troubleshooting |
| Build fails | [Project.md](./Project.md) - Build System |

## 💡 Learning Path

### Beginner
1. Install and run (SETUP.md)
2. Learn basic usage (QUICK_REFERENCE.md)
3. Try importing sample data (IMPORT.md)

### Intermediate
1. Understand project structure (Project.md)
2. Modify themes and styling (Project.md - Themes)
3. Import your own data (IMPORT.md)

### Advanced
1. Add new features (Project.md - Architecture)
2. Integrate with backend (Project.md - Future)
3. Optimize performance (Project.md - Limitations)

## 🔗 External Resources

- **React Documentation**: https://react.dev
- **Leaflet Documentation**: https://leafletjs.com
- **Vite Documentation**: https://vitejs.dev
- **Tailwind CSS**: https://tailwindcss.com
- **SheetJS (Excel)**: https://docs.sheetjs.com

## 📝 Contributing

This is a personal project. If you want to:
- **Report bugs**: Document in detail
- **Suggest features**: See Future Enhancements in Project.md
- **Fork project**: Follow setup instructions

## 📜 Version History

- **1.0.0** - Initial release
  - Interactive map with Leaflet
  - 5 sample Swedish wrecks
  - Notes and image system
  - Data import from Excel/CSV/TSV/JSON
  - 5 color themes
  - Complete documentation

## 🎓 Key Concepts

### Wreck Data Structure
```json
{
  "id": 1,
  "name": "Vasa",
  "latitude": 59.3293,
  "longitude": 18.0686,
  "year": 1628,
  "description": "Swedish warship...",
  "miscellaneous": "Additional info...",
  "userNote": "",
  "images": []
}
```

### Component Hierarchy
```
App.jsx (ShipwreckExplorer)
├── Header (theme, filter, view controls)
├── MapView (Leaflet map + markers)
├── ListView (wreck cards)
└── Sidebar (details, notes, images)
```

### Data Flow
```
Import Script → wrecks.json → App.jsx → React State → UI
```

## 🎯 Quick Links

- [Install](./SETUP.md#installation-steps)
- [Import Data](./IMPORT.md#usage)
- [Add Notes](./QUICK_REFERENCE.md#add-note)
- [Change Theme](./QUICK_REFERENCE.md#change-theme)
- [Build Production](./SETUP.md#build-for-production)

## 📊 Statistics

- **Documentation Files**: 6
- **Code Files**: 7
- **Configuration Files**: 5
- **Example Data Files**: 2
- **Total Lines of Code**: ~700
- **Dependencies**: 8
- **Supported Formats**: 4

---

**Last Updated**: 2025-01-21  
**Version**: 1.0.0  
**Status**: Production Ready ✅
