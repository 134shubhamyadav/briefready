export function WorkspaceTabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div
      className={`flex items-center gap-1 border-b border-ink-200 overflow-x-auto ${className}`}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
              isActive
                ? 'text-brand-700'
                : 'text-ink-600 hover:text-ink-900'
            }`}
          >
            {Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-full ${
                  isActive
                    ? 'bg-brand-100 text-brand-800'
                    : 'bg-ink-100 text-ink-600'
                }`}
              >
                {tab.count}
              </span>
            )}
            {isActive && (
              <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-brand-700 rounded-t" />
            )}
          </button>
        );
      })}
    </div>
  );
}
