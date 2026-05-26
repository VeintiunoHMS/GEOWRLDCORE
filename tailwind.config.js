/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        hyper: {
          bg: '#030508',
          panel: 'rgba(6, 12, 20, 0.82)',
          border: 'rgba(0, 229, 255, 0.22)',
          cyan: '#00E5FF',
          phosphor: '#7CFFCB',
          warn: '#FF6B35',
          crimson: '#C41E2A',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px rgba(0, 229, 255, 0.15)',
        'glow-sm': '0 0 12px rgba(0, 229, 255, 0.25)',
      },
    },
  },
  plugins: [],
};
