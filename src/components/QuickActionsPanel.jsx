import React, { useState } from 'react';
import {
  Zap,
  Navigation,
  GitBranch,
  Star,
  Sun,
  Moon,
  Download,
  Upload,
  HelpCircle,
  X
} from 'lucide-react';

/**
 * Floating quick actions panel for common operations
 */
export function QuickActionsPanel({
  theme,
  t,
  // Actions
  onToggleLocation,
  trackingLocation,
  onToggleRoutePlanning,
  routePlanningMode,
  onShowFavorites,
  onToggleTheme,
  isDarkMode,
  onExport,
  onImport,
  onShowHelp
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  const actions = [
    {
      id: 'location',
      icon: Navigation,
      label: t.trackLocation || 'Track Location',
      active: trackingLocation,
      onClick: onToggleLocation,
      activeColor: 'text-blue-500'
    },
    {
      id: 'route',
      icon: GitBranch,
      label: t.planRoute || 'Plan Route',
      active: routePlanningMode,
      onClick: onToggleRoutePlanning,
      activeColor: 'text-orange-500'
    },
    {
      id: 'favorites',
      icon: Star,
      label: t.showFavorites || 'Favorites',
      onClick: onShowFavorites,
      activeColor: 'text-yellow-500'
    },
    {
      id: 'theme',
      icon: isDarkMode ? Sun : Moon,
      label: isDarkMode ? (t.lightMode || 'Light Mode') : (t.darkMode || 'Dark Mode'),
      onClick: onToggleTheme
    },
    {
      id: 'export',
      icon: Download,
      label: t.exportData || 'Export',
      onClick: onExport
    },
    {
      id: 'import',
      icon: Upload,
      label: t.importData || 'Import',
      onClick: onImport
    },
    {
      id: 'help',
      icon: HelpCircle,
      label: t.help || 'Help',
      onClick: onShowHelp
    }
  ];

  return (
    <div className="fixed bottom-6 right-6 z-[1500] flex flex-col items-end space-y-2">
      {/* Expanded actions panel */}
      {isExpanded && (
        <div className={`${theme.cardBg} rounded-xl border ${theme.border} shadow-2xl p-2 mb-2 animate-in fade-in slide-in-from-bottom-2 duration-200`}>
          <div className="space-y-1">
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  onClick={() => {
                    action.onClick?.();
                    if (action.id !== 'location' && action.id !== 'route') {
                      setIsExpanded(false);
                    }
                  }}
                  className={`flex items-center space-x-3 w-full px-3 py-2 rounded-lg transition-colors ${
                    action.active
                      ? `${theme.bg} ${action.activeColor}`
                      : `${theme.buttonSecondary} hover:opacity-80`
                  }`}
                >
                  <Icon className={`w-4 h-4 ${action.active ? action.activeColor : ''}`} />
                  <span className={`text-sm ${theme.text} whitespace-nowrap`}>{action.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main FAB button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-200 ${
          isExpanded
            ? 'bg-gray-600 hover:bg-gray-700 rotate-45'
            : 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700'
        }`}
        title={isExpanded ? (t.close || 'Close') : (t.quickActions || 'Quick Actions')}
      >
        {isExpanded ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <Zap className="w-6 h-6 text-white" />
        )}
      </button>

      {/* Active indicators */}
      {!isExpanded && (trackingLocation || routePlanningMode) && (
        <div className="absolute -top-1 -left-1 flex space-x-1">
          {trackingLocation && (
            <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse" title={t.locationActive || 'Location active'} />
          )}
          {routePlanningMode && (
            <div className="w-3 h-3 bg-orange-500 rounded-full animate-pulse" title={t.routeActive || 'Route planning active'} />
          )}
        </div>
      )}
    </div>
  );
}

export default QuickActionsPanel;
