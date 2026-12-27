export function Card({ children, className = '', padding = 'p-5', ...props }) {
  return (
    <div
      className={`bg-white border border-ink-200 rounded-xl shadow-card ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
