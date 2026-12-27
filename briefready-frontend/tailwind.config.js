/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
        },
        ink: {
          950: '#0b1220',
          900: '#0f172a',
          800: '#1e293b',
          700: '#334155',
          500: '#64748b',
          400: '#94a3b8',
          200: '#e2e8f0',
          100: '#f1f5f9',
          50: '#f8fafc',
        },
        confirmed: {
          bg: '#ecfdf5',
          border: '#a7f3d0',
          text: '#047857',
          solid: '#059669',
        },
        unclear: {
          bg: '#fffbeb',
          border: '#fde68a',
          text: '#b45309',
          solid: '#d97706',
        },
        missing: {
          bg: '#fff1f2',
          border: '#fecdd3',
          text: '#be123c',
          solid: '#e11d48',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(15, 23, 42, 0.04)',
        elevated: '0 4px 16px -4px rgba(15, 23, 42, 0.08), 0 1px 3px 0 rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
};
