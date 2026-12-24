import { THERIO_VARIANT } from "../../../libs/playtest";
import React, { useState } from "react";
import DamageAura from "../equipment/DamageAura";
import CastFlash from "./CastFlash";
import FormScene from "./FormScene";
import InlineMd from "../../shell/InlineMd";
import ReactMarkdown from "react-markdown";
import { Dna, Heart, Shield, Square, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { SkillIcon } from "../../../libs/skillIcons";
import { TypeIcon } from "../stats/types";
import { damageType } from "../../../libs/damageTypes";
import SpendToggle from "../../shell/SpendToggle";

// Mutante (Atlas: Techno Fantasy, p. 155–156): Teriomorfose manifesta até 2 terioformas por 1/3 dos PV atuais.
export const THERIOFORMS = [
  "amphibia", "arpaktida", "dynamotheria", "electrophora", "neurophagoida", "placophora",
  "pneumophora", "polypoda", "pterotheria", "pyrophora", "tachytheria", "toxicophora",
].map((k) => ({ name: `mutant_therioform_${k}`, genoclepsis: `mutant_therioform_${k}_geno`, description: `mutant_therioform_${k}_desc` }));

const CUSTOM = "mutant_therioform_custom_name";
const same = (a, b) => a && b && a.name === b.name && (a.customName || "") === (b.customName || "");
export const formName = (f, t) => (f.name === CUSTOM ? f.customName || "Terioforma própria" : t(f.name));
const formDesc = (f, t) => (f.name === CUSTOM ? f.description || "" : t(f.description));
const formGeno = (f, t) => (f.name === CUSTOM ? f.genoclepsis || "" : t(f.genoclepsis));
const ECDYSIS_TYPES = ["wind", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];

function skillLevel(player, name) {
  let lvl = 0;
  (player?.classes || []).forEach((c) => (c.skills || []).forEach((s) => s.skillName === name && (lvl = Math.max(lvl, Number(s.currentLvl) || 0))));
  return lvl;
}

export function FormBadge({ name, active, size = "md" }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-2xl border-2 transition-colors",
        size === "sm" ? "size-9" : "size-12",
        active ? "border-lime-500 bg-gradient-to-br from-lime-500 to-emerald-700 text-white shadow-[0_0_16px_rgba(132,204,22,.45)]" : "border-lime-500/40 bg-lime-500/10 text-lime-700 dark:text-lime-300"
      )}
    >
      <SkillIcon skillName={name} className={size === "sm" ? "size-5" : "size-7"} />
    </span>
  );
}

/** Card de uma terioforma. */
export function FormCard({ form, action, active, selected, onSelect, scene }) {
  const { t } = useTranslate();
  const geno = formGeno(form, t);
  return (
    <article
      onClick={onSelect}
      className={cn(
        "flex flex-col overflow-hidden gap-2 rounded-xl border bg-background/40 p-3 transition-colors",
        onSelect && "cursor-pointer hover:border-lime-500/60",
        active && "border-lime-500 bg-lime-500/5",
        selected && "border-lime-500 ring-2 ring-lime-500/40"
      )}
    >
      <div className="flex items-start gap-3">
        <FormBadge name={form.name} active={active || selected} />
        <div className="min-w-0 flex-1">
          <h4 className="font-bold leading-tight">{formName(form, t)}</h4>
          {geno && <p className="mt-0.5 text-[0.6875rem] italic text-muted-foreground"><Dna className="mr-1 inline size-3" /><InlineMd>{geno}</InlineMd></p>}
        </div>
        {scene && <FormScene name={form.name} className="-mb-3 -mr-3 -mt-3" />}
        {action}
      </div>
      <div className="text-sm text-foreground/85 [&_p]:m-0 [&_strong]:text-foreground">
        <ReactMarkdown>{formDesc(form, t)}</ReactMarkdown>
      </div>
    </article>
  );
}

/** PV para manifestar: um terço dos atuais, ou 20 na variante do material de teste. */
export function therioCost(player) {
  const fixed = (player?.classes || []).some((c) => (c.skills || []).some((s) => s.description === THERIO_VARIANT && Number(s.currentLvl) > 0));
  return fixed ? 20 : Math.floor((player?.stats?.hp?.current ?? 0) / 3);
}

/**
 * Painel do Mutante: escolher até 2 terioformas aprendidas e manifestar (ação + 1/3 dos PV atuais),
 * terioformas ativas (encerrar / estender para a próxima cena por 10 PM) e Ecdise.
 */
