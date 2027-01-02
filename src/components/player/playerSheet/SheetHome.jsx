import useDerived from "@/hooks/useDerived";
import React, { useState } from "react";
import { Camera, Diff, Plus, TriangleAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Input } from "@/components/ui/input";
import { MoodPicker } from "@/components/shell/ThoughtBubble";
import { frameShadow } from "@/libs/charLook";
import { ClassCard } from "@/libs/classIcons";
import { STATUS_ICON } from "@/libs/statusIcons";
import { SPRING } from "@/lib/motion";
import { useLuxo } from "@/lib/look";
import { cn } from "@/lib/utils";
import { CelPortrait } from "@/components/shell/CelFx";
import { InnerLine, TitledFrame } from "@/components/shell/Frames";
import avatar_image from "../../avatar.jpg";
import { useTranslate } from "../../../translation/translate";
import { CONDITIONS } from "../../../libs/playerDerived";
import { selfStatusList } from "../../../libs/selfEffects";
import { ThemeInput } from "../informations/EditPlayerTraits";
import { AffinityGrid, AttrTiles, ConditionIcons, DefenseTiles, Hint, LuxoCorners, PhotoDialog, arcanumStatusItem, boostStatusItems, conditionStatusItems, crisisStatusItem, groupStatusItems, selfStatusItems, stepBoost, useAttributeTest } from "./CharacterOverview";
import { ExpCard } from "./ResourceInfo";
import StatusDialog from "./StatusDialog";
import QuickAddClass, { canAddClass } from "../classes/QuickAddClass";

// Aba Principal do visual em abas, no PC. PV, PM, PI, Fabula e zênites ficam só na barra do alto
// (SheetVitals); aqui ficam quem o personagem é, os dados dele e o que está valendo agora (Status).

function Level({ player, setPlayer, can }) {
  const level = Number(player.lvl) || 0;
  const exp = Math.max(0, Number(player.info?.exp) || 0);
  const maxed = level >= 50;
  const ready = exp >= 10 && !maxed;
  return (
    <ExpCard player={player} setPlayer={setPlayer} can={can} className={cn("w-full shrink-0 rounded-lg border @xl:w-40 border-transparent p-1.5 transition-colors hover:bg-muted", ready && "border-amber-500/60 bg-amber-500/10")}>
      <span className="flex items-baseline justify-between gap-2">
        <b className="whitespace-nowrap">Nível {level}</b>
        <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground max-sm:text-[0.6875rem]">{maxed ? "Máximo" : ready ? "Pode subir!" : `${exp} de 10 EXP`}</span>
      </span>
      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
        <motion.span className="block h-full rounded-full bg-amber-500" initial={false} animate={{ width: `${maxed ? 100 : Math.min(100, exp * 10)}%` }} transition={{ ...SPRING }} />
      </span>
    </ExpCard>
  );
}

// Emblema pequeno, igual para qualquer quantidade: as sete classes do nível 50 (quatro dominadas e três em
// andamento) cabem numa linha só, na largura do retrato (11rem).
/**
 * Classes embaixo do retrato, numa linha só de cartinhas, da de maior nível para a de menor; o nome e o nível
 * ficam na dica, e clicar abre a classe. O "+" aparece quando a ficha pode começar outra (`canAddClass`).
 */
function Classes({ player, setPlayer, onOpen, onAdded }) {
  const { t } = useTranslate();
  const list = (player.classes || []).map((c, i) => ({ c, i, name: t(c.name), lvl: parseInt(c.lvl, 10) || 0 })).sort((a, b) => b.lvl - a.lvl);
  const [adding, setAdding] = useState(false);
  const canAdd = !!setPlayer && canAddClass(player);
  if (!list.length && !canAdd) return null;
  const n = list.length + (canAdd ? 1 : 0);
  return (
    <ul aria-label="Classes" className={cn("m-0 mt-3 flex list-none flex-wrap gap-1.5 p-0", n === 7 && "@xl:flex-nowrap @xl:justify-between @xl:gap-0")}>
      {list.map(({ c, i, name, lvl }) => (
        <li key={`${c.name}-${i}`} className="flex">
          <Hint title={name} lines={[lvl >= 10 ? "Dominada (nível 10)" : `Nível ${lvl} de 10`]} side="bottom">
            <button type="button" disabled={!onOpen} onClick={() => onOpen?.(i)} aria-label={`${name}, nível ${lvl}: abrir detalhes`} className="rounded-[5px] outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring enabled:hover:-translate-y-1 enabled:active:scale-95">
              <ClassCard name={c.name} look={c.look} level={lvl} />
            </button>
          </Hint>
        </li>
      ))}
      {canAdd && (
        <li className="flex">
          <Hint title="Adicionar classe" lines={["Há nível para distribuir."]} side="bottom">
            <button type="button" aria-haspopup="dialog" aria-label="Adicionar classe" onClick={() => setAdding(true)} className="grid h-8 w-[1.375rem] place-items-center rounded-[5px] border border-dashed border-primary/70 text-primary outline-none transition-[background-color,scale] hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring active:scale-95">
              <Plus className="size-3" />
            </button>
          </Hint>
          {adding && <QuickAddClass player={player} setPlayer={setPlayer} onClose={() => setAdding(false)} onAdded={onAdded} />}
        </li>
      )}
    </ul>
  );
}

