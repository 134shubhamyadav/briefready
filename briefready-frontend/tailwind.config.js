import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    path.join(__dirname, 'index.html'),
    path.join(__dirname, 'src/**/*.{js,jsx}'),
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'Manrope', 'system-ui', 'sans-serif'],
        sans: ['Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        // Original Deep Spruce editorial accent palette (distinct from blue/indigo/purple)
        brand: {
          50: '#eef6f3',
          100: '#d7ebe3',
          200: '#b1d6c8',
          300: '#81baa6',
          400: '#4f9982',
          500: '#2d7a64',
          600: '#166855',
          700: '#0f5c4d',
          800: '#0b473b',
          900: '#08362d',
          950: '#07221d',
        },
        // Cool mineral-tinted neutrals (<4% saturation)
        ink: {
          950: '#0c1311',
          900: '#121816',
          800: '#222b28',
          700: '#35403c',
          600: '#4c5954',
          500: '#5f6d68',
          400: '#82908a',
          300: '#b6bfb9',
          200: '#d7ddd8',
          100: '#ebeeeb',
          50: '#f5f6f4',
        },
        // Refined editorial verification semantics
        confirmed: {
          bg: '#ebf6f1',
          border: '#b5decc',
          text: '#0d6b4f',
          solid: '#0f7a5a',
        },
        unclear: {
          bg: '#fdf6e7',
          border: '#ecd3a1',
          text: '#8f5209',
          solid: '#b96d12',
        },
        conflict: {
          bg: '#fbf0f3',
          border: '#e5bdc8',
          text: '#8a2942',
          solid: '#a63450',
        },
        missing: {
          bg: '#fcf1ef',
          border: '#e8c1bb',
          text: '#9f3123',
          solid: '#b93b2a',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(12, 19, 17, 0.04)',
        elevated: '0 8px 28px -8px rgba(12, 19, 17, 0.12), 0 1px 3px 0 rgba(12, 19, 17, 0.04)',
      },
    },
  },
  plugins: [],
};
