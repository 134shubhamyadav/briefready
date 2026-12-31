import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-brand-600 text-white border border-brand-600 shadow-blueGlow hover:bg-brand-700 hover:border-brand-700',
  dark:
    'bg-ink-900 text-white border border-ink-900 hover:bg-ink-800 hover:border-ink-800',
  secondary:
    'bg-white/90 text-ink-900 border border-ink-200 hover:bg-white hover:border-brand-200 shadow-card',
  ghost:
    'bg-transparent text-ink-700 border border-transparent hover:bg-brand-50 hover:text-brand-700',
  danger:
    'bg-missing-solid text-white border border-missing-solid hover:bg-missing-text',
  dangerOutline:
    'bg-white text-missing-text border border-missing-border hover:bg-missing-bg',
};

const SIZE_CLASSES = {
  xs: 'px-2.5 py-1 text-xs rounded-md gap-1.5',
  sm: 'px-3.5 py-1.5 text-sm rounded-lg gap-1.5',
  md: 'px-4 py-2 text-sm rounded-lg gap-2',
  lg: 'px-6 py-3 text-sm sm:text-[15px] rounded-lg gap-2',
};

export const Button = forwardRef(function Button(
  {
    children,
    variant = 'secondary',
    size = 'md',
    type = 'button',
    className = '',
    disabled = false,
    loading = false,
    icon: Icon,
    iconRight: IconRight,
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;
  const iconClass = size === 'xs' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0';

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 whitespace-nowrap shrink-0 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className={`${iconClass} animate-spin`} aria-hidden="true" />
      ) : (
        Icon && <Icon className={iconClass} aria-hidden="true" />
      )}
      {children}
      {IconRight && <IconRight className={iconClass} aria-hidden="true" />}
    </button>
  );
});