const ROSE = "bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/40";

/** Um status escrito por extenso: clicar explica. */
function Chip({ it, note, icon, onOpen }) {
  const Icon = it.icon || STATUS_ICON.effect;
  return (
    <span className={cn("inline-flex max-w-full items-center rounded-full border text-sm", it.cls)} style={it.style}>
      <Hint title={it.label} lines={it.hint ? [it.hint] : []}>
        <button type="button" aria-haspopup="dialog" onClick={onOpen} className="inline-flex min-h-8 min-w-0 items-center gap-1.5 rounded-full py-1 pl-2.5 pr-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="grid size-4 shrink-0 place-items-center [&_svg]:size-4!">{icon || <Icon className="size-4" />}</span>
          <span className="truncate font-semibold">{it.name || it.label}</span>
          {note && <span className="shrink-0 text-xs opacity-85">{note}</span>}
        </button>
      </Hint>
    </span>
  );
}

/** Um efeito só com o ícone: o nome e a duração ficam na dica e na janela que abre ao clicar. */
function EffectIcon({ it, note, onOpen }) {
  const Icon = it.icon || STATUS_ICON.effect;
  const name = typeof it.name === "string" ? it.name : it.label;
  return (
    <Hint title={it.label} lines={[it.hint?.includes?.(note) ? null : note, it.hint].filter(Boolean)}>
      <button type="button" aria-haspopup="dialog" aria-label={[name, note].filter((x) => typeof x === "string" && x).join(", ")} onClick={onOpen} style={it.style} className={cn("grid size-9 shrink-0 place-items-center rounded-full border transition-transform active:scale-95", it.cls)}>
        <Icon className="size-5" />
      </button>
    </Hint>
  );
}

/** Condição entra como carimbo; o resto só cresce um pouco. Ao sair, os vizinhos fecham o espaço. */
const STAMP = { opacity: 0, scale: 1.3, rotate: -4 };
const SOFT = { opacity: 0, scale: 0.92 };
const slot = (stamp) => ({
  layout: "position",
  className: "inline-flex max-w-full",
  initial: stamp ? STAMP : SOFT,
  animate: { opacity: 1, scale: 1, rotate: 0 },
  exit: { opacity: 0, scale: 0.92, transition: { duration: 0.12 } },
  transition: stamp ? { ...SPRING, scale: { type: "spring", bounce: 0.35, duration: 0.3 }, rotate: { type: "spring", bounce: 0.35, duration: 0.3 } } : SPRING,
});
const STAMPED = slot(true);
const PLAIN = slot(false);
const Slot = motion.span;

/** Moldura do retrato de quem não escolheu uma na personalização: linha dupla na cor do tema. */
const DOUBLE = "0 0 0 2px var(--primary), 0 0 0 4px var(--card), 0 0 0 5px color-mix(in oklab, var(--primary) 50%, var(--card))";

