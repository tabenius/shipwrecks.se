# Keyboard Shortcuts & Layer Chooser

## ✨ New Features

### 🎹 Keyboard Shortcuts
Complete keyboard control for map layers and features!

**Map Layer Shortcuts:**
- **`1`** - OpenStreetMap (default)
- **`2`** - Lantmäteriet (Swedish topographic)
- **`3`** - Navigation (nautical charts)
- **`4`** - Terrain (height/elevation)
- **`5`** - Satellite (satellite imagery)
- **`L`** - Toggle layer chooser panel

**Quick Switching:**
Press any number key (1-5) to instantly switch map layers without opening the chooser!

### 🗺️ Layer Chooser Panel

**Features:**
- ✅ **Hidden by default** - Doesn't clutter the map
- ✅ **Toggleable** - Press `L` key or click "Layers" button
- ✅ **Fully opaque background** - Solid color matching current theme
- ✅ **Bottom-left position** - Out of the way, near Leaflet controls
- ✅ **Keyboard hints** - Shows shortcuts for each layer
- ✅ **Close button** - Click X or press L again

**Opaque Backgrounds by Theme:**
- Light: Solid white (#ffffff)
- Dark: Solid dark gray (#1f2937)
- Solarized Light: Solid cream (#fefce8)
- Solarized Dark: Solid slate (#334155)
- Gruvbox: Solid brown (#292524)

## 🎯 How to Use

### Open Layer Chooser
- **Keyboard**: Press `L` key
- **Mouse**: Click "Layers" button in header
- Panel appears in bottom-left corner

### Switch Layers
**Fast Method (Direct):**
1. Press number key `1`, `2`, `3`, `4`, or `5`
2. Layer changes instantly
3. No need to open chooser!

**Visual Method:**
1. Press `L` to open chooser
2. Click layer button or press its number
3. Press `L` again to close (or click X)

### Close Layer Chooser
- Press `L` key
- Click X button in chooser
- Chooser auto-hides

## 📋 Keyboard Reference

```
┌─────────────────────────────────────┐
│  Map Layer Shortcuts                │
├─────────────────────────────────────┤
│  1  →  OpenStreetMap                │
│  2  →  Lantmäteriet                 │
│  3  →  Navigation Charts            │
│  4  →  Terrain/Height               │
│  5  →  Satellite Imagery            │
│  L  →  Toggle Layer Panel           │
└─────────────────────────────────────┘
```

## 🎨 Visual Design

**Layer Chooser Panel:**
```
┌─────────────────────────┐
│ 🗺️ Map Layers        ✕ │
├─────────────────────────┤
│ OpenStreetMap       [1] │ ← Active (highlighted)
│ Lantmäteriet        [2] │
│ Navigation          [3] │
│ Terrain             [4] │
│ Satellite           [5] │
├─────────────────────────┤
│ Press [L] to toggle     │
│ Press [1-5] to switch   │
└─────────────────────────┘
```

**Features:**
- Active layer highlighted in theme accent color
- Keyboard shortcuts shown on right side
- Help text at bottom
- Opaque background (never transparent)
- Shadow for depth

## 💡 Use Cases

### Quick Layer Switching
**Scenario**: Comparing terrain vs satellite
```
Press 4 → See terrain
Press 5 → See satellite  
Press 4 → Back to terrain
```
No need to open any menus!

### Nautical Navigation
**Scenario**: Planning a dive route
```
Press 3 → Show navigation charts
Look for depth markings
Press 1 → Back to street map
```

### Research Work
**Scenario**: Cross-referencing topographic data
```
Press L → Open chooser (see all options)
Press 2 → Switch to Lantmäteriet
Check topographic features
Press L → Close chooser (more map space)
```

## ⚙️ Technical Details

### Keyboard Event Handling
- Shortcuts work globally (except in text inputs)
- No interference with form fields
- Case-insensitive for `L` key
- Number keys 1-5 mapped to layers

### Smart Input Detection
```javascript
// Shortcuts disabled when typing
if (e.target.tagName === 'INPUT' || 
    e.target.tagName === 'TEXTAREA') {
  return; // Don't interfere with typing
}
```

### Background Opacity
Inline styles ensure 100% opacity:
```javascript
style={{ 
  backgroundColor: '#ffffff' // Solid color
}}
```

Theme-specific solid colors used, never Tailwind utilities (which can be transparent).

## 🔧 Customization

### Add More Shortcuts
Edit the keyboard handler in App.jsx:
```javascript
const layerKeys = {
  '1': 'osm',
  '2': 'lantmateriet',
  '6': 'your-new-layer', // Add new shortcut
};
```

### Change Position
Modify the layer chooser div:
```jsx
className="absolute bottom-4 left-4"
// Change to: top-4 right-4, etc.
```

### Adjust Opacity
Already 100% opaque, but to modify:
```javascript
style={{ 
  backgroundColor: '#ffffff',
  opacity: 1.0 // Fully opaque
}}
```

## 🎓 Tips & Tricks

**Pro Tip 1**: Learn the number keys!
- Memorize: 1=OSM, 2=Topo, 3=Nav, 4=Terrain, 5=Satellite
- Switch layers without looking at menu

**Pro Tip 2**: Use L for quick peek
- Press L to see current layer
- Check what's available
- Press L to dismiss

**Pro Tip 3**: Combine with GPS
- Enable GPS (G key)
- Switch to satellite (5 key)
- See your actual location on imagery

**Pro Tip 4**: Navigation workflow
- Open navigation charts (3)
- Enable GPS (G)
- See your position on nautical chart
- Perfect for marine navigation!

## 🐛 Troubleshooting

### Shortcuts not working
**Issue**: Pressing number keys doesn't switch layers
**Solution**: 
1. Click on map area (not in text field)
2. Ensure layer chooser is not in edit mode
3. Check browser console for errors

### Layer chooser won't open
**Issue**: Pressing L does nothing
**Solution**:
1. Check if typing in text field (shortcuts disabled)
2. Try clicking "Layers" button in header
3. Refresh page if needed

### Background not opaque
**Issue**: Can see map through layer chooser
**Solution**:
- This shouldn't happen - backgrounds are solid
- Check browser dev tools for CSS conflicts
- Report as bug if persistent

## 📊 Keyboard Shortcut Summary

| Key | Action | Layer |
|-----|--------|-------|
| `1` | Switch | OpenStreetMap |
| `2` | Switch | Lantmäteriet |
| `3` | Switch | Navigation |
| `4` | Switch | Terrain |
| `5` | Switch | Satellite |
| `L` | Toggle | Layer Chooser Panel |

## 🎉 Benefits

✅ **Faster workflow** - No mouse needed for layer switching
✅ **Less clutter** - Chooser hidden by default  
✅ **Fully opaque** - Always readable, never transparent
✅ **Accessible** - Works with keyboard and mouse
✅ **Visual hints** - Shortcuts shown in panel
✅ **Smart positioning** - Bottom-left, out of the way

---

**Status**: ✅ Complete and Working  
**Version**: 1.3.0  
**Last Updated**: 2025-01-21
