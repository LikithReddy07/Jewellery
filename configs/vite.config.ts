import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import site from "./site.json";
import { kanakaSite } from "./plugins/kanaka-site";

export default defineConfig({
  plugins: [react(), ...kanakaSite({ root: resolve(__dirname, ".."), site })],
  base: site.base,
  build: {
    manifest: true, // read by the pages step for per-route modulepreload, then deleted
    rollupOptions: {
      input: {
        main: resolve(__dirname, "./../index.html"),
      },
      output: {
        // Long-lived chunks (design 4.6): content edits only bust the catalog, and app edits don't
        // bust React or Framer Motion.
        manualChunks(id) {
          if (id === "\0virtual:catalog") return "catalog";
          if (/node_modules\/(react|react-dom|scheduler|react-router)\//.test(id)) return "vendor";
          if (/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(id)) return "motion";
          return undefined;
        },
      },
    },
  },
});
