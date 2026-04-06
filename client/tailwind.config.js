/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        show: ['"Bebas Neue"', 'Impact', 'Haettenschweiler', 'Arial Narrow', 'sans-serif'],
      },
      colors: {
        void: '#0a0a0a',
      },
    },
  },
  plugins: [],
};
