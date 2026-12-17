import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// A relative base lets the same build work at any path, including GitHub Pages.
export default defineConfig({
  base: "./",
  plugins: [react()],
  test: { environment: "jsdom" },
});
