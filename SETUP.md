# Setup Guide - Swedish Shipwreck Explorer

## Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** v16.0.0 or higher ([Download](https://nodejs.org/))
- **npm** (comes with Node.js)
- A modern web browser (Chrome, Firefox, Safari, or Edge)

## Installation Steps

### 1. Navigate to Project Directory

```bash
cd Y:\shipwreck
```

### 2. Install Dependencies

```bash
npm install
```

This will install:
- React 18.2.0
- Vite 7.3.1 (build tool)
- Tailwind CSS 3.4.0 (styling)
- Lucide React 0.263.1 (icons)
- PostCSS & Autoprefixer

**Note**: Installation may take 2-5 minutes depending on your internet connection.

### 3. Start Development Server

```bash
npm run dev
```

Expected output:
```
VITE v7.3.1  ready in XXX ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
```

### 4. Open in Browser

The application will automatically open at `http://localhost:3000`

If it doesn't open automatically, manually navigate to the URL shown in your terminal.

## Verification

You should see:
- ✅ Header with "Swedish Shipwreck Explorer" title
- ✅ Theme selector dropdown (Light/Dark/Solarized/Gruvbox)
- ✅ Filter dropdown (All Wrecks/With Notes/Without Notes)
- ✅ View toggle buttons (Map/List)
- ✅ Interactive map of Sweden with blue shipwreck markers
- ✅ "Loading map..." message that disappears when Leaflet loads

## Testing the Application

### Test Map Functionality
1. Click any blue marker on the map
2. Sidebar should open with wreck details
3. Try panning and zooming the map
4. Click "Copy" button for coordinates

### Test Notes Feature
1. Click a wreck marker
2. Click "Edit" in the Notes section
3. Type some text
4. Click "Save"
5. Note should persist while sidebar is open

### Test Image Upload
1. Open wreck details
2. Click "Upload" in Images section
3. Select an image file
4. Image should appear in grid
5. Hover over image to see delete button

### Test Filtering
1. Add notes to at least one wreck
2. Change filter to "With Notes"
3. Only wrecks with notes should show
4. Map markers should update accordingly

### Test Themes
1. Click theme dropdown
2. Select "Gruvbox"
3. All colors should change to warm browns/oranges
4. Try other themes

### Test List View
1. Click "List" button
2. Should see card-based wreck listing
3. Click any card
4. Should open sidebar just like map markers

## Build for Production

When ready to deploy:

```bash
npm run build
```

This creates an optimized production build in the `dist/` directory.

To preview the production build locally:

```bash
npm run preview
```

## Common Issues & Solutions

### Issue: "npm: command not found"
**Solution**: Install Node.js from https://nodejs.org/

### Issue: Map tiles not loading
**Solution**: 
- Check internet connection
- Verify firewall isn't blocking OpenStreetMap
- Check browser console for errors (F12)

### Issue: "Module not found" errors
**Solution**: 
```bash
rm -rf node_modules
rm package-lock.json
npm install
```

### Issue: Port 3000 already in use
**Solution**: Kill the process or change port in vite.config.js:
```javascript
server: {
  port: 3001, // Change to different port
  open: true
}
```

### Issue: Tailwind styles not applying
**Solution**: 
1. Verify `tailwind.config.js` exists
2. Check `index.css` has Tailwind directives
3. Restart dev server

### Issue: Images not uploading
**Solution**: 
- Check browser console for errors
- Verify file is valid image format
- Try smaller file size (< 5MB recommended)

## File Permissions

Ensure you have read/write permissions for:
- Y:\shipwreck directory
- All subdirectories and files

## Browser Compatibility

Tested and working on:
- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

**Not supported**:
- ❌ Internet Explorer

## Development Tips

### Hot Module Replacement
Vite supports HMR - changes to code auto-refresh the browser.

### Console Logging
Open browser console (F12) to see:
- Leaflet initialization messages
- Map marker clicks
- Error messages

### Component Structure
All functionality is in `src/App.jsx`:
- MapView - Leaflet map component
- ListView - Card-based listing
- Sidebar - Wreck details panel

### State Management
All state is managed with React useState:
- wrecks array (includes notes and images)
- selectedWreck
- currentView (map/list)
- theme
- filter

## Next Steps

Once setup is complete:

1. **Explore the Sample Data** - Click through all 5 shipwrecks
2. **Add Personal Notes** - Document your research
3. **Upload Images** - Add relevant photographs
4. **Try Different Themes** - Find your preferred color scheme
5. **Read Project.md** - Understand the architecture
6. **Customize** - Modify code to add features

## Getting Help

If you encounter issues:

1. Check browser console (F12) for error messages
2. Review this setup guide
3. Read [Project.md](./Project.md) for technical details
4. Check package versions in package.json

## Success!

If you can see the interactive map with clickable markers and can add notes/images, you're all set! 

Happy shipwreck exploring! ⚓🗺️
