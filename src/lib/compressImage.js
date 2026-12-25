// Reduz e comprime imagens no navegador antes de salvar, para caberem com
// folga no banco gratuito. A imagem é recortada no formato pedido (como o
// quadro onde aparece), redimensionada e salva em WebP (ou JPEG, se o
// navegador não gerar WebP), baixando a qualidade até caber no limite.

export const PRESETS = {
  // Retrato do personagem: proporção 1000 × 1220.
  portrait: { width: 500, height: 610, maxBytes: 80 * 1024, focusY: 0.2 },
  // Plano de fundo do combate: do tamanho de uma tela, fica só no encontro (do mestre).
  combatBg: { width: 1920, height: 1080, maxBytes: 320 * 1024, focusY: 0.5 },
  // Capa de pasta: quadrada e pequena.
  folder: { width: 256, height: 256, maxBytes: 24 * 1024, focusY: 0.5 },
  // Foto de perfil da conta: quadrada.
  avatar: { width: 256, height: 256, maxBytes: 40 * 1024, focusY: 0.35 },
  // O que o mestre mostra à mesa: a imagem inteira, sem recorte.
  handout: { width: 1600, height: 1600, maxBytes: 380 * 1024, focusY: 0.5, whole: true },
  // Mesa: perfil quadrado (também vai para o Discord, que pede 512 ou mais) e banner 5:1.
  groupIcon: { width: 512, height: 512, maxBytes: 80 * 1024, focusY: 0.5 },
  groupCover: { width: 1500, height: 300, maxBytes: 160 * 1024, focusY: 0.5 },
  // Capa da ficha (faixa no topo, 4:1): leve, porque vai junto com a ficha.
  sheetCover: { width: 1200, height: 300, maxBytes: 90 * 1024, focusY: 0.5 },
  // Imagem de um Laço (quem ou o quê): quadrada e leve, porque vai junto com a ficha.
  bond: { width: 320, height: 320, maxBytes: 32 * 1024, focusY: 0.35 },
  // Imagem de página da wiki: inteira, média.
  wikiPic: { width: 1000, height: 1000, maxBytes: 140 * 1024, focusY: 0.5, whole: true },
  // Mapa da campanha: inteiro e grande, mas abaixo do limite da API (~450 KB).
  worldMap: { width: 2200, height: 2200, maxBytes: 420 * 1024, focusY: 0.5, whole: true },
};

const MAX_INPUT = 25 * 1024 * 1024; // arquivos maiores que isso nem são lidos

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível ler esta imagem."));
    };
    img.src = url;
  });
}

/** Tamanho aproximado, em bytes, de um data URL base64. */
export const dataUrlBytes = (dataUrl) => {
  const i = String(dataUrl).indexOf(",");
  return i === -1 ? 0 : Math.floor(((dataUrl.length - i - 1) * 3) / 4);
};

export const formatBytes = (n) => (n < 1024 ? `${n} B` : `${Math.round(n / 1024)} KB`);

/**
 * Converte um arquivo de imagem em data URL pequeno.
 * Retorna { dataUrl, bytes, width, height }.
 */
export async function compressImage(file, preset = PRESETS.portrait) {
  if (!file || !/^image\//.test(file.type)) throw new Error("Escolha um arquivo de imagem (JPG, PNG, WebP, GIF…).");
  if (file.size > MAX_INPUT) throw new Error("Imagem grande demais (máximo 25 MB antes de comprimir).");

  const img = await loadImage(file);
  const { maxBytes, focusY, whole } = preset;
  // `whole`: cabe no quadro mantendo a proporção. Senão, o quadro manda e a imagem é recortada.
  const fit = Math.min(1, preset.width / img.naturalWidth, preset.height / img.naturalHeight);
  const W = whole ? Math.max(1, Math.round(img.naturalWidth * fit)) : preset.width;
  const H = whole ? Math.max(1, Math.round(img.naturalHeight * fit)) : preset.height;

  // Recorte tipo "cover": preenche o quadro sem distorcer.
  const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const sw = W / scale;
  const sh = H / scale;
  const sx = (img.naturalWidth - sw) / 2;
  const sy = Math.max(0, Math.min(img.naturalHeight - sh, (img.naturalHeight - sh) * focusY));

  // Imagens pequenas não são ampliadas além do tamanho original.
  const outW = Math.round(Math.min(W, sw));
  const outH = Math.round(Math.min(H, sh));
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#ffffff"; // fundo para PNG transparente virar JPEG
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

  const webp = canvas.toDataURL("image/webp", 0.8).startsWith("data:image/webp");
  const type = webp ? "image/webp" : "image/jpeg";
  let quality = 0.82;
  let dataUrl = canvas.toDataURL(type, quality);
  while (dataUrlBytes(dataUrl) > maxBytes && quality > 0.4) {
    quality -= 0.08;
    dataUrl = canvas.toDataURL(type, quality);
  }
  // Mapa muito detalhado: ainda não coube, então diminui a imagem.
  while (whole && dataUrlBytes(dataUrl) > maxBytes && canvas.width > 400) {
    const w = Math.round(canvas.width * 0.85);
    canvas.height = Math.round((w / outW) * outH);
    canvas.width = w;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL(type, 0.6);
  }
  return { dataUrl, bytes: dataUrlBytes(dataUrl), width: canvas.width, height: canvas.height };
}

/** Confere se um link aponta para uma imagem que abre. */
export function checkImageUrl(url) {
  return new Promise((resolve) => {
    if (!/^https?:\/\/\S+$/i.test(url)) return resolve(false);
    const img = new Image();
    const timer = setTimeout(() => resolve(false), 10000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(true);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    img.src = url;
  });
}
