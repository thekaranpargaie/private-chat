/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        surface: {
          900: '#0e1117',
          800: '#161b22',
          700: '#21262d',
          600: '#30363d',
        },
        accent: {
          500: '#58a6ff',
          400: '#79c0ff',
        },
      },
    },
  },
  plugins: [],
};
