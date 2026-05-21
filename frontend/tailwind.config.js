/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // Effortless light/dark mode support
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f5f7ff',
          100: '#ebf0ff',
          200: '#d6dfff',
          300: '#b3c3ff',
          400: '#859dff',
          500: '#536dfe',
          600: '#3d4ff7',
          700: '#313de3',
          800: '#2831bb',
          900: '#252d95',
          950: '#171a5a',
        },
        slate: {
          950: '#0b0f19', // Custom dark theme background
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
