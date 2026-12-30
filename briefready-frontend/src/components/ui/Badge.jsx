export function Badge({ children, className = '', size = 'sm' }) {
  const sizes = {
    xs: 'text-[11px] leading-tight',
    sm: 'text-xs leading-snug',
    md: 'text-xs leading-snug',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 ${sizes[size]} ${className}`}
    >
      {children}
    </span>
  );
}
