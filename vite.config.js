import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base "./" + HashRouter: chạy được ở GitHub Pages với bất kỳ tên repo nào.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "./",
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("firebase/auth") || id.includes("@firebase/auth")) return "firebase-auth";
          if (id.includes("firebase") || id.includes("@firebase")) return "firebase";
          if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom)\//.test(id)) return "react";
        },
      },
    },
  },
});
