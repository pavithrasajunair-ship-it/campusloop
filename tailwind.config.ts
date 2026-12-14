import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F6F2EA",      // warm off-white page
        card: "#FFFDF8",       // raised surfaces
        ink: { DEFAULT: "#1C1B19", soft: "#4A4741", mute: "#8A857B" },
        line: "#E4DED2",
        loop: { DEFAULT: "#F2542D", deep: "#C93F1C", tint: "#FDE6DD" }, // signature accent
        moss: { DEFAULT: "#3F6B4A", tint: "#E3EDE3" },  // verified / positive
        amber: { DEFAULT: "#B7791F", tint: "#FBF0DA" },  // caution
      },
      fontFamily: {
        display: ['"Instrument Serif"', "Georgia", "serif"],
        sans: ['"Instrument Sans"', "system-ui", "sans-serif"],
      },
      borderRadius: { card: "14px" },
      boxShadow: { lift: "0 1px 0 rgba(28,27,25,.04), 0 8px 24px -12px rgba(28,27,25,.18)" },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
        rise: { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: { rise: "rise .35s ease-out both" },
    },
  },
  plugins: [],
} satisfies Config;
