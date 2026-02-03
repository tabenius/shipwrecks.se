import React from 'react';

/**
 * Weather information widget
 * @param {object} props
 * @param {object|null} props.weatherData - Weather data from API
 * @param {boolean} props.isLoading - Whether data is loading
 * @param {object} props.theme - Current theme object
 * @param {object} props.t - Translation object
 */
export function WeatherWidget({ weatherData, isLoading, theme, t }) {
  if (isLoading) {
    return (
      <div>
        <h4 className={`font-semibold ${theme.text} mb-2`}>{t.currentWeather}</h4>
        <p className={`${theme.textSecondary} text-sm`}>Loading weather...</p>
      </div>
    );
  }

  if (!weatherData) {
    return (
      <div>
        <h4 className={`font-semibold ${theme.text} mb-2`}>{t.currentWeather}</h4>
        <p className={`${theme.textSecondary} text-sm`}>{t.weatherUnavailable}</p>
      </div>
    );
  }

  return (
    <div>
      <h4 className={`font-semibold ${theme.text} mb-2`}>{t.currentWeather}</h4>
      <div className={`${theme.cardBg} border ${theme.border} rounded-lg p-3 space-y-2`}>
        {weatherData.temperature !== null && (
          <div className="flex justify-between items-center">
            <span className={`${theme.textSecondary} text-sm`}>{t.temperature}</span>
            <span className={`${theme.text} font-medium`}>{weatherData.temperature}°C</span>
          </div>
        )}
        {weatherData.windSpeed !== null && (
          <div className="flex justify-between items-center">
            <span className={`${theme.textSecondary} text-sm`}>{t.windSpeed}</span>
            <span className={`${theme.text} font-medium`}>
              {weatherData.windSpeed} m/s
              {weatherData.windDirection !== null && ` (${weatherData.windDirection}°)`}
            </span>
          </div>
        )}
        {weatherData.visibility !== null && (
          <div className="flex justify-between items-center">
            <span className={`${theme.textSecondary} text-sm`}>{t.visibility}</span>
            <span className={`${theme.text} font-medium`}>{weatherData.visibility} km</span>
          </div>
        )}
        {weatherData.cached && (
          <p className={`${theme.textSecondary} text-xs italic`}>
            {weatherData.expired ? '⚠️ Data may be outdated' : 'Cached data'}
          </p>
        )}
      </div>
    </div>
  );
}

export default WeatherWidget;
