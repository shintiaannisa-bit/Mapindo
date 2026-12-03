import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = 'h-4 w-full' }) => {
  return <div className={`animate-pulse rounded-xl bg-border/60 ${className}`} />;
};

export const PageSkeleton: React.FC = () => (
  <div className="space-y-4 p-4">
    <Skeleton className="h-32 w-full rounded-2xl" />
    <div className="grid grid-cols-3 gap-3">
      <Skeleton className="h-20 rounded-2xl" />
      <Skeleton className="h-20 rounded-2xl" />
      <Skeleton className="h-20 rounded-2xl" />
    </div>
    <Skeleton className="h-24 w-full rounded-2xl" />
  </div>
);
