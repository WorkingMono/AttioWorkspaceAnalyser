/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        attio: {
          purple: '#6B4FE0',
          'purple-dark': '#5840C7',
          'purple-light': '#8B73E8',
        },
      },
    },
  },
  plugins: [],
}
