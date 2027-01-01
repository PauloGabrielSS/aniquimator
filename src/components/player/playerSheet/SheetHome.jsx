import React, { useMemo, useState } from "react";
import { Camera, ChevronDown, Plus, TriangleAlert, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Balloon } from "@/components/ui/balloon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoodPicker } from "@/components/shell/ThoughtBubble";
import { frameShadow } from "@/libs/charLook";
import { ClassBadge } from "@/libs/classIcons";
import { STATUS_ICON } from "@/libs/statusIcons";
import { SPRING } from "@/lib/motion";
import { useLuxo } from "@/lib/look";
import { cn } from "@/lib/utils";
import avatar_image from "../../avatar.jpg";
import { useTranslate } from "../../../translation/translate";
import { CONDITIONS, derivePlayer } from "../../../libs/playerDerived";
import { selfStatusList } from "../../../libs/selfEffects";
import { ThemeInput } from "../informations/EditPlayerTraits";
import { TypeIcon, TypeName } from "../stats/types";
import { AFFINITY, AffinityGrid, AttrTiles, BoostControls, ConditionGrid, DefenseTiles, Hint, LuxoCorners, PhotoDialog, affinityStatusItems, arcanumStatusItem, boostStatusItems, conditionStatusItems, crisisStatusItem, frameEmblem, groupStatusItems, selfStatusItems, useAttributeTest } from "./CharacterOverview";
import { ExpCard } from "./ResourceInfo";
import StatusDialog from "./StatusDialog";

// Aba Principal do visual em abas, no PC. PV, PM, PI, Fabula e zênites ficam só na barra do alto
// (SheetVitals); aqui ficam quem o personagem é, os dados dele e o que está valendo agora (Estado).

function Level({ player, setPlayer, can }) {
  const level = Number(player.lvl) || 0;
  const exp = Math.max(0, Number(player.info?.exp) || 0);
  const maxed = level >= 50;
  const ready = exp >= 10 && !maxed;
  return (
    <ExpCard player={player} setPlayer={setPlayer} can={can} className={cn("w-40 shrink-0 rounded-lg border border-transparent p-1.5 transition-colors hover:bg-muted", ready && "border-amber-500/60 bg-amber-500/10")}>
      <span className="flex items-baseline justify-between gap-2">
        <b>Nível {level}</b>
        <span className="text-xs tabular-nums text-muted-foreground">{maxed ? "Máximo" : ready ? "Pode subir!" : `${exp} de 10 EXP`}</span>
      </span>
      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
        <motion.span className="block h-full rounded-full bg-amber-500" initial={false} animate={{ width: `${maxed ? 100 : Math.min(100, exp * 10)}%` }} transition={{ ...SPRING }} />
      </span>
    </ExpCard>
  );
}

/**
 * Classes embaixo do retrato, na largura dele. Até três, em linhas com o nome; de quatro em diante, só os
 * emblemas, quatro por linha: as sete que cabem no nível 50 (quatro dominadas e três em andamento) ocupam duas linhas.
 */
function Classes({ player, onOpen }) {
  const { t } = useTranslate();
  const list = (player.classes || []).map((c, i) => ({ c, i, name: t(c.name), lvl: parseInt(c.lvl, 10) || 0 }));
  if (!list.length) return null;
  const rows = list.length <= 3;
  return (
    <ul aria-label="Classes" className={cn("m-0 mt-3 grid list-none p-0", rows ? "gap-0.5" : "grid-cols-4 justify-items-center gap-x-1 gap-y-2")}>
      {list.map(({ c, i, name, lvl }) => (
        <li key={`${c.name}-${i}`} className="min-w-0">
          <Hint title={name} lines={[lvl >= 10 ? "Dominada (nível 10)" : `Nível ${lvl} de 10`]} side={rows ? "left" : "top"}>
            <button type="button" disabled={!onOpen} onClick={() => onOpen?.(i)} aria-label={`${name}, nível ${lvl}: abrir detalhes`} className={cn("rounded-lg outline-none transition-[background-color,scale] focus-visible:ring-2 focus-visible:ring-ring enabled:active:scale-[0.97]", rows ? "flex h-8 w-full items-center gap-2 px-1 text-left enabled:hover:bg-muted" : "relative block")}>
              <ClassBadge name={c.name} look={c.look} size={rows ? "sm" : "md"} mastered={lvl >= 10} className={rows ? "size-6 rounded-md" : undefined} />
              {rows && <span className="min-w-0 flex-1 truncate text-sm font-medium">{name}</span>}
              <span className={rows ? "shrink-0 text-xs font-semibold tabular-nums text-muted-foreground" : "absolute -bottom-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full border bg-card px-0.5 text-[0.625rem] font-bold leading-none tabular-nums"}>{lvl}</span>
            </button>
          </Hint>
        </li>
      ))}
    </ul>
  );
}

