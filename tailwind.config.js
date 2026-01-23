/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx,json}",
  ],
  safelist: [
    'bg-sky-100',
    'bg-sky-200',
    'bg-sky-400',
    'bg-sky-500',
    'bg-sky-600',
    'bg-sky-700',
    'bg-sky-800',
    'bg-sky-900',
    'text-sky-100',
    'text-sky-800',
    'hover:bg-sky-200',
    'hover:bg-sky-400',
    'hover:bg-sky-700',
    'hover:bg-sky-800',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
