import React, { useState, useEffect, useCallback } from 'react';
import { Calendar } from 'lucide-react';

/**
 * Year range filter with dual slider
 */
export function YearRangeFilter({
  minYear = 1600,
  maxYear = new Date().getFullYear(),
  value = [1600, new Date().getFullYear()],
  onChange,
  theme,
  t
}) {
  const [localRange, setLocalRange] = useState(value);
  const [isDragging, setIsDragging] = useState(false);

  // Sync with external value
  useEffect(() => {
    if (!isDragging) {
      setLocalRange(value);
    }
  }, [value, isDragging]);

  // Debounced onChange
  useEffect(() => {
    if (isDragging) return;
    const timer = setTimeout(() => {
      if (localRange[0] !== value[0] || localRange[1] !== value[1]) {
        onChange(localRange);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localRange, isDragging]);

  const handleMinChange = useCallback((e) => {
    const newMin = parseInt(e.target.value);
    setLocalRange(prev => [Math.min(newMin, prev[1] - 10), prev[1]]);
  }, []);

  const handleMaxChange = useCallback((e) => {
    const newMax = parseInt(e.target.value);
    setLocalRange(prev => [prev[0], Math.max(newMax, prev[0] + 10)]);
  }, []);

  const handleMouseDown = () => setIsDragging(true);
  const handleMouseUp = () => {
    setIsDragging(false);
    onChange(localRange);
  };

  const percentage = (val) => ((val - minYear) / (maxYear - minYear)) * 100;

  return (
    <div className={`p-3 rounded-lg border ${theme.border} ${theme.cardBg}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <Calendar className={`w-4 h-4 ${theme.textSecondary}`} />
          <span className={`text-xs font-medium ${theme.text}`}>{t.yearFilter || 'Year Range'}</span>
        </div>
        <span className={`text-xs ${theme.textSecondary}`}>
          {localRange[0]} - {localRange[1]}
        </span>
      </div>

      <div className="relative h-6 mt-3">
        {/* Track background */}
        <div className={`absolute top-1/2 -translate-y-1/2 w-full h-1.5 rounded-full bg-gray-200 dark:bg-gray-700`} />

        {/* Active range track */}
        <div
          className="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-orange-500"
          style={{
            left: `${percentage(localRange[0])}%`,
            width: `${percentage(localRange[1]) - percentage(localRange[0])}%`
          }}
        />

        {/* Min slider */}
        <input
          type="range"
          min={minYear}
          max={maxYear}
          value={localRange[0]}
          onChange={handleMinChange}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onTouchStart={handleMouseDown}
          onTouchEnd={handleMouseUp}
          className="absolute w-full h-6 opacity-0 cursor-pointer z-20"
          style={{ pointerEvents: 'auto' }}
        />

        {/* Max slider */}
        <input
          type="range"
          min={minYear}
          max={maxYear}
          value={localRange[1]}
          onChange={handleMaxChange}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onTouchStart={handleMouseDown}
          onTouchEnd={handleMouseUp}
          className="absolute w-full h-6 opacity-0 cursor-pointer z-20"
          style={{ pointerEvents: 'auto' }}
        />

        {/* Min thumb */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-2 border-orange-500 rounded-full shadow-md cursor-pointer z-10"
          style={{ left: `calc(${percentage(localRange[0])}% - 8px)` }}
        />

        {/* Max thumb */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-2 border-orange-500 rounded-full shadow-md cursor-pointer z-10"
          style={{ left: `calc(${percentage(localRange[1])}% - 8px)` }}
        />
      </div>

      {/* Quick presets */}
      <div className="flex flex-wrap gap-1 mt-3">
        {[
          { label: 'All', range: [minYear, maxYear] },
          { label: '1900+', range: [1900, maxYear] },
          { label: '1800s', range: [1800, 1899] },
          { label: 'WW2', range: [1939, 1945] },
        ].map(({ label, range }) => (
          <button
            key={label}
            onClick={() => {
              setLocalRange(range);
              onChange(range);
            }}
            className={`px-2 py-0.5 text-xs rounded ${
              localRange[0] === range[0] && localRange[1] === range[1]
                ? theme.button + ' text-white'
                : theme.buttonSecondary
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default YearRangeFilter;
