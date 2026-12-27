/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#07080c',
          900: '#0b0d13',
          800: '#11141d',
          700: '#181c28',
          600: '#232838',
        },
        brand: {
          cyan: '#22d3ee',
          blue: '#3b82f6',
          violet: '#8b5cf6',
          lime: '#a3e635',
          red: '#ef4444',
          amber: '#f59e0b',
        },
      },
      boxShadow: {
        glass: '0 10px 40px -12px rgba(0,0,0,0.8)',
        glowCyan: '0 0 24px -6px rgba(34,211,238,0.5)',
        glowViolet: '0 0 24px -6px rgba(139,92,246,0.5)',
      },
      backgroundImage: {
        'brand-grad': 'linear-gradient(90deg,#10b981 0%,#3b82f6 50%,#8b5cf6 100%)',
        'brand-grad-soft': 'linear-gradient(135deg,rgba(16,185,129,0.18),rgba(59,130,246,0.14),rgba(139,92,246,0.16))',
      },
      keyframes: {
        pulseDot: {
          '0%,100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.35', transform: 'scale(0.75)' },
        },
        riseIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        pulseDot: 'pulseDot 1.3s ease-in-out infinite',
        riseIn: 'riseIn 0.22s ease-out',
      },
    },
  },
  plugins: [],
};