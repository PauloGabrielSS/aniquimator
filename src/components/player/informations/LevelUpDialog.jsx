import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronsUp, Crown, Dices, GraduationCap, PenLine, Plus, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { appPrompt } from "@/components/shell/appDialog";
import { Markdown } from "@/components/shell/MarkdownField";
import { confetti } from "@/lib/buttonFx";
import { SPRING_FLICK } from "@/lib/motion";
import { useMotionLevel } from "@/lib/motionPref";
import { playSfx } from "@/lib/sfx";
import { cn } from "@/lib/utils";
import { useGroupClasses } from "@local-db/classes";
import { useTranslate } from "../../../translation/translate";
import { ClassBadge } from "../../../libs/classIcons";
import { toSheetClass } from "../../../libs/groupClasses";
import { classOptions } from "../../../libs/levelGains";
import { PLAYER_ATTRS, applyLevelUp, attributesToPick, newSheetClass } from "../../../libs/levelUp";
import { withMaxStats } from "../../../libs/playerDerived";
import ClassPicker from "../classes/ClassPicker";
import EditHeroicSkillModal from "../classes/EditHeroicSkillModal";
import { ThemeInput } from "./EditPlayerTraits";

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

/** Cartão de escolha: a borda e o ✓ dizem o que está marcado. */
function Choice({ on, onClick, children, className, ...rest }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("relative flex w-full items-start gap-3 rounded-xl border p-3 pr-9 text-left outline-none transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "hover:border-foreground/25 hover:bg-muted/40", className)} {...rest}>
      {children}
      {on && <Check className="absolute right-3 top-3 size-4 text-primary" />}
    </button>
  );
}

const STEP = {
  class: ["Classe", GraduationCap, "Em qual classe entra o novo nível?"],
  skill: ["Poder", Sparkles, "O nível de classe dá um nível em um poder dela."],
  heroic: ["Heroico", Crown, "Classe dominada! Ela dá um poder heroico."],
  attr: ["Atributo", Dices, "Suba o dado de um atributo em um passo, até d12."],
  traits: ["Traços", PenLine, "Se a história pede, troque a Identidade, o Tema ou os dois."],
  review: ["Conferir", Check, "Nada muda na ficha até você confirmar."],
};
const max = (p, k) => p.stats?.[k]?.max ?? 0;

