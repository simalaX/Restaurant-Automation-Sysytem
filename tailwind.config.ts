import type { Config } from "tailwindcss";

// Colours read CSS variables from app/globals.css, so dark and light themes share the same class names.
const v = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: v("ivory"),
        paper: v("paper"),
        line: v("line"),
        ink: v("ink"),
        muted: v("muted"),
        forest: v("forest"),
        gold: v("gold"),
        champagne: v("champagne"),
        bronze: v("bronze"),
        emerald: v("emerald"),
        "emerald-soft": v("emerald-soft"),
        wine: v("wine"),
        blush: v("blush"),
        red: { 50: v("red-50"), 900: v("red-900") },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 2px 12px -2px rgb(var(--c-shadow) / 0.24), 0 1px 3px 0 rgb(var(--c-shadow) / 0.18)",
        card: "0 16px 40px -12px rgb(var(--c-shadow) / 0.3), 0 2px 10px -2px rgb(var(--c-shadow) / 0.2)",
      },
    },
  },
  plugins: [],
};

export default config;