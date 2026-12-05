/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    fontFamily: { display: ['Fredoka', 'sans-serif'], sans: ['Plus Jakarta Sans', 'sans-serif'] },
    colors: {
      cream: '#FFFDF7', ink: '#1E1B4B',
      lavender: { light: '#F3E8FF', DEFAULT: '#A855F7', dark: '#7E22CE' },
      sunny: { light: '#FEF08A', DEFAULT: '#FACC15' },
      mint: { light: '#D1FAE5', DEFAULT: '#34D399', dark: '#059669' },
      coral: { light: '#FFE4E6', DEFAULT: '#FB7185', dark: '#E11D48' },
    },
    boxShadow: { neo: '4px 4px 0 0 #1E1B4B', 'neo-sm': '2px 2px 0 0 #1E1B4B' },
  } },
}
