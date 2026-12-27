import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import svgr from "vite-plugin-svgr";
import path from "path";
import fs from "fs";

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

// O app fica travado em português (src/translation/translate.jsx): o build leva só a chave,
// o pt-BR e o inglês quando difere da chave (o reserva de `allowedLanguages`). O data.json
// continua completo no repositório, porque o scripts/codex_classes.py grava nele.
const KEEP_LANGS = ["pt-BR", "en"];
const slimTranslations = () => ({
  name: "aniq-slim-translations",
  enforce: "pre",
  load(id) {
    if (!id.replace(/\\/g, "/").endsWith("/src/translation/data.json")) return null;
    const rows = JSON.parse(fs.readFileSync(id, "utf8"));
    const slim = rows.map((r) => {
      const out = { key: r.key };
      for (const l of KEEP_LANGS) if (r[l] && !(l === "en" && r[l] === r.key)) out[l] = r[l];
      return out;
    });
    return JSON.stringify(slim);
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
    slimTranslations(),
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
  // Testes do site (npm test): só a pasta tests/, em Node.
  test: {
    include: ["tests/**/*.test.{js,jsx,ts,tsx}"],
    environment: "node",
  },
});