const ROSE = "bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/40";

/** Um status escrito por extenso: clicar explica; o × tira (só condições, que se marcam e desmarcam à vontade). */
function Chip({ it, note, icon, onOpen, onRemove }) {
  const Icon = it.icon || STATUS_ICON.effect;
  return (
    <span className={cn("inline-flex max-w-full items-center rounded-full border text-sm", it.cls)} style={it.style}>
      <Hint title={it.label} lines={it.hint ? [it.hint] : []}>
        <button type="button" aria-haspopup="dialog" onClick={onOpen} className={cn("inline-flex min-h-8 min-w-0 items-center gap-1.5 rounded-full py-1 pl-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", onRemove ? "pr-1" : "pr-3")}>
          <span className="grid size-4 shrink-0 place-items-center [&_svg]:size-4!">{icon || <Icon className="size-4" />}</span>
          <span className="truncate font-semibold">{it.name || it.label}</span>
          {note && <span className="shrink-0 text-xs opacity-85">{note}</span>}
        </button>
      </Hint>
      {onRemove && <button type="button" aria-label={`Tirar ${it.label}`} title={`Tirar ${it.label}`} onClick={onRemove} className="mr-1 grid size-6 shrink-0 place-items-center rounded-full outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring"><X className="size-3.5" /></button>}
    </span>
  );
}

/** Um efeito só com o ícone: o nome e a duração ficam na dica e na janela que abre ao clicar. */
function EffectIcon({ it, note, onOpen }) {
  const Icon = it.icon || STATUS_ICON.effect;
  const name = typeof it.name === "string" ? it.name : it.label;
  return (
    <Hint title={it.label} lines={[it.hint?.includes?.(note) ? null : note, it.hint].filter(Boolean)}>
      <button type="button" aria-haspopup="dialog" aria-label={[name, note].filter((x) => typeof x === "string" && x).join(", ")} onClick={onOpen} style={it.style} className={cn("grid size-10 shrink-0 place-items-center rounded-full border transition-transform active:scale-95", it.cls)}>
        <Icon className="size-5" />
      </button>
    </Hint>
  );
}

const Line = ({ label, children }) => (
  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-2 border-t py-3">
    <h3 className="m-0 text-xs font-semibold text-muted-foreground">{label}</h3>
    <div className="flex min-w-0 flex-wrap gap-2">{children}</div>
  </div>
);

