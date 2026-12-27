import React, { useEffect, useState } from "react";
import { confetti } from "@/lib/buttonFx";
import { useMotionLevel } from "@/lib/motionPref";
import Confetti from "react-confetti";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronsUp, Coins, Feather, Minus, Plus, Star, Trophy, UserRound } from "lucide-react";
import ImagePicker from "../../shell/ImagePicker";
import SpinButtons from "../../shell/SpinButtons";
import MarkdownField from "../../shell/MarkdownField";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { MAX_LVL, MIN_LVL } from "../../../libs/levelGains";
import LevelInfo from "./LevelInfo";
import FabulaCard from "../playerSheet/FabulaCard";
import { playSfx } from "@/lib/sfx";
import { SPRING, SPRING_FLICK } from "@/lib/motion";


/** Card com título no topo, no mesmo estilo dos outros painéis novos. */
/**
 * Cartão de seção. Com `foldKey`, o título vira um botão que recolhe e abre o conteúdo,
 * e a escolha fica guardada neste aparelho.
 */
export function SectionCard({ icon: Icon, title, subtitle, action, children, className, foldKey }) {
  const [open, setOpen] = useState(() => {
    if (!foldKey) return true;
    try {
      return localStorage.getItem(foldKey) !== "closed";
    } catch {
      return true;
    }
  });
  const toggle = () =>
    setOpen((v) => {
      try {
        localStorage.setItem(foldKey, v ? "closed" : "open");
      } catch {
        /* só nesta página */
      }
      return !v;
    });
  const head = (
    <>
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="break-words text-base font-semibold leading-tight">{title}</h3>
        {subtitle && <p className="text-xs leading-snug text-foreground/70 sm:truncate">{subtitle}</p>}
      </div>
      {foldKey && <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />}
    </>
  );
  return (
    <section data-slot="section-card" className={cn("tw overflow-hidden rounded-2xl border bg-card text-left text-card-foreground", className)}>
      {/* Em tela estreita as ações (busca, botões) descem para a linha de baixo em vez de espremer o título. */}
      <header className={cn("flex flex-wrap items-center justify-between gap-x-3 gap-y-2 bg-primary/15 px-4 py-3 sm:px-5", open && "border-b border-primary/20")}>
        {foldKey ? (
          <button type="button" onClick={toggle} aria-expanded={open} className="flex min-w-[min(100%,12rem)] flex-1 items-center gap-2.5 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {head}
          </button>
        ) : (
          <div className="flex min-w-[min(100%,12rem)] flex-1 items-center gap-2.5">{head}</div>
        )}
        {open && action}
      </header>
      {open && <div className="px-4 py-4 sm:px-5">{children}</div>}
    </section>
  );
}

function Field({ label, hint, className, children }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="text-xs font-medium text-muted-foreground">
        {label}
        {hint && <span className="ml-1 font-normal opacity-70">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

/** Campo numérico com + / − verticais dentro da caixa (segurar repete). */
function NumberBox({ value, onChange, min = 0, max = 99999999, readOnly, label }) {
  const [draft, setDraft] = useState(String(value ?? 0));
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setDraft(String(value ?? 0));
  }, [value, editing]);
  const clamp = (n) => Math.max(min, Math.min(max, n));
  const commit = (raw = draft) => {
    setEditing(false);
    const n = parseInt(raw, 10);
    const next = Number.isNaN(n) ? value ?? 0 : clamp(n);
    setDraft(String(next));
    if (next !== value) onChange(next);
  };
  return (
    <div
      className={cn(
        "flex h-10 overflow-hidden rounded-lg border bg-background transition-shadow",
        !readOnly && "focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/25"
      )}
    >
      <input
        value={draft}
        readOnly={readOnly}
        inputMode="numeric"
        aria-label={label}
        onFocus={(e) => {
          if (readOnly) return;
          setEditing(true);
          e.target.select();
        }}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 8))}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="min-w-0 flex-1 bg-transparent px-3 text-lg font-semibold tabular-nums outline-none"
      />
      {!readOnly && <SpinButtons label={label} onStep={(n) => onChange(clamp((value ?? 0) + n))} />}
    </div>
  );
}

