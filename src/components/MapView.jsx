import React, { useEffect, useRef } from 'react';
import { Map, X } from 'lucide-react';
import { calculateDistance, formatDistance } from '../utils/distance';

/**
 * MapView component for displaying wrecks on an interactive map
 * Uses Leaflet library loaded externally
 */
export function MapView({
  leafletLoaded,
  filteredWrecks,
  wrecks,
  mapLayer,
  setMapLayer,
  mapLayers,
  mapInstanceRef,
  userLocation,
  theme,
  t,
  formatYear,
  handleWreckClick,
  routePlanningMode,
  selectedRouteWrecks,
  calculateTotalRouteDistance,
  layerChooserVisible,
  setLayerChooserVisible
}) {
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const clusterGroupRef = useRef(null);
  const currentLayerRef = useRef(null);
  const currentOverlayRef = useRef(null);
  const userMarkerRef = useRef(null);
  const accuracyCircleRef = useRef(null);
  const routePolylineRef = useRef(null);

  // Initialize map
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
          ? ` - ${formatDistance(calculateDistance(userLocation.latitude, userLocation.longitude, wreck.latitude, wreck.longitude))}`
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

  // Cleanup on unmount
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
          <p className={`${theme.textSecondary}`}>Loading map...</p>
        </div>
      </div>
    );
  }

  // Get background color based on theme
  const getLayerBgColor = () => {
    switch (theme.cardBg) {
      case 'bg-white': return '#ffffff';
      case 'bg-gray-800': return '#1f2937';
      case 'bg-yellow-50': return '#fefce8';
      case 'bg-slate-700': return '#334155';
      case 'bg-stone-800': return '#292524';
      default: return '#ffffff';
    }
  };

  return (
    <div className={`flex-1 overflow-hidden relative h-full`}>
      <div
        ref={mapRef}
        className="w-full h-full absolute inset-0"
      />

      {/* Layer selector - bottom left corner, toggleable with 'M' key */}
      {layerChooserVisible && (
        <div
          className={`absolute bottom-4 left-4 rounded-lg border ${theme.border} shadow-xl p-3 z-[1000]`}
          style={{ backgroundColor: getLayerBgColor() }}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Map className={`w-4 h-4 ${theme.text}`} />
              <span className={`text-xs font-semibold ${theme.text}`}>Map Layers</span>
            </div>
            <button
              onClick={() => setLayerChooserVisible(false)}
              className={`p-1 rounded ${theme.buttonSecondary}`}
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
                    isActive ? theme.button : theme.buttonSecondary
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
          <div className={`mt-2 pt-2 border-t ${theme.border}`}>
            <p className={`text-[10px] ${theme.textSecondary} leading-tight`}>
              Press <kbd className="px-1 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-[9px]">M</kbd> to toggle
              <br/>
              Press <kbd className="px-1 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-[9px]">1-5</kbd> to switch layers
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default MapView;
