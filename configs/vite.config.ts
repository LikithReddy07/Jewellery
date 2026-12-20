import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import site from "./site.json";

export default defineConfig({
  plugins: [react()],
  base: site.base,
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "./../index.html"),
      },
      output: {
        // Long-lived vendor chunks (design 4.6), so app edits don't bust React or Framer Motion.
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler|react-router)\//.test(id)) return "vendor";
          if (/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(id)) return "motion";
          return undefined;
        },
      },
    },
  },
});
