module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
  theme: {
    extend: {
      colors: {
        primary: {
          orange: '#fc7c4f',
          light: '#fee2d9',
          dark: '#c9633f',
          accent: '#e36033'
        },
        sidebar: '#f6f8fa',
        content: '#f2f2f2'
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};