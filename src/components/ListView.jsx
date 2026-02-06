import React from 'react';
import { Star, Navigation } from 'lucide-react';
import { calculateDistance, formatDistance } from '../utils/distance';
import { decodeHtmlEntities } from '../utils/htmlEntities';
import { ListViewSkeleton } from './Skeleton';

/**
 * ListView component for displaying wrecks in a list format
 * @param {object} props
 * @param {Array} props.wrecks - Filtered wrecks to display
 * @param {function} props.onWreckClick - Handler for wreck clicks
 * @param {object} props.theme - Current theme object
 * @param {object} props.t - Translation object
 * @param {function} props.formatYear - Function to format year range
 * @param {function} props.formatDepth - Function to format depth
 * @param {object} props.userLocation - User's current GPS location (optional)
 * @param {boolean} props.loading - Show loading skeletons
 */
export function ListView({
  wrecks,
  onWreckClick,
  theme,
  t,
  formatYear,
  formatDepth,
  userLocation,
  loading
}) {
  // Show skeleton while loading
  if (loading) {
    return (
      <div className={`flex-1 ${theme.cardBg} rounded-lg border ${theme.border} p-4 overflow-y-auto`}>
        <ListViewSkeleton theme={theme} count={5} />
      </div>
    );
  }
  // Sort wrecks by distance if user location is available
  const sortedWrecks = userLocation
    ? [...wrecks].sort((a, b) => {
        const distA = calculateDistance(userLocation.latitude, userLocation.longitude, a.latitude, a.longitude);
        const distB = calculateDistance(userLocation.latitude, userLocation.longitude, b.latitude, b.longitude);
        return distA - distB;
      })
    : wrecks;

  return (
    <div className={`flex-1 ${theme.cardBg} rounded-lg border ${theme.border} p-4 overflow-y-auto`}>
      {userLocation && (
        <div className={`flex items-center space-x-2 mb-3 px-2 py-1.5 rounded-lg ${theme.bg} border ${theme.border}`}>
          <Navigation className="w-4 h-4 text-blue-500" />
          <span className={`text-xs ${theme.textSecondary}`}>
            {t.sortedByDistance || 'Sorted by distance from your location'}
          </span>
        </div>
      )}
      <div className="space-y-4">
        {sortedWrecks.map(wreck => {
          const distance = userLocation
            ? calculateDistance(userLocation.latitude, userLocation.longitude, wreck.latitude, wreck.longitude)
            : null;

          return (
            <div
              key={wreck.id}
              onClick={() => onWreckClick(wreck)}
              className={`p-4 border ${theme.border} rounded-lg cursor-pointer hover:shadow-md transition-shadow`}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h3 className={`font-bold ${theme.text} text-lg`}>{decodeHtmlEntities(wreck.name)}</h3>
                    {distance !== null && (
                      <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs rounded-full font-medium">
                        {formatDistance(distance)}
                      </span>
                    )}
                  </div>
                  <p className={`${theme.textSecondary} text-sm mt-1`}>
                    {t.yearSunk}: {formatYear(wreck.yearStart, wreck.yearEnd)}
                    {wreck.depth && ` • ${t.depth}: ${formatDepth(wreck.depth)}`}
                  </p>
                  <p className={`${theme.textSecondary} text-sm mt-2`}>{decodeHtmlEntities(wreck.description)}</p>
                </div>
                <div className="flex items-center space-x-2 ml-4">
                  {wreck.starred && (
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" title="Starred" />
                  )}
                  {wreck.userNote && wreck.userNote.trim() !== '' && (
                    <div className={`w-3 h-3 ${theme.accent} rounded-full`} title="Has notes"></div>
                  )}
                  {wreck.images && wreck.images.length > 0 && (
                    <div className="text-yellow-500 text-sm">📷</div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ListView;
