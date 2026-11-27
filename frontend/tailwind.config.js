import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  "#e8f4f8",
          100: "#c5d9e8",
          200: "#a0bcd0",
          300: "#6a9bb8",
          400: "#2d6a9f",
          500: "#16213e",
          600: "#0f3460",
          700: "#1a3a5c",
          800: "#0d2137",
          900: "#050d1a",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [animate],
}