/** Campo curto com a unidade dentro da caixa (anos, m, kg). */
function UnitInput({ value, onChange, unit, decimal, readOnly, placeholder, maxLength }) {
  return (
    <div
      className={cn(
        "flex h-10 items-center overflow-hidden rounded-lg border bg-background transition-shadow",
        !readOnly && "focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/25"
      )}
    >
      <input
        value={value}
        readOnly={readOnly}
        inputMode={decimal ? "decimal" : "numeric"}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => {
          let v = e.target.value.replace(".", ",").replace(decimal ? /[^\d,]/g : /\D/g, "");
          if (decimal) v = v.replace(/,(?=.*,)/g, "");
          onChange(v);
        }}
        className="min-w-0 flex-1 bg-transparent px-3 text-sm tabular-nums outline-none placeholder:text-muted-foreground/50"
      />
      <span className="pr-3 text-xs font-medium text-muted-foreground">
        {typeof unit === "function" ? unit(value) : unit}
      </span>
    </div>
  );
}

/** Nível em destaque: número grande dentro de um anel que enche com a EXP. */
function LevelHero({ player, level, exp, isEditMode, onChange, canLevelUp, onLevelUp }) {
  const R = 52;
  const C = 2 * Math.PI * R;
  const pct = level >= MAX_LVL ? 1 : Math.min(1, exp / 10);
  const step =
    "grid size-10 place-items-center rounded-full border bg-background text-muted-foreground shadow-sm transition-colors hover:border-primary/50 hover:text-foreground active:scale-95 disabled:pointer-events-none disabled:opacity-30";
  return (
    <div className="relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border border-primary/50 bg-gradient-to-br from-primary/30 via-primary/10 to-primary/5 px-4 py-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]">
      <LevelInfo player={player} className="absolute right-1.5 top-1.5" />
      <div className="flex items-center gap-4 sm:gap-6">
        {isEditMode && (
          <button type="button" aria-label="Diminuir nível" disabled={level <= MIN_LVL} onClick={() => onChange(-1)} className={step}>
            <Minus className="size-4" />
          </button>
        )}
        <div className="relative grid size-36 place-items-center rounded-full bg-background/60 shadow-lg shadow-primary/10">
          <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r={R} fill="none" strokeWidth="7" className="stroke-primary/15" />
            <motion.circle
              cx="60"
              cy="60"
              r={R}
              fill="none"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={C}
              initial={false}
              animate={{ strokeDashoffset: C * (1 - pct) }}
              transition={{ ...SPRING }}
              className={canLevelUp ? "stroke-amber-500" : "stroke-primary"}
            />
          </svg>
          <div className="relative flex flex-col items-center leading-none">
            <span className="text-[0.6875rem] font-bold uppercase tracking-[0.2em] text-primary">Nível</span>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={level}
                initial={{ y: 14, opacity: 0, scale: 0.8 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -14, opacity: 0, scale: 0.8 }}
                transition={{ ...SPRING }}
                className="mt-1 text-6xl font-bold tabular-nums tracking-tight text-foreground"
              >
                {level}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>
        {isEditMode && (
          <button type="button" aria-label="Aumentar nível" disabled={level >= MAX_LVL} onClick={() => onChange(1)} className={step}>
            <Plus className="size-4" />
          </button>
        )}
      </div>
      {canLevelUp && isEditMode ? (
        <Button type="button" size="sm" onClick={onLevelUp} className="animate-pulse">
          <ChevronsUp /> Subir para o nível {level + 1}
        </Button>
      ) : (
        <p className="text-center text-xs text-muted-foreground">
          {level >= MAX_LVL ? (
            "Nível máximo alcançado."
          ) : (
            <>
              <b className="tabular-nums text-foreground">{exp}</b>/10 EXP para o nível {level + 1}
            </>
          )}
        </p>
      )}
    </div>
  );
}

function StatBox({ icon: Icon, label, tone, children, footer }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-xl border bg-background/40 p-3">
      <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Icon className={cn("size-4", tone)} />
        {label}
      </span>
      {children}
      {footer}
    </div>
  );
}

