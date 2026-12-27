// Transporte HTTP da API: resposta JSON (com gzip quando compensa) e leitura do corpo.
import zlib from "node:zlib";
import { httpError } from "./auth.js";

export const MAX_BODY = 15 * 1024 * 1024; // fichas podem ter imagens em base64
const GZIP_MIN = 1024;

export function send(res, status, body, cors) {
  const payload = body === undefined ? "" : JSON.stringify(body);
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    Vary: "Accept-Encoding",
    // JSON nunca deve ser interpretado como outra coisa pelo navegador.
    "X-Content-Type-Options": "nosniff",
    ...cors,
  };
  const plain = () => {
    res.writeHead(status, headers);
    res.end(payload);
  };
  // Respostas pequenas (quase todas as consultas periódicas) não compensam comprimir.
  if (payload.length < GZIP_MIN || !/\bgzip\b/.test(String(res.req?.headers["accept-encoding"] || ""))) return plain();
  zlib.gzip(payload, (err, buf) => {
    if (err) return plain();
    res.writeHead(status, { ...headers, "Content-Encoding": "gzip", "Content-Length": buf.length });
    res.end(buf);
  });
}

export function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(httpError(413, "Dados grandes demais."));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(httpError(400, "JSON inválido."));
      }
    });
    req.on("error", reject);
  });
}
