export function ProgressBar({ value = 0, label, tone = 'brand', height = 'h-1.5', className = '' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const tones = {
    brand: 'bg-brand-700',
    emerald: 'bg-confirmed-solid',
    amber: 'bg-unclear-solid',
    rose: 'bg-missing-solid',
  };
  return (
    <div
      className={`w-full bg-ink-100 rounded-sm overflow-hidden ${height} ${className}`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Progress'}
    >
      <div
        className={`${height} ${tones[tone] || tones.brand} transition-all duration-500 ease-out`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
