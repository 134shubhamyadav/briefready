import { Search, X } from 'lucide-react';

export function SearchFilterBar({
  searchValue,
  onSearchChange,
  placeholder = 'Search...',
  filters = [],
  activeFilter,
  onFilterChange,
  rightSlot,
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="relative flex-1 max-w-md">
        <Search className="w-4 h-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-ink-200 rounded-lg text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-100 transition-colors"
        />
        {searchValue && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filters.length > 0 && (
          <div className="inline-flex items-center p-0.5 rounded-lg bg-ink-100 border border-ink-200">
            {filters.map((filter) => {
              const active = activeFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => onFilterChange(filter.value)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-ink-900 shadow-sm'
                      : 'text-ink-600 hover:text-ink-900'
                  }`}
                >
                  {filter.label}
                  {typeof filter.count === 'number' && (
                    <span className="ml-1 opacity-70">{filter.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        {rightSlot}
      </div>
    </div>
  );
}
