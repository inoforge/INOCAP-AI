import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./features/**/*.{ts,tsx}"],
  theme: { extend: { colors: { navy: "#0b1b3a", brand: "#2563eb", surface: "var(--surface)", ink: "var(--ink)", muted: "var(--muted)", line: "var(--line)" } } },
  plugins: [],
} satisfies Config;
