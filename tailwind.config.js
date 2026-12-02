/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FDFBF5',
          100: '#FBF6EC',
          200: '#F5EDDD',
          300: '#EDE1CB',
        },
        forest: {
          50: '#EEF7F2',
          100: '#DDEFE5',
          200: '#BCE0CC',
          300: '#8CC9AA',
          400: '#4FAE85',
          500: '#1F8F64',
          600: '#137450',
          700: '#0E6142',
          800: '#0A4C34',
          900: '#073826',
        },
        ink: '#16241F',
        muted: '#65746C',
        line: '#E9E1D1',
        gold: '#B07C2A',
      },
      fontFamily: {
        sans: [
          '"PingFang HK"',
          '"PingFang TC"',
          '"Noto Sans TC"',
          '"Microsoft JhengHei"',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
        display: ['"PingFang HK"', '"Noto Sans TC"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(22,36,31,0.05), 0 12px 28px -22px rgba(22,36,31,0.35)',
        lift: '0 18px 40px -28px rgba(22,36,31,0.45)',
      },
      borderRadius: {
        '4xl': '1.75rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        'slide-in': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'toast-in': {
          '0%': { opacity: '0', transform: 'translate(-50%, 12px)' },
          '100%': { opacity: '1', transform: 'translate(-50%, 0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
        'slide-up': 'slide-up 0.3s cubic-bezier(0.22,1,0.36,1) both',
        'slide-in': 'slide-in 0.3s cubic-bezier(0.22,1,0.36,1) both',
        'toast-in': 'toast-in 0.25s ease-out both',
      },
    },
  },
  plugins: [],
};
