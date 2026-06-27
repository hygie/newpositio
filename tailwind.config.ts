import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1440px",
      },
    },
    extend: {
      colors: {
        // Sober trading-desk palette. Bias colours follow the spec strictly:
        // bullish = blue, bearish = orange, neutral = grey.
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: "hsl(var(--card))",
        "card-foreground": "hsl(var(--card-foreground))",
        muted: "hsl(var(--muted))",
        "muted-foreground": "hsl(var(--muted-foreground))",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        accent: "hsl(var(--accent))",
        "accent-foreground": "hsl(var(--accent-foreground))",
        bull: {
          DEFAULT: "hsl(212 70% 58%)",
          soft: "hsl(212 60% 20%)",
          fg: "hsl(212 90% 78%)",
        },
        bear: {
          DEFAULT: "hsl(28 80% 56%)",
          soft: "hsl(28 60% 20%)",
          fg: "hsl(28 90% 72%)",
        },
        neutralz: {
          DEFAULT: "hsl(220 8% 46%)",
          soft: "hsl(220 10% 22%)",
          fg: "hsl(220 12% 72%)",
        },
      },
      borderRadius: {
        lg: "0.6rem",
        md: "0.45rem",
        sm: "0.3rem",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
