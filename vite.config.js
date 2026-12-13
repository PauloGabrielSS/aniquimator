import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import svgr from "vite-plugin-svgr";
import path from "path";

export default defineConfig({
  plugins: [
    react(),
    // Tailwind v4 (usado pelos componentes shadcn/ui + Animate UI em src/components/ui)
    tailwindcss(),
    svgr({
      svgrOptions: {
        icon: true,
      },
    }),
  ],
  server: {
    port: 3000,
    open: true,
  },
  base: "/",
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@routes": path.resolve(__dirname, "src/routes"),
      "@local-db": path.resolve(__dirname, "src/local-db"),
    },
    extensions: [".js", ".jsx", ".ts", ".tsx"],
  },
  // sql.js (SQLite em WebAssembly) é CommonJS; o Vite precisa pré-processá-lo.
  optimizeDeps: {
    include: ["sql.js"],
  },
  build: {
    chunkSizeWarningLimit: 500,
  },
});
