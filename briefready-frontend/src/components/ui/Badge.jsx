export function Badge({ children, className = '', size = 'sm' }) {
  const sizes = {
    xs: 'px-1.5 py-0.5 text-[11px] leading-tight',
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 font-medium rounded-full border whitespace-nowrap ${sizes[size]} ${className}`}
    >
      {children}
    </span>
  );
}
