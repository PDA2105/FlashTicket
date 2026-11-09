import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { EVENT_CATEGORIES, type EventCategoryKey } from '../../../utils/formatters';

export const CategoryTabs: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentCategory = (searchParams.get('category') || 'all') as EventCategoryKey;

  const handleSelectCategory = (categoryKey: EventCategoryKey) => {
    const nextParams = new URLSearchParams(searchParams);
    if (categoryKey === 'all') {
      nextParams.delete('category');
    } else {
      nextParams.set('category', categoryKey);
    }
    nextParams.set('pageIndex', '1'); // Reset về trang 1
    setSearchParams(nextParams);
  };

  return (
    <div className="w-full mb-6">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {EVENT_CATEGORIES.map((cat) => {
          const isActive = currentCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => handleSelectCategory(cat.key)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 cursor-pointer select-none ${
                isActive
                  ? 'bg-[#18181B] text-white shadow-sm ring-2 ring-[#2DC275]/40'
                  : 'bg-white text-[#52525B] border border-[#E4E4E7] hover:border-[#18181B] hover:text-[#000000]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

