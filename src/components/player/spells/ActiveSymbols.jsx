import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Flame, Minus, Plus, Sparkles, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSheetJump } from "@/lib/sheetJump";
import { SPRING } from "@/lib/motion";
import { SYMBOLS, symbolMeta } from "../../../libs/symbolSigils";
import SymbolSigil from "./SymbolSigil";
import SymbolCircle, { LearnedSymbols } from "./SymbolCircle";
import { SymbolDescription, SymbolTitle, symbolChoiceLabel } from "./SpellSymbolistSymbolsModal";
import SpendToggle from "../../shell/SpendToggle";
import AllyPicker, { useGroupAllies, applyToAllies } from "../playerSheet/AllyPicker";
import CastIsland, { IslandCost, useBriefly, useOnlyOne } from "../playerSheet/CastIsland";
import { TargetPicker } from "../../battle/SendToBattle";
import useFoes, { tellMaster } from "@/hooks/useFoes";
import { toast } from "@/components/shell/toast";
import { useTranslate } from "../../../translation/translate";

/** Nível de Simbolismo do personagem (limite de ativos = NP + 1). */
export function symbolismLevel(player) {
  let lvl = 0;
  (player?.classes || []).forEach((c) =>
    (c.skills || []).forEach((s) => {
      if (s.skillName === "Symbolism") lvl = Math.max(lvl, Number(s.currentLvl) || 0);
    })
  );
  return lvl;
}

/** Criar um símbolo (mesmo com várias cópias no mesmo ataque) custa 2 PI. */
const COST = 2; // antes de Bolsos Fundos: o custo desta ficha vem em `pay.cost`

const HOW = [
  { id: "self", label: "Em mim" },
  { id: "ally", label: "Aliado" },
  { id: "enemy", label: "Inimigos (ataque livre)" },
];

/** Aliado do grupo que carrega o símbolo (pelo personagem escolhido ou, nos antigos, pelo nome). */
function bearerOf(symbol, allies) {
  if (symbol.how !== "ally") return null;
  const name = (symbol.target || "").trim().toLowerCase();
  return allies.find((a) => a.id === symbol.targetId) || (name && allies.find((a) => a.name.trim().toLowerCase() === name)) || null;
}

function BearerFace({ ally }) {
  return ally.img ? (
    <img src={ally.img} alt="" title={ally.name} className="size-7 shrink-0 rounded-full border object-cover" />
  ) : (
    <span title={ally.name} aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full border bg-muted text-[0.6875rem] font-bold">{ally.name.slice(0, 1).toUpperCase()}</span>
  );
}

const uid = () => Math.random().toString(36).slice(2, 9);

/** Uma criatura só carrega um símbolo. Dois adversários de mesmo nome se distinguem pela chave no combate. */
export const sameBearer = (a, s) => (a.target || "").toLowerCase() === (s.target || "").toLowerCase() && (!a.targetId || !s.targetId || a.targetId === s.targetId);

/** Símbolos ativos dentro da ilha: selo, quem carrega e destruir. `leaving` = os que o novo vai substituir. */
function ActiveStrip({ active, limit, everyone, leaving = [], onDestroy, className }) {
  return (
    <div className={cn("flex items-center gap-2 overflow-x-auto [scrollbar-width:none]", className)}>
      <span className="shrink-0 text-xs text-muted-foreground">Ativos <b className={cn("tabular-nums", active.length >= limit ? "text-amber-700 dark:text-amber-300" : "text-foreground")}>{active.length}/{limit}</b></span>
      {active.map((a) => {
        const meta = symbolMeta(a);
        const choice = symbolChoiceLabel(a);
        const bearer = bearerOf(a, everyone);
        const out = leaving.includes(a.id);
        const name = `${meta.prefix} ${meta.title}${choice ? ` (${choice})` : ""}`;
        return (
          <span key={a.id} title={`${name} em ${a.target}${out ? ": será substituído" : ""}`} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border bg-background/60 py-0.5 pl-0.5", out && "border-dashed opacity-60")} style={{ borderColor: `color-mix(in oklab, ${meta.color} 60%, transparent)` }}>
            <SymbolSigil meta={meta} choice={a.choice ?? null} size={30} />
            <span className="max-w-28 leading-tight">
              <span className={cn("block truncate text-xs font-semibold", out && "line-through")}>{meta.title}{choice ? ` · ${choice}` : ""}</span>
              <span className="block truncate text-[0.6875rem] text-muted-foreground">{bearer?.name || a.target}</span>
            </span>
            <button type="button" onClick={() => onDestroy(a)} aria-label={`Destruir ${name}, em ${a.target}`} title="Destruir" className="grid size-8 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-red-500/10 hover:text-red-600 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
              <Trash2 className="size-3.5" />
            </button>
          </span>
        );
      })}
    </div>
  );
}

