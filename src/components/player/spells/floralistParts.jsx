import React from "react";
import InlineMd from "../../shell/InlineMd";
import { Switch } from "@/components/ui/switch";
import SpendToggle from "../../shell/SpendToggle";
import ReactMarkdown from "react-markdown";
import { ChevronRight, Droplet, Flag, Minus, Plus, Shovel, Sprout, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { playSfx, warmSfx } from "@/lib/sfx";
import { useTranslate } from "../../../translation/translate";
import { LAST_STAGE, advanceGermination, germination } from "../../../libs/germination";
import { gardenEffect } from "../../../libs/gardenShare";
import GardenPlant from "./GardenPlant";
import GardenShare from "./GardenShare";
import { SkillIcon } from "../../../libs/skillIcons";
import { magiseeds as CATALOG } from "../../../libs/floralistMagiseedData";

// Floralista (Natural Fantasy, p. 139–141): jardim com 1 magissemente e relógio de germinação de 4 seções.
const isCustom = (s) => s?.name === "magiseed_custom";
const tx = (t, v) => (v ? t(v) : "");
export const seedName = (s, t) => (isCustom(s) ? s.customName || "Magissemente própria" : s.customName || t(s.name));
export const seedDesc = (s, t) => (isCustom(s) ? s.description || "" : t(s.description || `${s.name}_desc`));
export function seedEffects(s) {
  const tpl = CATALOG.find((c) => c.name === s?.name);
  // As do livro seguem sempre o catálogo; só as personalizadas usam o texto da ficha.
  return tpl && !isCustom(s) ? tpl.effects : s?.effects || {};
}
const md = "text-sm leading-relaxed [&_p]:m-0 [&_strong]:text-foreground";

function skillLevel(player, name) {
  let lvl = 0;
  (player?.classes || []).forEach((c) => (c.skills || []).forEach((s) => s.skillName === name && (lvl = Math.max(lvl, Number(s.currentLvl) || 0))));
  return lvl;
}

/** Relógio de germinação: 4 folhas em volta do vaso. */
function GrowthClock({ value }) {
  return (
    <svg viewBox="0 0 100 100" className="size-28 shrink-0" aria-label={`Relógio de germinação ${value} de 4`}>
      {[0, 1, 2, 3].map((i) => {
        const on = i < value;
        return (
          <g key={i} transform={`rotate(${i * 90 - 45} 50 50)`}>
            <path
              d="M50 50 C 44 36, 44 18, 50 6 C 56 18, 56 36, 50 50 Z"
              className={cn("transition-colors duration-300", on ? "fill-emerald-500 stroke-emerald-600" : "fill-muted-foreground/25 stroke-muted-foreground/40")}
              strokeWidth="1.2"
            />
          </g>
        );
      })}
      <circle cx="50" cy="50" r="14" className="fill-card stroke-border" strokeWidth="1" />
      <text x="50" y="51" textAnchor="middle" dominantBaseline="middle" className="fill-foreground text-[0.75rem] font-black">
        {value}/4
      </text>
    </svg>
  );
}

/** Selo com o ícone da flor. */
export function SeedBadge({ name, active, size = "md" }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-2xl border-2 transition-colors",
        size === "sm" ? "size-9" : "size-12",
        active ? "border-emerald-500 bg-gradient-to-br from-emerald-500 to-lime-600 text-white shadow-[0_0_16px_rgba(16,185,129,.4)]" : "border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
      )}
    >
      <SkillIcon skillName={name} className={size === "sm" ? "size-5" : "size-7"} />
    </span>
  );
}

