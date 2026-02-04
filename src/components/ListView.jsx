import React from 'react';
import { Star } from 'lucide-react';

/**
 * ListView component for displaying wrecks in a list format
 * @param {object} props
 * @param {Array} props.wrecks - Filtered wrecks to display
 * @param {function} props.onWreckClick - Handler for wreck clicks
 * @param {object} props.theme - Current theme object
 * @param {object} props.t - Translation object
 * @param {function} props.formatYear - Function to format year range
 * @param {function} props.formatDepth - Function to format depth
 */
export function ListView({
  wrecks,
  onWreckClick,
  theme,
  t,
  formatYear,
  formatDepth
}) {
  return (
    <div className={`flex-1 ${theme.cardBg} rounded-lg border ${theme.border} p-4 overflow-y-auto`}>
      <div className="space-y-4">
        {wrecks.map(wreck => (
          <div
            key={wreck.id}
            onClick={() => onWreckClick(wreck)}
            className={`p-4 border ${theme.border} rounded-lg cursor-pointer hover:shadow-md transition-shadow`}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <h3 className={`font-bold ${theme.text} text-lg`}>{wreck.name}</h3>
                <p className={`${theme.textSecondary} text-sm mt-1`}>
                  {t.yearSunk}: {formatYear(wreck.yearStart, wreck.yearEnd)}
                  {wreck.depth && ` • ${t.depth}: ${formatDepth(wreck.depth)}`}
                </p>
                <p className={`${theme.textSecondary} text-sm mt-2`}>{wreck.description}</p>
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
        ))}
      </div>
    </div>
  );
}

export default ListView;
