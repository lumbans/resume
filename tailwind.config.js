export default {
  darkMode: 'class',
  content: ['./index.html', './admin/index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { navy: { DEFAULT: '#101C2C', light: '#17283C' },
        platinum: { DEFAULT: '#E9EAEC', light: '#F4F5F6', dark: '#C9CCD1' },
        gold: { DEFAULT: '#B08D57', dark: '#8A6A35', light: '#C5A66A' },
        link: '#5B9BD5' },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'], serif: ['"Source Serif 4"', 'Georgia', 'serif'] },
    },
  },
};
