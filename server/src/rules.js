// Regras opcionais dos livros que a mesa adotou. O servidor só guarda a escolha
// do mestre: quem aplica cada uma é o site (src/libs/tableRules.js, mesmas chaves).
export const RULE_DEFAULTS = {
  // testes
  costSuccess: false,
  invokeFail: false,
  sharedAttr: false,
  // conflito
  surprise: false,
  outsiders: false,
  superiority: false,
  enemyInit: false,
  // avanço
  blitz: false,
  booster: false,
  embodiment: false,
  mvp: false,
  // personagens
  startBonds: false,
  buyQualities: false,
  // sistemas da ficha: valem por padrão, e o mestre pode tirar da mesa
  quirks: true,
  zeroPower: true,
  camp: true,
  technospheres: false, // o mestre libera
  // livros permitidos (o Livro Básico vale sempre)
  bookHigh: true,
  bookNatural: true,
  bookTechno: true,
  bookCodex: true,
  bookPlaytest: true,
};
const VOTES = ["embodiment", "mvp"];

const ids = (v) => (Array.isArray(v) ? v : []).map(String).filter((x) => /^[A-Za-z0-9_.-]{1,100}$/.test(x)).slice(0, 40);

/** Todas as regras com o valor em vigor. `last`: quem ganhou os últimos bônus de EXP por votação. */
export function fullRules(saved) {
  const s = saved && typeof saved === "object" ? saved : {};
  const out = { ...RULE_DEFAULTS };
  for (const k of Object.keys(out)) if (typeof s[k] === "boolean") out[k] = s[k];
  out.last = Object.fromEntries(VOTES.map((k) => [k, ids(s.last?.[k])]));
  return out;
}

/** Só chaves conhecidas; o resto é ignorado. */
export function cleanRules(body) {
  const b = body && typeof body === "object" ? body : {};
  const out = {};
  for (const k of Object.keys(RULE_DEFAULTS)) if (typeof b[k] === "boolean") out[k] = b[k];
  if (b.last && typeof b.last === "object") out.last = Object.fromEntries(VOTES.map((k) => [k, ids(b.last[k])]));
  return out;
}