function Wizard({ player, setPlayer, onClose }) {
  const { t } = useTranslate();
  const tableClasses = useGroupClasses(player.groups);
  const own = useMemo(() => (tableClasses || []).filter((c) => c.published), [tableClasses]);
  const info = player.info || {};
  const [step, setStep] = useState("class");
  const [className, setClassName] = useState(null);
  const [newClass, setNewClass] = useState(null);
  const [skill, setSkill] = useState(null);
  const [heroic, setHeroic] = useState(null);
  const [heroicDraft, setHeroicDraft] = useState(null);
  const [attrs, setAttrs] = useState([]);
  const [identity, setIdentity] = useState(info.identity || "");
  const [theme, setTheme] = useState(info.theme || "");
  const [picking, setPicking] = useState(false);
  const [done, setDone] = useState(null);
  const motionNow = useMotionLevel();

  const level = (Number(player.lvl) || 5) + 1;
  const classes = player.classes || [];
  const options = useMemo(() => classOptions(player, t), [player, t]);
  const picked = newClass || classes.find((c) => c.name === className) || null;
  const masters = !newClass && (parseInt(picked?.lvl, 10) || 0) === 9;
  const skills = (picked?.skills || []).filter((s) => (Number(s.currentLvl) || 0) < (Number(s.maxLvl) || 1));
  const toPick = attributesToPick(player);
  const steps = ["class", picked && "skill", masters && "heroic", toPick > 0 && "attr", "traits", "review"].filter(Boolean);
  const at = steps.indexOf(step);
  const [, , hint] = STEP[step];

  const choice = {
    className,
    newClass,
    skill,
    heroic: masters ? heroic : null,
    attrs,
    ...(identity !== (info.identity || "") && { identity }),
    ...(theme !== (info.theme || "") && { theme }),
  };
  const next = applyLevelUp(player, choice);
  const before = withMaxStats(player);

  const choose = (name, fresh = null) => {
    setClassName(name);
    setNewClass(fresh);
    setSkill(null);
    setHeroic(null);
  };
  const pickNew = async (cls) => {
    setPicking(false);
    if (cls.groupId) return choose(cls.name, toSheetClass(cls));
    if (cls.name !== "Blank Class") return choose(cls.name, newSheetClass(cls));
    const name = (await appPrompt({ title: "Nome da classe" }, ""))?.trim().slice(0, 50);
    if (name && !classes.some((c) => c.name.toLowerCase() === name.toLowerCase())) choose(name, newSheetClass(cls, name, true));
    return undefined;
  };
  const toggleAttr = (k) => setAttrs((l) => (l.includes(k) ? l.filter((x) => x !== k) : toPick === 1 ? [k] : l.length < toPick ? [...l, k] : l));

  const attrName = (k) => PLAYER_ATTRS.find(([x]) => x === k)[1];
  const base = (p, k) => Number(p.attributes?.[k]) || 8;
  const changes = [
    picked && [t(picked.name), newClass ? "classe nova, nível 1" : `nível ${parseInt(picked.lvl, 10) || 0} → ${(parseInt(picked.lvl, 10) || 0) + 1}${masters ? ", dominada" : ""}`],
    skill && [t(skill), (() => { const s = picked.skills.find((x) => x.skillName === skill); return `NH ${Number(s.currentLvl) || 0} → ${(Number(s.currentLvl) || 0) + 1}`; })()],
    masters && heroic?.name && ["Poder heroico", heroic.name],
    ...attrs.map((k) => [attrName(k), `d${base(player, k)} → d${base(next, k)}`]),
    ...[["hp", "PV máximos"], ["mp", "PM máximos"], ["ip", "PI máximos"]].map(([k, label]) => max(before, k) !== max(next, k) && [label, `${max(before, k)} → ${max(next, k)}`]),
    choice.identity !== undefined && ["Identidade", identity || "em branco"],
    choice.theme !== undefined && ["Tema", theme ? t(theme) : "em branco"],
  ].filter(Boolean);
  const pending = [
    !picked && "distribuir o nível de classe, na aba Classes",
    picked && skills.length > 0 && !skill && "escolher o poder, na aba Classes",
    masters && !heroic?.name && "escolher o poder heroico, na aba Classes",
    attrs.length < toPick && "subir o atributo, em Atributos",
    newClass?.benefits?.custom?.length > 0 && "conferir os benefícios livres da classe nova, na aba Classes",
  ].filter(Boolean);

  const confirm = () => {
    setPlayer((p) => applyLevelUp(p, choice));
    setDone({ changes, pending });
    confetti();
    playSfx("levelup");
    if (motionNow !== "off") navigator.vibrate?.([40, 60, 40, 60, 140]);
  };

  const summary = (rows, left) => (
    <>
      <dl className="m-0 divide-y rounded-xl border">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-3 px-3 py-2 text-sm">
            <dt className="min-w-0 break-words text-muted-foreground">{k}</dt>
            <dd className="m-0 min-w-0 break-words text-right font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {left.length > 0 && <p className="m-0 rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-xs">Fica para depois: {left.join("; ")}.</p>}
    </>
  );

  // Confirmado: `player` já está no nível novo.
  if (done) {
    return (
      <>
        <LevelBurst level={player.lvl} />
        <DialogHeader>
          <DialogTitle className="text-center text-xl">Nível {player.lvl} alcançado!</DialogTitle>
          <DialogDescription className="text-center">{player.name ? `${player.name} ficou mais forte.` : "O personagem ficou mais forte."}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">{summary(done.changes, done.pending)}</div>
        <DialogFooter><Button onClick={onClose}>Pronto</Button></DialogFooter>
      </>
    );
  }

  const skip = { class: !picked, skill: !skill && skills.length > 0, heroic: !heroic?.name, attr: attrs.length < toPick }[step];
  return (
    <>
      <DialogHeader>
        <DialogTitle>Subir para o nível {level}</DialogTitle>
        <DialogDescription>{hint}</DialogDescription>
      </DialogHeader>
      <ol className="m-0 flex list-none gap-1 p-0" aria-label="Etapas">
        {steps.map((s, i) => {
          const [name, Icon] = STEP[s];
          return (
            <li key={s} className="min-w-0 flex-1">
              <button type="button" aria-current={s === step ? "step" : undefined} disabled={i > at} onClick={() => setStep(s)} className={cn("flex w-full flex-col items-center gap-1 rounded-lg border-b-2 px-1 py-1.5 text-[0.6875rem] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", s === step ? "border-primary text-foreground" : i < at ? "border-primary/40 text-muted-foreground hover:text-foreground" : "border-border text-muted-foreground/60")}>
                <Icon className="size-4" /> <span className="max-w-full truncate">{name}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="-mx-1 min-h-0 flex-1 space-y-2 overflow-y-auto px-1 py-0.5">
        {step === "class" && (
          <>
            {options.left > 0 && <p className="m-0 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">Ainda há {options.left} {options.left === 1 ? "nível" : "níveis"} de antes para distribuir na aba Classes. Aqui entra só o nível novo.</p>}
            {options.open.map((c) => {
              const cls = classes.find((x) => x.name === c.key);
              return (
                <Choice key={c.key} on={!newClass && className === c.key} onClick={() => choose(c.key)}>
                  <ClassBadge name={c.key} look={cls?.look} size="md" level={parseInt(cls?.lvl, 10) || 0} />
                  <span className="min-w-0 flex-1">
                    <b className="block break-words text-sm">{c.name}</b>
                    <span className="block text-xs text-muted-foreground">Nível {c.lvl} → {c.lvl + 1}{c.masters ? " · domina a classe e ganha um poder heroico" : ""}</span>
                  </span>
                </Choice>
              );
            })}
            <Choice on={!!newClass} disabled={!options.canStartNew} onClick={() => setPicking(true)} className="border-dashed disabled:opacity-60">
              {newClass ? <ClassBadge name={newClass.name} look={newClass.look} size="md" /> : <Plus className="mt-0.5 size-5 shrink-0 text-muted-foreground" />}
              <span className="min-w-0 flex-1">
                <b className="block break-words text-sm">{newClass ? t(newClass.name) : "Classe nova"}</b>
                <span className="block text-xs text-muted-foreground">{newClass ? "Classe nova, nível 1. Toque para trocar." : options.canStartNew ? "Dá um poder e os benefícios iniciais dela." : "Só depois de dominar uma das atuais: o limite é de 3 não dominadas."}</span>
              </span>
            </Choice>
            <ClassPicker open={picking} onOpenChange={setPicking} playtest={!!player.playtest} own={own} owned={classes.map((c) => c.name.toLowerCase())} t={t} onPick={pickNew} />
          </>
        )}

        {step === "skill" && (skills.length === 0
          ? <p className="m-0 py-6 text-center text-sm text-muted-foreground">Esta classe não tem poder para subir.</p>
          : skills.map((s) => (
              <Choice key={s.skillName} on={skill === s.skillName} onClick={() => setSkill(skill === s.skillName ? null : s.skillName)}>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2"><b className="break-words text-sm">{t(s.skillName)}</b><span className="text-xs tabular-nums text-muted-foreground">NH {Number(s.currentLvl) || 0} de {s.maxLvl}</span></span>
                  {s.description && <Markdown className={cn("mt-0.5 text-xs text-muted-foreground", skill !== s.skillName && "line-clamp-2")}>{t(s.description)}</Markdown>}
                </span>
              </Choice>
            )))}

        {step === "heroic" && (
          <>
            <Choice on={!!heroic?.name} onClick={() => setHeroicDraft(heroic || { name: "", description: "" })}>
              <Crown className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="min-w-0 flex-1">
                <b className="block break-words text-sm">{heroic?.name || "Escolher poder heroico"}</b>
                <span className="block text-xs text-muted-foreground">{heroic?.name ? "Toque para trocar." : "Abre a lista com os que servem para você."}</span>
              </span>
            </Choice>
            {heroic?.description && <Markdown className="px-1 text-sm">{heroic.description}</Markdown>}
            {heroicDraft && (
              <EditHeroicSkillModal
                open
                onClose={() => setHeroicDraft(null)}
                onSave={(h) => (setHeroic(h), setHeroicDraft(null))}
                heroic={heroicDraft}
                setHeroic={setHeroicDraft}
                classKey={picked.name}
                playtest={!!player.playtest}
                tableClasses={own}
                masteredClasses={options.mastered.map((c) => c.key)}
              />
            )}
          </>
        )}

        {step === "attr" && (
          <>
            {toPick > 1 && <p className="m-0 text-xs text-muted-foreground">Escolha {toPick}: há um aumento que ficou para trás.</p>}
            <div className="grid grid-cols-2 gap-2">
              {PLAYER_ATTRS.map(([k, name]) => {
                const d = base(player, k);
                return (
                  <Choice key={k} on={attrs.includes(k)} disabled={d >= 12} onClick={() => toggleAttr(k)} className="disabled:opacity-50">
                    <span>
                      <b className="block text-sm">{name}</b>
                      <span className="text-sm tabular-nums text-muted-foreground">{d >= 12 ? "d12, no máximo" : `d${d} → d${d + 2}`}</span>
                      {k === "might" && d < 12 && <span className="block text-xs text-muted-foreground">+10 PV</span>}
                      {k === "willpower" && d < 12 && <span className="block text-xs text-muted-foreground">+10 PM</span>}
                    </span>
                  </Choice>
                );
              })}
            </div>
          </>
        )}

        {step === "traits" && (
          <div className="space-y-3">
            <label className="block space-y-1.5 text-sm font-medium">Identidade<Input value={identity} maxLength={300} onChange={(e) => setIdentity(e.target.value)} className="h-10" /></label>
            <div className="space-y-1.5"><span className="text-sm font-medium">Tema</span><ThemeInput value={theme} readOnly={false} onChange={setTheme} /></div>
          </div>
        )}

        {step === "review" && (
          <div className="space-y-3">
            {summary(changes, pending)}
            <p className="m-0 text-xs text-muted-foreground">Gasta 10 EXP (você tem {Number(info.exp) || 0}). PV e PM atuais não mudam.</p>
          </div>
        )}
      </div>

      <DialogFooter className="flex-row justify-between gap-2 sm:justify-between">
        <Button variant="ghost" onClick={() => (at > 0 ? setStep(steps[at - 1]) : onClose())}>{at > 0 ? <><ArrowLeft /> Voltar</> : "Cancelar"}</Button>
        {step === "review" ? (
          <Button onClick={confirm}><ChevronsUp /> Subir de nível</Button>
        ) : (
          <Button variant={skip ? "outline" : "default"} onClick={() => setStep(steps[at + 1])}>{skip ? "Decidir depois" : "Continuar"} <ArrowRight /></Button>
        )}
      </DialogFooter>
    </>
  );
}

/** Subir de nível passo a passo: as escolhas só entram na ficha na confirmação do fim. */
export default function LevelUpDialog({ open, onOpenChange, player, setPlayer }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw flex max-h-[90vh] flex-col gap-4 sm:max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
        {open && <Wizard player={player} setPlayer={setPlayer} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
