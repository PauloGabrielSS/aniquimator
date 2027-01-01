import useDerived from "@/hooks/useDerived";
import { useSpend } from "@/lib/spend";
import { spellMp } from "@/libs/spellCost";
import { spellColor } from "../spells/CastFlash";
import SpringFill from "@/components/shell/SpringFill";
import VitalIcon from "@/components/shell/VitalIcon";
import React, { useMemo, useState } from "react";
import { spellOwnersInOrder } from "../../../libs/spellCategories";
import { ArrowLeftRight, Backpack, ChevronDown, Crosshair, Crown, Dices, Droplet, Feather, Gem, Heart, HeartCrack, Link2, Minus, NotebookText, Plus, Search, ShieldCheck, ShieldHalf, Shirt, Sparkle, Sparkles, Sword, Swords, Wand2, X, Zap, Boxes, Sprout, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { CONDITIONS } from "../../../libs/playerDerived";
import { attrShort, getEquipment, normalizeCustom } from "../../../libs/playerEquipment";
import { spellDamageTypes } from "../../../libs/damageTypes";
import { selfStatusList } from "../../../libs/selfEffects";
import { playerCounters } from "../../../libs/classResources";
import { ClassBadge } from "../../../libs/classIcons";
import { SkillIcon } from "../../../libs/skillIcons";
import { skillLimit } from "../../../libs/skillLimits";
import TargetBadges from "../TargetBadges";
import { isUsed } from "../../../libs/moments";
import { UseToggle } from "./PlayerSkills";
import DamageAura from "../equipment/DamageAura";
import { TypeIcon } from "../stats/types";
import { BOND_AXES, bondStrength } from "../informations/EditPlayerBonds";
import { GambleTable } from "../spells/SpellEntropistGamble";
import { Markdown } from "../../shell/MarkdownField";
import SpendToggle from "../../shell/SpendToggle";
import NumberField from "./NumberField";
import CondIcon from "./CondIcon";
import { AttrTiles, BoostControls, CONDITION_ICON, DefenseTiles, Hint, StatusStrip, affinityStatusItems, counterIcon, selfStatusItems, useAttributeTest, counterColor } from "./CharacterOverview";
import { useAttackRoll } from "./EquipmentPanel";
import { CastPanel } from "./PlayerSpells";
import FabulaCard from "./FabulaCard";
import ResourceCard from "./ResourceCard";
import { gainFabula, spendFabula } from "../../../libs/fabula";
import { askFabula } from "@/components/shell/ConfirmHost";
import ConditionButton, { toggleImmunity } from "./ConditionButton";

const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "");
const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const RESOURCES = [
  { key: "hp", label: "PV", icon: Heart, color: "var(--aq-hp, #e11d48)" },
  { key: "mp", label: "PM", icon: Droplet, color: "var(--aq-mp, #0284c7)" },
  { key: "ip", label: "PI", icon: Boxes, color: "var(--aq-ip, #059669)" },
];

/** PV, PM ou PI: valor editável, − e + e uma barra fina. */
function Resource({ r, stat, can, onSet, player, setPlayer }) {
  const cur = stat?.current ?? 0;
  const max = stat?.max ?? 0;
  const pct = max > 0 ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
  const step = "grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30";
  return (
    <div className="min-w-0 rounded-xl border bg-background/60 p-1.5">
      <ResourceCard kind={r.key} player={player} setPlayer={setPlayer} can={can} className="flex min-h-6 w-full items-center justify-between whitespace-nowrap rounded px-0.5 text-[0.6875rem] font-semibold text-muted-foreground hover:bg-muted">
          <span className="flex items-center gap-1">
            <VitalIcon kind={r.key} value={cur} max={max} color={r.color} className={cn("size-3.5", max > 0 && pct <= 25 && "animate-pulse")} /> {r.label}
          </span>
          <span className="tabular-nums"><span className="hidden sm:inline">máx. </span><span className="sm:hidden">/</span>{max}</span>
      </ResourceCard>
      <div className="flex items-center justify-center gap-0.5">
        {can && (
          <button type="button" className={step} disabled={cur <= 0} onClick={() => onSet(cur - 1)} aria-label={`Tirar 1 ${r.label}`}>
            <Minus className="size-3.5" />
          </button>
        )}
        {can ? (
          <NumberField value={cur} max={max} onCommit={onSet} ariaLabel={`${r.label} atuais`} className="h-7 w-11 border-transparent bg-transparent text-lg" />
        ) : (
          <span className="text-lg font-semibold tabular-nums">{cur}</span>
        )}
        {can && (
          <button type="button" className={step} disabled={cur >= max} onClick={() => onSet(cur + 1)} aria-label={`Somar 1 ${r.label}`}>
            <Plus className="size-3.5" />
          </button>
        )}
      </div>
      <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted">
        <SpringFill pct={pct} color={r.color} />
      </span>
    </div>
  );
}

