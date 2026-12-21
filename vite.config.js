import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Deploying under a sub-path (e.g. GitHub Pages at /my-repo/)?
//   VITE_BASE=/my-repo/ npm run build
// The value must start and end with "/" - the Java runner derives its jar URL from it.
export default defineConfig({
  base: process.env.VITE_BASE || "/",
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
});