function State({ player, setPlayer, can, effects, uid, d }) {
  const { t } = useTranslate();
  const [openKey, setOpenKey] = useState(null);
  const [aff, setAff] = useState(false);
  const statuses = player.statuses || {};
  const immune = CONDITIONS.filter((c) => player.immunities?.[c.key]);
  const active = CONDITIONS.filter((c) => statuses[c.key] && !player.immunities?.[c.key]);
  const conditions = conditionStatusItems(active).map((x) => ({ ...x, cls: ROSE }));
  const arcanum = arcanumStatusItem(player);
  const working = [
    ...boostStatusItems(statuses),
    ...(arcanum ? [{ ...arcanum, note: "Arcano" }] : []),
    ...selfStatusItems(selfStatusList(player, t)).map((x) => ({ ...x, note: x.raw.data.duration })),
    ...groupStatusItems(effects).map((x) => ({ ...x, note: x.raw.data.duration })),
  ];
  const affinities = affinityStatusItems(player, effects);
  const all = [...(d.crisis ? [crisisStatusItem()] : []), ...conditions, ...working, ...affinities];
  const none = !conditions.length && !immune.length && !working.length && !affinities.length;
  const off = (key) => setPlayer((p) => ({ ...p, statuses: { ...(p.statuses || {}), [key]: false } }));
  return (
    <section aria-label="Estado" className="mt-5">
      <div className="flex min-h-10 items-center justify-between gap-2 pb-1.5">
        <h2 data-luxo="title" className="m-0 text-base font-semibold">Estado</h2>
        {can && (
          <Balloon align="end" label="Mudar o estado" className="w-[33rem] overflow-y-auto" trigger={<Button variant="outline" size="sm"><Plus /> Adicionar</Button>}>
            <h3 className="m-0 mb-2 text-xs font-semibold text-muted-foreground">Condições</h3>
            <ConditionGrid player={player} setPlayer={setPlayer} isEditMode d={d} className="grid-cols-3" />
            <BoostControls statuses={statuses} isEditMode setPlayer={setPlayer} />
            <button type="button" aria-expanded={aff} onClick={() => setAff(!aff)} className="mt-3 flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
              Afinidades de dano <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", aff && "rotate-180")} />
            </button>
            {aff && <AffinityGrid player={player} setPlayer={setPlayer} isEditMode effects={effects} className="mt-2 grid-cols-5" />}
          </Balloon>
        )}
      </div>
      {(conditions.length > 0 || immune.length > 0) && (
        <Line label="Condições">
          {conditions.map((x) => <Chip key={x.key} it={x} note={x.raw.data.attrs.join(" e ")} onOpen={() => setOpenKey(x.key)} onRemove={can ? () => off(x.key) : undefined} />)}
          {immune.length > 0 && <span className="inline-flex min-h-8 items-center rounded-full border border-dashed px-3 text-xs text-muted-foreground">Imune a {immune.map((c) => c.name.toLowerCase()).join(", ")}</span>}
        </Line>
      )}
      {working.length > 0 && <Line label="Efeitos">{working.map((x) => <EffectIcon key={x.key} it={x} note={x.note} onOpen={() => setOpenKey(x.key)} />)}</Line>}
      {affinities.length > 0 && <Line label="Afinidades">{affinities.map((x) => <Chip key={x.key} it={{ ...x, name: <TypeName type={x.raw.data.damage} /> }} icon={<TypeIcon type={x.raw.data.damage} />} note={AFFINITY[x.aff].name} onOpen={() => setOpenKey(x.key)} />)}</Line>}
      {none && <p className="m-0 border-t py-3 text-sm text-muted-foreground">Nenhuma condição, efeito ou afinidade agora.</p>}
      <StatusDialog items={all} openKey={openKey} onOpenKey={setOpenKey} player={player} setPlayer={can ? setPlayer : undefined} uid={uid} />
    </section>
  );
}

