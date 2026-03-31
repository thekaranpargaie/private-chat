/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        slate: {
          950: '#080c12',
          900: '#0d1117',
          850: '#111827',
          800: '#1a2232',
          700: '#243044',
          600: '#2e3d55',
          500: '#3d5166',
        },
        brand: {
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
        },
        secure: {
          400: '#4ade80',
          500: '#22c55e',
        },
        danger: {
          400: '#f87171',
          500: '#ef4444',
        },
        warning: {
          400: '#fbbf24',
          500: '#f59e0b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        display: ['2.5rem', { lineHeight: '1.15', fontWeight: '700' }],
        title: ['1.5rem', { lineHeight: '1.3', fontWeight: '600' }],
        heading: ['1.125rem', { lineHeight: '1.4', fontWeight: '600' }],
        body: ['0.9375rem', { lineHeight: '1.6', fontWeight: '400' }],
        caption: ['0.8125rem', { lineHeight: '1.4', fontWeight: '400' }],
        micro: ['0.6875rem', { lineHeight: '1.3', fontWeight: '400' }],
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        slideInLeft: {
          '0%': { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseSecure: {
          '0%, 100%': { opacity: '1', filter: 'drop-shadow(0 0 2px #22c55e)' },
          '50%': { opacity: '0.6', filter: 'drop-shadow(0 0 6px #22c55e)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pingSlow: {
          '0%': { transform: 'scale(1)', opacity: '1' },
          '75%, 100%': { transform: 'scale(2)', opacity: '0' },
        },
        ringPulse: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(99,102,241,0.4)' },
          '50%': { boxShadow: '0 0 0 8px rgba(99,102,241,0)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.25s ease-out both',
        fadeIn: 'fadeIn 0.2s ease-out both',
        slideInRight: 'slideInRight 0.3s ease-out both',
        slideInLeft: 'slideInLeft 0.3s ease-out both',
        pulseSecure: 'pulseSecure 2s ease-in-out infinite',
        shimmer: 'shimmer 2s linear infinite',
        pingSlow: 'pingSlow 1.5s cubic-bezier(0,0,0.2,1) infinite',
        ringPulse: 'ringPulse 1.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
