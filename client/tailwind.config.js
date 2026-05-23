/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#166534', foreground: '#ffffff' },
        background: '#f9fafb',
        card: { DEFAULT: '#ffffff', foreground: '#111827' },
        border: '#e5e7eb',
        muted: { DEFAULT: '#f3f4f6', foreground: '#6b7280' },
        destructive: { DEFAULT: '#dc2626', foreground: '#ffffff' },
        accent: { DEFAULT: '#f0fdf4', foreground: '#166534' },
      }
    },
  },
  plugins: [],
}