export default function SheetHome({ player, setPlayer, isEditMode, effects = [], uid, music = null, editing = false, onMaxChange, onOpenClass }) {
  const { t } = useTranslate();
  const luxo = useLuxo();
  const can = isEditMode && !!setPlayer;
  const edit = editing && can;
  const d = useMemo(() => derivePlayer(player), [player]);
  const test = useAttributeTest(player, setPlayer, isEditMode, d);
  const [photo, setPhoto] = useState(false);
  const info = player.info || {};
  const setInfo = (k, v) => setPlayer((p) => ({ ...p, info: { ...(p.info || {}), [k]: v } }));
  const stepAttr = (key, dir) => {
    setPlayer((p) => {
      const cur = p.attributes?.[key] ?? 8;
      const next = Math.max(6, Math.min(12, cur + dir * 2));
      return next === cur ? p : { ...p, attributes: { ...(p.attributes || {}), [key]: next } };
    });
    onMaxChange?.();
  };
  const field = "text-xs font-medium text-muted-foreground";
  return (
    <section data-slot="character-overview" className={cn("tw relative overflow-hidden rounded-2xl border bg-card text-card-foreground", luxo && "dark")}>
      {luxo && <LuxoCorners />}
      {info.banner && (
        <div aria-hidden="true" className="relative h-28 overflow-hidden">
          <img src={info.banner} alt="" className="size-full object-cover" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, transparent 15%, color-mix(in oklab, var(--card) 70%, transparent) 50%, var(--card) 78%)" }} />
        </div>
      )}
      <div className={cn("relative px-5 pt-5 pb-2", info.banner && "-mt-14")}>
        <div className="flex gap-5">
          <div className="relative w-44 shrink-0 self-start">
            {frameEmblem(player.portraitFrame)}
            <div data-hero={player.id} className="relative overflow-hidden rounded-xl bg-muted" style={{ aspectRatio: "1000 / 1220", boxShadow: frameShadow(player.portraitFrame) }}>
              <img src={info.imgurl || avatar_image} alt={info.imgurl ? `Retrato de ${player.name}` : ""} className="absolute inset-0 size-full object-cover" style={{ objectPosition: "50% 20%" }} onError={(e) => { e.currentTarget.src = avatar_image; }} />
              {can && (
                <button type="button" onClick={() => setPhoto(true)} aria-label="Trocar imagem do personagem" className="group absolute inset-0 flex items-end justify-center rounded-xl bg-gradient-to-t from-black/0 to-transparent outline-none hover:from-black/55 focus-visible:from-black/55 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                  <span className="mb-9 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><Camera className="size-3.5" /> Trocar imagem</span>
                </button>
              )}
              <AnimatePresence>
                {d.crisis && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-rose-600 py-1 text-xs font-semibold text-white">
                    <TriangleAlert className="size-3.5" /> Em crise
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <Classes player={player} onOpen={onOpenClass} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 data-hero-name={player.id} className="m-0 w-fit max-w-full text-2xl leading-tight font-bold tracking-tight break-words">{player.name || "Sem nome"}</h1>
                {(music || can) && (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {can && <MoodPicker mood={player.mood} onChange={(mood) => setPlayer((p) => ({ ...p, mood: mood || null }))} />}
                    {music}
                  </div>
                )}
              </div>
              <Level player={player} setPlayer={setPlayer} can={can} />
            </div>
            {edit ? (
              <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <label className="col-span-2 min-w-0"><span className={field}>Identidade</span><Input value={info.identity || ""} maxLength={300} onChange={(e) => setInfo("identity", e.target.value)} className="h-9" /></label>
                <div className="min-w-0"><span className={field}>Tema</span><ThemeInput value={info.theme || ""} onChange={(v) => setInfo("theme", v)} /></div>
                <label className="min-w-0"><span className={field}>Origem</span><Input value={info.origin || ""} maxLength={50} onChange={(e) => setInfo("origin", e.target.value)} className="h-9" /></label>
              </div>
            ) : (
              <>
                {info.identity && <p className="m-0 mt-2 text-sm break-words">{info.identity}</p>}
                {(info.theme || info.origin) && (
                  <dl className="m-0 mt-1 flex flex-wrap gap-x-5 gap-y-0.5 text-sm [&_dd]:m-0 [&_dd]:break-words [&_dt]:text-muted-foreground [&>div]:flex [&>div]:min-w-0 [&>div]:gap-1.5">
                    {info.theme && <div><dt>Tema</dt><dd>{t(info.theme)}</dd></div>}
                    {info.origin && <div><dt>Origem</dt><dd>{info.origin}</dd></div>}
                  </dl>
                )}
              </>
            )}
            <div className={cn("mt-4 grid grid-cols-4", edit ? "gap-2" : "rounded-xl border")}>
              <AttrTiles band d={d} selection={test.selection} onToggle={test.toggleAttr} onStep={edit ? stepAttr : undefined} />
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <DefenseTiles band d={d} sizes={test.sizes} player={player} />
            </div>
          </div>
        </div>
        <State player={player} setPlayer={setPlayer} can={can} effects={effects} uid={uid} d={d} />
      </div>
      <PhotoDialog open={photo} onOpenChange={setPhoto} player={player} setPlayer={setPlayer} />
      {test.ui}
    </section>
  );
}
