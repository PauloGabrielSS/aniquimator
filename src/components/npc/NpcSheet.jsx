import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { phaseCount } from "../../libs/npcPhases";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Crown, Gem, Heart, ListChecks, NotebookPen, Shield, ShieldCheck, Skull, Sparkles, Sword, Swords, Wand2, Zap, Droplet } from "lucide-react";
import VillainAura from "./VillainAura";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../types";
import { useTranslate } from "../../translation/translate";
import { calcDamage, calcDef, calcHP, calcInit, calcMDef, calcMagic, calcMP, calcPrecision } from "../../libs/npcs";
import { npcDefenses } from "../../libs/combat";
import { RANK_LABEL } from "./NpcCard";

const ATTRS = [
  ["dexterity", "DES"],
  ["insight", "AST"],
  ["might", "VIG"],
  ["will", "VON"],
];
const SHORT = Object.fromEntries(ATTRS);
const DAMAGE = ["physical", "wind", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];
const AFF = {
  vu: ["VU", "bg-rose-500 text-white", "Vulnerável"],
  rs: ["RS", "bg-sky-500 text-white", "Resistente"],
  im: ["IM", "bg-violet-500 text-white", "Imune"],
  ab: ["AB", "bg-emerald-500 text-white", "Absorve"],
};
const STATUS = [
  ["slow", "Lento"],
  ["dazed", "Atordoado"],
  ["weak", "Fraco"],
  ["shaken", "Abalado"],
  ["enraged", "Furioso"],
  ["poisoned", "Envenenado"],
];

const safe = (fn) => {
  try {
    const v = fn();
    return Number.isFinite(v) ? v : "—";
  } catch {
    return "—";
  }
};

const DmgIcon = ({ type }) => (
  <span className="inline-flex align-[-3px]">
    <TypeIcon type={type} />
  </span>
);

function Md({ children }) {
  if (!children) return null;
  return (
    <span className="[&_p]:inline [&_strong]:font-semibold [&_strong]:text-foreground">
      <ReactMarkdown allowedElements={["p", "strong", "em", "br"]} unwrapDisallowed>
        {String(children)}
      </ReactMarkdown>
    </span>
  );
}

function Section({ icon: Icon, title, count, children }) {
  return (
    <section className="border-t px-4 py-3">
      <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
        <Icon className="size-3.5" /> {title}
        {count > 1 && <span className="rounded bg-primary/10 px-1 tabular-nums">{count}</span>}
      </h4>
      <ul className="space-y-2">{children}</ul>
    </section>
  );
}

/**
 * Ficha do NPC no estilo novo. `compact` mostra só o essencial para a mesa
 * (atributos, PV/PM, defesas, afinidades e um resumo); um clique expande.
 * `study` limita ao que a ação Estudo revela: 1 = PV/PM, 2 = atributos, traços,
 * defesas e afinidades, 3 = ataques e magias. 0 mostra tudo.
 */
