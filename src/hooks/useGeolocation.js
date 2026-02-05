import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook for GPS/geolocation tracking
 * @param {Object} options
 * @param {boolean} options.enableOnLoad - Auto-start tracking if previously enabled
 * @returns {Object} Geolocation state and controls
 */
export function useGeolocation({ enableOnLoad = false } = {}) {
  const [userLocation, setUserLocation] = useState(null);
  const [trackingLocation, setTrackingLocation] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [locationWatchId, setLocationWatchId] = useState(null);

  const startLocationTracking = useCallback(() => {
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
  }, []);

  const stopLocationTracking = useCallback(() => {
    if (locationWatchId) {
      navigator.geolocation.clearWatch(locationWatchId);
      setLocationWatchId(null);
    }
    setUserLocation(null);
    setTrackingLocation(false);
    setLocationError(null);
  }, [locationWatchId]);

  const toggleLocation = useCallback(() => {
    if (trackingLocation) {
      stopLocationTracking();
      localStorage.setItem('gpsEnabled', 'false');
    } else {
      startLocationTracking();
      localStorage.setItem('gpsEnabled', 'true');
    }
  }, [trackingLocation, startLocationTracking, stopLocationTracking]);

  // Auto-start on load if previously enabled
  useEffect(() => {
    if (enableOnLoad) {
      startLocationTracking();
    }
  }, [enableOnLoad, startLocationTracking]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (locationWatchId) {
        navigator.geolocation.clearWatch(locationWatchId);
      }
    };
  }, [locationWatchId]);

  return {
    userLocation,
    trackingLocation,
    locationError,
    startLocationTracking,
    stopLocationTracking,
    toggleLocation
  };
}

export default useGeolocation;