export function MutantPanel({ data = {}, player, onUpdate, setPlayer, editable, spend }) {
  const { t } = useTranslate();
  const forms = data.therioforms || [];
  const active = data.activeForms || [];
  const [pick, setPick] = useState([]);
  const [burst, setBurst] = useState(null); // clarão ao manifestar nesta tela
  const [ownSpend, setOwnSpend] = useState(true);
  const useHp = spend ? spend.useHp : ownSpend;
  const hp = player?.stats?.hp?.current ?? 0;
  const cost = therioCost(player);
  const theri = skillLevel(player, "Theriomorphosis");
  const acro = skillLevel(player, "Akromorphosis");
  const bio = skillLevel(player, "Biophagy");
  const ecd = skillLevel(player, "Ecdysis");
  const can = editable && !!onUpdate;
  const crisis = player?.stats?.hp?.max ? hp <= player.stats.hp.max / 2 : false;

  const stat = (key, delta) =>
    setPlayer &&
    setPlayer((p) => ({ ...p, stats: { ...p.stats, [key]: { ...p.stats[key], current: Math.max(0, Math.min(p.stats[key].max, p.stats[key].current + delta)) } } }));

  const togglePick = (f) => setPick((s) => (s.some((x) => same(x, f)) ? s.filter((x) => !same(x, f)) : s.length >= 2 ? [s[1], f] : [...s, f]));
  const manifest = () => {
    if (!pick.length) return;
    if (useHp) stat("hp", -cost);
    onUpdate({ activeForms: pick.map((f) => ({ name: f.name, customName: f.customName || "", description: f.description, genoclepsis: f.genoclepsis })) });
    setPick([]);
    setBurst(crypto.randomUUID());
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Terioformas ativas */}
      {active.length > 0 ? (
        <div key={burst || "ativas"} className={cn("aq-merged relative isolate flex flex-col gap-2 overflow-hidden rounded-2xl border-2 p-3", burst && "aq-merged-in")} style={{ "--aura": "#84cc16" }}>
          <DamageAura type="bio" color="#84cc16" />
          {burst && <CastFlash kind="bio" color="#84cc16" strong />}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[0.625rem] font-bold uppercase tracking-[0.2em] text-lime-700 dark:text-lime-300">Teriomorfose ativa · até o fim da cena</span>
            {can && (
              <div className="ml-auto flex gap-1.5">
                <Button size="sm" variant="outline" onClick={() => { stat("mp", -10); }} title="No fim da cena, gaste 10 PM para manter a terioforma na próxima">
                  Estender (10 PM)
                </Button>
                <Button size="sm" variant="outline" onClick={() => onUpdate({ activeForms: [] })}>
                  <Square className="size-3.5" /> Encerrar
                </Button>
              </div>
            )}
          </div>
          <div className="grid items-start gap-2 md:grid-cols-2">
            {active.map((f, i) => <FormCard key={i} form={f} active scene />)}
          </div>
          <p className="text-[0.6875rem] text-muted-foreground">Termina se você morrer, ficar inconsciente, usar a ação Guarda ou usar Teriomorfose de novo.</p>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed p-3 text-center text-sm text-muted-foreground">Nenhuma terioforma manifestada.</p>
      )}

      {/* Lembretes de poderes */}
      {(acro > 0 || bio > 0 || ecd > 0) && (
        <div className="flex flex-col gap-1.5 rounded-lg bg-muted/40 px-3 py-2 text-xs">
          {acro > 0 && <span><b>Acromorfose:</b> ataques desarmados +{acro} em Precisão e +{6 + acro * 2} de dano.</span>}
          {bio > 0 && (
            <span className="flex flex-wrap items-center gap-2">
              <span><b>Biofagia:</b> em crise, recupere {bio * 5} PV quando um ataque ou feitiço ofensivo fizer inimigos perderem PV.</span>
              {can && setPlayer && (
                <Button size="sm" variant="outline" className="h-6 px-2 text-[0.6875rem]" disabled={!crisis} onClick={() => stat("hp", bio * 5)} title={crisis ? "" : "Só em crise"}>
                  <Heart className="size-3" /> +{bio * 5} PV
                </Button>
              )}
            </span>
          )}
          {ecd > 0 && (
            <span className="flex flex-wrap items-center gap-1.5">
              <b>Ecdise</b> (10 PV): Resistência ao tipo do dano sofrido.
              {data.ecdysis && (
                <span className="inline-flex items-center gap-1 rounded-full border px-1.5 py-px font-semibold [&_svg]:size-3" style={{ color: damageType(data.ecdysis)?.color }}>
                  <Shield className="size-3" /> <TypeIcon type={data.ecdysis} /> {damageType(data.ecdysis)?.label}
                  {can && <button type="button" onClick={() => onUpdate({ ecdysis: null })} aria-label="Remover"><X className="size-3" /></button>}
                </span>
              )}
              {can &&
                ECDYSIS_TYPES.map((k) => (
                  <button
                    key={k}
                    type="button"
                    title={`Ecdise: ${damageType(k)?.label} (−10 PV)`}
                    onClick={() => { if (useHp) stat("hp", -10); onUpdate({ ecdysis: k }); }}
                    className={cn("grid size-6 place-items-center rounded-md border [&_svg]:size-3.5", data.ecdysis === k ? "border-current" : "opacity-60 hover:opacity-100")}
                    style={{ color: damageType(k)?.color }}
                  >
                    <TypeIcon type={k} />
                  </button>
                ))}
            </span>
          )}
        </div>
      )}

      {/* Escolher e manifestar */}
      {can && forms.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-lime-500/40 bg-lime-500/5 px-3 py-2">
          <span className="text-sm">
            <b>Teriomorfose</b>{theri ? ` (NP ${theri})` : ""}: escolha até 2 terioformas ({pick.length}/2)
          </span>
          {!spend && (
            <SpendToggle kind="hp" checked={ownSpend} onChange={setOwnSpend} amount={cost} have={hp} />
          )}
          <Button size="sm" onClick={manifest} disabled={!pick.length} className="ml-auto bg-lime-600 text-white hover:bg-lime-700">
            <Sparkles className="size-3.5" /> Manifestar{useHp ? ` (−${cost} PV)` : ""}
          </Button>
        </div>
      )}

      {forms.length === 0 ? (
        <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Nenhuma terioforma aprendida. Cada nível de Teriomorfose ensina uma.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] items-start gap-2">
          {forms.map((f, i) => (
            <FormCard
              key={i}
              form={f}
              active={active.some((a) => same(a, f))}
              selected={pick.some((x) => same(x, f))}
              onSelect={can ? () => togglePick(f) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
