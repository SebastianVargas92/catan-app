/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        background: "hsl(var(--bg))",
        foreground: "hsl(var(--text-h))",
        primary: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "#fff",
        },
      },
    },
  },
  plugins: [],
}