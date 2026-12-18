/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#0A6CDB',
        'primary-ink': '#0A5BC0',
        'capsule-blue': '#1A86FF',
        mint: '#00D1C1',
        navy: '#0B2D5E',
        surface: '#F4F7FB',
        'surface-blue': '#EAF4FF',
        line: '#E8EEF6',
        border: '#D6DFEC',
        'ink-2': '#4A5A72',
        'ink-3': '#5B6B82',
        muted: '#8A99AF',
        danger: '#D92D20',
        'danger-ink': '#B42318',
        'danger-bg': '#FFF4F3',
        'danger-soft': '#FFECEC',
        'danger-border': '#F3B3AD',
        amber: '#F5A524',
        'amber-ink': '#6B3F00',
        'amber-bg': '#FFF7E8',
        'amber-deep': '#3D2500',
        done: '#00A396',
        'done-ink': '#00796F',
        'done-bg': '#DFF8F5',
      },
      borderRadius: {
        card: '26px',
      },
      fontFamily: {
        sans: ["Inter", "'PingFang SC'", "'Noto Sans SC'", "'Hiragino Sans GB'", "'Microsoft YaHei'", 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
