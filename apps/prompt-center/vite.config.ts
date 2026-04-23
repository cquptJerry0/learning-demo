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
      name: "PromptCenterMicroApp",
      fileName: () => "prompt-center.js",
      cssFileName: "prompt-center",
    },
  },
  preview: {
    port: 7101,
    strictPort: true,
    headers: corsHeaders,
  },
});
