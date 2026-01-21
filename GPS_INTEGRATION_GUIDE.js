/**
 * GPS Positioning Module for Shipwreck Explorer
 * 
 * Add this code to your App.jsx file to enable GPS positioning.
 * 
 * INSTALLATION:
 * 1. Add state variables (see STEP 1)
 * 2. Add GPS functions (see STEP 2)  
 * 3. Update MapView component (see STEP 3)
 * 4. Add location button to header (see STEP 4)
 * 5. Update imports to include Navigation icon
 */

// =============================================================================
// STEP 1: Add these state variables after your existing useState declarations
// =============================================================================

const [userLocation, setUserLocation] = useState(null);
const [trackingLocation, setTrackingLocation] = useState(false);
const [locationError, setLocationError] = useState(null);
const [locationWatchId, setLocationWatchId] = useState(null);
const [userMarker, setUserMarker] = useState(null);

// =============================================================================
// STEP 2: Add these GPS functions before the MapView component
// =============================================================================

// Start tracking user location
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
          errorMessage = 'Location access denied. Please allow location access in browser settings.';
          break;
        case error.POSITION_UNAVAILABLE:
          errorMessage = 'Location unavailable. Check GPS signal.';
          break;
        case error.TIMEOUT:
          errorMessage = 'Location request timeout.';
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

// Stop tracking user location
const stopLocationTracking = () => {
  if (locationWatchId) {
    navigator.geolocation.clearWatch(locationWatchId);
    setLocationWatchId(null);
  }
  setUserLocation(null);
  setTrackingLocation(false);
  setLocationError(null);
};

// Toggle location tracking
const toggleLocation = () => {
  if (trackingLocation) {
    stopLocationTracking();
  } else {
    startLocationTracking();
  }
};

// Calculate distance between two coordinates (Haversine formula)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
};

// Format distance for display
const formatDistance = (meters) => {
  if (meters < 1000) {
    return `${Math.round(meters)}m`;
  } else {
    return `${(meters / 1000).toFixed(1)}km`;
  }
};

// =============================================================================
// STEP 3: Add this code inside your MapView component's useEffect
// Add it right after the wreck markers are created
// =============================================================================

// Add or update user location marker
if (userLocation && window.L && mapInstanceRef.current) {
  // Remove existing user marker
  if (userMarkerRef.current) {
    mapInstanceRef.current.removeLayer(userMarkerRef.current);
  }

  // Create user location marker (blue pulsing dot)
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
          0% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.7);
          }
          70% {
            box-shadow: 0 0 0 10px rgba(59, 130, 246, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
          }
        }
      </style>
    `,
    className: 'user-location-marker',
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });

  const userMarker = window.L.marker(
    [userLocation.latitude, userLocation.longitude],
    { icon: userIcon }
  ).addTo(mapInstanceRef.current);

  // Add accuracy circle
  const accuracyCircle = window.L.circle(
    [userLocation.latitude, userLocation.longitude],
    {
      radius: userLocation.accuracy,
      color: '#3b82f6',
      fillColor: '#3b82f6',
      fillOpacity: 0.1,
      weight: 1
    }
  ).addTo(mapInstanceRef.current);

  userMarker.bindPopup(`
    <div style="text-align: center;">
      <strong>Your Location</strong><br/>
      Accuracy: ±${Math.round(userLocation.accuracy)}m
    </div>
  `);

  // Center map on user location
  mapInstanceRef.current.setView(
    [userLocation.latitude, userLocation.longitude],
    Math.max(mapInstanceRef.current.getZoom(), 10)
  );

  // Store reference for cleanup
  userMarkerRef.current = userMarker;
  accuracyCircleRef.current = accuracyCircle;
}

// =============================================================================
// STEP 4: Add location button to header
// Place this in the header section near other buttons
// =============================================================================

{/* GPS Location Button */}
<button
  onClick={toggleLocation}
  className={`px-3 py-1 rounded-lg border flex items-center space-x-2 ${
    trackingLocation 
      ? `${currentTheme.button} text-white` 
      : `${currentTheme.buttonSecondary}`
  }`}
  title={trackingLocation ? 'Disable GPS' : 'Enable GPS'}
>
  {trackingLocation ? (
    <Navigation className="w-4 h-4" />
  ) : (
    <NavigationOff className="w-4 h-4" />
  )}
  <span className="text-sm">
    {trackingLocation ? 'GPS On' : 'GPS Off'}
  </span>
</button>

{/* Location Error Display */}
{locationError && (
  <div className="fixed bottom-4 right-4 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg z-50">
    {locationError}
  </div>
)}

// =============================================================================
// STEP 5: Update imports to include Navigation icons
// =============================================================================

import { MapPin, List, Map, Copy, Edit2, Upload, X, Navigation, NavigationOff } from 'lucide-react';

// =============================================================================
// STEP 6: Add distance calculation to sidebar (optional)
// Add this in the Sidebar component where wreck details are shown
// =============================================================================

{userLocation && selectedWreck && (
  <div>
    <h4 className={`font-semibold ${currentTheme.text} mb-2`}>Distance from You</h4>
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

// =============================================================================
// STEP 7: Add cleanup in MapView component
// Add these refs at the top of MapView component
// =============================================================================

const userMarkerRef = React.useRef(null);
const accuracyCircleRef = React.useRef(null);

// Add cleanup in the cleanup useEffect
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

// =============================================================================
// COMPLETE! GPS positioning is now enabled.
// 
// TESTING:
// 1. Run: npm run dev
// 2. Click GPS button in header
// 3. Allow location permission
// 4. Blue marker shows your position
// 5. Click wreck to see distance from you
// =============================================================================
