/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        army: {
          50: '#eef6f1',
          100: '#d5e9dd',
          200: '#aed3be',
          300: '#7cb697',
          400: '#4b946f',
          500: '#2D6A4F',
          600: '#1B4332',
          700: '#153528',
          800: '#10291f',
          900: '#0a1c15',
          950: '#06110d',
        },
        brass: {
          50: '#fdfae9',
          100: '#faf2c6',
          200: '#f5e290',
          300: '#efcb50',
          400: '#e5b224',
          500: '#C99700',
          600: '#a57600',
          700: '#805704',
          800: '#68450b',
          900: '#583910',
        },
        surface: {
          light: '#F8F9FA',
          dark: '#0f1714',
        },
      },
    },
  },
  plugins: [],
};