function CreatePanel({ start, learned, active, limit, everyone, onDestroy, onCreate, onCancel, selfId, groups, fromName, pay }) {
  const panel = useRef(null);
  useOnlyOne(true, onCancel);
  // Aberto lá de baixo, pelos aprendidos: a página sobe até o painel.
  useEffect(() => {
    if (start) panel.current?.scrollIntoView?.({ block: "center", behavior: "smooth" });
  }, [start]);
  const { t } = useTranslate();
  const allies = useGroupAllies(selfId);
  const [allyIds, setAllyIds] = useState([]);
  const [name, setName] = useState(start?.name || learned[0]?.name);
  const [choice, setChoice] = useState(null);
  const [mode, setMode] = useState("gain");
  const [how, setHow] = useState("self");
  const [targets, setTargets] = useState("");
  const [copies, setCopies] = useState(1);
  const sym = learned.find((s) => s.name === name) || learned[0];
  const meta = symbolMeta(sym);
  const needsChoice = !!meta.options;
  const me = { id: selfId, name: fromName, groups };
  const { fight, foes, setFoes, marked } = useFoes(me, { on: how === "enemy", max: 30 });
  const picked = how === "enemy" ? marked : how === "ally" ? allies.filter((a) => allyIds.includes(a.id)) : [];
  const typed = targets.split(",").map((s) => s.trim()).filter(Boolean);
  const count = how !== "enemy" ? 1 : fight ? Math.max(1, marked.length) : copies;
  const targetOf = (i) => (how === "self" ? "Eu" : (picked[i]?.name ?? typed[i]) || (how === "enemy" ? `Inimigo ${i + 1}` : "Aliado"));
  const plan = Array.from({ length: count }, (_, i) => ({ target: targetOf(i), targetId: picked[i]?.id }));
  // Quem já carrega um símbolo troca de símbolo: esse não ocupa mais um lugar no limite.
  const leaving = active.filter((a) => plan.some((s) => sameBearer(a, s))).map((a) => a.id);
  const free = Math.max(0, limit - (active.length - leaving.length));
  const over = count > free;
  const short = !!pay?.on && pay.have < pay.cost;
  const missing = needsChoice && choice == null ? "Falta a escolha" : over ? "Limite de ativos" : how === "enemy" && fight && !marked.length ? "Marque quem foi atingido" : how === "ally" && allies.length && !picked.length ? "Marque o aliado" : "";
  const ok = sym && !missing && !short;
  const shown = how === "self" ? [{ id: "self", name: "Em mim" }] : picked.length ? picked : typed.slice(0, count).map((n, i) => ({ id: `${i}`, name: n }));

  const create = () => {
    const base = { name: sym.name, customName: sym.customName, effect: sym.effect };
    if (needsChoice) Object.assign(base, { choice, ...(meta.modes ? { mode } : {}) });
    const list = Array.from({ length: count }, (_, i) => ({
      ...base,
      id: uid(),
      how,
      ...(picked[i] && { targetId: picked[i].id }),
      target: plan[i].target,
    }));
    if (how === "enemy" && fight) tellMaster(fight, me, `${meta.prefix} ${meta.title}${needsChoice ? ` (${meta.options[choice]})` : ""}`, foes).catch((e) => toast.error(e.message));
    if (how === "ally" && picked.length) {
      const choiceTxt = needsChoice && meta.options ? ` (${meta.options[choice]}${meta.modes ? ` · ${meta.modes.find((m) => m.id === mode)?.label}` : ""})` : "";
      const desc = SYMBOLS[sym.name] ? t(`${sym.name}_desc`) : sym.effect || "";
      applyToAllies(allies, allyIds, {
        title: `${meta.prefix} ${meta.title}${choiceTxt}`,
        text: String(desc).replace(/\*\*/g, "").slice(0, 780),
        duration: "Até ser destruído",
        fromName: fromName || "Simbolista",
      });
    }
    onCreate(list);
  };

  return (
    <div ref={panel} className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-3">
      <CastIsland
        open
        anchor={panel}
        player={me}
        pill={shown.map((x) => x.name).join(", ")}
        color={meta.color}
        title={`${meta.prefix} ${meta.title}${needsChoice && choice != null ? ` (${meta.options[choice]})` : ""}`}
        targets={shown}
        onRemove={picked.length ? (id) => (how === "enemy" ? setFoes : setAllyIds)((v) => v.filter((x) => x !== id)) : undefined}
        count={missing || (count > shown.length ? `${count} cópia${count > 1 ? "s" : ""}` : "")}
        cost={<IslandCost cost={pay?.cost ?? COST} have={pay?.have ?? 0} on={!!pay?.on} />}
        onCancel={onCancel}
        top={active.length > 0 && <ActiveStrip active={active} limit={limit} everyone={everyone} leaving={leaving} onDestroy={onDestroy} className="px-4 pt-3" />}
      >
        <Button className="rounded-full" disabled={!ok} onClick={create}><Sparkles className="size-4" /> Criar{count > 1 ? ` ${count}` : ""}</Button>
      </CastIsland>
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">Preparar símbolo · ação Inventário, {pay?.cost ?? COST} PI</span>
        <button type="button" onClick={onCancel} className="rounded p-1 text-muted-foreground hover:bg-muted" aria-label="Cancelar">
          <X className="size-4" />
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {learned.map((s, i) => {
          const m = symbolMeta(s);
          const on = s.name === sym?.name && (s.customName || "") === (sym?.customName || "");
          return (
            <button
              key={i}
              type="button"
              onClick={() => { setName(s.name); setChoice(null); }}
              className={cn("rounded-full border px-2.5 py-1 text-xs font-medium transition-colors", on ? "text-[#0b1020]" : "hover:bg-muted")}
              style={on ? { background: m.color, borderColor: m.color } : { borderColor: m.color + "66" }}
            >
              {m.title}
            </button>
          );
        })}
      </div>

      {sym && (
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
          <div className="aq-sigil-well shrink-0 rounded-xl p-1" style={{ "--sigil": meta.color }}>
            <SymbolSigil key={meta.title} draw meta={meta} choice={choice} onPick={needsChoice ? setChoice : undefined} size={120} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {needsChoice && (
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted-foreground">Escolha</span>
                <div className="flex flex-wrap gap-1">
                  {meta.options.map((o, i) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setChoice(i)}
                      className={cn("rounded-full border px-2 py-0.5 text-xs", choice === i ? "font-semibold text-[#0b1020]" : "hover:bg-muted")}
                      style={choice === i ? { background: meta.color, borderColor: meta.color } : undefined}
                    >
                      {o}
                    </button>
                  ))}
                </div>
                {meta.modes && (
                  <div className="flex gap-1">
                    {meta.modes.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMode(m.id)}
                        className={cn("rounded-md border px-2 py-0.5 text-xs", mode === m.id ? "border-primary bg-primary/15" : "text-muted-foreground")}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">Aplicar</span>
              <div className="flex flex-wrap gap-1">
                {HOW.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setHow(h.id)}
                    className={cn("rounded-md border px-2 py-1 text-xs", how === h.id ? "border-primary bg-primary/15 font-semibold" : "text-muted-foreground hover:bg-muted")}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>
            {how === "ally" && allies.length > 0 && <AllyPicker allies={allies} selected={allyIds} onChange={setAllyIds} max={1} label="Aliado da mesa" />}
            {how === "enemy" && fight && <TargetPicker npcs={fight.battle.npcs} value={foes} onChange={setFoes} />}
            {how !== "self" && !(how === "ally" && allies.length > 0) && !(how === "enemy" && fight) && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={targets}
                  onChange={(e) => setTargets(e.target.value)}
                  placeholder={how === "enemy" ? "Nomes dos inimigos, separados por vírgula" : "Nome do aliado"}
                  className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-primary/40"
                />
                {how === "enemy" && (
                  <div className="flex items-center gap-1 text-xs">
                    Atingidos
                    <Button size="icon" variant="outline" className="size-7" onClick={() => setCopies((c) => Math.max(1, c - 1))}><Minus className="size-3" /></Button>
                    <span className="w-5 text-center font-semibold tabular-nums">{copies}</span>
                    <Button size="icon" variant="outline" className="size-7" onClick={() => setCopies((c) => c + 1)}><Plus className="size-3" /></Button>
                  </div>
                )}
              </div>
            )}
            {how === "enemy" && <span className="text-[0.6875rem] text-muted-foreground">Cada cópia conta como um símbolo ativo.</span>}
            {over && (
              <span className="text-xs font-medium text-red-500">
                Limite atingido: destrua {count - free} símbolo{count - free > 1 ? "s" : ""} ativo{count - free > 1 ? "s" : ""} antes.
              </span>
            )}
            {pay?.set && <SpendToggle kind="ip" amount={pay.cost} checked={pay.on} onChange={pay.set} have={pay.have} />}
          </div>
        </div>
      )}
    </div>
  );
}

/** Quem carrega o símbolo: a foto do aliado e o nome, que pode ser trocado. */
function BearerField({ cur, bearer, editable, onName, className }) {
  return (
    <label className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
      {cur.how === "enemy" ? "No inimigo" : "Com"}
      {bearer && <BearerFace ally={bearer} />}
      {editable ? (
        <input value={cur.target || ""} onChange={(e) => onName(cur, e.target.value)} aria-label="Portador" className="h-9 w-36 rounded-lg border bg-background px-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40" />
      ) : (
        <span className="font-medium text-foreground">{cur.target}</span>
      )}
    </label>
  );
}

/** Largura de um elemento (0 enquanto não foi medido). */
function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/** Com espaço, o Grande círculo; no celular, ou com mais de nove encaixes, a fila de encaixes. */
function SymbolSlots({ active, limit, everyone, editable, onChange, onDestroy, onNew }) {
  const [ref, width] = useWidth();
  const rename = (a, target) => onChange(active.map((x) => (x.id === a.id ? { ...x, target, targetId: undefined } : x)));
  const row = (width > 0 && width < 620) || Math.max(limit, active.length) > 9;
  return (
    <div ref={ref}>
      {row ? (
        <Altar active={active} limit={limit} everyone={everyone} editable={editable} rename={rename} onDestroy={onDestroy} onNew={onNew} />
      ) : (
        <SymbolCircle
          active={active}
          limit={limit}
          editable={editable}
          portrait={(a) => ({ name: bearerOf(a, everyone)?.name || a.target, img: bearerOf(a, everyone)?.img })}
          bearer={(a) => <BearerField cur={a} bearer={bearerOf(a, everyone)} editable={editable} onName={rename} className="text-xs [&_input]:h-8 [&_input]:w-28 [&_input]:text-[0.8125rem]" />}
          onDestroy={onDestroy}
          onNew={onNew}
        />
      )}
    </div>
  );
}

/**
 * Altar: um encaixe para cada símbolo que cabe (NP + 1). Os ativos brilham com o nome e quem carrega; clicar
 * abre o efeito, o portador e o destruir. O primeiro encaixe vazio prepara outro símbolo.
 */
function Altar({ active, limit, everyone, editable, rename, onDestroy, onNew }) {
  const [open, setOpen] = useState(null);
  const cur = active.find((a) => a.id === open);
  const free = Math.max(0, limit - active.length);
  const meta = cur && symbolMeta(cur);
  const choice = cur && symbolChoiceLabel(cur);
  const bearer = cur && bearerOf(cur, everyone);
  return (
    <div className="flex flex-col gap-3">
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(6.25rem,1fr))] gap-x-2 gap-y-4 p-0 py-2">
        <AnimatePresence initial={false}>
          {active.map((a, i) => {
            const m = symbolMeta(a);
            const on = a.id === open;
            const who = bearerOf(a, everyone);
            const picked = symbolChoiceLabel(a);
            return (
              <motion.li key={a.id || i} layout initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={{ ...SPRING }} className="min-w-0">
                <button
                  type="button"
                  aria-expanded={on}
                  aria-label={`${m.prefix} ${m.title}${picked ? ` (${picked})` : ""}, em ${who?.name || a.target}: ver efeito`}
                  onClick={() => setOpen(on ? null : a.id)}
                  style={{ "--sigil": m.color, "--i": i }}
                  className="group/slot flex w-full flex-col items-center gap-2 rounded-xl text-center outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className={cn("aq-sigil-disc rounded-full transition-transform duration-200 group-hover/slot:-translate-y-1 group-active/slot:scale-95", on && "ring-2 ring-[var(--sigil)] ring-offset-4 ring-offset-card", i >= limit && limit > 0 && "ring-2 ring-red-500")}>
                    <SymbolSigil meta={m} choice={a.choice ?? null} size={68} spin />
                  </span>
                  <span className="w-full min-w-0">
                    <span className="aq-sigil-title block truncate text-sm leading-tight">{m.title}</span>
                    {picked && <span className="block truncate text-xs" style={{ color: `color-mix(in oklab, ${m.color} 70%, var(--foreground))` }}>{picked}</span>}
                    <span className="mt-1 flex items-center justify-center gap-1.5 text-xs font-medium">
                      {who?.img && <img src={who.img} alt="" className="size-5 shrink-0 rounded-full object-cover" />}
                      <span className="truncate">{who?.name || a.target}</span>
                    </span>
                  </span>
                </button>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {Array.from({ length: free }, (_, i) => (
          <li key={`v${i}`} className="flex min-w-0 flex-col items-center gap-2">
            {i === 0 && editable && onNew ? (
              <button type="button" onClick={() => onNew()} className="group/new flex flex-col items-center gap-2 rounded-xl text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="grid size-[68px] place-items-center rounded-full border-2 border-dashed border-primary/60 text-primary transition-[background-color,scale] group-hover/new:bg-primary/15 group-active/new:scale-95"><Plus className="size-6" /></span>
                Preparar
              </button>
            ) : (
              <span aria-hidden="true" className="size-[68px] rounded-full border-2 border-dashed border-border" />
            )}
          </li>
        ))}
      </ul>
        {cur && (
          <motion.section
            key={cur.id}
            aria-label={`${meta.prefix} ${meta.title}`}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="aq-sigil-card rounded-xl p-4"
            style={{ "--sigil": meta.color }}
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h4 className="m-0 mr-auto text-lg leading-tight"><span className="text-sm text-muted-foreground">{meta.prefix} </span><span className="aq-sigil-title">{meta.title}</span>{choice && <span className="ml-2 text-sm font-semibold">{choice}</span>}</h4>
              <BearerField cur={cur} bearer={bearer} editable={editable} onName={rename} />
              {editable && <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-red-600" onClick={() => (setOpen(null), onDestroy(cur))}><Trash2 /> Destruir</Button>}
            </div>
            <SymbolDescription sym={cur} className="mt-3 text-left text-sm text-foreground/85" />
          </motion.section>
        )}
    </div>
  );
}

/**
 * Símbolos ativos (criados em jogo): quantos estão ativos, o limite (NP + 1)
 * e a configuração de cada um (opção escolhida e em quem está).
 * `altar`: os ativos no Grande círculo (em fila, quando é estreito), com os aprendidos embaixo, em vez da lista.
 * `onSpendIp` desconta os PI ao criar; `spend` = { useIp } quando o interruptor fica fora daqui.
 */
export default function ActiveSymbols({ learned = [], active = [], level = 0, onChange, editable = true, selfId, fromName, ip = 0, onSpendIp, spend, groups, altar = false, cost = COST }) {
  const [ownUseIp, setOwnUseIp] = useState(true);
  const pay = onSpendIp ? { on: spend ? spend.useIp : ownUseIp, set: spend ? null : setOwnUseIp, have: ip, cost } : null;
  const everyone = useGroupAllies(selfId, null); // só para a foto: não depende das funções do grupo
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState(null);
  const limit = level > 0 ? level + 1 : 0;
  const [made, setMade] = useState(null); // o que acabou de ser criado, mostrado na ilha por alguns segundos
  const [showing, setShowing] = useBriefly();
  const anchor = useRef(null);
  useOnlyOne(showing, () => setShowing(false));
  const set = (list) => onChange && onChange(list);

  const add = (list) => {
    set([...active.filter((a) => !list.some((s) => sameBearer(a, s))), ...list]);
    if (pay?.on) onSpendIp(pay.cost);
    setCreating(false);
    setMade({ sym: list[0], names: list.map((s) => s.target).join(", ").replace(/^Eu$/, "você") });
    setShowing(true);
  };
  // Destruir pela ilha é um toque só: dá para desfazer no aviso.
  const latest = useRef(active);
  latest.current = active;
  const destroy = (a) => {
    set(active.filter((x) => x.id !== a.id));
    toast(`${symbolMeta(a).prefix} ${symbolMeta(a).title} destruído`, "info", 6000, { action: { label: "Desfazer", run: () => set([...latest.current.filter((x) => x.id !== a.id), a]) } });
  };

  useSheetJump("symbol", ({ name, customName }) => {
    const sym = learned.find((x) => x.name === name && (x.customName || "") === (customName || ""));
    if (altar && editable && sym) setCreating(sym);
  });

  const learnedValid = useMemo(() => learned.filter((s) => SYMBOLS[s.name] || s.customName), [learned]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Flame className="size-4 text-primary" />
        <span className="text-sm font-semibold">Ativos</span>
        <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold tabular-nums", limit && active.length >= limit ? "bg-amber-500/20 text-amber-700 dark:text-amber-300" : "bg-primary/15 text-primary")}>
          {active.length} / {limit || "—"}
        </span>
        {limit > 0 && !altar && (
          <div className="flex gap-1" aria-hidden>
            {Array.from({ length: Math.max(limit, active.length) }, (_, i) => (
              <span key={i} className={cn("size-2.5 rounded-full border border-primary", i < active.length && "bg-primary", i >= limit && "border-red-500 bg-red-500")} />
            ))}
          </div>
        )}
        <span className="text-xs text-muted-foreground">
          {level > 0 ? `Simbolismo NP ${level} → até ${limit} ativos` : "Aprenda Simbolismo para criar símbolos"}
        </span>
        {editable && (
          <div className="ml-auto flex gap-1">
            {active.length > 0 && (
              <Button size="sm" variant="ghost" onClick={() => set([])}>
                Destruir todos
              </Button>
            )}
            {/* No altar, o encaixe vazio já prepara; o botão fica para quando não há vaga (o novo substitui). */}
            {(!altar || active.length >= limit) && (
              <Button size="sm" variant={altar ? "outline" : "default"} onClick={() => setCreating(true)} disabled={!learnedValid.length || creating}>
                <Sparkles className="size-4" /> Preparar símbolo
              </Button>
            )}
          </div>
        )}
      </div>

      <span ref={anchor} hidden />
      <CastIsland
        open={showing && !creating && !!made}
        anchor={anchor}
        color={made ? symbolMeta(made.sym).color : undefined}
        title={made ? `${symbolMeta(made.sym).prefix} ${symbolMeta(made.sym).title}` : ""}
        pill={`${active.length}/${limit} ativos`}
        onCancel={() => setShowing(false)}
        result={made ? (
          <>
            <p className="m-0 text-sm font-semibold">Criado em {made.names}</p>
            {active.length > 0 && <ActiveStrip active={active} limit={limit} everyone={everyone} onDestroy={destroy} className="mt-1" />}
          </>
        ) : null}
      />
      {creating && <CreatePanel key={creating.name || "novo"} start={creating.name ? creating : null} learned={learnedValid} active={active} limit={limit} everyone={everyone} onDestroy={destroy} onCreate={add} onCancel={() => setCreating(false)} selfId={selfId} groups={groups} fromName={fromName} pay={pay} />}

      {altar && (active.length > 0 || limit > 0) ? (
        <SymbolSlots active={active} limit={limit} everyone={everyone} editable={editable} onChange={set} onDestroy={destroy} onNew={learnedValid.length && !creating ? () => setCreating(true) : undefined} />
      ) : active.length === 0 ? (
        !creating && <p className="rounded-lg border border-dashed p-3 text-center text-xs text-muted-foreground">Nenhum símbolo ativo.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {active.map((a, i) => {
            const meta = symbolMeta(a);
            const choice = symbolChoiceLabel(a);
            const expanded = open === a.id;
            const bearer = bearerOf(a, everyone);
            return (
              <li key={a.id || i} className="aq-sigil-row overflow-hidden rounded-xl" style={{ "--sigil": meta.color, "--i": i }}>
                <div className="relative flex items-center gap-2.5 p-1.5 pr-2">
                  <button type="button" onClick={() => setOpen(expanded ? null : a.id)} className="aq-sigil-disc shrink-0 rounded-full" title="Ver efeito">
                    <SymbolSigil meta={meta} choice={a.choice ?? null} size={52} />
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <button type="button" onClick={() => setOpen(expanded ? null : a.id)} className="text-left">
                      <span className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">{meta.prefix} </span>
                      <span className="aq-sigil-title break-words text-base leading-tight tracking-[0.03em]">{meta.title}</span>
                    </button>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {choice && <span className="rounded-full px-2 py-px font-semibold text-[#0b1020]" style={{ background: meta.color }}>{choice}</span>}
                      <span className="text-muted-foreground">em</span>
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        {bearer && <BearerFace ally={bearer} />}
                        {editable ? (
                          <input
                            value={a.target || ""}
                            onChange={(e) => set(active.map((x) => (x.id === a.id ? { ...x, target: e.target.value, targetId: undefined } : x)))}
                            className="h-6 w-28 min-w-0 sm:w-32 rounded border bg-background px-1.5 text-xs outline-none focus:ring-1 focus:ring-primary"
                            aria-label="Portador"
                          />
                        ) : (
                          <span className="font-medium">{a.target}</span>
                        )}
                      </span>
                      <span className="text-muted-foreground">· {HOW.find((h) => h.id === a.how)?.label || ""}</span>
                    </div>
                  </div>
                  {editable && (
                    <button
                      type="button"
                      onClick={() => set(active.filter((x) => x.id !== a.id))}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-red-500/10 hover:text-red-500"
                      title="Destruir símbolo"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
                {expanded && (
                  <div className="border-t px-3 py-2">
                    <SymbolDescription sym={a} className="text-muted-foreground [&_strong]:text-foreground" />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {altar && learned.length > 0 && <LearnedSymbols symbols={learned} active={active} onPrepare={editable && limit > 0 ? setCreating : undefined} />}
    </div>
  );
}
