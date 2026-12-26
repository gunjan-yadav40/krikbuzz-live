/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        pitch: {
          950: '#0a1410',
          900: '#0f1f18',
          800: '#16291f',
          700: '#1f3a2c',
        },
        lime: {
          400: '#a3e635',
          500: '#84cc16',
        },
      },
      boxShadow: {
        glow: '0 0 24px -4px rgba(163,230,53,0.45)',
        card: '0 8px 30px -12px rgba(0,0,0,0.6)',
      },
      keyframes: {
        pulseDot: {
          '0%,100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(0.8)' },
        },
        riseIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        pulseDot: 'pulseDot 1.2s ease-in-out infinite',
        riseIn: 'riseIn 0.25s ease-out',
        shimmer: 'shimmer 1.6s linear infinite',
      },
      fontFamily: {
        display: ['ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};