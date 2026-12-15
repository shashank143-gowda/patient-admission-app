import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite settings: we only need the React plugin.
// The chart library (Recharts) is big, so we raise the size warning limit.
export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1000 },
});
