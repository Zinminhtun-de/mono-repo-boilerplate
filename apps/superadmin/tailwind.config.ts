import type { Config } from "tailwindcss";
import shareuiPreset from "@flowea/shareui/tailwind-preset";

const config: Config = {
  presets: [shareuiPreset],
  content: [
    "./src/**/*.{ts,tsx,mdx}",
    "../../packages/shareui/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        yati: ["var(--font-yati)", "sans-serif"],
      },
    },
  },
};

export default config;
