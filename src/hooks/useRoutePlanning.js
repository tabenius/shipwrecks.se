import { useState, useCallback } from 'react';
import { API_URL } from '../utils/config';

/**
 * Calculate distance between two coordinates using Haversine formula
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => deg * Math.PI / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * Custom hook for route planning functionality
 * @param {Object} options
 * @param {Array} options.wrecks - Array of wreck objects
 * @param {Object} options.currentUser - Current logged-in user
 * @param {Function} options.setLoadRouteModalOpen - Function to open load routes modal
 * @returns {Object} Route planning state and functions
 */
export function useRoutePlanning({ wrecks = [], currentUser = null, setLoadRouteModalOpen = () => {} } = {}) {
  const [routePlanningMode, setRoutePlanningMode] = useState(false);
  const [selectedRouteWrecks, setSelectedRouteWrecks] = useState([]);
  const [routeName, setRouteName] = useState('');
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [loadingRoutes, setLoadingRoutes] = useState(false);

  // Calculate total distance for a route
  const calculateTotalRouteDistance = useCallback((wreckIds) => {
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
  }, [wrecks]);

  // Optimize route order using nearest neighbor algorithm
  const optimizeRouteOrder = useCallback(() => {
    if (selectedRouteWrecks.length < 2) return;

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
  }, [selectedRouteWrecks, wrecks]);

  // Add wreck to route
  const addWreckToRoute = useCallback((wreckId) => {
    setSelectedRouteWrecks(prev => {
      if (!prev.includes(wreckId)) {
        return [...prev, wreckId];
      }
      return prev;
    });
  }, []);

  // Remove wreck from route
  const removeWreckFromRoute = useCallback((wreckId) => {
    setSelectedRouteWrecks(prev => prev.filter(id => id !== wreckId));
  }, []);

  // Clear current route
  const clearRoute = useCallback(() => {
    setSelectedRouteWrecks([]);
    setRouteName('');
  }, []);

  // Save route to server
  const saveRoute = useCallback(async () => {
    if (!routeName.trim()) {
      alert('Please enter a route name');
      return false;
    }
    if (selectedRouteWrecks.length === 0) {
      alert('Please add at least one wreck to the route');
      return false;
    }

    try {
      const response = await fetch(`${API_URL}/api/routes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: routeName,
          wreckIds: selectedRouteWrecks,
          userId: currentUser?.id || 'guest'
        })
      });

      if (response.ok) {
        clearRoute();
        setRoutePlanningMode(false);
        return true;
      } else {
        alert('Failed to save route');
        return false;
      }
    } catch (error) {
      console.error('Save route error:', error);
      alert('Failed to save route');
      return false;
    }
  }, [routeName, selectedRouteWrecks, currentUser, clearRoute]);

  // Fetch saved routes from server
  const fetchSavedRoutes = useCallback(async () => {
    if (!currentUser) {
      alert('Please log in to view saved routes');
      return;
    }

    setLoadingRoutes(true);
    try {
      const response = await fetch(`${API_URL}/api/routes/user/${currentUser.id}`);
      if (response.ok) {
        const data = await response.json();
        setSavedRoutes(data.routes || []);
        setLoadRouteModalOpen(true);
      } else {
        alert('Failed to load saved routes');
      }
    } catch (error) {
      console.error('Fetch routes error:', error);
      alert('Failed to load saved routes');
    } finally {
      setLoadingRoutes(false);
    }
  }, [currentUser, setLoadRouteModalOpen]);

  // Load a saved route
  const loadRoute = useCallback((route) => {
    setRouteName(route.name);
    setSelectedRouteWrecks(route.wreck_ids || []);
    setLoadRouteModalOpen(false);
  }, [setLoadRouteModalOpen]);

  // Export route as GPX file
  const exportRouteGPX = useCallback(async () => {
    if (selectedRouteWrecks.length === 0) {
      alert('Please add at least one wreck to the route');
      return;
    }

    try {
      const routeWrecks = selectedRouteWrecks.map(id => wrecks.find(w => w.id === id)).filter(w => w);

      const response = await fetch(`${API_URL}/api/export/gpx`, {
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
  }, [selectedRouteWrecks, routeName, wrecks]);

  // Toggle route planning mode
  const toggleRoutePlanningMode = useCallback(() => {
    setRoutePlanningMode(prev => !prev);
  }, []);

  return {
    // State
    routePlanningMode,
    setRoutePlanningMode,
    selectedRouteWrecks,
    setSelectedRouteWrecks,
    routeName,
    setRouteName,
    savedRoutes,
    loadingRoutes,
    // Functions
    calculateTotalRouteDistance,
    optimizeRouteOrder,
    addWreckToRoute,
    removeWreckFromRoute,
    clearRoute,
    saveRoute,
    fetchSavedRoutes,
    loadRoute,
    exportRouteGPX,
    toggleRoutePlanningMode
  };
}

export default useRoutePlanning;
