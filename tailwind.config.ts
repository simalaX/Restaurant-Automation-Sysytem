import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Surfaces
        ivory: "#0C0B0A",
        paper: "#161412",
        line: "#2E2A24",

        // Text
        ink: "#F4EFE6",
        muted: "#A39A8A",

        // Accents. "forest" is the name the pages already use; in this palette it is champagne.
        forest: "#D6BC8B",
        gold: "#C29D59",
        champagne: "#EADBB8",
        bronze: "#7A5C34",

        // Rich panels
        emerald: "#0F3B30",
        "emerald-soft": "#1C5244",

        // Status
        wine: "#3A1518",
        blush: "#F0C9C2",

        // Alerts. Only the 50 and 900 shades are remapped; other red shades keep Tailwind's defaults.
        red: {
          50: "#3A1518",
          900: "#F0C9C2",
        },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 2px 12px -2px rgb(0 0 0 / 0.35), 0 1px 3px 0 rgb(0 0 0 / 0.25)",
        card: "0 16px 40px -12px rgb(0 0 0 / 0.55), 0 2px 10px -2px rgb(0 0 0 / 0.3)",
      },
    },
  },
  plugins: [],
};

export default config;