function Block({ icon: Icon, title, aside, children }) {
  return (
    <section data-slot="section-card" className="overflow-hidden rounded-2xl border bg-card">
      <header className="flex min-h-9 items-center gap-2 border-b border-primary/20 bg-primary/10 px-3 py-1.5">
        <Icon className="size-4 text-primary" />
        <h3 className="flex-1 text-sm font-semibold">{title}</h3>
        {aside}
      </header>
      <div className="divide-y">{children}</div>
    </section>
  );
}

/** Linha única: nome, resumo e ação; o resto abre ao clicar. */
function Row({ aura, icon, title, tags, meta, action, children, forceOpen, dim }) {
  const [open, setOpen] = useState(false);
  const shown = forceOpen || open;
  const has = !!children;
  return (
    <div className={cn("relative isolate", shown && "bg-muted/25")}>
      <DamageAura type={aura} />
      <div className="flex items-center gap-1.5 pr-2">
        <button
          type="button"
          disabled={!has}
          aria-expanded={has ? shown : undefined}
          onClick={() => setOpen((v) => !v)}
          className={cn("flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left outline-none", has && "hover:bg-muted/40 focus-visible:bg-muted/50", dim && "opacity-50 grayscale")}
        >
          <span className="grid size-5 shrink-0 place-items-center text-muted-foreground">{icon}</span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="min-w-0 break-words text-sm font-medium leading-tight">{title}</span>
              {tags}
            </span>
            {meta && <span className="block text-[0.6875rem] leading-snug text-muted-foreground">{meta}</span>}
          </span>
          {has && <ChevronDown className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", shown && "rotate-180")} />}
        </button>
        {action}
      </div>
      {shown && has && <div className="px-3 pb-3 text-sm">{children}</div>}
    </div>
  );
}

const Tag = ({ children, className }) => <span className={cn("shrink-0 rounded bg-muted px-1 text-[0.625rem] font-semibold text-muted-foreground", className)}>{children}</span>;

const Text = ({ children }) => (String(children || "").trim() ? <Markdown className="text-xs text-foreground/90">{String(children)}</Markdown> : null);

/** Relógio de uma nota, em linha: − e + preenchem as seções. */
function MiniClock({ clock, can, onChange }) {
  const state = Array.from({ length: clock.sections || 0 }, (_, i) => !!clock.state?.[i]);
  const n = state.filter(Boolean).length;
  const set = (k) => onChange(state.map((_, i) => i < k));
  return (
    <div className="mt-2 flex items-center gap-2 text-xs">
      <span className="min-w-0 flex-1 truncate font-medium">{clock.name || "Relógio"}</span>
      {can && (
        <Button size="icon-sm" variant="ghost" disabled={n <= 0} onClick={() => set(n - 1)} aria-label={`Apagar uma seção de ${clock.name || "relógio"}`}>
          <Minus />
        </Button>
      )}
      <span className="flex gap-0.5" aria-hidden="true">
        {state.map((_, i) => (
          <span key={i} className={cn("h-3 w-2 rounded-sm", i < n ? "bg-primary" : "bg-muted")} />
        ))}
      </span>
      <span className="tabular-nums text-muted-foreground">
        {n}/{state.length}
      </span>
      {can && (
        <Button size="icon-sm" variant="ghost" disabled={n >= state.length} onClick={() => set(n + 1)} aria-label={`Preencher uma seção de ${clock.name || "relógio"}`}>
          <Plus />
        </Button>
      )}
    </div>
  );
}

/**
 * Ficha compacta: tudo o que se usa na sessão em linhas curtas, com as mesmas
 * contas e rolagens da ficha completa. `children` são os painéis de classe.
 */
export default function CompactSheet({ player, setPlayer, isEditMode, hideStats = false, effects = [], uid, headEnd, children }) {
  const { t } = useTranslate();
  const d = useDerived(player);
  const eq = useMemo(() => getEquipment(player), [player]);
  const test = useAttributeTest(player, setPlayer, isEditMode, d);
  const attack = useAttackRoll(player, setPlayer, isEditMode, eq);
  const [query, setQuery] = useState("");
  const [casting, setCasting] = useState(null);
  const [useMp, setUseMp] = useSpend(player?.id, "mp");
  const [useIp, setUseIp] = useSpend(player?.id, "ip");
  const info = player.info || {};
  const statuses = player.statuses || {};
  const immunities = player.immunities || {};

  const setStat = (key, v) =>
    setPlayer((p) => ({ ...p, stats: { ...p.stats, [key]: { ...p.stats[key], current: Math.max(0, Math.min(v, p.stats[key].max)) } } }));
  const toggleCondition = (key) => setPlayer((p) => ({ ...p, statuses: { ...(p.statuses || {}), [key]: !p.statuses?.[key] } }));
  const setClock = (note, clock, state) =>
    setPlayer((p) => ({
      ...p,
      notes: p.notes.map((n, i) => (i === note ? { ...n, clocks: n.clocks.map((c, j) => (j === clock ? { ...c, state } : c)) } : n)),
    }));

  const q = fold(query.trim());
  const hit = (...texts) => !q || texts.some((x) => fold(x).includes(q));

  const weapons = eq.weapons.filter((w) => hit(t(w.name), w.quality));
  const worn = [
    ...eq.armor.map((x) => ({ x, icon: Shirt, kind: "Armadura" })),
    ...eq.shields.map((x) => ({ x, icon: ShieldHalf, kind: "Escudo" })),
    ...eq.accessories.map((x) => ({ x, icon: Gem, kind: "Acessório" })),
  ].filter(({ x }) => hit(t(x.name), x.quality));
  const bag = [
    ...(player.weapons || []).map((x) => ({ x, kind: "Arma" })),
    ...(player.customWeapons || []).map((x) => ({ x: { ...x, name: normalizeCustom(x).name }, kind: "Arma personalizada" })),
    ...(player.armor || []).map((x) => ({ x, kind: "Armadura" })),
    ...(player.shields || []).map((x) => ({ x, kind: "Escudo" })),
    ...(player.accessories || []).map((x) => ({ x, kind: "Acessório" })),
    ...(player.items || []).map((x) => ({ x: { ...x, quality: x.description }, kind: `Item ×${Number(x.quantity) || 1}` })),
  ].filter(({ x }) => !x.isEquipped && hit(t(x.name || ""), x.quality));

  const spells = spellOwnersInOrder(player)
    .flatMap((c) => (c.spells || []).map((s, i) => ({ ...s, _key: `${c.name}-${i}`, _cls: c.name })))
    .filter((s) => (s.spellType === "default" || s.spellType === "gamble") && s.showInPlayerSheet !== false)
    .filter((s) => hit(s.name, s.spellName, t(s.description || "")));
  const skills = (player.classes || [])
    .flatMap((c) => {
      const own = c.isHomebrew === undefined ? true : c.isHomebrew;
      const list = (c.skills || [])
        .filter((s) => s.currentLvl > 0)
        .map((s, i) => ({ key: `${c.name}-${i}`, raw: s.skillName, skill: { skillName: s.skillName }, name: own ? s.skillName : t(s.skillName), desc: own ? s.description : t(s.description), lvl: s.currentLvl, max: s.maxLvl, cls: c.name, limit: skillLimit({ ...s, isHomebrew: own }, own ? s.description : t(s.description)) }));
      if (c.heroic?.name) list.push({ key: `${c.name}-heroic`, name: c.heroic.name, desc: c.heroic.description, heroic: true, skill: { skillName: c.heroic.name, heroic: true }, cls: c.name, limit: skillLimit({ skillName: c.heroic.name, heroic: true }, c.heroic.description) });
      return list;
    })
    .filter((s) => hit(s.name, s.desc, t(s.cls)));
  const quirk = player.quirk || {};
  const quirkText = [quirk.description, quirk.effect].filter((x) => x?.trim()).join("\n\n");
  const showQuirk = (quirk.name || quirkText) && hit(quirk.name, quirkText, "peculiaridade");
  const bonds = (info.bonds || []).filter((b) => hit(b.name, "laço"));
  const notes = (player.notes || []).map((n, i) => ({ ...n, i })).filter((n) => hit(n.name, n.description));
  const counters = hideStats ? [] : playerCounters(player);
  const nothing = q && ![weapons, worn, bag, spells, skills, bonds, notes].some((l) => l.length) && !showQuirk;

  return (
    <div className="tw flex flex-col gap-2" id="character-sheet-short">
      {/* ---------- Cabeçalho: quem é e como está ---------- */}
      <section data-slot="compact-head" className={cn("relative rounded-2xl border bg-card p-3 text-card-foreground", !hideStats && d.crisis && "border-rose-500/50")}>
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <span className="relative shrink-0">
            {info.imgurl ? (
              <img data-hero={player.id} src={info.imgurl} alt={`Retrato de ${player.name}`} className="h-20 w-16 shrink-0 rounded-xl bg-muted object-cover" style={{ objectPosition: "50% 20%" }} />
            ) : (
              <span data-hero={player.id} className="grid h-20 w-16 shrink-0 place-items-center rounded-xl bg-muted text-lg font-bold text-muted-foreground">{(player.name || "?").slice(0, 2).toUpperCase()}</span>
            )}
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h2 data-hero-name={player.id} className="min-w-0 break-words text-lg font-semibold leading-tight">{player.name || "Sem nome"}</h2>
                <span className="shrink-0 rounded-md bg-primary px-1.5 py-0.5 text-xs font-semibold text-primary-foreground">Nível {player.lvl}</span>
                {!hideStats && d.crisis && (
                  <span className="flex shrink-0 items-center gap-1 rounded-md bg-rose-600 px-1.5 py-0.5 text-[0.625rem] font-bold uppercase text-white">
                    <HeartCrack className="size-3" /> Crise
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{[info.identity, info.theme && t(info.theme), info.origin].filter(Boolean).join(" · ") || "Sem Traços definidos"}</p>
              <div className="flex flex-wrap gap-1">
                {(player.classes || []).map((c, i) => (
                  <span key={`${c.name}-${i}`} className="inline-flex items-center gap-1 rounded-md border bg-muted/40 py-px pl-0.5 pr-1.5 text-[0.6875rem] font-medium">
                    <ClassBadge name={c.name} look={c.look} size="sm" level={c.lvl} mastered={c.lvl >= 10} /> {t(c.name)} <b className="tabular-nums">{c.lvl}</b>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="min-w-0 space-y-1.5">
            {hideStats ? (
              <p className="rounded-xl border border-dashed p-3 text-center text-xs text-muted-foreground">PV, PM e PI visíveis só para o dono e o mestre.</p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {RESOURCES.map((r) => (
                  <Resource key={r.key} r={r} stat={player.stats?.[r.key]} can={isEditMode} onSet={(v) => setStat(r.key, v)} player={player} setPlayer={setPlayer} />
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="inline-flex items-center gap-1 rounded-lg border px-1.5 py-0.5">
                <FabulaCard player={player} setPlayer={setPlayer} can={isEditMode} className="inline-flex min-h-6 items-center gap-1">
                  <Feather className="size-3.5 text-sky-500" /> Fabula
                </FabulaCard>
                {isEditMode && (
                  <button type="button" className="grid size-6 place-items-center rounded hover:bg-muted disabled:opacity-30" disabled={(info.fabulapoints ?? 0) <= 0} onClick={() => askFabula(() => setPlayer((p) => spendFabula(p)))} aria-label="Gastar 1 Ponto de Fabula">
                    <Minus className="size-3" />
                  </button>
                )}
                <b className="min-w-4 text-center tabular-nums">{info.fabulapoints ?? 0}</b>
                {isEditMode && (
                  <button type="button" className="grid size-6 place-items-center rounded hover:bg-muted" onClick={() => setPlayer((p) => gainFabula(p))} aria-label="Ganhar 1 Ponto de Fabula">
                    <Plus className="size-3" />
                  </button>
                )}
              </span>
              <span className="rounded-lg border px-2 py-1 text-muted-foreground">
                EXP <b className="tabular-nums text-foreground">{info.exp ?? 0}</b>/10
              </span>
              <span className="rounded-lg border px-2 py-1 text-muted-foreground">
                <b className="tabular-nums text-foreground">{(info.zenit ?? 0).toLocaleString("pt-BR")}</b> z
              </span>
              {counters.map((c) => {
                const I = counterIcon(player, c.key);
                return (
                  <span key={c.key} title={c.name} className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-muted-foreground">
                    <I className="size-3.5" style={{ color: counterColor(c.key) }} /> {c.resource?.short || c.name}
                    <b className="tabular-nums text-foreground">
                      {c.current}
                      {c.max ? `/${c.max}` : ""}
                    </b>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1.5 max-sm:grid-cols-12 max-sm:[&>*]:col-span-4 max-sm:[&>*:nth-child(-n+4)]:col-span-3 sm:grid-cols-7 [&>*]:py-1">
          <AttrTiles d={d} selection={test.selection} onToggle={test.toggleAttr} />
          <DefenseTiles d={d} sizes={test.sizes} player={player} />
        </div>

        <div className="mt-2 flex flex-wrap gap-1">
          {CONDITIONS.map((c) => {
            const I = immunities[c.key] ? ShieldCheck : CONDITION_ICON[c.key];
            const on = !!statuses[c.key];
            const off = !isEditMode || immunities[c.key];
            return (
              <Hint key={c.key} title={`${c.name}${immunities[c.key] ? " (imune)" : on ? " — ativa" : ""}`} lines={[c.effect, isEditMode ? (immunities[c.key] ? "Segure para voltar ao normal." : "Segure para ficar imune.") : ""]}>
                <ConditionButton
                  editable={isEditMode}
                  immune={!!immunities[c.key]}
                  onToggle={() => toggleCondition(c.key)}
                  onImmune={() => toggleImmunity(setPlayer, c.key)}
                  aria-pressed={on}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium transition-colors",
                    on ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300" : "text-muted-foreground",
                    off ? "cursor-default opacity-70" : !on && "hover:bg-muted hover:text-foreground"
                  )}
                >
                  <CondIcon icon={I} cond={c.key} on={on && !immunities[c.key]} className="size-3.5" /> {c.name}
                </ConditionButton>
              </Hint>
            );
          })}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-4">
          <BoostControls statuses={statuses} isEditMode={isEditMode} setPlayer={setPlayer} />
          <StatusStrip
            active={CONDITIONS.filter((c) => statuses[c.key])}
            statuses={statuses}
            effects={effects}
            crisis={false}
            affinities={affinityStatusItems(player, effects)}
            selfItems={selfStatusItems(selfStatusList(player, t))}
            player={player}
            setPlayer={isEditMode ? setPlayer : undefined}
            uid={uid}
          />
        </div>
      </section>
      <div ref={headEnd} aria-hidden="true" className="-my-1 h-px" />

      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar em toda a ficha: ataques, feitiços, habilidades, itens, notas..."
          aria-label="Buscar na ficha"
          className="h-9 w-full rounded-xl border bg-card pl-9 pr-9 text-sm outline-none focus:border-primary"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Limpar busca" className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded hover:bg-muted">
            <X className="size-4" />
          </button>
        )}
      </label>
      {nothing && <p className="py-4 text-center text-sm text-muted-foreground">Nada encontrado para “{query.trim()}”.</p>}

      <div className="grid items-start gap-2 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          {(weapons.length > 0 || worn.length > 0) && (
            <Block icon={Swords} title="Equipado">
              {weapons.map((w) => {
                const prec = w.prec + (w.melee ? eq.mods.precMelee : eq.mods.precRanged);
                const dmg = w.damage + (w.melee ? eq.mods.dmgMelee : eq.mods.dmgRanged);
                return (
                  <Row
                    key={w.key}
                    aura={w.type || "physical"}
                    icon={w.melee ? <Sword className="size-4" /> : <Crosshair className="size-4" />}
                    title={t(w.name)}
                    tags={w.isSecondaryForm && <Tag>Forma 2</Tag>}
                    meta={
                      <span className="flex flex-wrap items-center gap-x-2">
                        <span>
                          {attrShort(w.att1)} + {attrShort(w.att2)} {signed(prec)}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          RA {signed(dmg) || "+0"}
                          <span className="inline-flex scale-75">
                            <TypeIcon type={w.type} />
                          </span>
                        </span>
                        <span>{w.hands === 2 ? "2 mãos" : "1 mão"}</span>
                      </span>
                    }
                    action={
                      isEditMode && (
                        <span className="flex shrink-0 gap-1">
                          {w.isTransforming && (
                            <Button size="icon-sm" variant="ghost" onClick={() => attack.swapForm(w)} aria-label="Trocar forma da arma" title="Trocar forma">
                              <ArrowLeftRight />
                            </Button>
                          )}
                          {w.original?.evolution && (
                            <Button size="icon-sm" variant="ghost" onClick={() => attack.evolve(w)} aria-label={`Evoluir para ${w.original.evolution.name}`} title={`Evoluir para ${w.original.evolution.name}`} className="text-emerald-700 dark:text-emerald-400">
                              <Sprout />
                            </Button>
                          )}
                          {w.original?.evolvedFrom && (
                            <Button size="icon-sm" variant="ghost" onClick={() => attack.evolve(w, true)} aria-label={`Voltar para ${w.original.evolvedFrom.name}`} title={`Voltar para ${w.original.evolvedFrom.name}`}>
                              <Undo2 />
                            </Button>
                          )}
                          <Button data-ripple size="sm" onClick={() => attack.doRoll(w)} aria-label={`Preparar ataque com ${t(w.name)}`}>
                            <Swords className="size-4" /> Preparar
                          </Button>
                        </span>
                      )
                    }
                  >
                    {String(w.quality || "").trim() ? <Text>{w.quality}</Text> : null}
                  </Row>
                );
              })}
              {worn.map(({ x, icon: I, kind }, i) => (
                <Row key={`worn-${i}`} icon={<I className="size-4" />} title={t(x.name)} meta={kind}>
                  {String(x.quality || "").trim() ? <Text>{x.quality}</Text> : null}
                </Row>
              ))}
            </Block>
          )}

          {bonds.length > 0 && (
            <Block icon={Link2} title="Laços">
              {bonds.map((b, i) => {
                const feelings = BOND_AXES.map((a) => (b[a.positive.key] ? a.positive.label : b[a.negative.key] ? a.negative.label : null)).filter(Boolean);
                return <Row key={i} icon={<b className="text-sm tabular-nums text-primary" title="Força do Laço">{bondStrength(b)}</b>} title={b.name || "Sem nome"} meta={feelings.join(", ") || "Sem sentimento"} />;
              })}
            </Block>
          )}

          {bag.length > 0 && (
            <Block icon={Backpack} title="Mochila" aside={<span className="text-xs tabular-nums text-muted-foreground">{bag.length}</span>}>
              {bag.map(({ x, kind }, i) => (
                <Row key={`${x.name}-${i}`} icon={<Backpack className="size-3.5" />} title={t(x.name || "") || kind} meta={kind}>
                  {String(x.quality || "").trim() ? <Text>{x.quality}</Text> : null}
                </Row>
              ))}
            </Block>
          )}

          {notes.length > 0 && (
            <Block icon={NotebookText} title="Notas">
              {notes.map((n) => (
                <Row key={n.i} icon={<NotebookText className="size-3.5" />} title={n.name || "Nota"} meta={n.clocks?.length ? `${n.clocks.length} relógio${n.clocks.length > 1 ? "s" : ""}` : null}>
                  {n.description?.trim() || n.clocks?.length ? (
                    <>
                      <Text>{n.description}</Text>
                      {(n.clocks || []).map((c, j) => (
                        <MiniClock key={j} clock={c} can={isEditMode} onChange={(state) => setClock(n.i, j, state)} />
                      ))}
                    </>
                  ) : null}
                </Row>
              ))}
            </Block>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          {spells.length > 0 && (
            <Block
              icon={Sparkles}
              title="Feitiços"
              aside={
                isEditMode && (
                  <span className="flex flex-wrap justify-end gap-x-2">
                    <SpendToggle checked={useMp} onChange={setUseMp} have={player.stats?.mp?.current ?? 0} />
                    {spells.some((s) => s.isMagisphere) && <SpendToggle kind="ip" checked={useIp} onChange={setUseIp} label="Gastar PI" have={player.stats?.ip?.current ?? 0} />}
                  </span>
                )
              }
            >
              {spells.map((s) => {
                const gamble = s.spellType === "gamble";
                const on = casting === s._key;
                const types = gamble ? [] : spellDamageTypes(s);
                return (
                  <Row
                    key={s._key}
                    forceOpen={on}
                    icon={gamble ? <Dices className="size-4 text-purple-500" /> : s.isOffensive ? <Zap className="size-4 text-red-500" /> : <Sparkles className="size-4 text-primary" />}
                    title={s.spellName || s.name || "Feitiço"}
                    tags={types.map((x) => (
                      <span key={x} className="inline-flex shrink-0 scale-75">
                        <TypeIcon type={x} />
                      </span>
                    ))}
                    meta={
                      <>
                        <b className="text-sky-700 dark:text-sky-300">
                          {gamble ? Number(s.mp) || 0 : spellMp(s, player).mp}
                          {gamble ? " × D" : (s.maxTargets ?? 1) !== 1 ? " × A" : ""} PM
                        </b>
                        {[!gamble && s.targetDesc && t(s.targetDesc), !gamble && s.duration && t(s.duration)].filter(Boolean).map((x) => ` · ${x}`)}
                      </>
                    }
                    action={
                      isEditMode && (
                        <Button data-ripple size="sm" variant={on ? "secondary" : "outline"} className="aq-spell" style={{ "--aq-spell": spellColor(s, t) }} onClick={() => setCasting(on ? null : s._key)}>
                          <Wand2 /> {on ? "Fechar" : "Preparar"}
                        </Button>
                      )
                    }
                  >
                    <>
                      {gamble ? <GambleTable gamble={s} compact /> : <Text>{t(s.description || "")}</Text>}
                      {on && <CastPanel spell={s} player={player} setPlayer={setPlayer} onClose={() => setCasting(null)} useMp={useMp} useIp={useIp} />}
                    </>
                  </Row>
                );
              })}
            </Block>
          )}

          {(skills.length > 0 || showQuirk) && (
            <Block icon={Swords} title="Habilidades">
              {showQuirk && (
                <Row icon={<Sparkle className="size-4 text-violet-500" />} title={quirk.name || "Peculiaridade"} meta="Peculiaridade">
                  {quirkText ? <Text>{quirkText}</Text> : null}
                </Row>
              )}
              {skills.map((s) => (
                <Row
                  key={s.key}
                  icon={s.heroic ? <SkillIcon skillName={s.raw || s.name} fallback={Crown} className="size-5 text-amber-600 opacity-100 dark:text-amber-400" /> : <SkillIcon skillName={s.raw} className="size-5 text-primary" />}
                  title={s.name}
                  tags={<>{!s.heroic && s.max > 1 && <Tag>NH {s.lvl}</Tag>}<TargetBadges limit={s.limit} /></>}
                  meta={`${t(s.cls)}${s.heroic ? " · Heroica" : ""}`}
                  dim={isUsed(player, s.skill)}
                  action={<UseToggle skill={s.skill} limit={s.limit} player={player} setPlayer={isEditMode ? setPlayer : undefined} />}
                >
                  {String(s.desc || "").trim() ? <Text>{s.desc}</Text> : null}
                </Row>
              ))}
            </Block>
          )}
        </div>
      </div>

      {/* ---------- Recursos próprios das classes ---------- */}
      {!q && (
        <div className="legacy-cards flex flex-col gap-2">
          {React.Children.map(children, (c) => (
            <div className="empty:hidden">{c}</div>
          ))}
        </div>
      )}
      {test.ui}
      {attack.dialog}
    </div>
  );
}
