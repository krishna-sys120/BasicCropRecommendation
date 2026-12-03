/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#EFF6F2',
          100: '#DCEBE1',
          200: '#B8D6C4',
          300: '#8BBB9F',
          400: '#5C9A78',
          500: '#3D7D5C',
          600: '#2C6146',
          700: '#1E4B36',
          800: '#123528',
          900: '#0A241A',
          950: '#06170F',
        },
        leaf: {
          50: '#F1FAEF',
          100: '#DDF3D7',
          200: '#BCE5B2',
          300: '#8FD183',
          400: '#63BC56',
          500: '#45A038',
          600: '#33802A',
          700: '#2A6524',
          800: '#24501F',
          900: '#1F421C',
        },
        ivory: '#FBF8F0',
        cream: '#F5F0E4',
        sand: '#E9E1CE',
        clay: '#C08A5E',
        bark: '#3A322A',
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Kannada"',
          '"Noto Sans Tamil"',
          '"Noto Sans Telugu"',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
        display: [
          'Fraunces',
          '"Noto Sans Devanagari"',
          '"Noto Sans Kannada"',
          '"Noto Sans Tamil"',
          '"Noto Sans Telugu"',
          'Georgia',
          'serif',
        ],
        devanagari: ['"Noto Sans Devanagari"', 'sans-serif'],
        kannada: ['"Noto Sans Kannada"', 'sans-serif'],
        tamil: ['"Noto Sans Tamil"', 'sans-serif'],
        telugu: ['"Noto Sans Telugu"', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(10,36,26,0.04), 0 12px 32px -12px rgba(10,36,26,0.18)',
        lift: '0 2px 4px rgba(10,36,26,0.05), 0 24px 60px -24px rgba(10,36,26,0.30)',
        inset: 'inset 0 1px 0 rgba(255,255,255,0.06)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { opacity: '0.4' },
          '50%': { opacity: '1' },
          '100%': { opacity: '0.4' },
        },
      },
      animation: {
        float: 'float 7s ease-in-out infinite',
        shimmer: 'shimmer 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
