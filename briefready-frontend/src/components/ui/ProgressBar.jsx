export function ProgressBar({ value = 0, label, tone = 'brand', height = 'h-2', className = '' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const tones = {
    brand: 'bg-brand-700',
    emerald: 'bg-emerald-600',
    amber: 'bg-amber-500',
    rose: 'bg-rose-600',
  };
  return (
    <div
      className={`w-full bg-ink-100 rounded-full overflow-hidden ${height} ${className}`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Progress'}
    >
      <div
        className={`${height} ${tones[tone] || tones.brand} rounded-full transition-all duration-300`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