function State({ player, setPlayer, can, effects, uid, d, adjust, onAdjust }) {
  const { t } = useTranslate();
  const [openKey, setOpenKey] = useState(null);
  const statuses = player.statuses || {};
  const immune = CONDITIONS.filter((c) => player.immunities?.[c.key]);
  const active = CONDITIONS.filter((c) => statuses[c.key] && !player.immunities?.[c.key]);
  const conditions = conditionStatusItems(active).map((x) => ({ ...x, cls: ROSE }));
  const arcanum = arcanumStatusItem(player);
  const working = [
    ...boostStatusItems(statuses),
    ...(arcanum ? [{ ...arcanum, note: "Arcano" }] : []),
    ...selfStatusItems(selfStatusList(player, t)).map((x) => ({ ...x, note: x.raw.data.duration })),
    ...groupStatusItems(effects, player).map((x) => ({ ...x, note: x.raw.data.duration })),
  ];
  const all = [...(d.crisis ? [crisisStatusItem()] : []), ...conditions, ...working];
  // O que aumenta atributo ou Defesa aparece escrito; o resto, só com o ícone.
  const raised = working.filter((x) => x.boost);
  const others = working.filter((x) => !x.boost);
  const none = !working.length && (can || (!conditions.length && !immune.length));
  const row = [...conditions, ...working].map((x) => x.key).join(); // só a entrada ou saída de alguém move os vizinhos
  return (
    <TitledFrame title="Status" className="mt-3">
      {/* Efeitos ao lado do título, quebrando em linhas quando são muitos; condições sempre no mesmo lugar, à direita. No celular, os efeitos descem. */}
      <div className="flex min-h-10 flex-wrap items-start gap-x-1.5 gap-y-2 sm:flex-nowrap sm:gap-x-3">
        <div className={cn("relative flex min-w-0 flex-wrap items-center gap-2 sm:min-h-10 max-sm:order-last max-sm:w-full sm:flex-1 sm:pl-1", can && "max-sm:border-t max-sm:pt-2", can && none && "max-sm:hidden")}>
          <AnimatePresence initial={false} mode="popLayout">
            {/* Quem só vê a ficha não tem os botões de condição: as ativas aparecem escritas. */}
            {!can && conditions.map((x) => <Slot key={x.key} {...STAMPED} layoutDependency={row}><Chip it={x} note={x.raw.data.attrs.join(" e ")} onOpen={() => setOpenKey(x.key)} /></Slot>)}
            {raised.map((x) => <Slot key={x.key} {...PLAIN} layoutDependency={row}><Chip it={{ ...x, name: x.boost }} note={x.label} onOpen={() => setOpenKey(x.key)} /></Slot>)}
            {/* Efeitos: só o símbolo; nome e duração na dica e na janela. */}
            {others.map((x) => <Slot key={x.key} {...PLAIN} layoutDependency={row}><EffectIcon it={x} note={x.note} onOpen={() => setOpenKey(x.key)} /></Slot>)}
            {!can && immune.length > 0 && <Slot key="immune" {...PLAIN} layoutDependency={row} className="inline-flex min-h-8 items-center rounded-full border border-dashed px-3 text-xs text-muted-foreground">Imune a {immune.map((c) => c.name.toLowerCase()).join(", ")}</Slot>}
          </AnimatePresence>
          {none && <span className="text-sm leading-9 text-muted-foreground max-sm:hidden">{can ? "Nenhum efeito" : "Nada ativo"}</span>}
        </div>
        {/* Linhas finas entre efeitos, condições e o ajuste de atributos; no celular, os efeitos ganham a deles em cima. */}
        {can && <span aria-hidden="true" className="my-1 w-px shrink-0 self-stretch bg-border max-sm:hidden" />}
        {can && (
          <div className="flex shrink-0 items-center gap-0.5 max-sm:w-full max-sm:justify-between sm:gap-1">
            <ConditionIcons player={player} setPlayer={setPlayer} d={d} />
            <span aria-hidden="true" className="mx-0.5 h-7 w-px shrink-0 bg-border" />
            {/* Discreto: liga o − e o + nos quatro atributos, lá em cima. */}
            <Hint title="Aumentar ou diminuir atributos" lines={[adjust ? "Clique para esconder os botões − e +." : "Mostra − e + em cada atributo (até 3 passos)."]}>
              <button type="button" aria-label="Aumentar ou diminuir atributos" aria-pressed={adjust} onClick={onAdjust} className={cn("grid size-8 shrink-0 place-items-center rounded-full outline-none transition-[color,background-color,scale] focus-visible:ring-2 focus-visible:ring-ring active:scale-95 sm:size-9", adjust ? "bg-foreground/15 text-foreground" : "text-muted-foreground/60 hover:bg-muted hover:text-foreground")}><Diff className="size-4" /></button>
            </Hint>
          </div>
        )}
      </div>
      <StatusDialog items={all} openKey={openKey} onOpenKey={setOpenKey} player={player} setPlayer={can ? setPlayer : undefined} uid={uid} />
    </TitledFrame>
  );
}

