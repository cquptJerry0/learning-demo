import { resolve } from "node:path";

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
};

export default defineConfig({
  plugins: [react()],
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    lib: {
      entry: resolve(__dirname, "src/microApp.tsx"),
      formats: ["umd"],
      name: "RunCenterMicroApp",
      fileName: () => "run-center.js",
      cssFileName: "run-center",
    },
  },
  preview: {
    port: 7102,
    strictPort: true,
    headers: corsHeaders,
  },
});
