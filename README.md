# Swedish Shipwreck Explorer

An interactive React web application for exploring and documenting Swedish shipwrecks.

## Quick Start

```bash
cd Y:\shipwreck
npm install
npm run dev
```

## Import Custom Wreck Data

You can import wrecks from Excel, CSV, TSV, or JSON files:

```bash
npm run import -- data/your-wrecks.xlsx
```

See [IMPORT.md](./IMPORT.md) for detailed instructions.

## Features

- Interactive Leaflet map of Sweden
- Clickable shipwreck markers
- Personal notes system
- Image attachments
- 5 color themes
- List and map views
- Smart filtering

## Included Wrecks

1. Vasa (1628) - Stockholm harbor
2. Kronan (1676) - Off Öland  
3. Sveaborg (1742) - Off Gotland
4. Baltic Star (1892) - Archipelago
5. Malmö Trader (1943) - Off Malmö

## Documentation

See [Project.md](./Project.md) for detailed technical documentation.

## Debug Logging

The application includes a debug logging system that can be toggled on/off:

### Server-side (Node.js)

Set the `DEBUG` environment variable to `true` in your `.env` file:

```bash
DEBUG=true
```

### Client-side (Browser)

Enable debug logging in one of two ways:

**Option 1: Environment Variable** (set before build)
```bash
VITE_DEBUG=true
```

**Option 2: localStorage** (runtime toggle)
```javascript
// In browser console
localStorage.setItem('DEBUG', 'true')
// Refresh page to see debug logs

// To disable
localStorage.setItem('DEBUG', 'false')
```

Debug logs will only appear when debug mode is enabled. All regular logs (info, warn, error) will always appear.
