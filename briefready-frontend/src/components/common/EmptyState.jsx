export function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center py-12 px-6 bg-white border border-dashed border-ink-200 rounded-xl ${className}`}
    >
      {Icon && (
        <div className="w-11 h-11 rounded-xl bg-ink-100 text-ink-500 flex items-center justify-center mb-3.5">
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
      )}
      <h3 className="font-display text-sm font-semibold text-ink-900">{title}</h3>
      {description && <p className="mt-1.5 text-sm text-ink-500 max-w-md">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
