import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base "./" + HashRouter: chạy được ở GitHub Pages với bất kỳ tên repo nào.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "./",
  build: { chunkSizeWarningLimit: 1600 },
});
