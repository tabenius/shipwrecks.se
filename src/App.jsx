import React, { useState, useEffect } from 'react';
import { MapPin, List, Map, Copy, Edit2, Upload, X, Navigation, NavigationOff, Search, Star, Menu, Download, Upload as UploadIcon, LogIn, LogOut, Eye, Users, Lock } from 'lucide-react';
import initialWrecksData from './data/wrecks.json';
import mapLayersConfig from './data/map-layers.json';
import themesConfig from './data/themes.json';
import usersData from './data/users.json';

const ShipwreckExplorer = () => {
  const [currentView, setCurrentView] = useState(() => localStorage.getItem('currentView') || 'map');
  const [selectedWreck, setSelectedWreck] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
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
    }
  };

  const t = translations[language] || translations.en;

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
  const [editingNote, setEditingNote] = useState(false);
  const [noteText, setNoteText] = useState('');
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
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const searchInputRef = React.useRef(null);
  const mapInstanceRef = React.useRef(null);

  // Persist user session
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('currentUser');
    }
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
    return initialWrecksData.map(wreck => ({
      ...wreck,
      starred: starredIds.includes(wreck.id),
      userNote: savedNotes[wreck.id] || wreck.userNote || '',
      noteVisibility: savedVisibility[wreck.id] || 'private',
      images: savedImages[wreck.id] || wreck.images || [],
      ...savedEdits[wreck.id]
    }));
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
    setSelectedWreck(wreck);
    setSidebarOpen(true);
    setEditingNote(false);
    setNoteText(wreck.userNote || '');
    setEditingField(null);
    setEditValues({});
  };

  const copyCoordinates = () => {
    if (selectedWreck) {
      const coords = `${selectedWreck.latitude}, ${selectedWreck.longitude}`;
      navigator.clipboard.writeText(coords);
      setCopiedCoords(true);
      setTimeout(() => setCopiedCoords(false), 2000);
    }
  };

  const saveNote = () => {
    if (selectedWreck) {
      const updatedWrecks = wrecks.map(wreck =>
        wreck.id === selectedWreck.id ? { ...wreck, userNote: noteText } : wreck
      );
      setWrecks(updatedWrecks);
      setSelectedWreck({ ...selectedWreck, userNote: noteText });
      setEditingNote(false);
      // Persist notes to localStorage
      const savedNotes = JSON.parse(localStorage.getItem('wreckNotes') || '{}');
      savedNotes[selectedWreck.id] = noteText;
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

  const formatYear = (year) => {
    if (year === null || year === undefined || year === '') {
      return t.unknown;
    }
    return year;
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

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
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

  const importData = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importObj = JSON.parse(event.target.result);

        // Import settings
        if (importObj.settings) {
          if (importObj.settings.theme) setTheme(importObj.settings.theme);
          if (importObj.settings.language) setLanguage(importObj.settings.language);
          if (importObj.settings.filter) setFilter(importObj.settings.filter);
          if (importObj.settings.currentView) setCurrentView(importObj.settings.currentView);
          if (importObj.settings.mapLayer) setMapLayer(importObj.settings.mapLayer);
          if (importObj.settings.mapState) {
            localStorage.setItem('mapState', JSON.stringify(importObj.settings.mapState));
          }
        }

        // Import wrecks data
        if (importObj.wrecks && Array.isArray(importObj.wrecks)) {
          const starredIds = [];
          const savedNotes = {};
          const savedEdits = {};
          const savedImages = {};
          const savedVisibility = {};

          const updatedWrecks = initialWrecksData.map(baseWreck => {
            const importedWreck = importObj.wrecks.find(w => w.id === baseWreck.id);
            if (importedWreck) {
              if (importedWreck.starred) starredIds.push(baseWreck.id);
              if (importedWreck.userNote) savedNotes[baseWreck.id] = importedWreck.userNote;
              if (importedWreck.images?.length) savedImages[baseWreck.id] = importedWreck.images;
              if (importedWreck.noteVisibility) savedVisibility[baseWreck.id] = importedWreck.noteVisibility;

              // Save field edits
              const edits = {};
              ['name', 'year', 'latitude', 'longitude', 'description', 'miscellaneous'].forEach(field => {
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
        }
      } catch (err) {
        console.error('Import failed:', err);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const MapView = () => {
    const mapRef = React.useRef(null);
    const markersRef = React.useRef([]);
    const currentLayerRef = React.useRef(null);
    const currentOverlayRef = React.useRef(null);
    const userMarkerRef = React.useRef(null);
    const accuracyCircleRef = React.useRef(null);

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

        markersRef.current.forEach(marker => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.removeLayer(marker);
          }
        });
        markersRef.current = [];

        filteredWrecks.forEach(wreck => {
          const marker = window.L.marker([wreck.latitude, wreck.longitude], {
            icon: shipwreckIcon
          }).addTo(mapInstanceRef.current);
          
          marker.bindPopup(`
            <div style="min-width: 220px;">
              <h3 style="margin: 0 0 8px 0; font-weight: bold;">${wreck.name}</h3>
              <p style="margin: 0 0 4px 0; font-size: 13px; color: #666;">Year: ${wreck.year ?? t.unknown}</p>
              <p style="margin: 0; font-size: 12px; color: #888;">${wreck.description || ''}</p>
            </div>
          `);

          const distanceText = userLocation
            ? ` - ${formatDistance(calculateDistance(userLocation.latitude, userLocation.longitude, wreck.latitude, wreck.longitude))}`
            : '';
          marker.bindTooltip(`${wreck.name} (${wreck.year ?? t.unknown})${distanceText}`, {
            direction: 'top',
            offset: [0, -5]
          });

          marker.on('click', () => {
            handleWreckClick(wreck);
          });
          
          markersRef.current.push(marker);
        });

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

          mapInstanceRef.current.setView(
            [userLocation.latitude, userLocation.longitude],
            Math.max(mapInstanceRef.current.getZoom(), 10)
          );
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
                <p className={`${currentTheme.textSecondary} text-sm mt-1`}>Year: {wreck.year ?? t.unknown}</p>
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

  const Sidebar = () => (
    <div className={`w-96 ${currentTheme.cardBg} border-l ${currentTheme.border} p-6 overflow-y-auto`}>
      <div className="flex justify-between items-center mb-4">
        <h2 className={`text-xl font-bold ${currentTheme.text}`}>{t.wreckDetails}</h2>
        <div className="flex items-center space-x-2">
          {selectedWreck && (
            <button
              onClick={() => toggleStarred(selectedWreck.id)}
              className={`p-2 rounded-lg ${currentTheme.buttonSecondary}`}
              title={selectedWreck.starred ? t.removeFromFavorites : t.addToFavorites}
            >
              <Star className={`w-4 h-4 ${selectedWreck.starred ? 'fill-yellow-400 text-yellow-400' : ''}`} />
            </button>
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

          {/* Year field */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className={`${currentTheme.textSecondary} text-xs`}>{t.yearSunk}</span>
              {editingField !== 'year' && (
                <button
                  onClick={() => startEditing('year', selectedWreck.year)}
                  className={`p-1 rounded ${currentTheme.buttonSecondary}`}
                  title="Edit year"
                >
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingField === 'year' ? (
              <div className="space-y-2">
                <input
                  type="number"
                  value={editValues.year || ''}
                  onChange={(e) => setEditValues({ ...editValues, year: e.target.value })}
                  placeholder="Enter year or leave empty for unknown"
                  className={`w-full p-2 border ${currentTheme.border} rounded-lg ${currentTheme.cardBg} ${currentTheme.text}`}
                />
                <div className="flex space-x-2">
                  <button onClick={() => saveField('year')} className={`px-3 py-1 rounded text-sm text-white ${currentTheme.button}`}>{t.save}</button>
                  <button onClick={cancelEditing} className={`px-3 py-1 rounded text-sm ${currentTheme.buttonSecondary}`}>{t.cancel}</button>
                </div>
              </div>
            ) : (
              <p className={`${currentTheme.text}`}>{formatYear(selectedWreck.year)}</p>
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

          {userLocation && (
            <div>
              <h4 className={`font-semibold ${currentTheme.text} mb-2`}>{t.distanceFromYou}</h4>
              <p className={`${currentTheme.textSecondary} text-sm`}>
                {formatDistance(
                  calculateDistance(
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
              <h4 className={`font-semibold ${currentTheme.text}`}>{t.myNotes}</h4>
              {!editingNote && (
                <button
                  onClick={() => setEditingNote(true)}
                  className={`flex items-center space-x-1 px-2 py-1 rounded text-xs ${currentTheme.buttonSecondary}`}
                >
                  <Edit2 className="w-3 h-3" />
                  <span>{t.edit}</span>
                </button>
              )}
            </div>
            
            {editingNote ? (
              <div className="space-y-2">
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  className={`w-full h-24 p-2 border ${currentTheme.border} rounded-lg resize-none ${currentTheme.cardBg} ${currentTheme.text}`}
                  placeholder="Add your notes about this wreck..."
                />
                <div className="flex space-x-2">
                  <button
                    onClick={saveNote}
                    className={`px-3 py-1 rounded text-sm text-white ${currentTheme.button}`}
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingNote(false)}
                    className={`px-3 py-1 rounded text-sm ${currentTheme.buttonSecondary}`}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className={`${currentTheme.textSecondary} text-sm min-h-[2rem] p-2 border ${currentTheme.border} rounded-lg`}>
                {selectedWreck.userNote || t.noNotes}
              </div>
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
        </div>
      )}
    </div>
  );

  return (
    <div className={`h-screen flex flex-col ${currentTheme.bg}`}>
      <header className={`${currentTheme.cardBg} border-b ${currentTheme.border} p-4 flex-shrink-0`}>
        <div className="flex justify-between items-center mb-3">
          <h1 className={`text-lg md:text-2xl font-bold ${currentTheme.text}`}>{t.title}</h1>

          {/* Desktop menu */}
          <div className="hidden md:flex items-center space-x-4">
            <button
              onClick={toggleLocation}
              className={`px-3 py-1 rounded-lg border flex items-center space-x-2 ${
                trackingLocation
                  ? `${currentTheme.button} text-white`
                  : `${currentTheme.buttonSecondary}`
              }`}
              title={trackingLocation ? 'Disable GPS (G)' : 'Enable GPS (G)'}
            >
              {trackingLocation ? (
                <Navigation className="w-4 h-4" />
              ) : (
                <NavigationOff className="w-4 h-4" />
              )}
              <span className="text-sm">
                {trackingLocation ? t.gpsOn : t.gps}
              </span>
            </button>

            <button
              onClick={() => setLayerChooserVisible(prev => !prev)}
              className={`px-3 py-1 rounded-lg border flex items-center space-x-2 ${
                layerChooserVisible
                  ? `${currentTheme.button} text-white`
                  : `${currentTheme.buttonSecondary}`
              }`}
              title={`${t.toggleLayers} (M)`}
            >
              <Map className="w-4 h-4" />
              <span className="text-sm">{t.layers}</span>
            </button>

            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className={`px-3 py-1 rounded-lg border ${currentTheme.border} ${currentTheme.cardBg} ${currentTheme.text}`}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="solarizedLight">Solarized Light</option>
              <option value="solarizedDark">Solarized Dark</option>
              <option value="solarizedGruvbox">Solarized Gruvbox</option>
            </select>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className={`px-3 py-1 rounded-lg border ${currentTheme.border} ${currentTheme.cardBg} ${currentTheme.text}`}
            >
              <option value="all">{t.allWrecks}</option>
              <option value="starred">{t.starred}</option>
              <option value="withNotes">{t.withNotes}</option>
              <option value="withoutNotes">{t.withoutNotes}</option>
            </select>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className={`px-3 py-1 rounded-lg border ${currentTheme.border} ${currentTheme.cardBg} ${currentTheme.text}`}
            >
              <option value="en">English</option>
              <option value="sv">Svenska</option>
            </select>

            <button
              onClick={exportData}
              className={`px-3 py-1 rounded-lg flex items-center space-x-2 ${currentTheme.buttonSecondary}`}
              title={t.export}
            >
              <Download className="w-4 h-4" />
              <span className="text-sm">{t.export}</span>
            </button>

            <label
              className={`px-3 py-1 rounded-lg flex items-center space-x-2 cursor-pointer ${currentTheme.buttonSecondary}`}
              title={t.import}
            >
              <UploadIcon className="w-4 h-4" />
              <span className="text-sm">{t.import}</span>
              <input type="file" accept=".json" onChange={importData} className="hidden" />
            </label>

            {currentUser ? (
              <button
                onClick={handleLogout}
                className={`px-3 py-1 rounded-lg flex items-center space-x-2 ${currentTheme.buttonSecondary}`}
                title={`${t.loggedInAs} ${currentUser.displayName}`}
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
                <span className="text-sm">{t.login}</span>
              </button>
            )}

            <div className="flex border rounded-lg overflow-hidden">
              <button
                onClick={() => setCurrentView('map')}
                className={`px-3 py-1 flex items-center space-x-1 ${
                  currentView === 'map' ? currentTheme.button + ' text-white' : currentTheme.buttonSecondary
                }`}
              >
                <Map className="w-4 h-4" />
                <span>{t.map}</span>
              </button>
              <button
                onClick={() => setCurrentView('list')}
                className={`px-3 py-1 flex items-center space-x-1 ${
                  currentView === 'list' ? currentTheme.button + ' text-white' : currentTheme.buttonSecondary
                }`}
              >
                <List className="w-4 h-4" />
                <span>{t.list}</span>
              </button>
            </div>
          </div>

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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setHelpVisible(false)}>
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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setLoginModalOpen(false)}>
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

      <div className="flex flex-1 overflow-hidden">
        <div className={`flex-1 flex flex-col ${currentView === 'list' ? 'p-4' : ''}`}>
          {currentView === 'map' ? <MapView /> : <ListView />}
        </div>
        
        {sidebarOpen && <Sidebar />}
      </div>
    </div>
  );
};

export default ShipwreckExplorer;
