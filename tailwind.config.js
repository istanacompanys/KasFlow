/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        kasflow: {
          navy: '#0F172A',
          slate: '#1E293B',
          accent: '#2563EB',
          muted: '#475569',
          border: '#E2E8F0',
          surface: '#F1F5F9',
          badgeBg: '#E0E7FF',
          badgeText: '#3730A3',
          emerald: '#10B981',
          emeraldText: '#047857',
          warning: '#F59E0B',
          warningText: '#B45309',
          danger: '#DC2626',
        },
      },
      borderRadius: {
        card: '16px',
      },
      spacing: {
        screen: '16px',
        cardGap: '12px',
        nav: '72px',
        fab: '64px',
      },
    },
  },
  plugins: [],
};
