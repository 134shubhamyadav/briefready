import { forwardRef } from 'react';

const VARIANT_CLASSES = {
  primary:
    'bg-brand-700 text-white border border-brand-700 hover:bg-brand-800 hover:border-brand-800',
  dark:
    'bg-ink-900 text-white border border-ink-900 hover:bg-ink-800 hover:border-ink-800',
  secondary:
    'bg-white text-ink-900 border border-ink-200 hover:bg-ink-100 hover:border-ink-300',
  ghost:
    'bg-transparent text-ink-700 border border-transparent hover:bg-ink-100 hover:text-ink-900',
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
    icon: Icon,
    iconRight: IconRight,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 whitespace-nowrap shrink-0 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {Icon && <Icon className={size === 'xs' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} aria-hidden="true" />}
      {children}
      {IconRight && <IconRight className={size === 'xs' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} aria-hidden="true" />}
    </button>
  );
});
