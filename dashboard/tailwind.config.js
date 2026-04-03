/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#6C63FF',
          light: '#8B83FF',
          dark: '#5A52D5',
          50: '#F0EFFF',
          100: '#E0DEFF',
          200: '#C1BDFF',
          300: '#A29CFF',
          400: '#8B83FF',
          500: '#6C63FF',
          600: '#5A52D5',
          700: '#4842AB',
          800: '#363181',
          900: '#242157',
        },
        background: '#0F0F1A',
        surface: {
          DEFAULT: '#1A1A2E',
          light: '#252540',
          dark: '#12121F',
        },
        success: {
          DEFAULT: '#00D68F',
          light: '#33E0A5',
          dark: '#00B377',
        },
        warning: {
          DEFAULT: '#FFAA00',
          light: '#FFBB33',
          dark: '#CC8800',
        },
        danger: {
          DEFAULT: '#FF3D71',
          light: '#FF6B8E',
          dark: '#CC315A',
        },
        muted: '#8F9BB3',
        'text-primary': '#FFFFFF',
        'text-secondary': '#C4C4D4',
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'glass': '16px',
      },
      backdropBlur: {
        'glass': '20px',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
        'fade-in': 'fadeIn 0.5s ease-out',
        'spin-slow': 'spin 3s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(108, 99, 255, 0.2)' },
          '100%': { boxShadow: '0 0 20px rgba(108, 99, 255, 0.6)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
