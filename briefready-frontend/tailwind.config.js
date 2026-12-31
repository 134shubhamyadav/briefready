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
        display: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        // Uploaded Blue & Green palette (#01377D, #009DD1, #97E7F5, #7ED348, #26B170)
        brand: {
          50: '#eefbff',
          100: '#d6f5fc',
          200: '#97e7f5',
          300: '#5fd4ec',
          400: '#25b8de',
          500: '#009dd1',
          600: '#0088b8',
          700: '#015aa3',
          800: '#01448e',
          900: '#01377d',
          950: '#012554',
        },
        gold: {
          50: '#f2fce8',
          100: '#e2f8cb',
          200: '#c4f096',
          300: '#9ce266',
          400: '#7ed348',
          500: '#26b170',
          600: '#1d8e59',
        },
        // Cool sky-tinted neutral scale
        ink: {
          950: '#011c40',
          900: '#01377d',
          800: '#123d66',
          700: '#2c4d69',
          600: '#456178',
          500: '#5f778c',
          400: '#8ba0b3',
          300: '#c2d3df',
          200: '#d8e8f0',
          100: '#ecf6fa',
          50: '#f6fcff',
        },
        // Clear semantic verification colors anchored to palette greens
        confirmed: {
          bg: '#e9f9f1',
          border: '#9de2c0',
          text: '#167d4d',
          solid: '#26b170',
        },
        unclear: {
          bg: '#fff8eb',
          border: '#f3d49b',
          text: '#8f5209',
          solid: '#d97706',
        },
        conflict: {
          bg: '#fdf2f4',
          border: '#f0bcc8',
          text: '#9f1239',
          solid: '#be123c',
        },
        missing: {
          bg: '#fef2f2',
          border: '#fecaca',
          text: '#b91c1c',
          solid: '#dc2626',
        },
      },
      boxShadow: {
        card: '0 2px 8px -2px rgba(15, 23, 42, 0.06), 0 1px 3px 0 rgba(15, 23, 42, 0.04)',
        elevated: '0 18px 48px -12px rgba(15, 23, 42, 0.12), 0 4px 12px -2px rgba(50, 91, 255, 0.08)',
        glass: '0 2px 5px rgba(15,23,42,0.04), 1px 8px 16px rgba(15,23,42,0.05), 3px 18px 28px rgba(50,91,255,0.07)',
        blueGlow: '0 8px 22px -6px rgba(50, 91, 255, 0.45)',
      },
    },
  },
  plugins: [],
};
