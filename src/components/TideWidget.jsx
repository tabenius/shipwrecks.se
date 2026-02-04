import React from 'react';

/**
 * Tide information widget
 * @param {object} props
 * @param {object|null} props.tideData - Tide data from API
 * @param {boolean} props.isLoading - Whether data is loading
 * @param {object} props.theme - Current theme object
 * @param {object} props.t - Translation object
 */
export function TideWidget({ tideData, isLoading, theme, t }) {
  if (isLoading) {
    return (
      <div>
        <h4 className={`font-semibold ${theme.text} mb-2`}>{t.tideInfo}</h4>
        <p className={`${theme.textSecondary} text-sm`}>{t.loadingTideData}</p>
      </div>
    );
  }

  if (!tideData || !tideData.available) {
    return (
      <div>
        <h4 className={`font-semibold ${theme.text} mb-2`}>{t.tideInfo}</h4>
        <p className={`${theme.textSecondary} text-sm`}>
          {tideData?.message || t.tideUnavailable}
        </p>
      </div>
    );
  }

  return (
    <div>
      <h4 className={`font-semibold ${theme.text} mb-2`}>{t.tideInfo}</h4>
      <div className={`${theme.cardBg} border ${theme.border} rounded-lg p-3 space-y-2`}>
        <div className="flex justify-between items-center">
          <span className={`${theme.textSecondary} text-sm`}>{t.waterLevel}</span>
          <span className={`${theme.text} font-medium`}>
            {tideData.waterLevel} {tideData.unit}
          </span>
        </div>
        {tideData.station && (
          <p className={`${theme.textSecondary} text-xs`}>
            {t.station}: {tideData.station.name} ({tideData.station.distance} {t.kmAway})
          </p>
        )}
      </div>
    </div>
  );
}

export default TideWidget;
