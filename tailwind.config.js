/** @type {import('tailwindcss').Config} */
export default {
  content: ["./www/index.html"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        surfaceAlt: "var(--surface-alt)",
        borderCol: "var(--border)",
        textMain: "var(--text-main)",
        textMuted: "var(--text-muted)",
        accent: "var(--accent)",
        accentText: "var(--accent-text)",
        highlight: "var(--highlight)"
      }
    }
  },
  plugins: []
};
