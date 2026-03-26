/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        apple: {
          blue: '#0A84FF',
        },
        dk: {
          bg: '#000000',
          card: '#1C1C1E',
          elevated: '#2C2C2E',
          border: '#38383A',
          separator: '#48484A',
          text: '#F5F5F7',
          'text-secondary': '#AEAEB2',
          muted: '#8E8E93',
          subtle: '#636366',
        }
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'Inter',
          'SF Pro Display',
          'SF Pro Text',
          'Helvetica Neue',
          'Arial',
          'sans-serif'
        ],
      },
      borderRadius: {
        'apple': '12px',
        'apple-lg': '16px',
      },
      transitionDuration: {
        '150': '150ms',
      }
    },
  },
  plugins: [],
}
