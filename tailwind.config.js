/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Montserrat', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        graphite: '#12151C',
        surface: '#1C212B',
        fox: {
          DEFAULT: '#f97316',
          amber: '#f59e0b',
          dark: '#ea580c',
          deep: '#c2410c',
        },
      },
      boxShadow: {
        fox: '0 10px 40px -10px rgba(249, 115, 22, 0.35)',
        'fox-soft': '0 8px 28px -12px rgba(245, 158, 11, 0.3)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float3d: {
          '0%, 100%': {
            transform: 'perspective(700px) rotateY(-10deg) rotateX(6deg) translateY(0)',
          },
          '50%': {
            transform: 'perspective(700px) rotateY(10deg) rotateX(-4deg) translateY(-12px)',
          },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        'float-3d': 'float3d 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};