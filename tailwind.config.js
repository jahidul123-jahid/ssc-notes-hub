/** @type {import('tailwindcss').Config} */
// Design direction: an SSC exercise notebook. Paper-white neutrals, fountain-pen ink
// as the single accent, the red-orange notebook margin as the signature detail.
const ink = {
  50: '#F1F4FA', 100: '#E2E8F4', 200: '#C3CFE7', 300: '#98ACD3', 400: '#6782B9',
  500: '#42609F', 600: '#2F4C8A', 700: '#263E72', 800: '#1F325C', 900: '#18274A', 950: '#0F1A33',
};
const paper = {
  50: '#F8F7F4', 100: '#F1EFEA', 200: '#E4E1DA', 300: '#CFCAC0', 400: '#A39E93',
  500: '#78736A', 600: '#5C584F', 700: '#47443D', 800: '#2F2D29', 900: '#1E1D1A', 950: '#121110',
};
// Semantic colours, toned down to sit on paper
const moss = {
  50: '#F0F6F1', 100: '#DCEBDF', 200: '#B8D6BF', 300: '#8DBB98', 400: '#5F9B6E',
  500: '#3F7F51', 600: '#2F6A42', 700: '#275537', 800: '#20452E', 900: '#1A3826', 950: '#0E2116',
};
const ochre = {
  50: '#FBF6EB', 100: '#F5EACF', 200: '#EBD39C', 300: '#DFB866', 400: '#D29D3C',
  500: '#B98326', 600: '#9A6A1E', 700: '#7B521B', 800: '#63421A', 900: '#523718', 950: '#2E1D0B',
};
const brick = {
  50: '#FCF2EF', 100: '#F8E1DA', 200: '#F0BFB2', 300: '#E59682', 400: '#D96E55',
  500: '#C8553A', 600: '#AD432C', 700: '#8E3625', 800: '#742E22', 900: '#60281F', 950: '#34120D',
};

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: ink,
        // Decorative hues collapse into the ink accent
        indigo: ink, violet: ink, purple: ink, blue: ink, sky: ink, cyan: ink, teal: ink, fuchsia: ink, pink: brick,
        slate: paper, gray: paper,
        emerald: moss, green: moss,
        amber: ochre, yellow: ochre,
        rose: brick, red: brick, orange: brick,
        violetAccent: ink[600],
        margin: '#E2643F',
        primaryText: '#1E1D1A',
        secondaryText: '#5C584F',
        cardBorder: '#E4E1DA',
        lightBg: '#F8F7F4',
        paperBg: '#FBFAF7',
      },
      fontFamily: {
        bengali: ['"Hind Siliguri"', '"Noto Sans Bengali"', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 1px 2px rgba(30, 29, 26, 0.05)',
        'soft-hover': '0 2px 8px rgba(30, 29, 26, 0.08)',
        'card': '0 1px 2px rgba(30, 29, 26, 0.05)',
      },
      transitionTimingFunction: {
        DEFAULT: 'cubic-bezier(0.2, 0, 0, 1)',
      },
      transitionDuration: {
        DEFAULT: '150ms',
      },
    },
  },
  plugins: [],
}