export default function SheetHome({ player, setPlayer, isEditMode, effects = [], uid, music = null, editing = false, onMaxChange, onOpenClass }) {
  const { t } = useTranslate();
  const luxo = useLuxo();
  const can = isEditMode && !!setPlayer;
  const edit = editing && can;
  const [adjusting, setAdjust] = useState(false); // botão ± do Status: − e + nos atributos
  const adjust = adjusting && can;
  const base = edit && !adjust; // cadeado aberto: setas do dado base
  const d = useDerived(player);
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
    <section data-slot="character-overview" className={cn("tw relative overflow-hidden rounded-2xl border bg-card text-card-foreground", luxo ? "dark" : "border-[color-mix(in_oklab,var(--primary)_75%,var(--card))]")}>
      {luxo ? <LuxoCorners /> : <InnerLine color="var(--border)" className="z-10 rounded-xl" />}
      {info.banner && (
        <div aria-hidden="true" className="relative h-28 overflow-hidden">
          <img src={info.banner} alt="" className="size-full object-cover" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, transparent 15%, color-mix(in oklab, var(--card) 70%, transparent) 50%, var(--card) 78%)" }} />
        </div>
      )}
      <div className={cn("@container relative px-4 pt-4 pb-2 sm:px-5 sm:pt-5", info.banner && "-mt-14")}>
        {/* Estreito (celular): atributos e defesas descem para a largura toda, embaixo do retrato e do nome. */}
        <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 @xl:grid-cols-[11rem_minmax(0,1fr)] @xl:grid-rows-[auto_1fr] @xl:gap-x-5">
          <div className="relative self-start @xl:row-span-2">
            <AnimatePresence>
              {d.crisis && <motion.div key="fogo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}><CelPortrait /></motion.div>}
            </AnimatePresence>
            <div data-hero={player.id} className="relative mb-1.5 overflow-hidden rounded-xl bg-muted" style={{ aspectRatio: "1000 / 1220", boxShadow: frameShadow(player.portraitFrame) || DOUBLE }}>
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
            <Classes player={player} setPlayer={can ? setPlayer : undefined} onOpen={onOpenClass} onAdded={() => onMaxChange?.()} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-col gap-2 @xl:flex-row @xl:items-start @xl:justify-between @xl:gap-3">
              <div className="min-w-0">
                <h1 data-hero-name={player.id} className="m-0 w-fit max-w-full text-xl leading-tight font-bold tracking-tight break-words @xl:text-2xl">{player.name || "Sem nome"}</h1>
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
              (info.identity || info.theme || info.origin) && (
                // Traços: caixa neutra do tamanho do texto, na mesma ordem.
                <div data-traits className="mt-2 w-fit max-w-full rounded-[10px] bg-foreground/[0.06] px-3 py-2">
                  {info.identity && <p className="m-0 text-sm font-medium break-words">{info.identity}</p>}
                  {(info.theme || info.origin) && (
                    <dl className={cn("m-0 flex flex-wrap gap-x-5 gap-y-0.5 text-sm [&_dd]:m-0 [&_dd]:break-words [&_dt]:text-muted-foreground [&>div]:flex [&>div]:min-w-0 [&>div]:gap-1.5", info.identity && "mt-1")}>
                      {info.theme && <div><dt>Tema</dt><dd>{t(info.theme)}</dd></div>}
                      {info.origin && <div><dt>Origem</dt><dd>{info.origin}</dd></div>}
                    </dl>
                  )}
                </div>
              )
            )}
          </div>
          <div className="@container col-span-2 min-w-0 @xl:col-span-1 @xl:col-start-2">
            <div className="mt-4 grid grid-cols-4 gap-2">
              <AttrTiles band d={d} selection={test.selection} onToggle={test.toggleAttr} onStep={base ? stepAttr : undefined} boosts={player.statuses} onBoost={adjust ? (key, dir) => stepBoost(setPlayer, key, dir) : undefined} />
            </div>
            <TitledFrame title="Defesas" label="Defesas e iniciativa" className="mt-2.5 px-1 pb-1">
              <div className="grid grid-cols-3 gap-1 [&>*]:rounded-lg [&>*]:border-transparent [&>*]:bg-transparent [&>*]:py-1.5">
                <DefenseTiles band d={d} sizes={test.sizes} player={player} />
              </div>
            </TitledFrame>
          </div>
        </div>
        <State player={player} setPlayer={setPlayer} can={can} effects={effects} uid={uid} d={d} adjust={adjust} onAdjust={() => setAdjust((v) => !v)} />
        {/* No pé do card, na largura toda: em cima, os dados terminam junto com o retrato. */}
        <div role="group" aria-label="Afinidades de dano" className="pb-3 pt-3">
          <AffinityGrid slim player={player} setPlayer={setPlayer} isEditMode={can} effects={effects} className="grid-cols-9 [&>:last-child]:border-r-0" />
        </div>
      </div>
      <PhotoDialog open={photo} onOpenChange={setPhoto} player={player} setPlayer={setPlayer} />
      {test.ui}
    </section>
  );
}
