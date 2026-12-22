import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const singleFile = process.env.SINGLE_FILE === "1";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    strictPort: true,
    hmr: {
      port: 3000,
    },
  },
  build: singleFile
    ? {
        outDir: "dist-single",
        emptyOutDir: true,
        rollupOptions: {
          output: {
            inlineDynamicImports: true,
          },
        },
      }
    : {
        rollupOptions: {
          output: {
            manualChunks(id) {
              if (id.includes("node_modules")) {
                if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) {
                  return "react-vendor";
                }
                if (id.includes("lucide-react")) return "icons";
                return undefined;
              }
              if (id.includes("/src/data/lessons")) return "course-data";
              return undefined;
            },
          },
        },
      },
});
