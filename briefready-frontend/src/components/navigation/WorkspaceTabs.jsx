import { motion } from 'framer-motion';
import { SPRING_SNAPPY } from '../ui/MotionPrimitives';

export function WorkspaceTabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div
      className={`flex items-center gap-2 border-b border-ink-200 overflow-x-auto ${className}`}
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
            className={`relative flex items-center gap-2 px-3 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              isActive
                ? 'text-brand-700'
                : 'text-ink-600 hover:text-ink-900'
            }`}
          >
            {Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`text-xs font-mono tabular-nums transition-colors ${
                  isActive ? 'text-brand-700' : 'text-ink-400'
                }`}
              >
                {tab.count}
              </span>
            )}
            {isActive && (
              <motion.span
                layoutId="workspace-tab-indicator"
                transition={SPRING_SNAPPY}
                className="absolute left-0 right-0 bottom-0 h-0.5 bg-brand-700"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
