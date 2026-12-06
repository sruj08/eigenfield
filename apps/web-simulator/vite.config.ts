import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";

const coreBridgePath = decodeURIComponent(new URL("./core-bridge.ts", import.meta.url).pathname).replace(
  /^\/([A-Za-z]:\/)/,
  "$1",
);

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@eigenfield/core": coreBridgePath },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
});
