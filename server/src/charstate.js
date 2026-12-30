// Resumo leve do estado de um personagem para os ícones do grupo:
// condições ativas e efeitos que ele aplicou em si mesmo (feitiços,
// habilidades, danças, terioformas e símbolos). Fica em memória para não acordar o banco.

import crypto from "node:crypto";
import { cleanBonds } from "./features.js";

const CONDITIONS = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned", "dexUp", "insUp", "migUp", "wlpUp"];
const str = (v, n) => String(v ?? "").slice(0, n);

export function summarize(data) {
  const out = { c: [], s: [] };
  const st = data?.statuses && typeof data.statuses === "object" ? data.statuses : {};
  out.c = CONDITIONS.filter((k) => st[k]);
  // Aumentos/diminuições em passos (true antigo = +1).
  const b = {};
  ["dexUp", "insUp", "migUp", "wlpUp"].forEach((k) => {
    const n = st[k] === true ? 1 : Math.max(-3, Math.min(3, Math.trunc(Number(st[k]) || 0)));
    if (n) b[k] = n;
  });
  if (Object.keys(b).length) out.b = b;
  (Array.isArray(data?.selfEffects) ? data.selfEffects : []).slice(0, 20).forEach((e) => {
    if (e && e.title) out.s.push({ k: str(e.kind || "spell", 12), t: str(e.title, 80), d: str(e.duration, 60) || undefined, x: str(e.text, 780) || undefined });
  });
  (Array.isArray(data?.classes) ? data.classes : []).forEach((c) =>
    (Array.isArray(c?.spells) ? c.spells : []).forEach((sp) => {
      if (!sp) return;
      if (sp.spellType === "symbol" && Array.isArray(sp.active)) {
        sp.active
          .filter((a) => a && a.how === "self")
          .slice(0, 6)
          .forEach((a) => out.s.push({ k: "symbol", t: str(a.customName || a.name, 80), n: str(a.name, 60), ch: a.choice ?? undefined, x: a.customName ? str(a.effect, 780) || undefined : undefined }));
      }
      // Terioformas do Mutante: até duas ao mesmo tempo. O texto só vai nas criadas pela pessoa.
      (Array.isArray(sp.activeForms) ? sp.activeForms : []).slice(0, 4).forEach((f) => {
        if (!f?.name) return;
        const own = f.name === "mutant_therioform_custom_name";
        out.s.push({ k: "therio", t: str((own && f.customName) || f.name, 80), n: str(f.name, 60), x: own ? str(f.description, 780) || undefined : undefined });
      });
      if (sp.activeDance && sp.activeDance.name) {
        out.s.push({ k: "dance", t: str(sp.activeDance.customName || sp.activeDance.name, 80), n: str(sp.activeDance.name, 60), x: sp.activeDance.name === "dance_custom_name" ? str(sp.activeDance.effect, 780) || undefined : undefined });
      }
    })
  );
  // Arcano fundido, forma mágica, magissemente e veículo em uso.
  if (data?.arcanum?.name) out.s.push({ k: "arcanum", t: str(data.arcanum.name, 80) });
  const form = (Array.isArray(data?.magicForms) ? data.magicForms : []).find((f) => f?.id && f.id === data?.magicFormActive?.id);
  if (form) out.s.push({ k: "form", t: str(form.name || "Forma mágica", 80) });
  (Array.isArray(data?.classes) ? data.classes : []).forEach((c) =>
    (Array.isArray(c?.spells) ? c.spells : []).forEach((sp) => {
      if (!sp || sp.showInPlayerSheet === false) return;
      const seed = sp.spellType === "magiseed" ? sp.currentMagiseed : null;
      if (seed?.name) out.s.push({ k: "seed", t: str(seed.customName || seed.name, 80) });
      (sp.spellType === "pilot-vehicle" && Array.isArray(sp.vehicles) ? sp.vehicles : []).slice(0, 6).forEach((v) => {
        if (v?.enabled) out.s.push({ k: "vehicle", t: str(v.customName || v.name || "Veículo em uso", 80) });
      });
    })
  );
  // Emoção (balão de pensamento no retrato): vale também quando o mestre esconde os status.
  // Configurações da ficha → "Mostrar humor à mesa" desligado: o balão não sai.
  const mood = data?.sheetPrefs?.hideMood ? null : data?.mood;
  if (mood && typeof mood === "object" && (mood.emoji || mood.label)) out.m = { e: str(mood.emoji, 16), l: str(mood.label, 30) };
  // PV, PM e PI: só saem da API para quem pode ver (ver statesOf em app.js).
  const v = {};
  ["hp", "mp", "ip"].forEach((k) => {
    const x = data?.stats?.[k];
    if (x && Number(x.max) > 0) v[k] = [Number(x.current) || 0, Number(x.max)];
  });
  if (Object.keys(v).length) out.v = v;
  // Companheiro do Andarilho na luta: nome e PV (os PV seguem a mesma regra dos do dono).
  const pet = data?.companionCombat;
  if (pet?.on && pet.name) out.p = { n: str(pet.name, 80), hp: [Math.max(0, Math.trunc(Number(pet.hp)) || 0), Math.max(1, Math.trunc(Number(pet.maxHp)) || 1)] };
  return out;
}