/** O número antigo sai e o novo entra, com um anel dourado se abrindo. */
function LevelBurst({ level }) {
  const full = useMotionLevel() === "full";
  return (
    <div aria-hidden="true" className="relative mx-auto mt-2 grid size-28 place-items-center">
      {full &&
        [0, 0.18, 0.36].map((delay) => (
          <motion.span key={delay} className="absolute inset-0 rounded-full border-2 border-amber-400" initial={{ scale: 0.6, opacity: 0.9 }} animate={{ scale: 1.7, opacity: 0 }} transition={{ duration: 1.1, delay: 0.45 + delay, ease: "easeOut" }} />
        ))}
      <span className="aq-crit absolute inset-2 rounded-full border-2 border-amber-500/70" />
      <motion.span className="absolute text-4xl font-black tabular-nums text-muted-foreground" initial={{ opacity: full ? 1 : 0, y: 0 }} animate={{ opacity: 0, y: -26 }} transition={{ duration: 0.35, delay: 0.35 }}>{level - 1}</motion.span>
      <motion.span className="absolute text-5xl font-black tabular-nums text-amber-700 dark:text-amber-200" initial={{ opacity: 0, y: 26, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...SPRING_FLICK, delay: full ? 0.5 : 0 }}>{level}</motion.span>
    </div>
  );
}

