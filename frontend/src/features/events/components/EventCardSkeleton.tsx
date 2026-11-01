import React from 'react';

export const EventCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white rounded-lg border border-[#E4E4E7] overflow-hidden animate-pulse">
      {/* 16:9 Image Placeholder */}
      <div className="aspect-[16/9] bg-[#E4E4E7] w-full" />
      
      {/* Content Placeholder */}
      <div className="p-4 space-y-3">
        {/* Title */}
        <div className="h-4 bg-[#E4E4E7] rounded w-3/4" />
        
        {/* Date & Time */}
        <div className="h-3 bg-[#E4E4E7] rounded w-1/2" />
        
        {/* Location */}
        <div className="h-3 bg-[#E4E4E7] rounded w-2/3" />
        
        {/* Price & Button */}
        <div className="pt-2 border-t border-[#F4F4F5] flex items-center justify-between">
          <div className="h-4 bg-[#E4E4E7] rounded w-1/3" />
          <div className="h-7 bg-[#E4E4E7] rounded w-20" />
        </div>
      </div>
    </div>
  );
};

