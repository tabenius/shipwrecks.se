# Swedish Shipwreck Explorer

## Project Overview
Interactive React web application for exploring and documenting Swedish shipwrecks. Features an interactive Leaflet map centered on Sweden with clickable markers representing historical shipwreck locations. Users can view detailed information about each wreck, add personal research notes, attach images, and filter wrecks based on documentation status.

## Technology Stack
- **Frontend Framework**: React 18.2.0
- **Build Tool**: Vite 5.0.0
- **Mapping Library**: Leaflet 1.9.4 (loaded via CDN)
- **Icons**: Lucide React 0.263.1
- **Styling**: Tailwind CSS utility classes
- **Map Tiles**: OpenStreetMap

## Core Features

### Interactive Map View
- Real Leaflet map centered on Sweden (62.0°N, 15.0°E, zoom level 5)
- OpenStreetMap tile layer for geographic context
- Custom blue circular markers for each shipwreck
- Clickable markers open detailed sidebar
- Popup previews on marker hover showing wreck name, year, and description
- Pan and zoom navigation with scroll wheel support

### List View
- Alternative view displaying all wrecks as cards
- Shows wreck name, year, description
- Visual indicators for wrecks with notes (colored dot) and images (camera emoji)
- Click any card to open detailed sidebar
- Works with filtering system

### Detailed Sidebar
- Opens on wreck selection (map marker click or list item click)
- Displays comprehensive wreck information:
  - Name and year sunk
  - Coordinates with one-click copy-to-clipboard button
  - Full description
  - Miscellaneous/additional information
- User notes system with add/edit functionality
- Image attachment capability with upload and delete
- Close button returns to map/list view

### Filtering System
- **All Wrecks**: Display every shipwreck in database
- **With Notes**: Show only wrecks that have user notes
- **Without Notes**: Show only wrecks lacking user notes
- Filters apply to both map markers and list view

### Theme System
Five distinct color themes with instant switching:
1. **Light**: Clean whites, grays, blue accents
2. **Dark**: Dark grays, blue accents, high contrast
3. **Solarized Light**: Warm cream background, muted cyan/yellow palette
4. **Solarized Dark**: Dark blue-gray with classic Solarized colors
5. **Gruvbox**: Warm dark brown background, orange/yellow accents

Theme definitions stored in centralized object with properties:
- `bg`: Background color
- `cardBg`: Card/container background
- `text`: Primary text color
- `textSecondary`: Secondary/muted text
- `border`: Border color
- `accent`: Accent color for markers/dots
- `button`: Primary button styling
- `buttonSecondary`: Secondary button styling

### Data Management
- In-memory state management (React useState)
- User notes and images persist during session
- Each wreck object contains:
  - `id`: Unique identifier
  - `longitude`: Geographic longitude
  - `latitude`: Geographic latitude
  - `name`: Wreck name
  - `year`: Year sunk
  - `description`: Historical description
  - `miscellaneous`: Additional information
  - `userNote`: User-added notes (string)
  - `images`: Array of attached images (base64 encoded)

### Image Handling
- File upload via hidden input triggered by button
- FileReader API converts images to base64 data URLs
- Images stored in wreck object with unique ID and filename
- Grid display (2 columns) in sidebar
- Hover-to-reveal delete button for each image
- Supports all standard image formats

## Sample Data
Application includes 5 historically-based Swedish shipwrecks:

1. **Vasa** (1628) - Stockholm harbor (59.3293°N, 18.0686°E)
   - Famous warship, sank on maiden voyage
   - Now in museum

2. **Kronan** (1676) - Off Öland (57.7089°N, 11.9746°E)
   - Exploded during Battle of Öland
   - One of largest warships of its time

3. **Sveaborg** (1742) - Off Gotland (58.5877°N, 16.1829°E)
   - Merchant vessel lost in rough seas
   - Cargo: iron and copper

4. **Baltic Star** (1892) - Archipelago (60.1282°N, 19.5426°E)
   - Steam freighter struck rocks
   - Well-preserved wooden hull

5. **Malmö Trader** (1943) - Off Malmö (56.8770°N, 14.1618°E)
   - WWII cargo ship sunk by mine
   - Popular diving site

## Architecture & Implementation Details

### Component Structure
Single-file component (`App.jsx`) with nested sub-components:
- `MapView`: Leaflet map initialization and marker management
- `ListView`: Card-based wreck listing
- `Sidebar`: Detailed information and editing interface

### Leaflet Integration Strategy
- Dynamic CDN loading with Promise-based sequencing
- CSS loads before JS to ensure proper styling
- `leafletLoaded` state flag prevents premature initialization
- Loading spinner displayed until Leaflet ready
- Map instance stored in ref to prevent re-initialization
- `invalidateSize()` called after mount to fix rendering issues
- Proper cleanup on component unmount

### State Management Pattern
- Main application state in parent component
- Props drilling to child components
- Marker click handlers trigger state updates
- Filter changes cause component re-render with new data

### Marker Management
- Markers stored in ref array for cleanup
- Re-created when `filteredWrecks` changes
- Each marker has click event bound to `handleWreckClick`
- Custom divIcon for consistent styling across themes
- Popup bound with HTML template string

### Known Limitations
- Data not persisted between sessions (in-memory only)
- Base64 image encoding increases memory usage
- Map tiles require internet connection
- Single-page application, no routing
- No backend/database integration
- Filter logic runs on every render

## Installation & Setup

```bash
# Navigate to project directory
cd Y:\shipwreck

# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Development Server
- Default port: 3000
- Auto-opens browser on start
- Hot module replacement enabled

## File Structure
```
Y:\shipwreck/
├── index.html          # HTML entry point
├── package.json        # Dependencies and scripts
├── vite.config.js      # Vite configuration
├── Project.md          # This file
└── src/
    ├── main.jsx        # React app mount point
    ├── index.css       # Global styles
    └── App.jsx         # Main application component
```

## Future Enhancement Possibilities
- LocalStorage persistence for notes and images
- Export/import functionality for user data
- Search/filter by wreck name or year
- Clustering for better performance with many wrecks
- Custom map layers (satellite, nautical charts)
- Depth information and dive site ratings
- Historical images/documentation links
- Integration with maritime archaeology databases
- Multi-language support (Swedish/English)
- Print/PDF export of wreck reports
- Route planning between wrecks
- Weather/wind data integration for dive planning

## Browser Compatibility
- Modern browsers with ES6+ support
- Requires JavaScript enabled
- Clipboard API for coordinate copying
- FileReader API for image uploads
- Geolocation API not used (fixed coordinates)

## Credits
- Map data: © OpenStreetMap contributors
- Mapping library: Leaflet
- Icons: Lucide React
- Historical wreck information: Based on Swedish maritime history
