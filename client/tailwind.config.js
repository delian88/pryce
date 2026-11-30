/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      screens: {
        'xs': '475px',
        'xl': '1280px',
        '2xl': '1536px',
        '3xl': '1800px',
      },
      colors: {
        pryce: {
          navy: '#272973',
          dark: '#1b1d52',
          deep: '#0f1133',
          surface: '#f5f7fd',
          blue: '#1a56db',
          cyan: '#38bdf8',
          lightCyan: '#7dd3fc',
          accent: '#0693e3',
          border: '#e2e8f4',
          card: '#ffffff'
        }
      },
      fontFamily: {
        sans: ['Geologica', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['Geologica', 'sans-serif'],
        body: ['Commissioner', 'Inter', 'sans-serif']
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(39, 41, 115, 0.08)',
        'card': '0 10px 30px -5px rgba(39, 41, 115, 0.12)',
        'glow': '0 0 25px rgba(56, 189, 248, 0.35)',
        'navy-lg': '0 20px 40px -15px rgba(27, 29, 82, 0.3)'
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.6', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.05)' },
        }
      },
      animation: {
        float: 'float 4s ease-in-out infinite',
        'float-slow': 'float 7s ease-in-out infinite',
        pulseGlow: 'pulseGlow 3s ease-in-out infinite',
      }
    },
  },
  plugins: [],
}
