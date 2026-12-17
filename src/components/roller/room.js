// Salas de dados: nome no endereço e última sala usada neste aparelho.
const ROOM_KEY = "aniq.diceRoom";
const PLACES = ["torre", "floresta", "taverna", "ruina", "cidadela", "caverna", "ilha", "biblioteca", "ponte", "fortaleza", "aldeia", "cripta"];
const NAMES = ["acheron", "agartha", "alexandria", "avalon", "babel", "crescentia", "delos", "galatea", "korinth", "luxor", "megara", "nara", "oskara", "quivira", "regalia", "silea", "thule", "torren", "valica", "xanadu", "yssira", "zepro"];
const pick = (l) => l[Math.floor(Math.random() * l.length)];

/** O número no fim evita que duas mesas caiam na mesma sala. */
export const randomRoom = () => `${pick(PLACES)}-de-${pick(NAMES)}-${100 + Math.floor(Math.random() * 900)}`;

export function lastRoom() {
  try {
    return localStorage.getItem(ROOM_KEY) || "";
  } catch {
    return "";
  }
}
export function rememberRoom(scope) {
  try {
    localStorage.setItem(ROOM_KEY, scope);
  } catch {
    /* opcional */
  }
}
const SMALL = ["de", "da", "do", "das", "dos", "of", "e"];
/** "torre-de-avalon-123" → "Torre de Avalon 123" */
export const roomTitle = (scope) => String(scope || "").split("-").filter(Boolean).map((w, i) => (i && SMALL.includes(w) ? w : w[0].toUpperCase() + w.slice(1))).join(" ");
