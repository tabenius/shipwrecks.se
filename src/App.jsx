import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { MapPin, List, Map, Copy, Edit2, Upload, X, Navigation, NavigationOff, Search, Star, Menu, Download, Upload as UploadIcon, LogIn, LogOut, Eye, Users, Lock, Trash2, MoreVertical, Settings, Printer, ChevronDown, ChevronUp } from 'lucide-react';
import MDEditor from '@uiw/react-md-editor';
import initialWrecksData from './data/wrecks.json';
import mapLayersConfig from './data/map-layers.json';
import themesConfig from './data/themes.json';
import usersData from './data/users.json';
import logger from './utils/logger';
import { validateImportData } from './utils/validation';

const ShipwreckExplorer = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [currentView, setCurrentView] = useState(() => localStorage.getItem('currentView') || 'map');
  const [selectedWreck, setSelectedWreck] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [weatherData, setWeatherData] = useState(null);
  const [tideData, setTideData] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [tideLoading, setTideLoading] = useState(false);
  const [routePlanningMode, setRoutePlanningMode] = useState(false);
  const [selectedRouteWrecks, setSelectedRouteWrecks] = useState([]);
  const [routeName, setRouteName] = useState('');
  const [showAddExternalImage, setShowAddExternalImage] = useState(false);
  const [showAddDocLink, setShowAddDocLink] = useState(false);
  const [newExternalImage, setNewExternalImage] = useState({ url: '', title: '', source: '' });
  const [newDocLink, setNewDocLink] = useState({ url: '', title: '', type: 'article' });
  const [notesExpanded, setNotesExpanded] = useState(true);
  const [filter, setFilter] = useState(() => localStorage.getItem('filter') || 'all');
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved;
    // Detect system theme preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'solarizedLight';
  });
  const [mapLayer, setMapLayer] = useState(() => localStorage.getItem('mapLayer') || 'satellite');
  const [language, setLanguage] = useState(() => localStorage.getItem('language') || 'en');

  // Translations
  const translations = {
    en: {
      title: 'Swedish Shipwreck Explorer',
      search: 'Search wrecks...',
      wrecks: 'wrecks',
      wreck: 'wreck',
      gps: 'GPS',
      gpsOn: 'GPS On',
      layers: 'Layers',
      theme: 'Theme',
      filter: 'Filter',
      view: 'View',
      map: 'Map',
      list: 'List',
      allWrecks: 'All Wrecks',
      starred: 'Starred',
      withNotes: 'With Notes',
      withoutNotes: 'Without Notes',
      wreckDetails: 'Wreck Details',
      name: 'Name',
      yearSunk: 'Year Sunk',
      yearRange: 'Year',
      depth: 'Depth',
      depthMeters: 'm',
      coordinates: 'Coordinates',
      copy: 'Copy',
      copied: 'Copied!',
      distanceFromYou: 'Distance from You',
      description: 'Description',
      additionalInfo: 'Additional Info',
      myNotes: 'My Notes',
      noNotes: 'No notes yet. Click Edit to add notes.',
      images: 'Images',
      upload: 'Upload',
      save: 'Save',
      cancel: 'Cancel',
      edit: 'Edit',
      unknown: 'Unknown',
      addToFavorites: 'Add to favorites',
      removeFromFavorites: 'Remove from favorites',
      keyboardShortcuts: 'Keyboard Shortcuts',
      navigation: 'Navigation',
      panLeft: 'Pan left',
      panRight: 'Pan right',
      panUp: 'Pan up',
      panDown: 'Pan down',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      goToGps: 'Go to GPS',
      mapLayers: 'Map Layers',
      toggleLayers: 'Toggle layers',
      general: 'General',
      searchKey: 'Search',
      thisHelp: 'This help',
      closeOverlay: 'Close overlay',
      language: 'Language',
      export: 'Export',
      import: 'Import',
      importCsv: 'Import CSV',
      exportGpx: 'Export GPX',
      importGpx: 'Import GPX',
      csvImportMode: 'Import Mode',
      replaceAll: 'Replace all wrecks',
      appendToDb: 'Append to existing',
      selectCsvFile: 'Select CSV file',
      csvImportSuccess: 'Successfully imported',
      csvImportError: 'Error importing CSV',
      resetAll: 'Reset All',
      resetConfirm: 'Erase all data and reset to defaults?',
      login: 'Login',
      logout: 'Logout',
      username: 'Username',
      password: 'Password',
      loginError: 'Invalid username or password',
      noteVisibility: 'Note visibility',
      public: 'Public',
      group: 'Group',
      private: 'Private',
      loggedInAs: 'Logged in as',
      certificationRequired: 'Certification Required',
      openWater: 'Open Water',
      advanced: 'Advanced',
      deep: 'Deep Diver',
      technical: 'Technical Diver',
      print: 'Print',
      printWreckDetails: 'Print Wreck Details',
      currentWeather: 'Current Weather',
      temperature: 'Temperature',
      windSpeed: 'Wind Speed',
      visibility: 'Visibility',
      weatherUnavailable: 'Weather data unavailable',
      tideInfo: 'Tide Information',
      waterLevel: 'Water Level',
      routePlanning: 'Route Planning',
      addToRoute: 'Add to Route',
      removeFromRoute: 'Remove from Route',
      totalDistance: 'Total Distance',
      optimizeRoute: 'Optimize Route',
      saveRoute: 'Save Route',
      exportRouteGPX: 'Export as GPX',
      routeName: 'Route Name',
      clearRoute: 'Clear Route',
      routeSaved: 'Route saved successfully',
      externalImages: 'External Images',
      addExternalImage: 'Add External Image',
      imageUrl: 'Image URL',
      imageTitle: 'Title',
      imageSource: 'Source',
      documentation: 'Documentation',
      addDocLink: 'Add Documentation Link',
      linkUrl: 'Link URL',
      linkTitle: 'Title',
      linkType: 'Type',
      article: 'Article',
      video: 'Video',
      website: 'Website',
      add: 'Add',
    },
    sv: {
      title: 'Svenska Vrakutforskaren',
      search: 'Sök vrak...',
      wrecks: 'vrak',
      wreck: 'vrak',
      gps: 'GPS',
      gpsOn: 'GPS På',
      layers: 'Lager',
      theme: 'Tema',
      filter: 'Filter',
      view: 'Vy',
      map: 'Karta',
      list: 'Lista',
      allWrecks: 'Alla vrak',
      starred: 'Stjärnmärkta',
      withNotes: 'Med anteckningar',
      withoutNotes: 'Utan anteckningar',
      wreckDetails: 'Vrakdetaljer',
      name: 'Namn',
      yearSunk: 'År sjunket',
      yearRange: 'År',
      depth: 'Djup',
      depthMeters: 'm',
      coordinates: 'Koordinater',
      copy: 'Kopiera',
      copied: 'Kopierat!',
      distanceFromYou: 'Avstånd från dig',
      description: 'Beskrivning',
      additionalInfo: 'Övrig info',
      myNotes: 'Mina anteckningar',
      noNotes: 'Inga anteckningar än. Klicka Redigera för att lägga till.',
      images: 'Bilder',
      upload: 'Ladda upp',
      save: 'Spara',
      cancel: 'Avbryt',
      edit: 'Redigera',
      unknown: 'Okänt',
      addToFavorites: 'Lägg till favoriter',
      removeFromFavorites: 'Ta bort från favoriter',
      keyboardShortcuts: 'Tangentbordsgenvägar',
      navigation: 'Navigering',
      panLeft: 'Panorera vänster',
      panRight: 'Panorera höger',
      panUp: 'Panorera upp',
      panDown: 'Panorera ner',
      zoomIn: 'Zooma in',
      zoomOut: 'Zooma ut',
      goToGps: 'Gå till GPS',
      mapLayers: 'Kartlager',
      toggleLayers: 'Växla lager',
      general: 'Allmänt',
      searchKey: 'Sök',
      thisHelp: 'Denna hjälp',
      closeOverlay: 'Stäng overlay',
      language: 'Språk',
      export: 'Exportera',
      import: 'Importera',
      importCsv: 'Importera CSV',
      exportGpx: 'Exportera GPX',
      importGpx: 'Importera GPX',
      csvImportMode: 'Importläge',
      replaceAll: 'Ersätt alla vrak',
      appendToDb: 'Lägg till befintliga',
      selectCsvFile: 'Välj CSV-fil',
      csvImportSuccess: 'Importerade',
      csvImportError: 'Fel vid CSV-import',
      resetAll: 'Återställ',
      resetConfirm: 'Radera all data och återställ till standard?',
      login: 'Logga in',
      logout: 'Logga ut',
      username: 'Användarnamn',
      password: 'Lösenord',
      loginError: 'Ogiltigt användarnamn eller lösenord',
      noteVisibility: 'Synlighet',
      public: 'Offentlig',
      group: 'Grupp',
      private: 'Privat',
      loggedInAs: 'Inloggad som',
      certificationRequired: 'Certifiering Krävs',
      openWater: 'Open Water',
      advanced: 'Advanced',
      deep: 'Deep Diver',
      technical: 'Teknisk Dykare',
      print: 'Skriv ut',
      printWreckDetails: 'Skriv ut Vrakinformation',
      currentWeather: 'Aktuellt Väder',
      temperature: 'Temperatur',
      windSpeed: 'Vindhastighet',
      visibility: 'Sikt',
      weatherUnavailable: 'Väderdata ej tillgänglig',
      tideInfo: 'Tidvatten',
      waterLevel: 'Vattennivå',
      routePlanning: 'Ruttplanering',
      addToRoute: 'Lägg till i rutt',
      removeFromRoute: 'Ta bort från rutt',
      totalDistance: 'Total Distans',
      optimizeRoute: 'Optimera Rutt',
      saveRoute: 'Spara Rutt',
      exportRouteGPX: 'Exportera som GPX',
      routeName: 'Ruttnamn',
      clearRoute: 'Rensa Rutt',
      routeSaved: 'Rutt sparad',
      externalImages: 'Externa Bilder',
      addExternalImage: 'Lägg till Extern Bild',
      imageUrl: 'Bild-URL',
      imageTitle: 'Titel',
      imageSource: 'Källa',
      documentation: 'Dokumentation',
      addDocLink: 'Lägg till Dokumentationslänk',
      linkUrl: 'Länk-URL',
      linkTitle: 'Titel',
      linkType: 'Typ',
      article: 'Artikel',
      video: 'Video',
      website: 'Webbplats',
      add: 'Lägg till',
    }
  };

  const t = translations[language] || translations.en;

  // Hide splash screen after 2 seconds
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  // Persist theme and mapLayer to localStorage
  useEffect(() => {
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('mapLayer', mapLayer);
  }, [mapLayer]);

  useEffect(() => {
    localStorage.setItem('filter', filter);
  }, [filter]);

  useEffect(() => {
    localStorage.setItem('currentView', currentView);
  }, [currentView]);

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  // Fetch weather and tide data when wreck is selected
  useEffect(() => {
    if (!selectedWreck) {
      setWeatherData(null);
      setTideData(null);
      return;
    }

    // Fetch weather
    const fetchWeather = async () => {
      setWeatherLoading(true);
      try {
        const response = await fetch(`http://localhost:3001/api/weather/${selectedWreck.id}`);
        if (response.ok) {
          const data = await response.json();
          setWeatherData(data.weather);
        } else {
          setWeatherData(null);
        }
      } catch (error) {
        console.error('Failed to fetch weather:', error);
        setWeatherData(null);
      } finally {
        setWeatherLoading(false);
      }
    };

    // Fetch tide
    const fetchTide = async () => {
      setTideLoading(true);
      try {
        const response = await fetch(`http://localhost:3001/api/tide/${selectedWreck.id}`);
        if (response.ok) {
          const data = await response.json();
          setTideData(data.tide);
        } else {
          setTideData(null);
        }
      } catch (error) {
        console.error('Failed to fetch tide:', error);
        setTideData(null);
      } finally {
        setTideLoading(false);
      }
    };

    fetchWeather();
    fetchTide();
  }, [selectedWreck]);

  const [editingNote, setEditingNote] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [trackingLocation, setTrackingLocation] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [locationWatchId, setLocationWatchId] = useState(null);
  const [gpsEnabledOnLoad] = useState(() => localStorage.getItem('gpsEnabled') === 'true');
  const [layerChooserVisible, setLayerChooserVisible] = useState(false);
  const [helpVisible, setHelpVisible] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [desktopMoreOpen, setDesktopMoreOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUser, setCurrentUser] = useState(() => {
    // SECURITY NOTE: localStorage is vulnerable to XSS attacks.
    // For production, use httpOnly cookies with JWT tokens.
    // See LOCALSTORAGE_SECURITY.md for proper implementation.
    const saved = localStorage.getItem('currentUser');
    const lastActivity = localStorage.getItem('lastActivity');

    if (saved && lastActivity) {
      const timeSinceActivity = Date.now() - parseInt(lastActivity);
      const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

      // Auto-logout after 30 minutes of inactivity
      if (timeSinceActivity > SESSION_TIMEOUT) {
        logger.info('Session expired due to inactivity');
        localStorage.removeItem('currentUser');
        localStorage.removeItem('lastActivity');
        return null;
      }
    }

    return saved ? JSON.parse(saved) : null;
  });
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [csvImportModalOpen, setCsvImportModalOpen] = useState(false);
  const [csvImportMode, setCsvImportMode] = useState('append');
  const csvModalJustOpened = React.useRef(false);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const searchInputRef = React.useRef(null);
  const mapInstanceRef = React.useRef(null);

  // Persist user session (with security sanitization)
  useEffect(() => {
    if (currentUser) {
      // Sanitize user data - never store sensitive fields
      const safeUserData = {
        id: currentUser.id,
        username: currentUser.username,
        displayName: currentUser.displayName,
        groupId: currentUser.groupId
        // Explicitly exclude: password, passwordHash, email, tokens, etc.
      };
      localStorage.setItem('currentUser', JSON.stringify(safeUserData));
      localStorage.setItem('lastActivity', Date.now().toString());
    } else {
      localStorage.removeItem('currentUser');
      localStorage.removeItem('lastActivity');
    }
  }, [currentUser]);

  // Update last activity timestamp on user interaction
  useEffect(() => {
    const updateActivity = () => {
      if (currentUser) {
        localStorage.setItem('lastActivity', Date.now().toString());
      }
    };

    // Track mouse movement, clicks, and key presses
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach(event => {
      window.addEventListener(event, updateActivity);
    });

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, updateActivity);
      });
    };
  }, [currentUser]);

  // Load Leaflet assets
  useEffect(() => {
    const loadLeaflet = async () => {
      if (window.L) {
        setLeafletLoaded(true);
        return;
      }

      const cssLoaded = new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css';
        link.onload = resolve;
        document.head.appendChild(link);
      });

      const jsLoaded = new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js';
        script.onload = resolve;
        document.head.appendChild(script);
      });

      await cssLoaded;
      await jsLoaded;

      // Load Leaflet MarkerCluster after Leaflet is loaded
      const markerClusterCss1 = new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.css';
        link.onload = resolve;
        document.head.appendChild(link);
      });

      const markerClusterCss2 = new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.Default.css';
        link.onload = resolve;
        document.head.appendChild(link);
      });

      const markerClusterJs = new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/leaflet.markercluster.js';
        script.onload = resolve;
        document.head.appendChild(script);
      });

      await markerClusterCss1;
      await markerClusterCss2;
      await markerClusterJs;

      setTimeout(() => {
        setLeafletLoaded(true);
      }, 100);
    };

    loadLeaflet();
  }, []);

  // Keyboard shortcuts for layer switching
  useEffect(() => {
    const handleKeyPress = (e) => {
      // Only handle if not typing in an input/textarea
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return;
      }

      const layerKeys = {
        '1': 'osm',           // 1 - OpenStreetMap
        '2': 'lantmateriet',  // 2 - Lantmäteriet
        '3': 'navigation',    // 3 - Navigation
        '4': 'height',        // 4 - Terrain
        '5': 'satellite',     // 5 - Satellite
        'm': 'toggle-layers', // M - Toggle layer chooser
        'M': 'toggle-layers'
      };

      if (layerKeys[e.key]) {
        if (e.key === 'm' || e.key === 'M') {
          setLayerChooserVisible(prev => !prev);
        } else {
          setMapLayer(layerKeys[e.key]);
        }
      }

      // Slash to focus search
      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }

      // Map zoom controls
      if (e.key === '+' || e.key === '=') {
        mapInstanceRef.current?.zoomIn();
      }
      if (e.key === '-') {
        mapInstanceRef.current?.zoomOut();
      }

      // Map pan controls (vim-style)
      const panAmount = 100;
      if (e.key === 'h') {
        mapInstanceRef.current?.panBy([-panAmount, 0]);
      }
      if (e.key === 'l') {
        mapInstanceRef.current?.panBy([panAmount, 0]);
      }
      if (e.key === 'j') {
        mapInstanceRef.current?.panBy([0, panAmount]);
      }
      if (e.key === 'k') {
        mapInstanceRef.current?.panBy([0, -panAmount]);
      }

      // Center map on GPS position
      if (e.key === 'g' && userLocation && mapInstanceRef.current) {
        mapInstanceRef.current.setView([userLocation.latitude, userLocation.longitude], mapInstanceRef.current.getZoom());
      }

      // Toggle help overlay
      if (e.key === '?') {
        setHelpVisible(prev => !prev);
      }

      // Escape to close overlays
      if (e.key === 'Escape') {
        setHelpVisible(false);
        setLayerChooserVisible(false);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  // Load shipwreck data from JSON file, with starred state, notes, edits, and images from localStorage
  const [wrecks, setWrecks] = useState(() => {
    const starredIds = JSON.parse(localStorage.getItem('starredWrecks') || '[]');
    const savedNotes = JSON.parse(localStorage.getItem('wreckNotes') || '{}');
    const savedEdits = JSON.parse(localStorage.getItem('wreckEdits') || '{}');
    const savedImages = JSON.parse(localStorage.getItem('wreckImages') || '{}');
    const savedVisibility = JSON.parse(localStorage.getItem('wreckNoteVisibility') || '{}');

    // Helper to parse year range from misc text
    const extractYearRange = (text) => {
      if (!text) return { yearStart: null, yearEnd: null };
      const taletMatch = text.match(/(\d{2})00-talet/i);
      if (taletMatch) {
        const century = parseInt(taletMatch[1]) * 100;
        return { yearStart: century, yearEnd: century + 99 };
      }
      const rangeMatch = text.match(/(\d{4})\s*[-–]\s*(\d{4})/);
      if (rangeMatch) return { yearStart: parseInt(rangeMatch[1]), yearEnd: parseInt(rangeMatch[2]) };
      const fullDateMatch = text.match(/(\d{4})[-/]\d{1,2}[-/]\d{1,2}/) || text.match(/\d{1,2}[-/]\d{1,2}[-/](\d{4})/);
      if (fullDateMatch) return { yearStart: parseInt(fullDateMatch[1]), yearEnd: parseInt(fullDateMatch[1]) };
      const yearMatch = text.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
      if (yearMatch) return { yearStart: parseInt(yearMatch[1]), yearEnd: parseInt(yearMatch[1]) };
      return { yearStart: null, yearEnd: null };
    };

    // Helper to parse depth from misc text
    const extractDepth = (text) => {
      if (!text) return null;
      const depthMatch = text.match(/depth\s*=\s*(\d+(?:\.\d+)?)\s*m?/i);
      if (depthMatch) return parseFloat(depthMatch[1]);
      return null;
    };

    return initialWrecksData.map(wreck => {
      // Handle old format (year) vs new format (yearStart/yearEnd)
      let yearStart = wreck.yearStart;
      let yearEnd = wreck.yearEnd;
      let depth = wreck.depth;

      // If using old format, convert
      if (wreck.year !== undefined && yearStart === undefined) {
        yearStart = wreck.year;
        yearEnd = wreck.year;
      }

      // Try to extract from miscellaneous if not set
      if (!yearStart && !yearEnd && wreck.miscellaneous) {
        const extracted = extractYearRange(wreck.miscellaneous);
        yearStart = extracted.yearStart;
        yearEnd = extracted.yearEnd;
      }

      // Try to extract depth from miscellaneous if not set
      if (!depth && wreck.miscellaneous) {
        depth = extractDepth(wreck.miscellaneous);
      }

      return {
        ...wreck,
        yearStart,
        yearEnd,
        depth: depth || null,
        starred: starredIds.includes(wreck.id),
        userNote: savedNotes[wreck.id] || wreck.userNote || '',
        noteVisibility: savedVisibility[wreck.id] || 'private',
        images: savedImages[wreck.id] || wreck.images || [],
        ...savedEdits[wreck.id]
      };
    });
  });

  // Map layers from JSON
  const mapLayers = mapLayersConfig;

  // Themes from JSON
  const themes = themesConfig;

  const currentTheme = themes[theme];

  // Search and filter wrecks
  const filteredWrecks = wrecks.filter(wreck => {
    // Apply note filter
    if (filter === 'withNotes' && (!wreck.userNote || wreck.userNote.trim() === '')) return false;
    if (filter === 'withoutNotes' && wreck.userNote && wreck.userNote.trim() !== '') return false;
    if (filter === 'starred' && !wreck.starred) return false;
    
    // Apply search query
    if (searchQuery && searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase().trim();
      
      // Search in name
      if (wreck.name && wreck.name.toLowerCase().includes(query)) return true;
      
      // Search in year (exact match or range)
      if (wreck.year) {
        const yearStr = String(wreck.year);
        if (yearStr.includes(query)) return true;
        
        // Support year ranges like "1600-1700"
        const rangeMatch = query.match(/(\d+)\s*-\s*(\d+)/);
        if (rangeMatch) {
          const startYear = parseInt(rangeMatch[1]);
          const endYear = parseInt(rangeMatch[2]);
          if (wreck.year >= startYear && wreck.year <= endYear) return true;
        }
      }
      
      // Search in description
      if (wreck.description && wreck.description.toLowerCase().includes(query)) return true;
      
      // Search in miscellaneous
      if (wreck.miscellaneous && wreck.miscellaneous.toLowerCase().includes(query)) return true;
      
      // Search in user notes
      if (wreck.userNote && wreck.userNote.toLowerCase().includes(query)) return true;
      
      return false;
    }
    
    return true;
  });

  const handleWreckClick = (wreck) => {
    // If route planning mode is active, add/remove wreck from route
    if (routePlanningMode) {
      if (selectedRouteWrecks.includes(wreck.id)) {
        removeWreckFromRoute(wreck.id);
      } else {
        addWreckToRoute(wreck.id);
      }
    } else {
      // Normal behavior: open sidebar
      setSelectedWreck(wreck);
      setSidebarOpen(true);
      setEditingNote(false);
      setEditingField(null);
      setEditValues({});
    }
  };

  const copyCoordinates = () => {
    if (selectedWreck) {
      const coords = `${selectedWreck.latitude}, ${selectedWreck.longitude}`;
      navigator.clipboard.writeText(coords);
      setCopiedCoords(true);
      setTimeout(() => setCopiedCoords(false), 2000);
    }
  };

  const saveNote = (noteTextValue) => {
    if (selectedWreck) {
      const updatedWrecks = wrecks.map(wreck =>
        wreck.id === selectedWreck.id ? { ...wreck, userNote: noteTextValue } : wreck
      );
      setWrecks(updatedWrecks);
      setSelectedWreck({ ...selectedWreck, userNote: noteTextValue });
      setEditingNote(false);
      // Persist notes to localStorage
      const savedNotes = JSON.parse(localStorage.getItem('wreckNotes') || '{}');
      savedNotes[selectedWreck.id] = noteTextValue;
      localStorage.setItem('wreckNotes', JSON.stringify(savedNotes));
    }
  };

  const startEditing = (field, value) => {
    setEditingField(field);
    setEditValues({ ...editValues, [field]: value ?? '' });
  };

  const cancelEditing = () => {
    setEditingField(null);
  };

  const saveField = (field) => {
    if (selectedWreck) {
      let value = editValues[field];
      // Convert year to number if it's the year field and not empty
      if (field === 'year' && value !== '') {
        value = parseInt(value, 10) || null;
      }
      // Convert coordinates to numbers
      if (field === 'latitude' || field === 'longitude') {
        value = parseFloat(value) || 0;
      }
      const updatedWrecks = wrecks.map(wreck =>
        wreck.id === selectedWreck.id ? { ...wreck, [field]: value } : wreck
      );
      setWrecks(updatedWrecks);
      setSelectedWreck({ ...selectedWreck, [field]: value });
      setEditingField(null);
      // Persist field edit to localStorage
      const savedEdits = JSON.parse(localStorage.getItem('wreckEdits') || '{}');
      if (!savedEdits[selectedWreck.id]) savedEdits[selectedWreck.id] = {};
      savedEdits[selectedWreck.id][field] = value;
      localStorage.setItem('wreckEdits', JSON.stringify(savedEdits));
    }
  };

  const isValidYear = (year) => {
    if (year === null || year === undefined || year === '') {
      return false;
    }
    const yearStr = String(year);
    // Year must be exactly 4 digits
    return /^\d{4}$/.test(yearStr);
  };

  const formatYear = (yearStart, yearEnd) => {
    const validStart = isValidYear(yearStart);
    const validEnd = isValidYear(yearEnd);

    if (!validStart && !validEnd) {
      return t.unknown;
    }

    if (!validEnd || yearStart === yearEnd) {
      return validStart ? String(yearStart) : t.unknown;
    }

    if (!validStart) {
      return String(yearEnd);
    }

    return `${yearStart}–${yearEnd}`;
  };

  const formatDepth = (depth) => {
    if (depth === null || depth === undefined || depth === '') {
      return t.unknown;
    }
    return `${depth}${t.depthMeters}`;
  };

  // Get dive certification requirements based on depth
  const getDiveCertification = (depth) => {
    if (!depth || depth === '' || depth === null || depth === undefined) {
      return null;
    }
    const d = parseFloat(depth);
    if (isNaN(d)) return null;

    if (d < 18) {
      return { level: t.openWater, color: 'green', icon: '🤿', bgColor: 'bg-green-100', textColor: 'text-green-800' };
    } else if (d < 30) {
      return { level: t.advanced, color: 'yellow', icon: '⚠️', bgColor: 'bg-yellow-100', textColor: 'text-yellow-800' };
    } else if (d < 40) {
      return { level: t.deep, color: 'orange', icon: '⚠️⚠️', bgColor: 'bg-orange-100', textColor: 'text-orange-800' };
    } else {
      return { level: t.technical, color: 'red', icon: '⛔', bgColor: 'bg-red-100', textColor: 'text-red-800' };
    }
  };

  // Route planning functions
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const toRad = (deg) => deg * Math.PI / 180;
    const R = 6371; // Earth radius in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const calculateTotalRouteDistance = (wreckIds) => {
    if (wreckIds.length < 2) return 0;

    let total = 0;
    for (let i = 0; i < wreckIds.length - 1; i++) {
      const w1 = wrecks.find(w => w.id === wreckIds[i]);
      const w2 = wrecks.find(w => w.id === wreckIds[i + 1]);
      if (w1 && w2) {
        total += calculateDistance(w1.latitude, w1.longitude, w2.latitude, w2.longitude);
      }
    }
    return Math.round(total * 100) / 100;
  };

  const optimizeRouteOrder = () => {
    if (selectedRouteWrecks.length < 2) return;

    // Nearest neighbor algorithm
    const unvisited = [...selectedRouteWrecks];
    const optimized = [unvisited.shift()]; // Start with first wreck

    while (unvisited.length > 0) {
      const current = wrecks.find(w => w.id === optimized[optimized.length - 1]);
      let nearestIdx = 0;
      let nearestDist = Infinity;

      unvisited.forEach((wreckId, idx) => {
        const candidate = wrecks.find(w => w.id === wreckId);
        if (current && candidate) {
          const dist = calculateDistance(
            current.latitude, current.longitude,
            candidate.latitude, candidate.longitude
          );
          if (dist < nearestDist) {
            nearestDist = dist;
            nearestIdx = idx;
          }
        }
      });

      optimized.push(unvisited.splice(nearestIdx, 1)[0]);
    }

    setSelectedRouteWrecks(optimized);
  };

  const addWreckToRoute = (wreckId) => {
    if (!selectedRouteWrecks.includes(wreckId)) {
      setSelectedRouteWrecks([...selectedRouteWrecks, wreckId]);
    }
  };

  const removeWreckFromRoute = (wreckId) => {
    setSelectedRouteWrecks(selectedRouteWrecks.filter(id => id !== wreckId));
  };

  const clearRoute = () => {
    setSelectedRouteWrecks([]);
    setRouteName('');
  };

  const saveRoute = async () => {
    if (!routeName.trim()) {
      alert('Please enter a route name');
      return;
    }
    if (selectedRouteWrecks.length === 0) {
      alert('Please add at least one wreck to the route');
      return;
    }

    try {
      const response = await fetch('http://localhost:3001/api/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: routeName,
          wreckIds: selectedRouteWrecks,
          userId: currentUser?.id || 'guest'
        })
      });

      if (response.ok) {
        alert(t.routeSaved);
        clearRoute();
        setRoutePlanningMode(false);
      } else {
        alert('Failed to save route');
      }
    } catch (error) {
      console.error('Save route error:', error);
      alert('Failed to save route');
    }
  };

  const exportRouteGPX = async () => {
    if (selectedRouteWrecks.length === 0) {
      alert('Please add at least one wreck to the route');
      return;
    }

    try {
      const routeWrecks = selectedRouteWrecks.map(id => wrecks.find(w => w.id === id)).filter(w => w);

      const response = await fetch('http://localhost:3001/api/export/gpx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wrecks: routeWrecks,
          name: routeName || 'My Dive Route',
          description: `Route with ${routeWrecks.length} waypoints`
        })
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${routeName || 'route'}.gpx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert('Failed to export route');
      }
    } catch (error) {
      console.error('Export route error:', error);
      alert('Failed to export route');
    }
  };

  const addExternalImage = async () => {
    if (!newExternalImage.url.trim()) {
      alert('Please enter an image URL');
      return;
    }

    try {
      new URL(newExternalImage.url);
    } catch {
      alert('Invalid URL');
      return;
    }

    const updatedExternalImages = [
      ...(selectedWreck.external_images || []),
      newExternalImage
    ];

    try {
      const response = await fetch(`http://localhost:3001/api/wrecks/${selectedWreck.id}/external-resources`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ externalImages: updatedExternalImages })
      });

      if (response.ok) {
        const data = await response.json();
        setSelectedWreck({ ...selectedWreck, external_images: updatedExternalImages });
        setNewExternalImage({ url: '', title: '', source: '' });
        setShowAddExternalImage(false);
      } else {
        alert('Failed to add external image');
      }
    } catch (error) {
      console.error('Add external image error:', error);
      alert('Failed to add external image');
    }
  };

  const addDocumentationLink = async () => {
    if (!newDocLink.url.trim()) {
      alert('Please enter a link URL');
      return;
    }

    try {
      new URL(newDocLink.url);
    } catch {
      alert('Invalid URL');
      return;
    }

    const updatedDocLinks = [
      ...(selectedWreck.documentation_links || []),
      newDocLink
    ];

    try {
      const response = await fetch(`http://localhost:3001/api/wrecks/${selectedWreck.id}/external-resources`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentationLinks: updatedDocLinks })
      });

      if (response.ok) {
        const data = await response.json();
        setSelectedWreck({ ...selectedWreck, documentation_links: updatedDocLinks });
        setNewDocLink({ url: '', title: '', type: 'article' });
        setShowAddDocLink(false);
      } else {
        alert('Failed to add documentation link');
      }
    } catch (error) {
      console.error('Add documentation link error:', error);
      alert('Failed to add documentation link');
    }
  };

  const removeExternalImage = async (index) => {
    const updatedExternalImages = selectedWreck.external_images.filter((_, i) => i !== index);

    try {
      const response = await fetch(`http://localhost:3001/api/wrecks/${selectedWreck.id}/external-resources`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ externalImages: updatedExternalImages })
      });

      if (response.ok) {
        setSelectedWreck({ ...selectedWreck, external_images: updatedExternalImages });
      }
    } catch (error) {
      console.error('Remove external image error:', error);
    }
  };

  const removeDocLink = async (index) => {
    const updatedDocLinks = selectedWreck.documentation_links.filter((_, i) => i !== index);

    try {
      const response = await fetch(`http://localhost:3001/api/wrecks/${selectedWreck.id}/external-resources`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentationLinks: updatedDocLinks })
      });

      if (response.ok) {
        setSelectedWreck({ ...selectedWreck, documentation_links: updatedDocLinks });
      }
    } catch (error) {
      console.error('Remove documentation link error:', error);
    }
  };

  // Parse depth from misc field - handles "depth = 25m", "depth = 25", "25m", "25"
  const parseDepth = (text) => {
    if (!text) return null;
    // Try "depth = Xm" or "depth = X" format
    const depthMatch = text.match(/depth\s*=\s*(\d+(?:\.\d+)?)\s*m?/i);
    if (depthMatch) return parseFloat(depthMatch[1]);
    // Try just number with optional m
    const numMatch = text.match(/^(\d+(?:\.\d+)?)\s*m?$/);
    if (numMatch) return parseFloat(numMatch[1]);
    return null;
  };

  // Parse year range from misc field
  const parseYearRange = (text) => {
    if (!text) return { yearStart: null, yearEnd: null };

    // Try "1800-talet" format (Swedish century notation)
    const taletMatch = text.match(/(\d{2})00-talet/i);
    if (taletMatch) {
      const century = parseInt(taletMatch[1]) * 100;
      return { yearStart: century, yearEnd: century + 99 };
    }

    // Try date range "1800-1899" or "1800 - 1899"
    const rangeMatch = text.match(/(\d{4})\s*[-–]\s*(\d{4})/);
    if (rangeMatch) {
      return { yearStart: parseInt(rangeMatch[1]), yearEnd: parseInt(rangeMatch[2]) };
    }

    // Try full date formats like "1943-05-15" or "15/05/1943"
    const fullDateMatch = text.match(/(\d{4})[-/]\d{1,2}[-/]\d{1,2}/) ||
                          text.match(/\d{1,2}[-/]\d{1,2}[-/](\d{4})/);
    if (fullDateMatch) {
      const year = parseInt(fullDateMatch[1]);
      return { yearStart: year, yearEnd: year };
    }

    // Try just a year "1943"
    const yearMatch = text.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
    if (yearMatch) {
      const year = parseInt(yearMatch[1]);
      return { yearStart: year, yearEnd: year };
    }

    return { yearStart: null, yearEnd: null };
  };

  const toggleStarred = (wreckId) => {
    const updatedWrecks = wrecks.map(wreck =>
      wreck.id === wreckId ? { ...wreck, starred: !wreck.starred } : wreck
    );
    setWrecks(updatedWrecks);
    if (selectedWreck && selectedWreck.id === wreckId) {
      setSelectedWreck({ ...selectedWreck, starred: !selectedWreck.starred });
    }
    // Persist starred IDs to localStorage
    const starredIds = updatedWrecks.filter(w => w.starred).map(w => w.id);
    localStorage.setItem('starredWrecks', JSON.stringify(starredIds));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file && selectedWreck) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const imageUrl = event.target.result;
        const newImage = { id: Date.now(), url: imageUrl, name: file.name };
        const updatedImages = [...(selectedWreck.images || []), newImage];
        const updatedWrecks = wrecks.map(wreck =>
          wreck.id === selectedWreck.id
            ? { ...wreck, images: updatedImages }
            : wreck
        );
        setWrecks(updatedWrecks);
        setSelectedWreck(prev => ({ ...prev, images: updatedImages }));
        // Persist images to localStorage
        const savedImages = JSON.parse(localStorage.getItem('wreckImages') || '{}');
        savedImages[selectedWreck.id] = updatedImages;
        localStorage.setItem('wreckImages', JSON.stringify(savedImages));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = (imageId) => {
    if (selectedWreck) {
      const updatedImages = selectedWreck.images.filter(img => img.id !== imageId);
      const updatedWrecks = wrecks.map(wreck =>
        wreck.id === selectedWreck.id
          ? { ...wreck, images: updatedImages }
          : wreck
      );
      setWrecks(updatedWrecks);
      setSelectedWreck(prev => ({ ...prev, images: updatedImages }));
      // Persist images to localStorage
      const savedImages = JSON.parse(localStorage.getItem('wreckImages') || '{}');
      savedImages[selectedWreck.id] = updatedImages;
      localStorage.setItem('wreckImages', JSON.stringify(savedImages));
    }
  };

  // GPS Functions
  const startLocationTracking = () => {
    if (!navigator.geolocation) {
      setLocationError('GPS not supported by browser');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setUserLocation({ latitude, longitude, accuracy });
        setLocationError(null);
        setTrackingLocation(true);
      },
      (error) => {
        let errorMessage = 'Unknown GPS error';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location unavailable';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timeout';
            break;
        }
        setLocationError(errorMessage);
        setTrackingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000
      }
    );

    setLocationWatchId(watchId);
  };

  const stopLocationTracking = () => {
    if (locationWatchId) {
      navigator.geolocation.clearWatch(locationWatchId);
      setLocationWatchId(null);
    }
    setUserLocation(null);
    setTrackingLocation(false);
    setLocationError(null);
  };

  const toggleLocation = () => {
    if (trackingLocation) {
      stopLocationTracking();
      localStorage.setItem('gpsEnabled', 'false');
    } else {
      startLocationTracking();
      localStorage.setItem('gpsEnabled', 'true');
    }
  };

  // Start GPS tracking on load if it was previously enabled
  useEffect(() => {
    if (gpsEnabledOnLoad) {
      startLocationTracking();
    }
  }, []);

  const calculateDistanceInMeters = (lat1, lon1, lat2, lon2) => {
    const R = 6371e3;
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  };

  const formatDistance = (meters) => {
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    } else {
      return `${(meters / 1000).toFixed(1)}km`;
    }
  };

  const handleLogin = () => {
    const user = usersData.find(
      u => u.username === loginForm.username && u.password === loginForm.password
    );
    if (user) {
      setCurrentUser({
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        groupId: user.groupId,
      });
      setLoginModalOpen(false);
      setLoginError('');
      setLoginForm({ username: '', password: '' });
    } else {
      setLoginError(t.loginError);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  const updateNoteVisibility = (wreckId, visibility) => {
    const updatedWrecks = wrecks.map(wreck =>
      wreck.id === wreckId ? { ...wreck, noteVisibility: visibility } : wreck
    );
    setWrecks(updatedWrecks);
    if (selectedWreck && selectedWreck.id === wreckId) {
      setSelectedWreck({ ...selectedWreck, noteVisibility: visibility });
    }
    // Persist visibility to localStorage
    const savedVisibility = JSON.parse(localStorage.getItem('wreckNoteVisibility') || '{}');
    savedVisibility[wreckId] = visibility;
    localStorage.setItem('wreckNoteVisibility', JSON.stringify(savedVisibility));
  };

  const exportData = () => {
    const exportObj = {
      exportDate: new Date().toISOString(),
      exportedBy: currentUser ? {
        userId: currentUser.id,
        username: currentUser.username,
        groupId: currentUser.groupId,
      } : null,
      settings: {
        theme,
        language,
        filter,
        currentView,
        mapLayer,
        gpsEnabled: trackingLocation,
        mapState: JSON.parse(localStorage.getItem('mapState') || 'null'),
      },
      wrecks: wrecks.map(wreck => ({
        ...wreck,
        yearStart: wreck.yearStart || null,
        yearEnd: wreck.yearEnd || null,
        depth: wreck.depth || null,
        starred: wreck.starred || false,
        userNote: wreck.userNote || '',
        noteVisibility: wreck.noteVisibility || 'private',
        images: wreck.images || [],
      })),
    };

    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shipwrecks-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportGPX = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/export/gpx', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          wrecks: wrecks.map(wreck => ({
            name: wreck.name,
            latitude: wreck.latitude,
            longitude: wreck.longitude,
            yearStart: wreck.yearStart,
            yearEnd: wreck.yearEnd,
            year: wreck.yearStart || wreck.year,
            depth: wreck.depth,
            description: wreck.description,
            miscellaneous: wreck.miscellaneous,
            userNote: wreck.userNote
          })),
          name: 'Swedish Shipwrecks',
          description: `Exported on ${new Date().toLocaleDateString()}`
        })
      });

      if (!response.ok) {
        throw new Error('GPX export failed');
      }

      const gpxContent = await response.text();
      const blob = new Blob([gpxContent], { type: 'application/gpx+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shipwrecks-${new Date().toISOString().split('T')[0]}.gpx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      logger.error('GPX export failed:', err);
      alert('Failed to export GPX file');
    }
  };

  const importGPX = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('http://localhost:3001/api/import/gpx', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        let errorMessage = 'GPX import failed';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (e) {
          errorMessage = `GPX import failed: ${response.status} ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const result = await response.json();
      const importedWrecks = result.wrecks || [];

      if (importedWrecks.length > 0) {
        // Generate IDs for imported wrecks
        const newWrecks = importedWrecks.map((wreck, index) => ({
          ...wreck,
          id: `gpx-${Date.now()}-${index}`,
          visibility: currentUser?.id ? 'private' : 'public',
          userId: currentUser?.id || null,
          groupId: currentUser?.groupId || null
        }));

        // Add to existing wrecks
        setWrecks(prev => [...prev, ...newWrecks]);
        logger.debug(`GPX import successful: ${newWrecks.length} waypoints imported`);
        alert(`GPX import successful! Imported ${newWrecks.length} waypoint(s).`);
      } else {
        logger.warn('GPX import: No waypoints found');
        alert('GPX import: No waypoints found in file.');
      }
    } catch (err) {
      logger.error('GPX import failed:', err);
      alert(err.message || 'Failed to import GPX file');
    }

    // Reset input
    e.target.value = '';
  };

  const resetAll = () => {
    if (window.confirm(t.resetConfirm)) {
      localStorage.clear();
      window.location.reload();
    }
  };

  const importData = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        // Parse JSON
        const importObj = JSON.parse(event.target.result);

        // Validate imported data
        const validationResult = validateImportData(importObj);

        if (!validationResult.valid) {
          logger.error('Import validation failed:', validationResult.errors);
          const errorMsg = validationResult.errors.slice(0, 5).join('\n');
          const remaining = validationResult.errors.length > 5 ? `\n... and ${validationResult.errors.length - 5} more errors` : '';
          alert(`Import validation failed:\n\n${errorMsg}${remaining}\n\nPlease check your import file.`);
          return;
        }

        const validatedData = validationResult.data;
        logger.info('Import validation successful');

        // Import settings
        if (validatedData.settings) {
          if (validatedData.settings.theme) setTheme(validatedData.settings.theme);
          if (validatedData.settings.language) setLanguage(validatedData.settings.language);
          if (validatedData.settings.filter) setFilter(validatedData.settings.filter);
          if (validatedData.settings.currentView) setCurrentView(validatedData.settings.currentView);
          if (validatedData.settings.mapLayer) setMapLayer(validatedData.settings.mapLayer);
          if (validatedData.settings.mapState) {
            localStorage.setItem('mapState', JSON.stringify(validatedData.settings.mapState));
          }
        }

        // Import wrecks data
        if (validatedData.wrecks && Array.isArray(validatedData.wrecks)) {
          const starredIds = [];
          const savedNotes = {};
          const savedEdits = {};
          const savedImages = {};
          const savedVisibility = {};

          const updatedWrecks = initialWrecksData.map(baseWreck => {
            const importedWreck = validatedData.wrecks.find(w => w.id === baseWreck.id);
            if (importedWreck) {
              if (importedWreck.starred) starredIds.push(baseWreck.id);
              if (importedWreck.userNote) savedNotes[baseWreck.id] = importedWreck.userNote;
              if (importedWreck.images?.length) savedImages[baseWreck.id] = importedWreck.images;
              if (importedWreck.noteVisibility) savedVisibility[baseWreck.id] = importedWreck.noteVisibility;

              // Save field edits
              const edits = {};
              ['name', 'yearStart', 'yearEnd', 'depth', 'latitude', 'longitude', 'description', 'miscellaneous'].forEach(field => {
                if (importedWreck[field] !== undefined && importedWreck[field] !== baseWreck[field]) {
                  edits[field] = importedWreck[field];
                }
              });
              if (Object.keys(edits).length) savedEdits[baseWreck.id] = edits;

              return {
                ...baseWreck,
                ...importedWreck,
              };
            }
            return baseWreck;
          });

          // Persist to localStorage
          localStorage.setItem('starredWrecks', JSON.stringify(starredIds));
          localStorage.setItem('wreckNotes', JSON.stringify(savedNotes));
          localStorage.setItem('wreckEdits', JSON.stringify(savedEdits));
          localStorage.setItem('wreckImages', JSON.stringify(savedImages));
          localStorage.setItem('wreckNoteVisibility', JSON.stringify(savedVisibility));

          setWrecks(updatedWrecks);

          alert(`Import successful! Imported ${validatedData.wrecks.length} wreck(s).`);
        }
      } catch (err) {
        logger.error('JSON import failed:', err);
        alert(`Import failed: ${err.message}\n\nPlease ensure the file is valid JSON.`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const importCsv = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        logger.debug('=== CSV IMPORT DEBUG ===');
        logger.debug('Raw text length:', text.length);
        logger.debug('First 500 chars:', text.substring(0, 500));

        const lines = text.split('\n').filter(line => line.trim());
        logger.debug('Number of lines:', lines.length);
        if (lines.length < 2) {
          logger.error('Less than 2 lines in CSV, aborting');
          alert('CSV file must have at least a header row and one data row.');
          return;
        }

        // Detect delimiter (comma or semicolon)
        const firstLine = lines[0];
        const commaCount = (firstLine.match(/,/g) || []).length;
        const semicolonCount = (firstLine.match(/;/g) || []).length;
        const delimiter = semicolonCount > commaCount ? ';' : ',';
        logger.debug('Detected delimiter:', delimiter, '(commas:', commaCount, 'semicolons:', semicolonCount, ')');

        // Parse header
        const header = lines[0].split(delimiter).map(h => h.trim().toLowerCase().replace(/"/g, ''));
        logger.debug('Parsed headers:', header);

        // Find column indices
        const cols = {
          name: header.findIndex(h => h === 'name' || h === 'namn'),
          latitude: header.findIndex(h => h === 'latitude' || h === 'lat'),
          longitude: header.findIndex(h => h === 'longitude' || h === 'lon' || h === 'lng'),
          year: header.findIndex(h => h === 'year' || h === 'år'),
          depth: header.findIndex(h => h === 'depth' || h === 'djup'),
          description: header.findIndex(h => h === 'description' || h === 'beskrivning'),
          miscellaneous: header.findIndex(h => h === 'miscellaneous' || h === 'misc' || h === 'övrigt'),
        };
        logger.debug('Column indices:', cols);

        // Parse CSV value (handle quoted values)
        const parseValue = (val) => {
          if (!val) return '';
          val = val.trim();
          if (val.startsWith('"') && val.endsWith('"')) {
            val = val.slice(1, -1).replace(/""/g, '"');
          }
          return val;
        };

        // Parse depth from value
        const parseDepthValue = (val) => {
          if (!val) return null;
          // Handle "depth = 25m", "depth = 25", "25m", "25"
          const depthMatch = val.match(/(?:depth\s*=\s*)?(\d+(?:\.\d+)?)\s*m?/i);
          return depthMatch ? parseFloat(depthMatch[1]) : null;
        };

        // Parse year range from value
        const parseYearValue = (val) => {
          if (!val) return { yearStart: null, yearEnd: null };

          // "1800-talet" format
          const taletMatch = val.match(/(\d{2})00-talet/i);
          if (taletMatch) {
            const century = parseInt(taletMatch[1]) * 100;
            return { yearStart: century, yearEnd: century + 99 };
          }

          // Range "1800-1899"
          const rangeMatch = val.match(/(\d{4})\s*[-–]\s*(\d{4})/);
          if (rangeMatch) {
            return { yearStart: parseInt(rangeMatch[1]), yearEnd: parseInt(rangeMatch[2]) };
          }

          // Single year
          const yearMatch = val.match(/\b(\d{4})\b/);
          if (yearMatch) {
            const year = parseInt(yearMatch[1]);
            return { yearStart: year, yearEnd: year };
          }

          return { yearStart: null, yearEnd: null };
        };

        // Parse data rows
        const newWrecks = [];
        const maxId = csvImportMode === 'append'
          ? Math.max(0, ...wrecks.map(w => w.id))
          : 0;

        // Helper to parse coordinate (handles N/S/E/W prefixes and both . and , as decimal separator)
        const parseCoord = (val) => {
          if (!val) return 0;
          let str = val.trim();
          let sign = 1;
          // Handle N/S/E/W prefixes or suffixes
          if (str.match(/^[Ss]/)) { sign = -1; str = str.substring(1); }
          else if (str.match(/[Ss]$/)) { sign = -1; str = str.slice(0, -1); }
          else if (str.match(/^[Ww]/)) { sign = -1; str = str.substring(1); }
          else if (str.match(/[Ww]$/)) { sign = -1; str = str.slice(0, -1); }
          else if (str.match(/^[NnEe]/)) { str = str.substring(1); }
          else if (str.match(/[NnEe]$/)) { str = str.slice(0, -1); }
          // Replace comma with dot for decimal separator
          const normalized = str.replace(',', '.');
          return (parseFloat(normalized) || 0) * sign;
        };

        for (let i = 1; i < lines.length; i++) {
          // Simple CSV parsing (handles basic quoted values)
          const values = [];
          let current = '';
          let inQuotes = false;
          for (const char of lines[i]) {
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === delimiter && !inQuotes) {
              values.push(current);
              current = '';
            } else {
              current += char;
            }
          }
          values.push(current);

          logger.debug(`Row ${i}:`, values);

          const name = cols.name >= 0 ? parseValue(values[cols.name]) : '';
          const latRaw = cols.latitude >= 0 ? parseValue(values[cols.latitude]) : '';
          const lonRaw = cols.longitude >= 0 ? parseValue(values[cols.longitude]) : '';
          const lat = parseCoord(latRaw);
          const lon = parseCoord(lonRaw);
          const misc = cols.miscellaneous >= 0 ? parseValue(values[cols.miscellaneous]) : '';
          const desc = cols.description >= 0 ? parseValue(values[cols.description]) : '';

          logger.debug(`  name="${name}" lat="${latRaw}"->${lat} lon="${lonRaw}"->${lon}`);

          // Parse depth - from depth column or from misc
          let depth = null;
          if (cols.depth >= 0) {
            depth = parseDepthValue(parseValue(values[cols.depth]));
          }
          if (!depth && misc) {
            depth = parseDepthValue(misc);
          }

          // Parse year - from year column or from misc
          let yearRange = { yearStart: null, yearEnd: null };
          if (cols.year >= 0) {
            yearRange = parseYearValue(parseValue(values[cols.year]));
          }
          if (!yearRange.yearStart && misc) {
            yearRange = parseYearValue(misc);
          }

          if (name || lat || lon) {
            const wreck = {
              id: maxId + i,
              name: name || t.unknown,
              latitude: lat || 0,
              longitude: lon || 0,
              yearStart: yearRange.yearStart,
              yearEnd: yearRange.yearEnd,
              depth,
              description: desc,
              miscellaneous: misc,
              userNote: '',
              noteVisibility: 'private',
              starred: false,
              images: [],
            };
            logger.debug(`  -> Adding wreck:`, wreck);
            newWrecks.push(wreck);
          } else {
            logger.debug(`  -> Skipping row (no name/lat/lon)`);
          }
        }

        logger.debug(`Total wrecks parsed: ${newWrecks.length}`);
        if (newWrecks.length > 0) {
          if (csvImportMode === 'replace') {
            setWrecks(newWrecks);
            // Clear localStorage for wrecks
            localStorage.removeItem('starredWrecks');
            localStorage.removeItem('wreckNotes');
            localStorage.removeItem('wreckEdits');
            localStorage.removeItem('wreckImages');
            localStorage.removeItem('wreckNoteVisibility');
          } else {
            setWrecks([...wrecks, ...newWrecks]);
          }
          setCsvImportModalOpen(false);
          alert(`CSV import successful! Imported ${newWrecks.length} wreck(s).`);
        } else {
          logger.warn('CSV import: No valid wrecks found');
          alert('CSV import: No valid wrecks found in file. Please check the format.');
        }
      } catch (err) {
        logger.error('CSV import failed:', err);
        alert(`CSV import failed: ${err.message}\n\nPlease check that the file is a valid CSV with the correct column headers.`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const MapView = () => {
    const mapRef = React.useRef(null);
    const markersRef = React.useRef([]);
    const clusterGroupRef = React.useRef(null);
    const currentLayerRef = React.useRef(null);
    const currentOverlayRef = React.useRef(null);
    const userMarkerRef = React.useRef(null);
    const accuracyCircleRef = React.useRef(null);
    const routePolylineRef = React.useRef(null);

    useEffect(() => {
      if (!leafletLoaded || !window.L || !mapRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      try {
        const savedMapState = JSON.parse(localStorage.getItem('mapState') || 'null');
        const initialCenter = savedMapState?.center || [62.0, 15.0];
        const initialZoom = savedMapState?.zoom || 5;

        mapInstanceRef.current = window.L.map(mapRef.current, {
          center: initialCenter,
          zoom: initialZoom,
          zoomControl: true,
          scrollWheelZoom: true
        });

        // Save map position and zoom on move/zoom
        mapInstanceRef.current.on('moveend', () => {
          const center = mapInstanceRef.current.getCenter();
          const zoom = mapInstanceRef.current.getZoom();
          localStorage.setItem('mapState', JSON.stringify({
            center: [center.lat, center.lng],
            zoom: zoom
          }));
        });

        const layerConfig = mapLayers[mapLayer];
        
        if (layerConfig.overlay && layerConfig.baseUrl) {
          currentLayerRef.current = window.L.tileLayer(layerConfig.baseUrl, {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
          }).addTo(mapInstanceRef.current);
          
          currentOverlayRef.current = window.L.tileLayer(layerConfig.url, {
            attribution: layerConfig.attribution,
            maxZoom: layerConfig.maxZoom
          }).addTo(mapInstanceRef.current);
        } else {
          currentLayerRef.current = window.L.tileLayer(layerConfig.url, {
            attribution: layerConfig.attribution,
            maxZoom: layerConfig.maxZoom
          }).addTo(mapInstanceRef.current);
        }

        const shipwreckIcon = window.L.divIcon({
          html: '<div style="background-color: #f97316; width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid white; box-shadow: 0 1px 4px rgba(0,0,0,0.4);"></div>',
          className: 'custom-shipwreck-marker',
          iconSize: [13, 13],
          iconAnchor: [6.5, 6.5]
        });

        // Remove existing cluster group
        if (clusterGroupRef.current) {
          mapInstanceRef.current.removeLayer(clusterGroupRef.current);
          clusterGroupRef.current = null;
        }

        // Clear existing markers
        markersRef.current.forEach(marker => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.removeLayer(marker);
          }
        });
        markersRef.current = [];

        // Create new cluster group with zoom 10 threshold and custom orange styling
        clusterGroupRef.current = window.L.markerClusterGroup({
          disableClusteringAtZoom: 10,
          maxClusterRadius: 80,
          spiderfyOnMaxZoom: true,
          showCoverageOnHover: false,
          zoomToBoundsOnClick: true,
          iconCreateFunction: function(cluster) {
            const count = cluster.getChildCount();
            return window.L.divIcon({
              html: `<div style="background: #f97316; color: white; border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 14px; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.4);">${count}</div>`,
              className: 'marker-cluster-custom',
              iconSize: [40, 40]
            });
          }
        });

        filteredWrecks.forEach(wreck => {
          const marker = window.L.marker([wreck.latitude, wreck.longitude], {
            icon: shipwreckIcon
          });
          
          const yearDisplay = formatYear(wreck.yearStart, wreck.yearEnd);
          const depthDisplay = wreck.depth ? `${wreck.depth}m` : '';
          marker.bindPopup(`
            <div style="min-width: 220px;">
              <h3 style="margin: 0 0 8px 0; font-weight: bold;">${wreck.name}</h3>
              <p style="margin: 0 0 4px 0; font-size: 13px; color: #666;">${t.yearSunk}: ${yearDisplay}${depthDisplay ? ` • ${t.depth}: ${depthDisplay}` : ''}</p>
              <p style="margin: 0; font-size: 12px; color: #888;">${wreck.description || ''}</p>
            </div>
          `);

          const distanceText = userLocation
            ? ` - ${formatDistance(calculateDistanceInMeters(userLocation.latitude, userLocation.longitude, wreck.latitude, wreck.longitude))}`
            : '';
          marker.bindTooltip(`${wreck.name} (${yearDisplay})${depthDisplay ? ` ${depthDisplay}` : ''}${distanceText}`, {
            direction: 'top',
            offset: [0, -5]
          });

          marker.on('click', () => {
            handleWreckClick(wreck);
          });

          // Add marker to cluster group instead of directly to map
          clusterGroupRef.current.addLayer(marker);
          markersRef.current.push(marker);
        });

        // Add cluster group to map
        mapInstanceRef.current.addLayer(clusterGroupRef.current);

        // Add user location marker
        if (userLocation) {
          if (userMarkerRef.current) {
            mapInstanceRef.current.removeLayer(userMarkerRef.current);
          }
          if (accuracyCircleRef.current) {
            mapInstanceRef.current.removeLayer(accuracyCircleRef.current);
          }

          const userIcon = window.L.divIcon({
            html: `
              <div style="position: relative; width: 20px; height: 20px;">
                <div style="
                  position: absolute;
                  width: 20px;
                  height: 20px;
                  background-color: #3b82f6;
                  border: 3px solid white;
                  border-radius: 50%;
                  box-shadow: 0 0 0 rgba(59, 130, 246, 0.4);
                  animation: pulse 2s infinite;
                "></div>
              </div>
              <style>
                @keyframes pulse {
                  0% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.7); }
                  70% { box-shadow: 0 0 0 10px rgba(59, 130, 246, 0); }
                  100% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0); }
                }
              </style>
            `,
            className: 'user-location-marker',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
          });

          userMarkerRef.current = window.L.marker(
            [userLocation.latitude, userLocation.longitude],
            { icon: userIcon }
          ).addTo(mapInstanceRef.current);

          accuracyCircleRef.current = window.L.circle(
            [userLocation.latitude, userLocation.longitude],
            {
              radius: userLocation.accuracy,
              color: '#3b82f6',
              fillColor: '#3b82f6',
              fillOpacity: 0.1,
              weight: 1
            }
          ).addTo(mapInstanceRef.current);

          userMarkerRef.current.bindPopup(`
            <div style="text-align: center;">
              <strong>Your Location</strong><br/>
              Accuracy: ±${Math.round(userLocation.accuracy)}m
            </div>
          `);
        }

        setTimeout(() => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.invalidateSize();
          }
        }, 100);

      } catch (error) {
        console.error('Error initializing map:', error);
      }
    }, [leafletLoaded, filteredWrecks, mapLayer, userLocation]);

    // Draw route polyline
    useEffect(() => {
      if (!mapInstanceRef.current || !window.L) return;

      // Remove existing polyline
      if (routePolylineRef.current) {
        mapInstanceRef.current.removeLayer(routePolylineRef.current);
        routePolylineRef.current = null;
      }

      // Draw new polyline if route planning is active and has wrecks
      if (routePlanningMode && selectedRouteWrecks.length > 0) {
        const coordinates = selectedRouteWrecks
          .map(wreckId => {
            const wreck = wrecks.find(w => w.id === wreckId);
            return wreck ? [wreck.latitude, wreck.longitude] : null;
          })
          .filter(coord => coord !== null);

        if (coordinates.length > 1) {
          routePolylineRef.current = window.L.polyline(coordinates, {
            color: '#f97316',
            weight: 3,
            opacity: 0.7,
            smoothFactor: 1
          }).addTo(mapInstanceRef.current);

          // Add popup showing total distance
          const totalDist = calculateTotalRouteDistance(selectedRouteWrecks);
          routePolylineRef.current.bindPopup(
            `<strong>${t.totalDistance}:</strong> ${totalDist.toFixed(2)} km`
          );
        }
      }
    }, [routePlanningMode, selectedRouteWrecks, wrecks]);

    useEffect(() => {
      return () => {
        if (mapInstanceRef.current) {
          if (userMarkerRef.current) {
            mapInstanceRef.current.removeLayer(userMarkerRef.current);
          }
          if (accuracyCircleRef.current) {
            mapInstanceRef.current.removeLayer(accuracyCircleRef.current);
          }
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }
      };
    }, []);

    // ResizeObserver to handle dynamic sizing
    useEffect(() => {
      if (!mapRef.current) return;

      const resizeObserver = new ResizeObserver(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
        }
      });

      resizeObserver.observe(mapRef.current);

      return () => {
        resizeObserver.disconnect();
      };
    }, [leafletLoaded]);

    if (!leafletLoaded) {
      return (
        <div className={`flex-1 h-full flex items-center justify-center`}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className={`${currentTheme.textSecondary}`}>Loading map...</p>
          </div>
        </div>
      );
    }

    return (
      <div className={`flex-1 overflow-hidden relative h-full`}>
        <div
          ref={mapRef}
          className="w-full h-full absolute inset-0"
        />
        
        {/* Layer selector - bottom left corner, toggleable with 'L' key */}
        {layerChooserVisible && (
          <div className={`absolute bottom-4 left-4 rounded-lg border ${currentTheme.border} shadow-xl p-3 z-[1000]`}
               style={{ backgroundColor: currentTheme.cardBg === 'bg-white' ? '#ffffff' : 
                                        currentTheme.cardBg === 'bg-gray-800' ? '#1f2937' :
                                        currentTheme.cardBg === 'bg-yellow-50' ? '#fefce8' :
                                        currentTheme.cardBg === 'bg-slate-700' ? '#334155' :
                                        currentTheme.cardBg === 'bg-stone-800' ? '#292524' : '#ffffff' }}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Map className={`w-4 h-4 ${currentTheme.text}`} />
                <span className={`text-xs font-semibold ${currentTheme.text}`}>Map Layers</span>
              </div>
              <button
                onClick={() => setLayerChooserVisible(false)}
                className={`p-1 rounded ${currentTheme.buttonSecondary}`}
                title="Close (M)"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-1">
              {Object.entries(mapLayers).map(([key, layer]) => {
                // Map layer keys to their keyboard shortcuts
                const shortcutMap = {
                  'osm': '1',
                  'lantmateriet': '2',
                  'navigation': '3',
                  'height': '4',
                  'satellite': '5'
                };
                const shortcut = shortcutMap[key] || '?';
                const isActive = (mapLayer === key);

                return (
                  <button
                    key={key}
                    onClick={() => setMapLayer(key)}
                    className={`w-full text-left px-2 py-1.5 rounded text-xs transition-all whitespace-nowrap flex items-center justify-between ${
                      isActive ? currentTheme.button : currentTheme.buttonSecondary
                    }`}
                  >
                    <span>{layer.name}</span>
                    <span className="ml-3 text-[10px] font-mono opacity-70">
                      {shortcut}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className={`mt-2 pt-2 border-t ${currentTheme.border}`}>
              <p className={`text-[10px] ${currentTheme.textSecondary} leading-tight`}>
                Press <kbd className="px-1 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-[9px]">M</kbd> to toggle
                <br/>
                Press <kbd className="px-1 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-[9px]">1-5</kbd> to switch layers
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  const ListView = () => (
    <div className={`flex-1 ${currentTheme.cardBg} rounded-lg border ${currentTheme.border} p-4 overflow-y-auto`}>
      <div className="space-y-4">
        {filteredWrecks.map(wreck => (
          <div
            key={wreck.id}
            onClick={() => handleWreckClick(wreck)}
            className={`p-4 border ${currentTheme.border} rounded-lg cursor-pointer hover:shadow-md transition-shadow`}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <h3 className={`font-bold ${currentTheme.text} text-lg`}>{wreck.name}</h3>
                <p className={`${currentTheme.textSecondary} text-sm mt-1`}>
                  {t.yearSunk}: {formatYear(wreck.yearStart, wreck.yearEnd)}
                  {wreck.depth && ` • ${t.depth}: ${formatDepth(wreck.depth)}`}
                </p>
                <p className={`${currentTheme.textSecondary} text-sm mt-2`}>{wreck.description}</p>
              </div>
              <div className="flex items-center space-x-2 ml-4">
                {wreck.starred && (
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" title="Starred" />
                )}
                {wreck.userNote && wreck.userNote.trim() !== '' && (
                  <div className={`w-3 h-3 ${currentTheme.accent} rounded-full`} title="Has notes"></div>
                )}
                {wreck.images && wreck.images.length > 0 && (
                  <div className="text-yellow-500 text-sm">📷</div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const NoteEditor = React.memo(({ initialValue, onSave, onCancel, colorMode, currentTheme, t }) => {
    const [localNoteText, setLocalNoteText] = useState(initialValue);

    return (
      <div className="space-y-2">
        <div data-color-mode={colorMode}>
          <MDEditor
            value={localNoteText}
            onChange={(value) => setLocalNoteText(value || '')}
            preview="edit"
            height={300}
            visibleDragbar={false}
            extraCommands={[]}
          />
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => onSave(localNoteText)}
            className={`px-3 py-1 rounded text-sm text-white ${currentTheme.button}`}
          >
            {t.save}
          </button>
          <button
            onClick={onCancel}
            className={`px-3 py-1 rounded text-sm ${currentTheme.buttonSecondary}`}
          >
            {t.cancel}
          </button>
        </div>
      </div>
    );
  });

  const Sidebar = () => (
    <div className={`sidebar w-96 ${currentTheme.cardBg} border-l ${currentTheme.border} p-6 overflow-y-auto`}>
      <div className="flex justify-between items-center mb-4">
        <h2 className={`text-xl font-bold ${currentTheme.text}`}>{t.wreckDetails}</h2>
        <div className="flex items-center space-x-2">
          {selectedWreck && (
            <>
              <button
                onClick={() => toggleStarred(selectedWreck.id)}
                className={`p-2 rounded-lg ${currentTheme.buttonSecondary}`}
                title={selectedWreck.starred ? t.removeFromFavorites : t.addToFavorites}
              >
                <Star className={`w-4 h-4 ${selectedWreck.starred ? 'fill-yellow-400 text-yellow-400' : ''}`} />
              </button>
              <button
                onClick={() => window.print()}
                className={`p-2 rounded-lg ${currentTheme.buttonSecondary}`}
                title={t.printWreckDetails}
              >
                <Printer className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            onClick={() => setSidebarOpen(false)}
            className={`p-2 rounded-lg ${currentTheme.buttonSecondary}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {selectedWreck && (
        <div className="space-y-4">
          {/* Name field */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className={`${currentTheme.textSecondary} text-xs`}>{t.name}</span>
              {editingField !== 'name' && (
                <button
                  onClick={() => startEditing('name', selectedWreck.name)}
                  className={`p-1 rounded ${currentTheme.buttonSecondary}`}
                  title="Edit name"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingField === 'name' ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={editValues.name || ''}
                  onChange={(e) => setEditValues({ ...editValues, name: e.target.value })}
                  className={`w-full p-2 border ${currentTheme.border} rounded-lg ${currentTheme.cardBg} ${currentTheme.text}`}
                />
                <div className="flex space-x-2">
                  <button onClick={() => saveField('name')} className={`px-3 py-1 rounded text-sm text-white ${currentTheme.button}`}>{t.save}</button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${currentTheme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <h3 className={`text-2xl font-bold ${currentTheme.text}`}>{selectedWreck.name || t.unknown}</h3>
            )}
          </div>

          {/* Year range field */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className={`${currentTheme.textSecondary} text-xs`}>{t.yearRange}</span>
              {editingField !== 'yearRange' && (
                <button
                  onClick={() => {
                    setEditingField('yearRange');
                    setEditValues({
                      ...editValues,
                      yearStart: selectedWreck.yearStart || '',
                      yearEnd: selectedWreck.yearEnd || ''
                    });
                  }}
                  className={`p-1 rounded ${currentTheme.buttonSecondary}`}
                  title="Edit year range"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingField === 'yearRange' ? (
              <div className="space-y-2">
                <div className="flex space-x-2">
                  <input
                    type="number"
                    min="1000"
                    max="9999"
                    value={editValues.yearStart || ''}
                    onChange={(e) => setEditValues({ ...editValues, yearStart: e.target.value })}
                    placeholder="1588 (4 digits)"
                    className={`flex-1 p-2 border ${currentTheme.border} rounded-lg ${currentTheme.cardBg} ${currentTheme.text}`}
                  />
                  <span className={`${currentTheme.text} self-center`}>–</span>
                  <input
                    type="number"
                    min="1000"
                    max="9999"
                    value={editValues.yearEnd || ''}
                    onChange={(e) => setEditValues({ ...editValues, yearEnd: e.target.value })}
                    placeholder="1628 (4 digits)"
                    className={`flex-1 p-2 border ${currentTheme.border} rounded-lg ${currentTheme.cardBg} ${currentTheme.text}`}
                  />
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      if (selectedWreck) {
                        // Validate years are 4 digits
                        let yearStart = null;
                        let yearEnd = null;

                        if (editValues.yearStart) {
                          const yearStartStr = String(editValues.yearStart);
                          if (/^\d{4}$/.test(yearStartStr)) {
                            yearStart = parseInt(editValues.yearStart);
                          } else {
                            alert('Year start must be exactly 4 digits (e.g., 1588)');
                            return;
                          }
                        }

                        if (editValues.yearEnd) {
                          const yearEndStr = String(editValues.yearEnd);
                          if (/^\d{4}$/.test(yearEndStr)) {
                            yearEnd = parseInt(editValues.yearEnd);
                          } else {
                            alert('Year end must be exactly 4 digits (e.g., 1628)');
                            return;
                          }
                        }

                        // If only yearStart provided, set yearEnd to same
                        if (yearStart && !yearEnd) {
                          yearEnd = yearStart;
                        }

                        const updatedWrecks = wrecks.map(wreck =>
                          wreck.id === selectedWreck.id ? { ...wreck, yearStart, yearEnd } : wreck
                        );
                        setWrecks(updatedWrecks);
                        setSelectedWreck({ ...selectedWreck, yearStart, yearEnd });
                        setEditingField(null);
                        const savedEdits = JSON.parse(localStorage.getItem('wreckEdits') || '{}');
                        if (!savedEdits[selectedWreck.id]) savedEdits[selectedWreck.id] = {};
                        savedEdits[selectedWreck.id].yearStart = yearStart;
                        savedEdits[selectedWreck.id].yearEnd = yearEnd;
                        localStorage.setItem('wreckEdits', JSON.stringify(savedEdits));
                      }
                    }}
                    className={`px-3 py-1 rounded text-sm text-white ${currentTheme.button}`}
                  >
                    {t.save}
                  </button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${currentTheme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <p className={`${currentTheme.text}`}>{formatYear(selectedWreck.yearStart, selectedWreck.yearEnd)}</p>
            )}
          </div>

          {/* Depth field */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className={`${currentTheme.textSecondary} text-xs`}>{t.depth}</span>
              {editingField !== 'depth' && (
                <button
                  onClick={() => startEditing('depth', selectedWreck.depth)}
                  className={`p-1 rounded ${currentTheme.buttonSecondary}`}
                  title="Edit depth"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingField === 'depth' ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    value={editValues.depth || ''}
                    onChange={(e) => setEditValues({ ...editValues, depth: e.target.value })}
                    placeholder="Depth in meters"
                    className={`flex-1 p-2 border ${currentTheme.border} rounded-lg ${currentTheme.cardBg} ${currentTheme.text}`}
                  />
                  <span className={`${currentTheme.textSecondary}`}>{t.depthMeters}</span>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      if (selectedWreck) {
                        const depth = editValues.depth ? parseFloat(editValues.depth) : null;
                        const updatedWrecks = wrecks.map(wreck =>
                          wreck.id === selectedWreck.id ? { ...wreck, depth } : wreck
                        );
                        setWrecks(updatedWrecks);
                        setSelectedWreck({ ...selectedWreck, depth });
                        setEditingField(null);
                        const savedEdits = JSON.parse(localStorage.getItem('wreckEdits') || '{}');
                        if (!savedEdits[selectedWreck.id]) savedEdits[selectedWreck.id] = {};
                        savedEdits[selectedWreck.id].depth = depth;
                        localStorage.setItem('wreckEdits', JSON.stringify(savedEdits));
                      }
                    }}
                    className={`px-3 py-1 rounded text-sm text-white ${currentTheme.button}`}
                  >
                    {t.save}
                  </button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${currentTheme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <div>
                <p className={`${currentTheme.text}`}>{formatDepth(selectedWreck.depth)}</p>
                {getDiveCertification(selectedWreck.depth) && (
                  <div className="mt-2">
                    <span className={`${currentTheme.textSecondary} text-xs`}>{t.certificationRequired}</span>
                    <div className={`mt-1 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getDiveCertification(selectedWreck.depth).bgColor} ${getDiveCertification(selectedWreck.depth).textColor}`}>
                      <span className="mr-2">{getDiveCertification(selectedWreck.depth).icon}</span>
                      {getDiveCertification(selectedWreck.depth).level}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Coordinates field */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className={`${currentTheme.textSecondary} text-xs`}>{t.coordinates}</span>
              <div className="flex items-center space-x-1">
                {editingField !== 'coordinates' && (
                  <button
                    onClick={() => {
                      setEditingField('coordinates');
                      setEditValues({
                        ...editValues,
                        latitude: selectedWreck.latitude,
                        longitude: selectedWreck.longitude
                      });
                    }}
                    className={`p-1 rounded ${currentTheme.buttonSecondary}`}
                    title="Edit coordinates"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                )}
                <button
                  onClick={copyCoordinates}
                  className={`flex items-center space-x-1 px-2 py-1 rounded text-xs ${currentTheme.buttonSecondary}`}
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedCoords ? t.copied : t.copy}</span>
                </button>
              </div>
            </div>
            {editingField === 'coordinates' ? (
              <div className="space-y-2">
                <div className="flex space-x-2">
                  <input
                    type="number"
                    step="any"
                    value={editValues.latitude || ''}
                    onChange={(e) => setEditValues({ ...editValues, latitude: e.target.value })}
                    placeholder="Latitude"
                    className={`flex-1 p-2 border ${currentTheme.border} rounded-lg ${currentTheme.cardBg} ${currentTheme.text}`}
                  />
                  <input
                    type="number"
                    step="any"
                    value={editValues.longitude || ''}
                    onChange={(e) => setEditValues({ ...editValues, longitude: e.target.value })}
                    placeholder="Longitude"
                    className={`flex-1 p-2 border ${currentTheme.border} rounded-lg ${currentTheme.cardBg} ${currentTheme.text}`}
                  />
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      if (selectedWreck) {
                        const lat = parseFloat(editValues.latitude) || 0;
                        const lng = parseFloat(editValues.longitude) || 0;
                        const updatedWrecks = wrecks.map(wreck =>
                          wreck.id === selectedWreck.id ? { ...wreck, latitude: lat, longitude: lng } : wreck
                        );
                        setWrecks(updatedWrecks);
                        setSelectedWreck({ ...selectedWreck, latitude: lat, longitude: lng });
                        setEditingField(null);
                        // Persist coordinates to localStorage
                        const savedEdits = JSON.parse(localStorage.getItem('wreckEdits') || '{}');
                        if (!savedEdits[selectedWreck.id]) savedEdits[selectedWreck.id] = {};
                        savedEdits[selectedWreck.id].latitude = lat;
                        savedEdits[selectedWreck.id].longitude = lng;
                        localStorage.setItem('wreckEdits', JSON.stringify(savedEdits));
                      }
                    }}
                    className={`px-3 py-1 rounded text-sm text-white ${currentTheme.button}`}
                  >
                    Save
                  </button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${currentTheme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <p className={`${currentTheme.text} text-sm font-mono`}>
                {selectedWreck.latitude}, {selectedWreck.longitude}
              </p>
            )}
          </div>

          {/* Weather Information */}
          <div>
            <h4 className={`font-semibold ${currentTheme.text} mb-2`}>{t.currentWeather}</h4>
            {weatherLoading ? (
              <p className={`${currentTheme.textSecondary} text-sm`}>Loading weather...</p>
            ) : weatherData ? (
              <div className={`${currentTheme.cardBg} border ${currentTheme.border} rounded-lg p-3 space-y-2`}>
                {weatherData.temperature !== null && (
                  <div className="flex justify-between items-center">
                    <span className={`${currentTheme.textSecondary} text-sm`}>{t.temperature}</span>
                    <span className={`${currentTheme.text} font-medium`}>{weatherData.temperature}°C</span>
                  </div>
                )}
                {weatherData.windSpeed !== null && (
                  <div className="flex justify-between items-center">
                    <span className={`${currentTheme.textSecondary} text-sm`}>{t.windSpeed}</span>
                    <span className={`${currentTheme.text} font-medium`}>
                      {weatherData.windSpeed} m/s
                      {weatherData.windDirection !== null && ` (${weatherData.windDirection}°)`}
                    </span>
                  </div>
                )}
                {weatherData.visibility !== null && (
                  <div className="flex justify-between items-center">
                    <span className={`${currentTheme.textSecondary} text-sm`}>{t.visibility}</span>
                    <span className={`${currentTheme.text} font-medium`}>{weatherData.visibility} km</span>
                  </div>
                )}
                {weatherData.cached && (
                  <p className={`${currentTheme.textSecondary} text-xs italic`}>
                    {weatherData.expired ? '⚠️ Data may be outdated' : 'Cached data'}
                  </p>
                )}
              </div>
            ) : (
              <p className={`${currentTheme.textSecondary} text-sm`}>{t.weatherUnavailable}</p>
            )}
          </div>

          {/* Tide Information */}
          <div>
            <h4 className={`font-semibold ${currentTheme.text} mb-2`}>{t.tideInfo}</h4>
            {tideLoading ? (
              <p className={`${currentTheme.textSecondary} text-sm`}>Loading tide data...</p>
            ) : tideData && tideData.available ? (
              <div className={`${currentTheme.cardBg} border ${currentTheme.border} rounded-lg p-3 space-y-2`}>
                <div className="flex justify-between items-center">
                  <span className={`${currentTheme.textSecondary} text-sm`}>{t.waterLevel}</span>
                  <span className={`${currentTheme.text} font-medium`}>
                    {tideData.waterLevel} {tideData.unit}
                  </span>
                </div>
                {tideData.station && (
                  <p className={`${currentTheme.textSecondary} text-xs`}>
                    Station: {tideData.station.name} ({tideData.station.distance} km away)
                  </p>
                )}
              </div>
            ) : (
              <p className={`${currentTheme.textSecondary} text-sm`}>
                {tideData?.message || 'Tide data unavailable'}
              </p>
            )}
          </div>

          {userLocation && (
            <div>
              <h4 className={`font-semibold ${currentTheme.text} mb-2`}>{t.distanceFromYou}</h4>
              <p className={`${currentTheme.textSecondary} text-sm`}>
                {formatDistance(
                  calculateDistanceInMeters(
                    userLocation.latitude,
                    userLocation.longitude,
                    selectedWreck.latitude,
                    selectedWreck.longitude
                  )
                )}
              </p>
            </div>
          )}

          {/* Description field */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <h4 className={`font-semibold ${currentTheme.text}`}>{t.description}</h4>
              {editingField !== 'description' && (
                <button
                  onClick={() => startEditing('description', selectedWreck.description)}
                  className={`p-1 rounded ${currentTheme.buttonSecondary}`}
                  title="Edit description"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingField === 'description' ? (
              <div className="space-y-2">
                <textarea
                  value={editValues.description || ''}
                  onChange={(e) => setEditValues({ ...editValues, description: e.target.value })}
                  className={`w-full h-24 p-2 border ${currentTheme.border} rounded-lg resize-none ${currentTheme.cardBg} ${currentTheme.text}`}
                />
                <div className="flex space-x-2">
                  <button onClick={() => saveField('description')} className={`px-3 py-1 rounded text-sm text-white ${currentTheme.button}`}>{t.save}</button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${currentTheme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <p className={`${currentTheme.textSecondary} text-sm`}>{selectedWreck.description || t.unknown}</p>
            )}
          </div>

          {/* Additional Info field */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <h4 className={`font-semibold ${currentTheme.text}`}>{t.additionalInfo}</h4>
              {editingField !== 'miscellaneous' && (
                <button
                  onClick={() => startEditing('miscellaneous', selectedWreck.miscellaneous)}
                  className={`p-1 rounded ${currentTheme.buttonSecondary}`}
                  title="Edit additional info"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingField === 'miscellaneous' ? (
              <div className="space-y-2">
                <textarea
                  value={editValues.miscellaneous || ''}
                  onChange={(e) => setEditValues({ ...editValues, miscellaneous: e.target.value })}
                  className={`w-full h-24 p-2 border ${currentTheme.border} rounded-lg resize-none ${currentTheme.cardBg} ${currentTheme.text}`}
                />
                <div className="flex space-x-2">
                  <button onClick={() => saveField('miscellaneous')} className={`px-3 py-1 rounded text-sm text-white ${currentTheme.button}`}>{t.save}</button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${currentTheme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <p className={`${currentTheme.textSecondary} text-sm`}>{selectedWreck.miscellaneous || t.unknown}</p>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <button
                onClick={() => setNotesExpanded(!notesExpanded)}
                className={`flex items-center space-x-2 ${currentTheme.text} hover:opacity-80`}
              >
                <h4 className="font-semibold">{t.myNotes}</h4>
                {notesExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {!editingNote && notesExpanded && (
                <button
                  onClick={() => setEditingNote(true)}
                  className={`flex items-center space-x-1 px-2 py-1 rounded text-xs ${currentTheme.buttonSecondary}`}
                >
                  <Edit2 className="w-3 h-3" />
                  <span>{t.edit}</span>
                </button>
              )}
            </div>

            {notesExpanded && (
              <>
                {editingNote ? (
                  <NoteEditor
                    initialValue={selectedWreck.userNote || ''}
                    onSave={saveNote}
                    onCancel={() => setEditingNote(false)}
                    colorMode={theme === 'dark' || theme === 'solarizedDark' || theme === 'solarizedGruvbox' ? 'dark' : 'light'}
                    currentTheme={currentTheme}
                    t={t}
                  />
                ) : (
                  <div className={`${currentTheme.textSecondary} text-sm min-h-[2rem] p-2 border ${currentTheme.border} rounded-lg`}>
                    {selectedWreck.userNote ? (
                      <div data-color-mode={theme === 'dark' || theme === 'solarizedDark' || theme === 'solarizedGruvbox' ? 'dark' : 'light'}>
                        <MDEditor.Markdown source={selectedWreck.userNote} />
                      </div>
                    ) : (
                      t.noNotes
                    )}
                  </div>
                )}
              </>
            )}

            {/* Note visibility selector */}
            <div className="flex items-center justify-between mt-2">
              <span className={`text-xs ${currentTheme.textSecondary}`}>{t.noteVisibility}</span>
              <div className="flex space-x-1">
                <button
                  onClick={() => updateNoteVisibility(selectedWreck.id, 'public')}
                  className={`p-1.5 rounded ${selectedWreck.noteVisibility === 'public' ? currentTheme.button : currentTheme.buttonSecondary}`}
                  title={t.public}
                >
                  <Eye className="w-3 h-3" />
                </button>
                <button
                  onClick={() => updateNoteVisibility(selectedWreck.id, 'group')}
                  className={`p-1.5 rounded ${selectedWreck.noteVisibility === 'group' ? currentTheme.button : currentTheme.buttonSecondary}`}
                  title={t.group}
                >
                  <Users className="w-3 h-3" />
                </button>
                <button
                  onClick={() => updateNoteVisibility(selectedWreck.id, 'private')}
                  className={`p-1.5 rounded ${selectedWreck.noteVisibility === 'private' ? currentTheme.button : currentTheme.buttonSecondary}`}
                  title={t.private}
                >
                  <Lock className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <h4 className={`font-semibold ${currentTheme.text}`}>{t.images}</h4>
              <label className={`flex items-center space-x-1 px-2 py-1 rounded text-xs cursor-pointer ${currentTheme.buttonSecondary}`}>
                <Upload className="w-3 h-3" />
                <span>{t.upload}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              {selectedWreck.images && selectedWreck.images.map(image => (
                <div key={image.id} className="relative group">
                  <img
                    src={image.url}
                    alt={image.name}
                    className="w-full h-20 object-cover rounded-lg border border-gray-300"
                  />
                  <button
                    onClick={() => removeImage(image.id)}
                    className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* External Images */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h4 className={`font-semibold ${currentTheme.text}`}>{t.externalImages}</h4>
              <button
                onClick={() => setShowAddExternalImage(!showAddExternalImage)}
                className={`px-2 py-1 rounded text-xs ${currentTheme.buttonSecondary}`}
              >
                {t.addExternalImage}
              </button>
            </div>

            {showAddExternalImage && (
              <div className={`mb-3 p-3 border ${currentTheme.border} rounded-lg space-y-2`}>
                <input
                  type="text"
                  placeholder={t.imageUrl}
                  value={newExternalImage.url}
                  onChange={(e) => setNewExternalImage({ ...newExternalImage, url: e.target.value })}
                  className={`w-full p-2 border ${currentTheme.border} rounded ${currentTheme.cardBg} ${currentTheme.text} text-sm`}
                />
                <input
                  type="text"
                  placeholder={t.imageTitle}
                  value={newExternalImage.title}
                  onChange={(e) => setNewExternalImage({ ...newExternalImage, title: e.target.value })}
                  className={`w-full p-2 border ${currentTheme.border} rounded ${currentTheme.cardBg} ${currentTheme.text} text-sm`}
                />
                <input
                  type="text"
                  placeholder={t.imageSource}
                  value={newExternalImage.source}
                  onChange={(e) => setNewExternalImage({ ...newExternalImage, source: e.target.value })}
                  className={`w-full p-2 border ${currentTheme.border} rounded ${currentTheme.cardBg} ${currentTheme.text} text-sm`}
                />
                <div className="flex space-x-2">
                  <button
                    onClick={addExternalImage}
                    className={`px-3 py-1 rounded text-sm text-white ${currentTheme.button}`}
                  >
                    {t.add}
                  </button>
                  <button
                    onClick={() => setShowAddExternalImage(false)}
                    className={`px-3 py-1 rounded text-sm ${currentTheme.buttonSecondary}`}
                  >
                    {t.cancel}
                  </button>
                </div>
              </div>
            )}

            {selectedWreck.external_images && selectedWreck.external_images.length > 0 && (
              <div className="space-y-2">
                {selectedWreck.external_images.map((img, index) => (
                  <div key={index} className={`p-2 border ${currentTheme.border} rounded group relative`}>
                    {img.url && (
                      <img
                        src={img.url}
                        alt={img.title || 'External image'}
                        className="w-full h-32 object-cover rounded mb-2"
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    )}
                    <p className={`text-sm font-medium ${currentTheme.text}`}>{img.title}</p>
                    {img.source && (
                      <p className={`text-xs ${currentTheme.textSecondary}`}>Source: {img.source}</p>
                    )}
                    <button
                      onClick={() => removeExternalImage(index)}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Documentation Links */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h4 className={`font-semibold ${currentTheme.text}`}>{t.documentation}</h4>
              <button
                onClick={() => setShowAddDocLink(!showAddDocLink)}
                className={`px-2 py-1 rounded text-xs ${currentTheme.buttonSecondary}`}
              >
                {t.addDocLink}
              </button>
            </div>

            {showAddDocLink && (
              <div className={`mb-3 p-3 border ${currentTheme.border} rounded-lg space-y-2`}>
                <input
                  type="text"
                  placeholder={t.linkUrl}
                  value={newDocLink.url}
                  onChange={(e) => setNewDocLink({ ...newDocLink, url: e.target.value })}
                  className={`w-full p-2 border ${currentTheme.border} rounded ${currentTheme.cardBg} ${currentTheme.text} text-sm`}
                />
                <input
                  type="text"
                  placeholder={t.linkTitle}
                  value={newDocLink.title}
                  onChange={(e) => setNewDocLink({ ...newDocLink, title: e.target.value })}
                  className={`w-full p-2 border ${currentTheme.border} rounded ${currentTheme.cardBg} ${currentTheme.text} text-sm`}
                />
                <select
                  value={newDocLink.type}
                  onChange={(e) => setNewDocLink({ ...newDocLink, type: e.target.value })}
                  className={`w-full p-2 border ${currentTheme.border} rounded ${currentTheme.cardBg} ${currentTheme.text} text-sm`}
                >
                  <option value="article">{t.article}</option>
                  <option value="video">{t.video}</option>
                  <option value="website">{t.website}</option>
                </select>
                <div className="flex space-x-2">
                  <button
                    onClick={addDocumentationLink}
                    className={`px-3 py-1 rounded text-sm text-white ${currentTheme.button}`}
                  >
                    {t.add}
                  </button>
                  <button
                    onClick={() => setShowAddDocLink(false)}
                    className={`px-3 py-1 rounded text-sm ${currentTheme.buttonSecondary}`}
                  >
                    {t.cancel}
                  </button>
                </div>
              </div>
            )}

            {selectedWreck.documentation_links && selectedWreck.documentation_links.length > 0 && (
              <div className="space-y-2">
                {selectedWreck.documentation_links.map((link, index) => (
                  <div key={index} className={`p-2 border ${currentTheme.border} rounded group relative`}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`text-sm font-medium ${currentTheme.text} hover:underline`}
                    >
                      {link.title || link.url}
                    </a>
                    <p className={`text-xs ${currentTheme.textSecondary} mt-1`}>
                      {link.type}
                    </p>
                    <button
                      onClick={() => removeDocLink(index)}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  // Show splash screen for 2 seconds
  if (showSplash) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-sky-900">
        <img
          src="/splash.webp"
          alt="Swedish Shipwreck Explorer"
          className="max-w-full max-h-[80vh] object-contain"
          onError={(e) => { e.target.style.display = 'none'; }}
        />
        <h1 className="text-4xl md:text-6xl font-bold text-white mt-4">
          {t.title}
        </h1>
        <p className="text-sky-200 mt-2 text-lg">Loading...</p>
      </div>
    );
  }

  return (
    <div className={`h-screen flex flex-col ${currentTheme.bg}`}>
      <header className={`${currentTheme.cardBg} border-b ${currentTheme.border} p-4 flex-shrink-0`}>
        <div className="flex justify-between items-center mb-3">
          <h1 className={`text-lg md:text-2xl font-bold ${currentTheme.text}`}>{t.title}</h1>

          {/* Desktop menu */}
          <div className="hidden md:flex items-center space-x-2">
            {/* Filter select */}
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className={`px-2 py-1 rounded-lg border text-sm ${currentTheme.border} ${currentTheme.cardBg} ${currentTheme.text}`}
            >
              <option value="all">{t.allWrecks}</option>
              <option value="starred">{t.starred}</option>
              <option value="withNotes">{t.withNotes}</option>
              <option value="withoutNotes">{t.withoutNotes}</option>
            </select>

            {/* Map/List toggle */}
            <div className="flex border rounded-lg overflow-hidden">
              <button
                onClick={() => setCurrentView('map')}
                className={`px-2 py-1 flex items-center ${
                  currentView === 'map' ? currentTheme.button + ' text-white' : currentTheme.buttonSecondary
                }`}
              >
                <Map className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentView('list')}
                className={`px-2 py-1 flex items-center ${
                  currentView === 'list' ? currentTheme.button + ' text-white' : currentTheme.buttonSecondary
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {/* Route Planning toggle */}
            <button
              onClick={() => setRoutePlanningMode(prev => !prev)}
              className={`px-3 py-1 rounded-lg border text-sm flex items-center space-x-1 ${
                routePlanningMode ? currentTheme.button + ' text-white' : currentTheme.buttonSecondary
              }`}
              title={t.routePlanning}
            >
              <MapPin className="w-4 h-4" />
              <span>{t.routePlanning}</span>
            </button>

            {/* More dropdown */}
            <div className="relative">
              <button
                onClick={() => setDesktopMoreOpen(prev => !prev)}
                className={`px-2 py-1 rounded-lg border flex items-center ${currentTheme.buttonSecondary}`}
                title="More options"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
              {desktopMoreOpen && (
                <div
                  className={`absolute right-0 top-full mt-1 w-56 rounded-lg border shadow-xl ${currentTheme.border} ${currentTheme.cardBg} z-[1000]`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-2 space-y-2">
                    {/* GPS */}
                    <button
                      onClick={() => { toggleLocation(); }}
                      className={`w-full px-2 py-1 rounded flex items-center space-x-2 text-sm ${
                        trackingLocation ? currentTheme.button + ' text-white' : currentTheme.buttonSecondary
                      }`}
                    >
                      {trackingLocation ? <Navigation className="w-4 h-4" /> : <NavigationOff className="w-4 h-4" />}
                      <span>{trackingLocation ? t.gpsOn : t.gps}</span>
                    </button>
                    {/* Layers */}
                    <button
                      onClick={() => { setLayerChooserVisible(prev => !prev); }}
                      className={`w-full px-2 py-1 rounded flex items-center space-x-2 text-sm ${
                        layerChooserVisible ? currentTheme.button + ' text-white' : currentTheme.buttonSecondary
                      }`}
                    >
                      <Map className="w-4 h-4" />
                      <span>{t.layers}</span>
                    </button>
                    <hr className={`${currentTheme.border}`} />
                    {/* Theme */}
                    <div className="flex items-center justify-between">
                      <span className={`text-sm ${currentTheme.textSecondary}`}>{t.theme}</span>
                      <select
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                        className={`px-2 py-1 rounded border text-sm ${currentTheme.border} ${currentTheme.cardBg} ${currentTheme.text}`}
                      >
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                        <option value="solarizedLight">Sol. Light</option>
                        <option value="solarizedDark">Sol. Dark</option>
                        <option value="solarizedGruvbox">Gruvbox</option>
                      </select>
                    </div>
                    {/* Language */}
                    <div className="flex items-center justify-between">
                      <span className={`text-sm ${currentTheme.textSecondary}`}>{t.language}</span>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className={`px-2 py-1 rounded border text-sm ${currentTheme.border} ${currentTheme.cardBg} ${currentTheme.text}`}
                      >
                        <option value="en">English</option>
                        <option value="sv">Svenska</option>
                      </select>
                    </div>
                    <hr className={`${currentTheme.border}`} />
                    {/* Export */}
                    <button
                      onClick={() => { exportData(); setDesktopMoreOpen(false); }}
                      className={`w-full px-2 py-1 rounded flex items-center space-x-2 text-sm ${currentTheme.buttonSecondary}`}
                    >
                      <Download className="w-4 h-4" />
                      <span>{t.export}</span>
                    </button>
                    {/* Export GPX */}
                    <button
                      onClick={() => { exportGPX(); setDesktopMoreOpen(false); }}
                      className={`w-full px-2 py-1 rounded flex items-center space-x-2 text-sm ${currentTheme.buttonSecondary}`}
                    >
                      <Download className="w-4 h-4" />
                      <span>{t.exportGpx}</span>
                    </button>
                    {/* Import JSON */}
                    <label className={`w-full px-2 py-1 rounded flex items-center space-x-2 text-sm cursor-pointer ${currentTheme.buttonSecondary}`}>
                      <UploadIcon className="w-4 h-4" />
                      <span>{t.import}</span>
                      <input type="file" accept=".json" onChange={(e) => { importData(e); setDesktopMoreOpen(false); }} className="hidden" />
                    </label>
                    {/* Import CSV */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        csvModalJustOpened.current = true;
                        setCsvImportModalOpen(true);
                        setDesktopMoreOpen(false);
                        setTimeout(() => { csvModalJustOpened.current = false; }, 300);
                      }}
                      className={`w-full px-2 py-1 rounded flex items-center space-x-2 text-sm ${currentTheme.buttonSecondary}`}
                    >
                      <UploadIcon className="w-4 h-4" />
                      <span>{t.importCsv}</span>
                    </button>
                    {/* Import GPX */}
                    <label className={`w-full px-2 py-1 rounded flex items-center space-x-2 text-sm cursor-pointer ${currentTheme.buttonSecondary}`}>
                      <UploadIcon className="w-4 h-4" />
                      <span>{t.importGpx}</span>
                      <input type="file" accept=".gpx,.xml" onChange={(e) => { importGPX(e); setDesktopMoreOpen(false); }} className="hidden" />
                    </label>
                    <hr className={`${currentTheme.border}`} />
                    {/* Login/Logout */}
                    {currentUser ? (
                      <button
                        onClick={() => { handleLogout(); setDesktopMoreOpen(false); }}
                        className={`w-full px-2 py-1 rounded flex items-center space-x-2 text-sm ${currentTheme.buttonSecondary}`}
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{currentUser.displayName}</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => { setLoginModalOpen(true); setDesktopMoreOpen(false); }}
                        className={`w-full px-2 py-1 rounded flex items-center space-x-2 text-sm ${currentTheme.buttonSecondary}`}
                      >
                        <LogIn className="w-4 h-4" />
                        <span>{t.login}</span>
                      </button>
                    )}
                    {/* Reset */}
                    <button
                      onClick={() => { resetAll(); setDesktopMoreOpen(false); }}
                      className={`w-full px-2 py-1 rounded flex items-center space-x-2 text-sm text-red-600 hover:bg-red-100`}
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>{t.resetAll}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Backdrop to close desktop more menu */}
          {desktopMoreOpen && (
            <div className="fixed inset-0 z-[999]" onClick={() => setDesktopMoreOpen(false)} />
          )}

          {/* Mobile buttons */}
          <div className="md:hidden flex items-center space-x-2">
            <button
              onClick={() => {
                setMobileSearchOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 100);
              }}
              className={`p-2 rounded-lg ${currentTheme.cardBg} ${currentTheme.text} border ${currentTheme.border}`}
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(prev => !prev)}
              className={`p-2 rounded-lg ${currentTheme.cardBg} ${currentTheme.text} border ${currentTheme.border}`}
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className={`md:hidden mb-3 p-3 rounded-lg border ${currentTheme.border} space-y-3`}>
            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>{t.gps}</span>
              <button
                onClick={() => { toggleLocation(); }}
                className={`px-3 py-1 rounded-lg border flex items-center space-x-2 ${
                  trackingLocation
                    ? `${currentTheme.button} text-white`
                    : `${currentTheme.buttonSecondary}`
                }`}
              >
                {trackingLocation ? <Navigation className="w-4 h-4" /> : <NavigationOff className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>{t.layers}</span>
              <button
                onClick={() => setLayerChooserVisible(prev => !prev)}
                className={`px-3 py-1 rounded-lg border flex items-center space-x-2 ${
                  layerChooserVisible ? `${currentTheme.button} text-white` : `${currentTheme.buttonSecondary}`
                }`}
              >
                <Map className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>{t.theme}</span>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className={`px-2 py-1 rounded-lg border ${currentTheme.border} ${currentTheme.cardBg} ${currentTheme.text} text-sm`}
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="solarizedLight">Solarized Light</option>
                <option value="solarizedDark">Solarized Dark</option>
                <option value="solarizedGruvbox">Solarized Gruvbox</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>{t.filter}</span>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className={`px-2 py-1 rounded-lg border ${currentTheme.border} ${currentTheme.cardBg} ${currentTheme.text} text-sm`}
              >
                <option value="all">{t.allWrecks}</option>
                <option value="starred">{t.starred}</option>
                <option value="withNotes">{t.withNotes}</option>
                <option value="withoutNotes">{t.withoutNotes}</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>{t.language}</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className={`px-2 py-1 rounded-lg border ${currentTheme.border} ${currentTheme.cardBg} ${currentTheme.text} text-sm`}
              >
                <option value="en">English</option>
                <option value="sv">Svenska</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>{t.export}</span>
              <button
                onClick={exportData}
                className={`px-3 py-1 rounded-lg flex items-center space-x-2 ${currentTheme.buttonSecondary}`}
              >
                <Download className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>{t.import}</span>
              <label
                className={`px-3 py-1 rounded-lg flex items-center space-x-2 cursor-pointer ${currentTheme.buttonSecondary}`}
              >
                <UploadIcon className="w-4 h-4" />
                <input type="file" accept=".json" onChange={importData} className="hidden" />
              </label>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>{t.exportGpx}</span>
              <button
                onClick={exportGPX}
                className={`px-3 py-1 rounded-lg flex items-center space-x-2 ${currentTheme.buttonSecondary}`}
              >
                <Download className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>{t.importGpx}</span>
              <label
                className={`px-3 py-1 rounded-lg flex items-center space-x-2 cursor-pointer ${currentTheme.buttonSecondary}`}
              >
                <UploadIcon className="w-4 h-4" />
                <input type="file" accept=".gpx,.xml" onChange={importGPX} className="hidden" />
              </label>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>{t.importCsv}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  csvModalJustOpened.current = true;
                  setCsvImportModalOpen(true);
                  setTimeout(() => { csvModalJustOpened.current = false; }, 300);
                }}
                className={`px-3 py-1 rounded-lg flex items-center space-x-2 ${currentTheme.buttonSecondary}`}
              >
                <UploadIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm text-red-600`}>{t.resetAll}</span>
              <button
                onClick={resetAll}
                className={`px-3 py-1 rounded-lg flex items-center space-x-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>
                {currentUser ? t.loggedInAs : t.login}
              </span>
              {currentUser ? (
                <button
                  onClick={handleLogout}
                  className={`px-3 py-1 rounded-lg flex items-center space-x-2 ${currentTheme.buttonSecondary}`}
                >
                  <LogOut className="w-4 h-4" />
                  <span className="text-sm">{currentUser.displayName}</span>
                </button>
              ) : (
                <button
                  onClick={() => setLoginModalOpen(true)}
                  className={`px-3 py-1 rounded-lg flex items-center space-x-2 ${currentTheme.buttonSecondary}`}
                >
                  <LogIn className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between">
              <span className={`text-sm ${currentTheme.textSecondary}`}>{t.view}</span>
              <div className="flex border rounded-lg overflow-hidden">
                <button
                  onClick={() => setCurrentView('map')}
                  className={`px-3 py-1 flex items-center space-x-1 ${
                    currentView === 'map' ? currentTheme.button + ' text-white' : currentTheme.buttonSecondary
                  }`}
                >
                  <Map className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentView('list')}
                  className={`px-3 py-1 flex items-center space-x-1 ${
                    currentView === 'list' ? currentTheme.button + ' text-white' : currentTheme.buttonSecondary
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Search box */}
        <div className="flex items-center space-x-2">
          {/* Search input (always visible on desktop, expandable on mobile) */}
          <div className={`${mobileSearchOpen ? 'flex' : 'hidden'} md:flex flex-1 relative`}>
            <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${currentTheme.textSecondary}`} />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onBlur={() => {
                if (!searchQuery) setMobileSearchOpen(false);
              }}
              placeholder={t.search}
              className={`w-full pl-10 pr-10 py-2 rounded-lg border ${currentTheme.border} ${currentTheme.cardBg} ${currentTheme.text} placeholder-gray-400 dark:placeholder-gray-500`}
            />
            <button
              onClick={() => {
                setSearchQuery('');
                setMobileSearchOpen(false);
              }}
              className={`absolute right-3 top-1/2 transform -translate-y-1/2 ${currentTheme.textSecondary}`}
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Wreck count (hidden on mobile when search is open) */}
          <div className={`text-sm ${currentTheme.textSecondary} whitespace-nowrap ${mobileSearchOpen ? 'hidden' : 'hidden sm:block'}`}>
            {filteredWrecks.length} {filteredWrecks.length === 1 ? t.wreck : t.wrecks}
          </div>
        </div>
      </header>

      {locationError && (
        <div className="fixed bottom-4 right-4 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg z-50">
          {locationError}
        </div>
      )}

      {helpVisible && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[2000]" onClick={() => setHelpVisible(false)}>
          <div className={`${currentTheme.cardBg} ${currentTheme.text} rounded-lg shadow-xl p-6 max-w-md mx-4`} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{t.keyboardShortcuts}</h2>
              <button onClick={() => setHelpVisible(false)} className={`p-1 rounded ${currentTheme.buttonSecondary}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <h3 className="font-semibold mb-1">{t.navigation}</h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 ${currentTheme.textSecondary}">
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">h</kbd> {t.panLeft}</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">l</kbd> {t.panRight}</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">k</kbd> {t.panUp}</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">j</kbd> {t.panDown}</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">+</kbd> {t.zoomIn}</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">-</kbd> {t.zoomOut}</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">g</kbd> {t.goToGps}</span>
                </div>
              </div>
              <div>
                <h3 className="font-semibold mb-1">{t.mapLayers}</h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">m</kbd> {t.toggleLayers}</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">1</kbd> OpenStreetMap</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">2</kbd> Lantmäteriet</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">3</kbd> {t.navigation}</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">4</kbd> Terrain</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">5</kbd> Satellite</span>
                </div>
              </div>
              <div>
                <h3 className="font-semibold mb-1">{t.general}</h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">/</kbd> {t.searchKey}</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">?</kbd> {t.thisHelp}</span>
                  <span><kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">Esc</kbd> {t.closeOverlay}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {loginModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[2000]" onClick={() => setLoginModalOpen(false)}>
          <div className={`${currentTheme.cardBg} ${currentTheme.text} rounded-lg shadow-xl p-6 w-80 mx-4`} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{t.login}</h2>
              <button onClick={() => setLoginModalOpen(false)} className={`p-1 rounded ${currentTheme.buttonSecondary}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className={`block text-sm ${currentTheme.textSecondary} mb-1`}>{t.username}</label>
                <input
                  type="text"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  className={`w-full p-2 border ${currentTheme.border} rounded-lg ${currentTheme.cardBg} ${currentTheme.text}`}
                  autoFocus
                />
              </div>
              <div>
                <label className={`block text-sm ${currentTheme.textSecondary} mb-1`}>{t.password}</label>
                <input
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                  className={`w-full p-2 border ${currentTheme.border} rounded-lg ${currentTheme.cardBg} ${currentTheme.text}`}
                />
              </div>
              {loginError && (
                <p className="text-red-500 text-sm">{loginError}</p>
              )}
              <button
                onClick={handleLogin}
                className={`w-full py-2 rounded-lg ${currentTheme.button}`}
              >
                {t.login}
              </button>
            </div>
          </div>
        </div>
      )}

      {csvImportModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[2000]" onClick={() => { if (!csvModalJustOpened.current) setCsvImportModalOpen(false); }}>
          <div className={`${currentTheme.cardBg} ${currentTheme.text} rounded-lg shadow-xl p-6 w-80 mx-4`} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{t.importCsv}</h2>
              <button onClick={() => setCsvImportModalOpen(false)} className={`p-1 rounded ${currentTheme.buttonSecondary}`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className={`block text-sm ${currentTheme.textSecondary} mb-2`}>{t.csvImportMode}</label>
                <div className="space-y-2">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="csvMode"
                      value="append"
                      checked={csvImportMode === 'append'}
                      onChange={(e) => setCsvImportMode(e.target.value)}
                      className="text-sky-600"
                    />
                    <span className="text-sm">{t.appendToDb}</span>
                  </label>
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="radio"
                      name="csvMode"
                      value="replace"
                      checked={csvImportMode === 'replace'}
                      onChange={(e) => setCsvImportMode(e.target.value)}
                      className="text-sky-600"
                    />
                    <span className="text-sm">{t.replaceAll}</span>
                  </label>
                </div>
              </div>
              <label
                className={`w-full py-2 rounded-lg flex items-center justify-center space-x-2 cursor-pointer ${currentTheme.button}`}
              >
                <UploadIcon className="w-4 h-4" />
                <span>{t.selectCsvFile}</span>
                <input type="file" accept=".csv" onChange={importCsv} className="hidden" />
              </label>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <div className={`flex-1 flex flex-col ${currentView === 'list' ? 'p-4' : ''} relative`}>
          {currentView === 'map' ? <MapView /> : <ListView />}

          {/* Route Planning Panel */}
          {routePlanningMode && currentView === 'map' && (
            <div className={`absolute bottom-4 left-4 w-80 ${currentTheme.cardBg} border ${currentTheme.border} rounded-lg shadow-xl p-4 z-[1000]`}>
              <div className="flex justify-between items-center mb-3">
                <h3 className={`font-bold ${currentTheme.text}`}>{t.routePlanning}</h3>
                <button
                  onClick={() => setRoutePlanningMode(false)}
                  className={`p-1 rounded ${currentTheme.buttonSecondary}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                {/* Route Name Input */}
                <div>
                  <label className={`text-xs ${currentTheme.textSecondary}`}>{t.routeName}</label>
                  <input
                    type="text"
                    value={routeName}
                    onChange={(e) => setRouteName(e.target.value)}
                    placeholder="My Dive Route"
                    className={`w-full mt-1 p-2 border ${currentTheme.border} rounded-lg ${currentTheme.cardBg} ${currentTheme.text}`}
                  />
                </div>

                {/* Selected Wrecks List */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className={`text-xs ${currentTheme.textSecondary}`}>
                      Wrecks: {selectedRouteWrecks.length}
                    </span>
                    {selectedRouteWrecks.length > 0 && (
                      <span className={`text-xs ${currentTheme.textSecondary}`}>
                        {t.totalDistance}: {calculateTotalRouteDistance(selectedRouteWrecks).toFixed(2)} km
                      </span>
                    )}
                  </div>

                  {selectedRouteWrecks.length > 0 && (
                    <div className={`max-h-32 overflow-y-auto space-y-1 p-2 border ${currentTheme.border} rounded`}>
                      {selectedRouteWrecks.map((wreckId, index) => {
                        const wreck = wrecks.find(w => w.id === wreckId);
                        return wreck ? (
                          <div key={wreckId} className="flex justify-between items-center text-sm">
                            <span className={currentTheme.text}>{index + 1}. {wreck.name}</span>
                            <button
                              onClick={() => removeWreckFromRoute(wreckId)}
                              className={`p-1 rounded ${currentTheme.buttonSecondary}`}
                              title={t.removeFromRoute}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="space-y-2">
                  {selectedRouteWrecks.length >= 2 && (
                    <button
                      onClick={optimizeRouteOrder}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${currentTheme.buttonSecondary}`}
                    >
                      {t.optimizeRoute}
                    </button>
                  )}

                  {selectedRouteWrecks.length > 0 && (
                    <>
                      <button
                        onClick={saveRoute}
                        className={`w-full px-3 py-2 rounded-lg text-sm text-white ${currentTheme.button}`}
                      >
                        {t.saveRoute}
                      </button>

                      <button
                        onClick={exportRouteGPX}
                        className={`w-full px-3 py-2 rounded-lg text-sm ${currentTheme.buttonSecondary}`}
                      >
                        {t.exportRouteGPX}
                      </button>

                      <button
                        onClick={clearRoute}
                        className={`w-full px-3 py-2 rounded-lg text-sm ${currentTheme.buttonSecondary}`}
                      >
                        {t.clearRoute}
                      </button>
                    </>
                  )}
                </div>

                {/* Instructions */}
                {selectedRouteWrecks.length === 0 && (
                  <p className={`text-xs ${currentTheme.textSecondary} italic`}>
                    Click wrecks on the map to add them to your route
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {sidebarOpen && <Sidebar />}
      </div>
    </div>
  );
};

export default ShipwreckExplorer;
