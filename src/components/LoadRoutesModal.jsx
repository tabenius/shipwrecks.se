import React from 'react';
import { X } from 'lucide-react';

/**
 * Modal for loading saved routes
 * @param {object} props
 * @param {boolean} props.isOpen - Whether the modal is open
 * @param {function} props.onClose - Close modal callback
 * @param {object[]} props.routes - Array of saved routes
 * @param {function} props.onLoadRoute - Load route callback
 * @param {object} props.theme - Current theme object
 * @param {object} props.t - Translation object
 */
export function LoadRoutesModal({ isOpen, onClose, routes, onLoadRoute, theme, t }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[2000]"
      onClick={onClose}
    >
      <div
        className={`${theme.cardBg} ${theme.text} rounded-lg shadow-xl p-6 w-96 mx-4`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">{t.loadSavedRoutes}</h2>
          <button onClick={onClose} className={`p-1 rounded ${theme.buttonSecondary}`}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {routes.length === 0 ? (
            <p className={`text-sm ${theme.textSecondary} text-center py-4`}>
              {t.noSavedRoutes}
            </p>
          ) : (
            routes.map(route => (
              <button
                key={route.id}
                onClick={() => onLoadRoute(route)}
                className={`w-full text-left p-3 rounded-lg border ${theme.border} hover:bg-opacity-50 hover:${theme.cardBg}`}
              >
                <div className="font-medium">{route.name}</div>
                <div className={`text-xs ${theme.textSecondary}`}>
                  {route.wreck_ids?.length || 0} waypoints
                  {route.created_at && ` • ${new Date(route.created_at).toLocaleDateString()}`}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default LoadRoutesModal;
