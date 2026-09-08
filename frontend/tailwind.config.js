/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#2DC275',
          green: '#2DC275',
          hover: '#26AD67',
          light: '#EAFBF2',
          black: '#000000',
          dark: '#27272A',
        },
        surface: {
          light: '#F7F7F7',
          muted: '#F4F4F5',
          border: '#E4E4E7',
          text: '#18181B',
          secondary: '#71717A',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        sm: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px',
      }
    },
  },
  plugins: [],
}