export default function NpcSheet({ npc, compact = false, onToggle, ref, className, study = 0 }) {
  const { t } = useTranslate();
  const [descOpen, setDescOpen] = useState(false);
  const n = { attacks: [], affinities: {}, extra: {}, ...npc, attributes: npc.attributes || { dexterity: 8, insight: 8, might: 8, will: 8 } };
  const hp = safe(() => calcHP(n));
  const mp = safe(() => calcMP(n));
  const sees = (level) => !study || study >= level;
  // Defesa total: dado do atributo (com as condições do combate) + bônus; armadura marcial e valor fixo não usam o dado.
  const { def, mdef } = npcDefenses(n);
  const champion = String(n.rank || "").startsWith("champion");
  const affs = DAMAGE.filter((d) => AFF[n.affinities?.[d]]);
  const immune = STATUS.filter(([k]) => n.immunities?.[k]);
  const counts = [
    [n.attacks?.length + (n.weaponattacks?.length || 0), "ataque", "ataques"],
    [n.spells?.length, "magia", "magias"],
    [n.actions?.length, "ação", "ações"],
    [n.special?.length, "regra", "regras"],
  ].filter(([c]) => c > 0);

  return (
    <article ref={ref} className={cn("tw @container overflow-hidden rounded-2xl border bg-card text-card-foreground", className)}>
      {/* Cabeçalho */}
      <header className="relative isolate flex gap-3 bg-gradient-to-r from-primary/25 via-primary/10 to-transparent p-3">
        {champion && <VillainAura npc={n} />}
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border sm:size-24">
          {n.imgurl ? (
            <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${n.imgurl}")` }} />
          ) : (
            <span className="grid size-full place-items-center text-muted-foreground/50">
              <Skull className="size-8" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h3 className="min-w-0 flex-1 text-lg font-bold leading-tight">{n.name || "Sem nome"}</h3>
            <span className="shrink-0 rounded-lg bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground tabular-nums">Nv {n.lvl ?? 5}</span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t(n.species || "Beast")} · {t(RANK_LABEL[n.rank || "soldier"] || "Soldier")}
            {n.traits && sees(2) ? ` · ${n.traits}` : ""}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {champion && n.villain && (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-500/15 px-1.5 py-px text-[10px] font-bold text-amber-700 dark:text-amber-300">
                <Crown className="size-3" /> {t(`${n.villain}_villain`)}
              </span>
            )}
            {n.phases > 0 && !study && <span className="rounded-md bg-muted px-1.5 py-px text-[10px] font-semibold">{phaseCount(n) > 1 ? `Fase ${(n.phaseAt || 0) + 1} de ${phaseCount(n)}` : `${n.phases} fase${n.phases > 1 ? "s" : ""}`}</span>}
            {n.multipart && !study && <span className="rounded-md bg-muted px-1.5 py-px text-[10px] font-semibold">Multiparte: {n.multipart}</span>}
          </div>
          {n.description && !compact && !study && (
            <button type="button" onClick={() => setDescOpen((v) => !v)} className="mt-1.5 block text-left text-xs text-muted-foreground">
              <span className={cn(!descOpen && "line-clamp-2")}>
                <Md>{n.description}</Md>
              </span>
            </button>
          )}
        </div>
      </header>

      {/* Números */}
      <div className={cn("grid gap-px border-y bg-border text-center", sees(2) ? "grid-cols-[repeat(20,minmax(0,1fr))] @xl:grid-cols-9" : "grid-cols-2")}>
        {sees(2) && ATTRS.map(([k, s]) => (
          <div key={k} className="col-span-5 bg-card px-1 py-1.5 @xl:col-span-1">
            <div className="text-[9px] font-bold tracking-wider text-muted-foreground">{s}</div>
            <div className="text-sm font-bold tabular-nums">d{n.attributes[k]}</div>
          </div>
        ))}
        {[
          ["PV", hp, Heart, "text-rose-600 dark:text-rose-400", typeof hp === "number" ? `Crise ${Math.floor(hp / 2)}` : null],
          ["PM", mp, Droplet, "text-sky-600 dark:text-sky-400"],
          ["INIC", safe(() => calcInit(n)), Zap, ""],
          ["DEF", def, Shield, ""],
          ["DEF M", mdef, Sparkles, ""],
        ].filter((_, i) => i < 2 || sees(2)).map(([k, v, Icon, c, sub], _i, all) => (
          <div key={k} className={cn("bg-card px-1 py-1.5", all.length === 5 && "col-span-4 @xl:col-span-1")} title={sub || undefined}>
            <div className="flex items-center justify-center gap-0.5 text-[9px] font-bold tracking-wider text-muted-foreground">
              <Icon className="size-2.5" /> {k}
            </div>
            <div className={cn("text-sm font-bold tabular-nums", c)}>{v}</div>
          </div>
        ))}
      </div>

      {/* Afinidades e imunidades */}
      {sees(2) && <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5">
        {DAMAGE.map((d) => {
          const a = AFF[n.affinities?.[d]];
          return (
            <span
              key={d}
              title={`${t(d)}${a ? `: ${a[2]}` : ""}`}
              className={cn("inline-flex items-center gap-0.5 rounded-md border px-1 py-0.5 text-[10px] font-bold", !a && "opacity-35")}
            >
              <TypeIcon type={d} />
              {a && <span className={cn("rounded px-0.5", a[1])}>{a[0]}</span>}
            </span>
          );
        })}
        {immune.length > 0 && (
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5" /> Imune a {immune.map(([, l]) => l.toLowerCase()).join(", ")}
          </span>
        )}
        {!affs.length && !immune.length && <span className="text-[11px] text-muted-foreground">Sem afinidades.</span>}
      </div>}

      {compact ? (
        <button
          type="button"
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-2 border-t px-4 py-2 text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
        >
          <span>{counts.length ? counts.map(([c, one, many]) => `${c} ${c === 1 ? one : many}`).join(" · ") : "Sem ataques ou magias"}</span>
          <span className="flex items-center gap-1 font-medium">
            Ver ficha completa <ChevronDown className="size-3.5" />
          </span>
        </button>
      ) : (
        <AnimatePresence initial={false}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {sees(3) && (n.attacks?.length > 0 || n.weaponattacks?.length > 0) && (
              <Section icon={Sword} title="Ataques" count={(n.attacks?.length || 0) + (n.weaponattacks?.length || 0)}>
                {(n.attacks || []).map((a, i) => (
                  <li key={`a${i}`} className="text-sm">
                    <span className="mr-1">{a.range === "distance" ? "🏹" : "⚔️"}</span>
                    <b>{a.name || "Ataque"}</b>{" "}
                    <span className="text-muted-foreground">
                      ◆ 【{SHORT[a.attr1]} + {SHORT[a.attr2]}】{safe(() => calcPrecision(a, n)) > 0 ? ` +${safe(() => calcPrecision(a, n))}` : ""}
                      {a.type !== "nodmg" && (
                        <>
                          {" "}
                          ◆ <b className="text-foreground">RA + {safe(() => calcDamage(a, n))}</b> <DmgIcon type={a.type} /> {t(a.type)}
                        </>
                      )}
                    </span>
                    {a.special?.length > 0 && (
                      <span className="text-muted-foreground">
                        {" "}
                        ◆ <Md>{a.special.join(" ")}</Md>
                      </span>
                    )}
                  </li>
                ))}
                {(n.weaponattacks || []).map((a, i) => (
                  <li key={`w${i}`} className="text-sm">
                    <span className="mr-1">{a.weapon?.range === "distance" ? "🏹" : "🗡️"}</span>
                    <b>{a.name || a.weapon?.name}</b>
                    {a.weapon?.name && <span className="text-muted-foreground"> ({a.weapon.name})</span>}{" "}
                    <span className="text-muted-foreground">
                      ◆ 【{SHORT[a.weapon?.att1]} + {SHORT[a.weapon?.att2]}】{safe(() => calcPrecision(a, n)) > 0 ? ` +${safe(() => calcPrecision(a, n))}` : ""} ◆{" "}
                      <b className="text-foreground">RA + {safe(() => calcDamage(a, n))}</b> <DmgIcon type={a.type || a.weapon?.type} /> {t(a.type || a.weapon?.type)}
                    </span>
                    {a.special?.length > 0 && (
                      <span className="text-muted-foreground">
                        {" "}
                        ◆ <Md>{a.special.join(" ")}</Md>
                      </span>
                    )}
                  </li>
                ))}
              </Section>
            )}
            {sees(3) && n.spells?.length > 0 && (
              <Section icon={Wand2} title="Magias" count={n.spells.length}>
                {n.spells.map((s, i) => (
                  <li key={i} className="text-sm">
                    <b>{s.name || "Magia"}</b> {s.type === "offensive" && <span title="Ofensiva">⚡</span>}{" "}
                    <span className="text-muted-foreground">
                      {s.type === "offensive" && (
                        <>
                          ◆ 【{SHORT[s.attr1]} + {SHORT[s.attr2]}】{safe(() => calcMagic(n)) > 0 ? ` +${safe(() => calcMagic(n))}` : ""}{" "}
                        </>
                      )}
                      ◆ {s.mp || 0} PM{s.maxTargets ? ` × até ${s.maxTargets}` : ""} ◆ {s.target || "—"} ◆ {s.duration || "—"}
                    </span>
                    {s.effect && (
                      <p className="mt-0.5 text-muted-foreground">
                        <Md>{s.effect}</Md>
                      </p>
                    )}
                  </li>
                ))}
              </Section>
            )}
            {[
              ["actions", ListChecks, "Outras ações"],
              ["special", Swords, "Regras especiais"],
              ["raregear", Gem, "Equipamento raro"],
              ["notes", NotebookPen, "Notas"],
            ].map(([key, Icon, title]) =>
              !study && n[key]?.length ? (
                <Section key={key} icon={Icon} title={title} count={n[key].length}>
                  {n[key].map((it, i) => (
                    <li key={i} className="text-sm">
                      <b>{it.name}</b>
                      {it.effect && (
                        <span className="text-muted-foreground">
                          {" "}
                          ◆ <Md>{it.effect}</Md>
                        </span>
                      )}
                    </li>
                  ))}
                </Section>
              ) : null
            )}
            {onToggle && (
              <button type="button" onClick={onToggle} className="flex w-full items-center justify-center gap-1 border-t px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground">
                Recolher <ChevronDown className="size-3.5 rotate-180" />
              </button>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </article>
  );
}
