import useDerived from "@/hooks/useDerived";
import { affinityBreakdown, originText } from "../../libs/passives";
import useReceivedEffects from "../../hooks/useReceivedEffects";
import React, { useMemo, useState } from "react";
import { BookOpen, Crosshair, ExternalLink, HandHeart, HeartCrack, Pencil, Shield, ShieldCheck, Sparkles, Sword, Wand2, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { firestore } from "@/firebase";
import { doc } from "@local-db/firestore";
import { useDocumentData } from "@local-db/hooks-firestore";
import { useAutoSave } from "@/hooks/useAutoSave";
import { appPrompt } from "@/components/shell/appDialog";
import VitalIcon from "@/components/shell/VitalIcon";
import { useTranslate } from "../../translation/translate";
import { CONDITIONS } from "../../libs/playerDerived";
import { attrShort, getEquipment } from "../../libs/playerEquipment";
import { spellOwnersInOrder } from "../../libs/spellCategories";
import { spellMp } from "../../libs/spellCost";
import { TypeIcon } from "../types";
import CondIcon from "../player/playerSheet/CondIcon";
import { CONDITION_ICON } from "../player/playerSheet/CharacterOverview";
import { typeLabel } from "@/libs/damageTypes";
import { ActionLine } from "../npc/NpcSheet";

// Ficha do jogador no combate, no mesmo formato da ficha do NPC: retrato, números
// num quadro, condições, afinidades, ataques equipados, feitiços e habilidades.
// Mostra o essencial para o mestre; o resto fica na ficha completa.

const DAMAGE = ["physical", "wind", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];
const AFF = {
  vu: ["VU", "bg-rose-600 text-white", "Vulnerável"],
  rs: ["RS", "bg-sky-700 text-white", "Resistente"],
  im: ["IM", "bg-violet-600 text-white", "Imune"],
  ab: ["AB", "bg-emerald-700 text-white", "Absorve"],
};

function Section({ icon: Icon, title, children }) {
  return (
    <section className="border-t px-4 py-3">
      <h3 className="m-0 mb-2 flex items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
        <Icon className="size-3.5" /> {title}
      </h3>
      {children}
    </section>
  );
}

function PcCard({ player, edit, setPlayer }) {
  const { t } = useTranslate();
  const d = useDerived(player);
  const eq = useMemo(() => getEquipment(player), [player]);
  const st = player.stats || {};
  const hp = st.hp || { current: 0, max: 0 };
  const mp = st.mp || { current: 0, max: 0 };
  const ip = st.ip || { current: 0, max: 0 };
  const down = hp.max > 0 && hp.current <= 0;
  const conds = CONDITIONS.filter((c) => player.statuses?.[c.key]);
  const classes = (player.classes || []).filter((c) => c?.name);
  const affinities = affinityBreakdown(player, useReceivedEffects(player.id));
  const spells = spellOwnersInOrder(player)
    .flatMap((c) => (c.spells || []).map((s, i) => ({ ...s, _key: `${c.name}-${i}` })))
    .filter((s) => (s.spellType === "default" || s.spellType === "gamble") && s.showInPlayerSheet !== false);
  const skills = classes.flatMap((c) => (c.skills || []).filter((s) => s.currentLvl > 0).map((s, i) => ({ key: `${c.name}-${i}`, name: c.isHomebrew === false ? t(s.skillName) : s.skillName, lvl: s.currentLvl })));

  // "DES d8 + VIG d10 + 1", com o dado de agora.
  const testText = (a, b, mod) => [a, b].map((k) => `${attrShort(k)} d${d.attrs[attrShort(k)].current}`).join(" + ") + (mod ? ` ${mod > 0 ? "+" : "−"} ${Math.abs(mod)}` : "");
  const setStat = async (k, label) => {
    const cur = st[k] || { current: 0, max: 0 };
    const v = await appPrompt({ title: `${label} de ${player.name || "personagem"}`, text: `Máximo: ${cur.max}.` }, String(cur.current ?? 0));
    if (v == null || v.trim() === "" || Number.isNaN(Number(v))) return;
    setPlayer({ ...player, stats: { ...st, [k]: { ...cur, current: Math.max(0, Math.min(cur.max || 9999, Math.round(Number(v)))) } } });
  };
  const toggleCond = (key) => setPlayer({ ...player, statuses: { ...(player.statuses || {}), [key]: !player.statuses?.[key] } });

  const tile = (label, value, { icon, color, sub, onClick } = {}) => {
    const body = (
      <>
        <div className="flex items-center justify-center gap-0.5 text-[0.5625rem] font-bold tracking-wider text-muted-foreground">{icon} {label}</div>
        <div className={cn("text-sm font-bold tabular-nums", color)}>
          {value}
          {sub != null && <span className="text-[0.625rem] font-semibold text-muted-foreground"> {sub}</span>}
        </div>
      </>
    );
    return onClick ? (
      <button key={label} type="button" onClick={onClick} title={`Mudar ${label}`} className="bg-card px-1 py-1.5 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">{body}</button>
    ) : (
      <div key={label} className="bg-card px-1 py-1.5">{body}</div>
    );
  };

  return (
    <article className="overflow-hidden rounded-2xl border bg-card text-card-foreground">
      <header className="flex gap-3 bg-gradient-to-br from-primary/15 to-transparent p-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
          {player.info?.imgurl ? (
            <img src={player.info.imgurl} alt="" className={cn("size-full object-cover", down && "grayscale")} />
          ) : (
            <span className="grid size-full place-items-center text-lg font-bold text-muted-foreground">{(player.name || "?").slice(0, 2).toUpperCase()}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h2 className="m-0 min-w-0 flex-1 break-words text-lg font-bold leading-tight">{player.name || "Personagem"}</h2>
            <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-xs font-bold text-primary">Nv {player.lvl ?? 5}</span>
          </div>
          {player.info?.identity && <p className="m-0 mt-0.5 line-clamp-2 text-xs text-muted-foreground">{player.info.identity}</p>}
          <div className="mt-1.5 flex flex-wrap gap-1">
            {down ? (
              <span className="rounded-md bg-rose-500/15 px-1.5 py-px text-[0.625rem] font-bold text-rose-700 dark:text-rose-300">Caído</span>
            ) : d.crisis ? (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-500/15 px-1.5 py-px text-[0.625rem] font-bold text-rose-700 dark:text-rose-300"><HeartCrack className="size-3" /> Crise</span>
            ) : null}
            {classes.map((c, i) => (
              <span key={`${c.name}-${i}`} className="rounded-md border px-1.5 py-px text-[0.625rem] font-semibold text-muted-foreground">
                {c.isHomebrew === false ? t(c.name) : c.name} {c.lvl}
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* Números, como no NPC */}
      <div className="grid grid-cols-4 gap-px border-y bg-border text-center">
        {Object.values(d.attrs).map((a) => tile(a.short, `d${a.current}`, { sub: a.current !== a.base ? `(d${a.base})` : null, color: a.current < a.base ? "text-rose-700 dark:text-rose-400" : a.current > a.base ? "text-emerald-700 dark:text-emerald-300" : "" }))}
      </div>
      <div className="grid grid-cols-3 gap-px border-b bg-border text-center">
        {tile("PV", `${hp.current}/${hp.max}`, { icon: <VitalIcon kind="hp" value={hp.current} max={hp.max} color="var(--aq-hp, #e11d48)" className="size-2.5" />, color: "text-[var(--aq-hp,#e11d48)]", onClick: edit ? () => setStat("hp", "PV") : undefined })}
        {tile("PM", `${mp.current}/${mp.max}`, { icon: <VitalIcon kind="mp" value={mp.current} max={mp.max} color="var(--aq-mp, #0284c7)" className="size-2.5" />, color: "text-[var(--aq-mp,#0284c7)]", onClick: edit ? () => setStat("mp", "PM") : undefined })}
        {tile("PI", `${ip.current}/${ip.max}`, { icon: <VitalIcon kind="ip" value={ip.current} max={ip.max} color="var(--aq-ip, #059669)" className="size-2.5" />, color: "text-[var(--aq-ip,#059669)]", onClick: edit ? () => setStat("ip", "PI") : undefined })}
        {tile("INIC", d.init.value > 0 ? `+${d.init.value}` : String(d.init.value || 0), { icon: <Zap className="size-2.5" /> })}
        {tile("DEF", d.def.value, { icon: <Shield className="size-2.5" /> })}
        {tile("DEF M", d.mdef.value, { icon: <Sparkles className="size-2.5" /> })}
      </div>

      {/* Condições: ativas sempre; editando, todas para ligar e desligar */}
      {(conds.length > 0 || edit) && (
        <ul aria-label="Condições" className="m-0 flex list-none flex-wrap gap-1.5 border-b px-4 py-2">
          {(edit ? CONDITIONS : conds).map((c) => {
            const on = !!player.statuses?.[c.key];
            const cls = cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold", on ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300" : "text-muted-foreground");
            return (
              <li key={c.key} title={c.effect}>
                {edit ? (
                  <button type="button" aria-pressed={on} onClick={() => toggleCond(c.key)} className={cn(cls, "outline-none hover:border-rose-500/40 focus-visible:ring-2 focus-visible:ring-ring")}>
                    <CondIcon icon={CONDITION_ICON[c.key]} cond={c.key} on={on} className="size-3.5" /> {c.name}
                  </button>
                ) : (
                  <span className={cls}><CondIcon icon={CONDITION_ICON[c.key]} cond={c.key} on className="size-3.5" /> {c.name}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Afinidades */}
      <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5">
        {DAMAGE.map((k) => {
          const a = AFF[affinities[k]?.v];
          return (
            <span key={k} title={`${t(k)}${a ? `: ${a[2]}` : ""}${affinities[k] ? ` (${originText(affinities[k].sources)})` : ""}`} className={cn("inline-flex items-center gap-0.5 rounded-md border px-1 py-0.5 text-[0.625rem] font-bold", !a && "opacity-35")}>
              <TypeIcon type={k} />
              {a && <span className={cn("rounded px-0.5", a[1])}>{a[0]}</span>}
            </span>
          );
        })}
        {!DAMAGE.some((k) => AFF[affinities[k]?.v]) && <span className="text-[0.6875rem] text-muted-foreground">Sem afinidades.</span>}
      </div>

      {eq.weapons.length > 0 && (
        <Section icon={Sword} title="Ataques">
          <ul className="m-0 space-y-2.5 p-0">
            {eq.weapons.map((w) => {
              const prec = w.prec + (w.melee ? eq.mods.precMelee : eq.mods.precRanged);
              const Range = w.melee ? Sword : Crosshair;
              return (
                <ActionLine
                  key={w.key}
                  icon={<TypeIcon type={w.type} />}
                  name={w.name ? t(w.name) : "Arma"}
                  badge={<Range className="size-3.5 shrink-0 text-muted-foreground" role="img" aria-label={w.melee ? "Corpo a corpo" : "À distância"} />}
                  line={testText(w.att1, w.att2, prec)}
                  damage={`RA + ${w.damage + (w.melee ? eq.mods.dmgMelee : eq.mods.dmgRanged)}`}
                  type={typeLabel(t, w.type)}
                />
              );
            })}
          </ul>
        </Section>
      )}

      {spells.length > 0 && (
        <Section icon={Wand2} title="Feitiços">
          <ul className="m-0 space-y-2.5 p-0">
            {spells.map((s) => (
              <ActionLine
                key={s._key}
                icon={s.isOffensive ? <Zap className="size-4 text-rose-600 dark:text-rose-400" /> : <HandHeart className="size-4 text-emerald-600 dark:text-emerald-400" />}
                name={s.name || s.spellName}
                badge={<span className={cn("shrink-0 text-[0.6875rem] font-medium", s.isOffensive ? "text-rose-700 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400")}>{s.isOffensive ? "ofensiva" : "apoio"}</span>}
                line={[s.isOffensive && s.attr1 && s.attr2 && testText(s.attr1, s.attr2, 0), `${spellMp(s, player).mp} PM`, s.targetDesc, s.duration].filter(Boolean).join(" · ")}
              />
            ))}
          </ul>
        </Section>
      )}

      {skills.length > 0 && (
        <Section icon={BookOpen} title="Habilidades">
          <div className="flex flex-wrap gap-1">
            {skills.map((s) => (
              <span key={s.key} className="rounded-md border px-1.5 py-0.5 text-xs">
                {s.name} <span className="text-muted-foreground">NH {s.lvl}</span>
              </span>
            ))}
          </div>
        </Section>
      )}

      <Section icon={ShieldCheck} title="Equipamento">
        <p className="m-0 text-xs text-muted-foreground">
          {[eq.armor[0]?.name, ...eq.shields.map((x) => x.name), ...eq.accessories.map((x) => x.name)].filter(Boolean).map((n) => t(n)).join(" · ") || "Sem armadura, escudo ou acessório."}
        </p>
      </Section>
    </article>
  );
}

/**
 * Ficha do jogador no lugar da ficha do NPC, para o mestre no meio do combate
 * (clicando no personagem na ordem do combate). Abre só para ler; "Editar" deixa
 * mudar PV, PM, PI e condições, gravando na ficha do jogador.
 */
export default function PcDetail({ id, isMobile, width, onClose, onOpenFull, self = false, bare = false }) {
  const ref = doc(firestore, "player-personal", id);
  const [pc, loading] = useDocumentData(ref, { idField: "id" });
  const [draft, setDraft] = useState(null);
  const [edit, setEdit] = useState(false);
  useAutoSave(ref, pc, draft, setDraft, edit);
  const player = draft || pc;
  const name = player?.name || (loading ? "Carregando…" : "Ficha indisponível");

  const content = (
    <>
      <div className="flex items-center gap-2">
        <p className={cn("m-0 min-w-0 flex-1 truncate text-base font-semibold", bare && "sr-only")}>{name}</p>
        {player && (
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium" title={self ? "Mudar PV, PM, PI e condições da sua ficha" : "Mudar PV, PM, PI e condições na ficha do jogador"}>
            <Pencil className="size-3.5" /> Editar
            <Switch checked={edit} onCheckedChange={setEdit} aria-label={self ? "Editar a ficha" : "Editar como mestre"} />
          </label>
        )}
        {!bare && <Button size="icon" variant="ghost" onClick={onOpenFull} aria-label="Abrir a ficha completa" title="Ficha completa"><ExternalLink /></Button>}
        {!bare && <Button size="icon" variant="ghost" onClick={onClose} aria-label="Fechar a ficha"><X /></Button>}
      </div>
      {edit && <p className="m-0 -mt-1 text-xs text-muted-foreground">Toque em PV, PM ou PI para mudar, e nas condições para ligar ou desligar. {self ? "Vai direto para a sua ficha." : "Vai para a ficha do jogador."}</p>}
      <div className="aq-scroll-fade -mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-2">
        {player ? (
          <PcCard player={player} edit={edit} setPlayer={setDraft} />
        ) : (
          <p className="m-0 py-8 text-center text-sm text-muted-foreground">{loading ? "Carregando a ficha…" : "Não deu para abrir esta ficha. Ela pode ter saído da mesa."}</p>
        )}
      </div>
    </>
  );

  // Dentro de uma janela que já tem título e botões.
  if (bare) return <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">{content}</div>;
  if (isMobile)
    return (
      <Dialog open onOpenChange={(v) => !v && onClose()}>
        <DialogContent bottomSheet={false} showCloseButton={false} className="tw flex h-[100dvh] max-h-none w-screen max-w-none flex-col gap-3 rounded-none border-0 p-3 sm:max-w-none">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <DialogDescription className="sr-only">Ficha do jogador</DialogDescription>
          {content}
        </DialogContent>
      </Dialog>
    );
  return (
    <aside style={{ width }} aria-label={`Ficha de ${name}`} className="tw flex h-full min-w-[300px] shrink-0 flex-col gap-3 rounded-2xl border bg-card p-3 text-card-foreground">
      {content}
    </aside>
  );
}
