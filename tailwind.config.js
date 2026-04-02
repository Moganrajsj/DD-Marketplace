/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#F4FBF7', // ultra light
          100: '#E9F5EF', // soft bg
          200: '#D7EDE3', // light border
          500: '#49A66B', // primary
          600: '#3F8F5C', // hover/deep
          700: '#3F8F5C',
        },
        slate: {
          50: '#F4FBF7',
          100: '#E9F5EF',
          200: '#D7EDE3',
          300: '#D7EDE3',
          400: '#5B6B63',
          500: '#5B6B63',
          600: '#0F172A',
          700: '#0F172A',
          800: '#0F172A',
          900: '#0F172A',
        },
      },
      boxShadow: {
        soft: '0 10px 40px rgba(15, 23, 42, 0.12)',
      },
    },
  },
  plugins: [],
}

