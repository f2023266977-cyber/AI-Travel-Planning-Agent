/** @type {import('tailwindcss').Config} */
// Peacock Travel design system. Colors reference CSS variables (see index.css)
// so the light/dark theme toggle flips every component automatically.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

const COLOR_NAMES = [
  "primary", "on-primary", "primary-container", "on-primary-container",
  "primary-fixed", "primary-fixed-dim", "on-primary-fixed", "on-primary-fixed-variant", "inverse-primary",
  "secondary", "on-secondary", "secondary-container", "on-secondary-container",
  "secondary-fixed", "secondary-fixed-dim", "on-secondary-fixed", "on-secondary-fixed-variant",
  "tertiary", "on-tertiary", "tertiary-container", "on-tertiary-container",
  "tertiary-fixed", "tertiary-fixed-dim", "on-tertiary-fixed", "on-tertiary-fixed-variant",
  "error", "on-error", "error-container", "on-error-container",
  "background", "on-background",
  "surface", "surface-dim", "surface-bright",
  "surface-container-lowest", "surface-container-low", "surface-container",
  "surface-container-high", "surface-container-highest", "surface-variant",
  "on-surface", "on-surface-variant", "inverse-surface", "inverse-on-surface",
  "outline", "outline-variant", "surface-tint",
];

export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: Object.fromEntries(COLOR_NAMES.map((n) => [n, token(n)])),
      fontFamily: {
        sans: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "0.25rem",
        lg: "0.5rem",
        xl: "0.75rem",
      },
      maxWidth: {
        "container-max": "1280px",
      },
      spacing: {
        "section-gap": "80px",
        "margin-desktop": "64px",
        "margin-mobile": "20px",
      },
      boxShadow: {
        premium: "0 20px 40px -15px rgba(0, 95, 115, 0.10)",
      },
    },
  },
  plugins: [],
};
