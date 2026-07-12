/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eef4ff',
          100: '#d9e6ff',
          500: '#3b6bf5',
          600: '#2a54d6',
          700: '#1f3fa8',
        },
      },
    },
  },
  plugins: [],
};