export default function EditPlayerBasics({ player, setPlayer, updateMaxStats, isEditMode }) {
  const info = player.info || {};
  const [levelUpOpen, setLevelUpOpen] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const motionNow = useMotionLevel();

  const setInfo = (key, value) => setPlayer((p) => ({ ...p, info: { ...p.info, [key]: value } }));

  const changeLevel = (delta) => {
    setPlayer((p) => ({ ...p, lvl: Math.max(MIN_LVL, Math.min(MAX_LVL, (p.lvl || MIN_LVL) + delta)) }));
    updateMaxStats?.();
  };

  const exp = info.exp ?? 0;
  const canLevelUp = exp >= 10 && player.lvl < MAX_LVL;
  const expPct = Math.min(100, (exp / 10) * 100);

  const confirmLevelUp = () => {
    confetti();
    setPlayer((p) => ({
      ...p,
      lvl: Math.min(MAX_LVL, p.lvl + 1),
      info: { ...p.info, exp: Math.max(0, (p.info.exp || 0) - 10) },
    }));
    updateMaxStats?.();
    setLevelUpOpen(false);
    setCelebrate(true);
    playSfx("levelup");
    if (motionNow !== "off") navigator.vibrate?.([40, 60, 40, 60, 140]);
  };
  const newLevel = player.lvl;

  return (
    <div className="tw space-y-3">
      {/* ---------- Progresso e recursos ---------- */}
      <SectionCard icon={Trophy} title="Progresso e recursos" subtitle="Nível, experiência, zênites e pontos de Fabula">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <LevelHero
            player={player}
            level={player.lvl}
            exp={exp}
            isEditMode={isEditMode}
            onChange={changeLevel}
            canLevelUp={canLevelUp}
            onLevelUp={() => setLevelUpOpen(true)}
          />
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <StatBox
              icon={Star}
              label="Experiência"
              tone={canLevelUp ? "fill-amber-400 text-amber-500" : "text-amber-500"}
              footer={
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className={cn("h-full rounded-full", canLevelUp ? "bg-amber-500" : "bg-primary")}
                    initial={false}
                    animate={{ width: `${expPct}%` }}
                    transition={{ ...SPRING }}
                  />
                </div>
              }
            >
              <NumberBox value={exp} max={9999} readOnly={!isEditMode} label="experiência" onChange={(v) => setInfo("exp", v)} />
            </StatBox>
            <StatBox icon={Coins} label="Zênites" tone="text-yellow-600 dark:text-yellow-400">
              <NumberBox value={info.zenit ?? 0} readOnly={!isEditMode} label="zênites" onChange={(v) => setInfo("zenit", v)} />
              <p className="text-[0.6875rem] text-muted-foreground">Dinheiro do personagem.</p>
            </StatBox>
            <StatBox icon={Feather} label="Pontos de Fabula" tone="text-sky-700 dark:text-sky-400">
              <NumberBox value={info.fabulapoints ?? 0} max={9999} readOnly={!isEditMode} label="pontos de Fabula" onChange={(v) => setInfo("fabulapoints", v)} />
              <FabulaCard player={player} setPlayer={setPlayer} can={isEditMode} className="text-[0.6875rem] font-medium text-primary">Como gastar e ganhar</FabulaCard>
            </StatBox>
          </div>
        </div>
      </SectionCard>

      {/* ---------- Quem é o personagem ---------- */}
      <SectionCard icon={UserRound} title="Personagem" subtitle="Quem ele é: nome, aparência e descrição">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-6">
            <Field label="Nome" className="sm:col-span-3">
              <Input
                value={player.name || ""}
                readOnly={!isEditMode}
                maxLength={50}
                placeholder="Nome do personagem"
                onChange={(e) => setPlayer((p) => ({ ...p, name: e.target.value }))}
                className="h-10"
              />
            </Field>
            <Field label="Idade" className="sm:col-span-1">
              <UnitInput
                value={info.age || ""}
                readOnly={!isEditMode}
                unit="anos"
                decimal={false}
                maxLength={4}
                placeholder="23"
                onChange={(v) => setInfo("age", v)}
              />
            </Field>
            <Field label="Altura" className="sm:col-span-1">
              <UnitInput
                value={info.height || ""}
                readOnly={!isEditMode}
                unit={(v) => (parseFloat(String(v).replace(",", ".")) >= 3 ? "cm" : "m")}
                decimal={true}
                maxLength={5}
                placeholder="1,75"
                onChange={(v) => setInfo("height", v)}
              />
            </Field>
            <Field label="Peso" className="sm:col-span-1">
              <UnitInput
                value={info.weight || ""}
                readOnly={!isEditMode}
                unit="kg"
                decimal={true}
                maxLength={6}
                placeholder="70"
                onChange={(v) => setInfo("weight", v)}
              />
            </Field>
          </div>

          <MarkdownField
            label="Descrição"
            brackets
            value={info.description || ""}
            onChange={(v) => setInfo("description", v)}
            readOnly={!isEditMode}
            placeholder="Aparência, personalidade, história, manias…"
            emptyText="Sem descrição."
            minRows={4}
          />

          {isEditMode && (
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Imagem do personagem</p>
              <ImagePicker preset="portrait" value={info.imgurl || ""} onChange={(url) => setInfo("imgurl", url)} />
            </div>
          )}
          {isEditMode && (
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Capa da ficha (faixa no topo, 4:1)</p>
              <ImagePicker preset="sheetCover" value={info.banner || ""} onChange={(url) => setInfo("banner", url || undefined)} />
            </div>
          )}
        </div>
      </SectionCard>

      {/* ---------- Subir de nível ---------- */}
      <Dialog open={levelUpOpen} onOpenChange={setLevelUpOpen}>
        <DialogContent className="tw sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Subir para o nível {player.lvl + 1}?</DialogTitle>
            <DialogDescription>Isso gasta 10 EXP (você tem {exp}).</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLevelUpOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={confirmLevelUp}>
              <ChevronsUp /> Subir de nível
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={celebrate} onOpenChange={setCelebrate}>
        <DialogContent className="tw sm:max-w-lg">
          <LevelBurst level={newLevel} />
          <DialogHeader>
            <DialogTitle className="text-center text-xl">Nível {newLevel} alcançado!</DialogTitle>
            <DialogDescription className="text-center">{player.name ? `${player.name} ficou mais forte. ` : ""}O que muda:</DialogDescription>
          </DialogHeader>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            <li>Você pode trocar a <b>Identidade</b> e/ou o <b>Tema</b>.</li>
            <li>PV e PM máximos sobem 1 cada (os atuais não mudam).</li>
            {(newLevel === 20 || newLevel === 40) && (
              <li>
                No nível <b>{newLevel}</b>, aumente o dado base de um <b>atributo</b> em um passo (até d12).
              </li>
            )}
            <li>Ganhe um nível em uma classe que já tem, ou o primeiro nível em uma nova.</li>
          </ul>
          <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
            Limites: no máximo 10 níveis por classe (ao chegar em 10 ela é dominada e dá uma Habilidade Heroica) e no máximo 3
            classes não dominadas ao mesmo tempo.
          </div>
          <DialogFooter>
            <Button onClick={() => setCelebrate(false)}>Entendi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {celebrate && motionNow === "full" && <Confetti recycle={false} numberOfPieces={350} style={{ position: "fixed", inset: 0, zIndex: 1300, pointerEvents: "none" }} />}
    </div>
  );
}
