import React from 'react';
import { X } from 'lucide-react';
import { decodeHtmlEntities } from '../utils/htmlEntities';

/**
 * Route planning panel component
 * @param {object} props
 * @param {string} props.routeName - Current route name
 * @param {function} props.onRouteNameChange - Route name change callback
 * @param {string[]} props.selectedWreckIds - Array of selected wreck IDs
 * @param {object[]} props.wrecks - Array of all wrecks
 * @param {object|null} props.currentUser - Current user object
 * @param {boolean} props.loadingRoutes - Whether routes are loading
 * @param {function} props.onClose - Close panel callback
 * @param {function} props.onLoadRoutes - Load saved routes callback
 * @param {function} props.onRemoveWreck - Remove wreck from route callback
 * @param {function} props.onOptimize - Optimize route callback
 * @param {function} props.onSave - Save route callback
 * @param {function} props.onExportGPX - Export GPX callback
 * @param {function} props.onClear - Clear route callback
 * @param {function} props.calculateTotalDistance - Calculate total distance function
 * @param {object} props.theme - Current theme object
 * @param {object} props.t - Translation object
 */
export function RoutePlanningPanel({
  routeName,
  onRouteNameChange,
  selectedWreckIds,
  wrecks,
  currentUser,
  loadingRoutes,
  onClose,
  onLoadRoutes,
  onRemoveWreck,
  onOptimize,
  onSave,
  onExportGPX,
  onClear,
  calculateTotalDistance,
  theme,
  t
}) {
  return (
    <div className={`absolute bottom-4 left-4 w-80 ${theme.cardBg} border ${theme.border} rounded-lg shadow-xl p-4 z-[1000]`}>
      <div className="flex justify-between items-center mb-3">
        <h3 className={`font-bold ${theme.text}`}>{t.routePlanning}</h3>
        <button
          onClick={onClose}
          className={`p-1 rounded ${theme.buttonSecondary}`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-3">
        {/* Route Name Input */}
        <div>
          <div className="flex justify-between items-center">
            <label className={`text-xs ${theme.textSecondary}`}>{t.routeName}</label>
            {currentUser && (
              <button
                onClick={onLoadRoutes}
                disabled={loadingRoutes}
                className={`text-xs ${theme.textSecondary} hover:${theme.text} underline`}
              >
                {loadingRoutes ? '...' : t.loadRoute}
              </button>
            )}
          </div>
          <input
            type="text"
            value={routeName}
            onChange={(e) => onRouteNameChange(e.target.value)}
            placeholder="My Dive Route"
            className={`w-full mt-1 p-2 border ${theme.border} rounded-lg ${theme.cardBg} ${theme.text}`}
          />
        </div>

        {/* Selected Wrecks List */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className={`text-xs ${theme.textSecondary}`}>
              Wrecks: {selectedWreckIds.length}
            </span>
            {selectedWreckIds.length > 0 && (
              <span className={`text-xs ${theme.textSecondary}`}>
                {t.totalDistance}: {calculateTotalDistance(selectedWreckIds).toFixed(2)} km
              </span>
            )}
          </div>

          {selectedWreckIds.length > 0 && (
            <div className={`max-h-32 overflow-y-auto space-y-1 p-2 border ${theme.border} rounded`}>
              {selectedWreckIds.map((wreckId, index) => {
                const wreck = wrecks.find(w => w.id === wreckId);
                return wreck ? (
                  <div key={wreckId} className="flex justify-between items-center text-sm">
                    <span className={theme.text}>{index + 1}. {decodeHtmlEntities(wreck.name)}</span>
                    <button
                      onClick={() => onRemoveWreck(wreckId)}
                      className={`p-1 rounded ${theme.buttonSecondary}`}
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
          {selectedWreckIds.length >= 2 && (
            <button
              onClick={onOptimize}
              className={`w-full px-3 py-2 rounded-lg text-sm ${theme.buttonSecondary}`}
            >
              {t.optimizeRoute}
            </button>
          )}

          {selectedWreckIds.length > 0 && (
            <>
              <button
                onClick={onSave}
                className={`w-full px-3 py-2 rounded-lg text-sm text-white ${theme.button}`}
              >
                {t.saveRoute}
              </button>

              <button
                onClick={onExportGPX}
                className={`w-full px-3 py-2 rounded-lg text-sm ${theme.buttonSecondary}`}
              >
                {t.exportRouteGPX}
              </button>

              <button
                onClick={onClear}
                className={`w-full px-3 py-2 rounded-lg text-sm ${theme.buttonSecondary}`}
              >
                {t.clearRoute}
              </button>
            </>
          )}
        </div>

        {/* Instructions */}
        {selectedWreckIds.length === 0 && (
          <p className={`text-xs ${theme.textSecondary} italic`}>
            Click wrecks on the map to add them to your route
          </p>
        )}
      </div>
    </div>
  );
}

export default RoutePlanningPanel;