// Assinatura do que a lista de grupos mostra da ficha (rosterOfMyGroups em groups.js).
const rosterSig = (data) => {
  const i = data?.info || {};
  const classes = (Array.isArray(data?.classes) ? data.classes : []).map((c) => [c?.name, c?.lvl]);
  const shown = [data?.name, data?.lvl, i.imgurl, i.identity, i.age, i.height, i.weight, classes, cleanBonds(i.bonds)];
  return crypto.createHash("md5").update(JSON.stringify(shown)).digest("hex");
};

export function createCharStates() {
  const chars = new Map(); // charId -> { owner, groups:Set, hidden, state }
  const loaded = new Set(); // grupos já lidos do banco desde que a API subiu
  const boot = Date.now().toString(36); // a contagem recomeça quando a API reinicia
  const revs = new Map(); // groupId -> quantas vezes a lista de personagens mudou
  const bump = (gids) => gids.forEach((g) => revs.set(g, (revs.get(g) || 0) + 1));
  return {
    /** Versão da lista de personagens e pessoas do grupo: muda quando o resumo muda. */
    rosterRev: (gid) => `${boot}.${revs.get(gid) || 0}`,
    bumpRoster: bump,
    /** Ficha gravada: guarda o estado e avisa os grupos se o resumo dela mudou. */
    saved(id, owner, data) {
      const before = chars.get(id);
      this.put(id, owner, data);
      const after = chars.get(id);
      const sig = rosterSig(data);
      if (after) after.sig = sig;
      const was = [...(before?.groups || [])];
      const is = [...(after?.groups || [])];
      if (before?.sig !== sig || before.hidden !== after?.hidden || String(was.sort()) !== String(is.sort())) bump(new Set([...was, ...is]));
    },
    put(id, owner, data) {
      const groups = Array.isArray(data?.groups) ? data.groups.map(String) : [];
      if (!groups.length) {
        chars.delete(id);
        return;
      }
      chars.set(id, { owner, groups: new Set(groups), hidden: !!data?.groupHidden, state: summarize(data), sig: chars.get(id)?.sig });
    },
    drop(id) {
      bump(chars.get(id)?.groups || []);
      chars.delete(id);
    },
    isLoaded: (gid) => loaded.has(gid),
    markLoaded(gid) {
      loaded.add(gid);
    },
    forgetGroup(gid) {
      loaded.delete(gid);
    },
    ofGroup(gid) {
      const out = [];
      chars.forEach((v, id) => v.groups.has(gid) && out.push({ id, ...v }));
      return out;
    },
  };
}