/** Lista dos efeitos por T, com o atual em destaque. */
function EffectLadder({ seed, current, t }) {
  const fx = seedEffects(seed);
  const keys = [0, 1, 2, 3, 4].filter((k) => fx[k]);
  return (
    <ol className="flex flex-col gap-1.5">
      {keys.map((k) => {
        const on = current === k;
        return (
          <li key={k} className={cn("flex gap-2.5 rounded-lg border p-2", on ? "border-emerald-500 bg-emerald-500/10" : "opacity-70")}>
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-md text-xs font-black", on ? "bg-emerald-700 text-white" : "bg-muted text-muted-foreground")}>T{k}</span>
            <div className={cn(md, "min-w-0 flex-1")}>
              <ReactMarkdown>{isCustom(seed) ? fx[k] : tx(t, fx[k])}</ReactMarkdown>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Card de uma magissemente conhecida. */
export function SeedCard({ seed, action, active, compact }) {
  const { t } = useTranslate();
  const fx = seedEffects(seed);
  const keys = [0, 1, 2, 3, 4].filter((k) => fx[k]);
  return (
    <article className={cn("flex flex-col gap-2 rounded-xl border bg-background/40 p-3", active && "border-emerald-500 bg-emerald-500/5")}>
      <div className="flex items-start gap-3">
        <SeedBadge name={seed.name} active={active} />
        <div className="min-w-0 flex-1">
          <h4 className="font-bold leading-tight">{seedName(seed, t)}</h4>
          <p className="text-xs italic text-muted-foreground"><InlineMd>{seedDesc(seed, t)}</InlineMd></p>
          {keys.length > 0 && (
            <div className="mt-1 flex gap-1">
              {keys.map((k) => (
                <span key={k} className="rounded bg-emerald-500/12 px-1.5 py-px text-[0.625rem] font-bold text-emerald-700 dark:text-emerald-300">T{k}</span>
              ))}
            </div>
          )}
        </div>
        {action}
      </div>
      {!compact && keys.length > 0 && (
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
            <ChevronRight className="size-3.5 transition-transform group-open:rotate-90" /> Efeitos por seção
          </summary>
          <div className="mt-2">
            <EffectLadder seed={seed} current={-1} t={t} />
          </div>
        </details>
      )}
    </article>
  );
}

/**
 * Jardim do Floralista: plantar (Cloromancia: ação + 20 PM, jardim vazio), enxerto (trocar,
 * com 1+ seção preenchida), avançar o relógio no fim do turno (na 4ª seção a magissemente
 * sai e o relógio zera), remover (Árvore da Vida) e fim de cena.
 */
export function FloralistPanel({ data = {}, player, onUpdate, onSpendMp, editable, spend }) {
  const { t } = useTranslate();
  const seed = data.currentMagiseed;
  const T = germination(data);
  const known = data.magiseeds || [];
  const mp = player?.stats?.mp?.current;
  const level = player?.lvl || 0;
  const treeLvl = skillLevel(player, "TreeOfLife");
  const martialLvl = skillLevel(player, "BattleGardening");
  const [note, setNote] = React.useState(null);
  const [gone, setGone] = React.useState(null); // a que saiu e tem efeito ao sair (T4), até enviar ou plantar outra
  const shared = seed || gone;
  const shareText = shared && seedEffects(shared)[seed ? T : 4];
  const share = shared && gardenEffect(isCustom(shared) ? shareText : tx(t, shareText), { skill: skillLevel(player, "Chloromancy"), level, custom: isCustom(shared) });
  const [bloom, setBloom] = React.useState(null); // a que acabou de sair pela 4ª seção, enquanto solta as pétalas
  React.useEffect(() => {
    if (!bloom) return undefined;
    const id = setTimeout(() => setBloom(null), 1700);
    return () => clearTimeout(id);
  }, [bloom]);
  const [ownUseMp, setOwnUseMp] = React.useState(true);
  const useMp = spend ? spend.useMp : ownUseMp;
  const setUseMp = spend ? spend.setUseMp : setOwnUseMp;
  const can = editable && !!onUpdate;
  React.useEffect(() => {
    if (can) warmSfx("plant");
  }, [can]);

  const plant = (s) => {
    const paid = useMp && onSpendMp;
    if (paid) onSpendMp(20);
    setBloom(null);
    setGone(null);
    onUpdate({ currentMagiseed: s });
    playSfx("plant");
    const cost = paid ? " (−20 PM)" : "";
    setNote(martialLvl ? `Plantou ${seedName(s, t)}${cost}. Jardinagem Marcial: faça um ataque livre ou um feitiço de até ${5 + martialLvl * 5} PM sem usar ação (RA conta como 0).` : `Plantou ${seedName(s, t)}${cost}.`);
  };
  const graft = (s) => {
    onUpdate({ currentMagiseed: s });
    playSfx("plant");
    setNote(`Enxerto: ${seedName(s, t)} no lugar (ação; o relógio continua em ${T}).`);
  };
  const remove = () => {
    onUpdate({ currentMagiseed: null });
    setGone(seedEffects(seed)[4] ? seed : null);
    setNote(treeLvl ? `Removida. Árvore da Vida: uma criatura em crise que você veja recupera ${5 + treeLvl * 5} PV.` : "Magissemente removida do jardim.");
  };
  const endTurn = () => {
    if (!seed) return;
    const next = T + 1;
    const { patch, left } = advanceGermination(data);
    onUpdate(patch);
    if (left) {
      setBloom(seed);
      setGone(seedEffects(seed)[4] ? seed : null);
      setNote(`A 4ª seção foi preenchida: ${seedName(seed, t)} saiu do jardim e o relógio zerou.${seedEffects(seed)[4] ? " Aplique o efeito T4." : ""}`);
    } else {
      const fx = seedEffects(seed)[next];
      setNote(fx ? `Fim do turno: relógio em ${next}. Agora vale o efeito T${next}.` : `Fim do turno: relógio em ${next}.`);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Jardim */}
      <div className="flex flex-col gap-4 rounded-2xl border bg-gradient-to-br from-emerald-900/25 via-emerald-950/10 to-transparent p-4 sm:flex-row">
        <div className="flex items-center justify-center gap-4 sm:flex-col sm:gap-2">
          <GardenPlant seed={seed || bloom} stage={seed ? T : 3} leaving={!seed && !!bloom} className="size-32 shrink-0 sm:size-36" />
          <div className="flex flex-col items-center gap-2">
          <GrowthClock value={T} />
          <span className="text-[0.625rem] font-bold uppercase tracking-widest text-muted-foreground">Germinação</span>
          {can && (
            <div className="flex gap-1">
              <Button size="icon" variant="outline" className="size-7" onClick={() => onUpdate({ growthClock: Math.max(0, T - 1) })} disabled={T <= 0} title="Voltar uma seção">
                <Minus className="size-3.5" />
              </Button>
              <Button data-ripple size="icon" variant="outline" className="size-7" onClick={() => onUpdate({ growthClock: Math.min(LAST_STAGE, T + 1) })} disabled={T >= LAST_STAGE} title="Avançar uma seção (sem remover)">
                <Plus className="size-3.5" />
              </Button>
            </div>
          )}
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-[0.625rem] font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">Jardim</span>
          {seed ? (
            <>
              <div className="flex items-center gap-3">
                <SeedBadge name={seed.name} active />
                <div className="min-w-0">
                  <div className="text-lg font-black leading-tight">{seedName(seed, t)}</div>
                  <div className="text-xs italic text-muted-foreground"><InlineMd>{seedDesc(seed, t)}</InlineMd></div>
                </div>
              </div>
              <EffectLadder seed={seed} current={T} t={t} />
              {level >= 30 && <p className="text-[0.6875rem] text-muted-foreground">Nível 30+: dano +5 e recuperação/perda de PV ou PM +10.</p>}
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
              <Sprout className="size-6 text-emerald-500" />
              Jardim vazio. {can ? "Plante uma magissemente abaixo (ação + 20 PM)." : ""}
            </div>
          )}
          {/* O efeito de saída só é enviado quando ela sai. Sem nada plantado, ainda recolhe o que ficou na mesa. */}
          {can && player?.id && <GardenShare player={player} name={shared ? seedName(shared, t) : ""} effect={seed && share?.when === "leave" ? null : share || null} />}
          {can && (
            <div className="flex flex-wrap gap-1.5">
              <Button data-ripple size="sm" onClick={endTurn} disabled={!seed} className="bg-emerald-600 text-white hover:bg-emerald-700">
                <Undo2 className="size-3.5 -scale-x-100" /> Fim do turno (+1 seção)
              </Button>
              <Button size="sm" variant="outline" onClick={remove} disabled={!seed}>
                <Shovel className="size-3.5" /> Remover
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { onUpdate({ currentMagiseed: null, growthClock: 0 }); setGone(null); setNote("Fim da cena: jardim e relógio limpos."); }}>
                <Flag className="size-3.5" /> Fim da cena
              </Button>
            </div>
          )}
        </div>
      </div>

      {note && (
        <p className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
          <Sprout className="size-4 shrink-0" /> {note}
          <button type="button" className="ml-auto opacity-70 hover:opacity-100" onClick={() => setNote(null)}>ok</button>
        </p>
      )}

      {/* Magissementes conhecidas */}
      <div className="flex items-center gap-2 text-xs">
        <span className="font-semibold uppercase tracking-wide text-muted-foreground">Magissementes conhecidas ({known.length})</span>
        {can && onSpendMp && !spend && <SpendToggle checked={useMp} onChange={setUseMp} label="Gastar PM ao plantar" have={mp} className="ml-auto" />}
      </div>
      {known.length === 0 ? (
        <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Nenhuma magissemente conhecida. Cada nível de Cloromancia ensina uma.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] items-start gap-2">
          {known.map((s, i) => {
            const here = seed && seed.name === s.name && (seed.customName || "") === (s.customName || "");
            let action = null;
            if (can && !here) {
              if (!seed) {
                action = (
                  <Button size="sm" onClick={() => plant(s)} disabled={useMp && mp != null && onSpendMp && mp < 20} className="shrink-0 bg-emerald-600 text-white hover:bg-emerald-700" title={useMp ? "Cloromancia: ação + 20 PM" : "Plantar sem gastar PM"}>
                    <Sprout className="size-3.5" /> {useMp && onSpendMp ? "20 PM" : "Plantar"}
                  </Button>
                );
              } else if (T >= 1) {
                action = (
                  <Button size="sm" variant="outline" onClick={() => graft(s)} className="shrink-0" title="Enxerto: troca a magissemente (ação)">
                    Enxertar
                  </Button>
                );
              }
            }
            return <SeedCard key={i} seed={s} active={here} action={action} />;
          })}
        </div>
      )}
    </div>
  );
}
