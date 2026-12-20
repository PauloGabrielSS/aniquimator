import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import svgr from "vite-plugin-svgr";
import path from "path";

// Lista de arquivos do build, para o service worker (public/sw.js) guardar o site inteiro.
const offlineList = () => ({
  name: "aniq-offline-list",
  generateBundle(_, bundle) {
    const entry = Object.values(bundle).find((f) => f.isEntry).fileName;
    const files = Object.keys(bundle).filter((f) => f.startsWith("assets/")).map((f) => `/${f}`);
    this.emitFile({ type: "asset", fileName: "offline.json", source: JSON.stringify({ entry, files }) });
    this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ entry }) });
  },
});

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
    offlineList(),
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
