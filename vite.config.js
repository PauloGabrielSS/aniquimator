import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import svgr from "vite-plugin-svgr";
import path from "path";
import fs from "fs";
import crypto from "crypto";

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

// Política de segurança do site (CSP), só no build. O Render serve o site estático sem cabeçalhos
// próprios, então ela vai numa <meta> no topo do index.html. Os scripts embutidos no HTML entram
// pelo hash (sha256): qualquer outro script embutido ou atributo onclick="" é bloqueado.
// Endereços de fora que o site usa: API e Neon Auth (variáveis VITE_*), Google (fontes, login do
// backup no Drive), GitHub (versão do app), Spotify e YouTube (players). Veja docs/seguranca.md.
const origin = (v) => {
  const t = String(v || "").trim().replace(/\/+$/, "");
  if (!t) return "";
  const url = /^https?:\/\//.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(url.replace(/^(https?:\/\/)([a-z0-9-]+)(?=[:/]|$)/i, (m, p, h) => (h === "localhost" ? m : `${p}${h}.onrender.com`)));
    return u.origin;
  } catch {
    return "";
  }
};
export const sitePolicy = (html, env) => {
  const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash("sha256").update(m[1]).digest("base64")}'`);
  const api = [origin(env.VITE_API_URL), origin(env.VITE_NEON_AUTH_URL)].filter(Boolean).join(" ");
  return [
    "default-src 'self'",
    `script-src 'self' 'wasm-unsafe-eval' ${hashes.join(" ")} https://accounts.google.com/gsi/client`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style",
    "font-src 'self' data: https://fonts.gstatic.com",
    `img-src 'self' data: blob: https: ${api}`,
    "media-src 'self' data: blob:",
    `connect-src 'self' ${api} https://www.googleapis.com https://accounts.google.com https://api.github.com https://fonts.googleapis.com https://fonts.gstatic.com`,
    "frame-src 'self' https://open.spotify.com https://www.youtube.com https://www.youtube-nocookie.com https://accounts.google.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
};
const securityPolicy = () => {
  let env = {};
  return {
    name: "aniq-csp",
    apply: "build",
    configResolved(c) {
      env = c.env;
    },
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const meta = `<meta http-equiv="Content-Security-Policy" content="${sitePolicy(html, env)}" />`;
        return html.replace(/<head>/, `<head>\n    ${meta}`);
      },
    },
  };
};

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
    securityPolicy(),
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
