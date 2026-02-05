import React from 'react';

/**
 * Reusable skeleton loading component
 */
export function Skeleton({ className = '', variant = 'text', width, height }) {
  const baseClasses = 'animate-pulse bg-gray-200 dark:bg-gray-700 rounded';

  const variantClasses = {
    text: 'h-4',
    title: 'h-6',
    avatar: 'rounded-full',
    image: 'rounded-lg',
    button: 'h-8 rounded-lg'
  };

  const style = {};
  if (width) style.width = width;
  if (height) style.height = height;

  return (
    <div
      className={`${baseClasses} ${variantClasses[variant] || ''} ${className}`}
      style={style}
    />
  );
}

/**
 * Skeleton for wreck card in list view
 */
export function WreckCardSkeleton({ theme }) {
  return (
    <div className={`p-4 border ${theme?.border || 'border-gray-200'} rounded-lg`}>
      <div className="flex justify-between items-start">
        <div className="flex-1 space-y-2">
          <Skeleton variant="title" className="w-3/4" />
          <Skeleton variant="text" className="w-1/2" />
          <Skeleton variant="text" className="w-full mt-2" />
          <Skeleton variant="text" className="w-2/3" />
        </div>
        <div className="flex space-x-2 ml-4">
          <Skeleton variant="avatar" width={16} height={16} />
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton for sidebar wreck details
 */
export function SidebarSkeleton({ theme }) {
  return (
    <div className="space-y-4">
      {/* Name */}
      <div>
        <Skeleton variant="text" className="w-16 mb-1" />
        <Skeleton variant="title" className="w-3/4 h-8" />
      </div>

      {/* Year */}
      <div>
        <Skeleton variant="text" className="w-20 mb-1" />
        <Skeleton variant="text" className="w-24" />
      </div>

      {/* Depth */}
      <div>
        <Skeleton variant="text" className="w-16 mb-1" />
        <Skeleton variant="text" className="w-20" />
      </div>

      {/* Coordinates */}
      <div>
        <Skeleton variant="text" className="w-24 mb-1" />
        <Skeleton variant="text" className="w-40" />
      </div>

      {/* Weather widget */}
      <div className={`p-3 border ${theme?.border || 'border-gray-200'} rounded-lg`}>
        <Skeleton variant="text" className="w-24 mb-2" />
        <div className="flex items-center space-x-3">
          <Skeleton variant="avatar" width={40} height={40} />
          <div className="space-y-1">
            <Skeleton variant="title" className="w-16" />
            <Skeleton variant="text" className="w-24" />
          </div>
        </div>
      </div>

      {/* Description */}
      <div>
        <Skeleton variant="text" className="w-24 mb-2" />
        <Skeleton variant="text" className="w-full" />
        <Skeleton variant="text" className="w-full mt-1" />
        <Skeleton variant="text" className="w-2/3 mt-1" />
      </div>

      {/* Images */}
      <div>
        <Skeleton variant="text" className="w-16 mb-2" />
        <div className="grid grid-cols-2 gap-2">
          <Skeleton variant="image" height={80} />
          <Skeleton variant="image" height={80} />
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton for list view loading state
 */
export function ListViewSkeleton({ theme, count = 5 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <WreckCardSkeleton key={i} theme={theme} />
      ))}
    </div>
  );
}

/**
 * Inline skeleton for small loading states
 */
export function InlineSkeleton({ width = 60 }) {
  return <Skeleton variant="text" className="inline-block" width={width} />;
}

export default Skeleton;
