import React, { useState } from "react";
import { AlertTriangle, Dices, Gem, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import { Markdown } from "../../shell/MarkdownField";
import { useTranslate } from "../../../translation/translate";
import { damageType } from "../../../libs/damageTypes";
import { useBooks } from "../../../libs/tableBooks";
import { useTableRules } from "../../../libs/tableRules";
import classList from "../../../libs/classes";
import heroicSkills from "../../../libs/heroicSkills";
import { HOPLOSPHERES, MNEMO_CLASSES, TECH_MODES, TECH_SLOTS, activeMnemo, coagulated, hoplo, itemSpheres, mnemoLevel, mnemoValue, randomHoplo, selfMnemoLimit } from "../../../libs/technospheres";
import { SearchBox, norm } from "../informations/QuirkPicker";
import { Choice, Labeled } from "../playerSheet/PlayerMagicForms";
import { Stepper } from "../../npc/forms/NpcBasicsForm";

const selectCls = "h-8 min-w-0 rounded-md border bg-background px-2 text-sm outline-none focus:border-primary";
const uid = () => Math.random().toString(36).slice(2, 10);
const classOf = (k) => classList.find((c) => c.name === k);
/** Poderes de ritual não entram em mnemosferas. */
const sphereSkills = (k) => (classOf(k)?.skills || []).filter((s) => !/^Ritual /.test(s.skillName));

/** Itens que podem ter tecnosferas: armas personalizadas e armaduras. */
const hosts = (player) => [
  ...(player.customWeapons || []).map((x, i) => ({ x, i, list: "customWeapons", kind: "weapon" })),
  ...(player.armor || []).map((x, i) => ({ x, i, list: "armor", kind: "armor" })),
];

function MnemoEditor({ sphere, onClose, onSave, playtest, t }) {
  const [m, setM] = useState(sphere);
  const allowed = useBooks();
  const lvl = mnemoLevel(m);
  const skills = sphereSkills(m.className);
  const lv = (s) => m.skills.find((x) => x.skillName === s)?.lvl || 0;
  const setLv = (s, n) => setM((o) => ({ ...o, skills: [...o.skills.filter((x) => x.skillName !== s), ...(n > 0 ? [{ skillName: s, lvl: n }] : [])] }));
  const heroics = heroicSkills.filter((h) => (h.name === m.heroic || ((playtest || h.book !== "playtest") && allowed(h.book))) && (!h.classes?.length || h.classes.includes(m.className)));
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[90vh] flex-col gap-4 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Mnemosfera</DialogTitle>
          <DialogDescription>Guarda até 5 níveis de uma classe. No 5º, ganha um poder heroico.</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 space-y-4 overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <Labeled label="Classe">
              <select aria-label="Classe da mnemosfera" className={cn(selectCls, "h-9 w-full")} value={m.className} onChange={(e) => setM({ ...m, className: e.target.value, skills: [], heroic: "" })}>
                {MNEMO_CLASSES.filter((k) => k === m.className || allowed(classOf(k)?.book)).map((k) => <option key={k} value={k}>{t(k)}</option>)}
              </select>
            </Labeled>
            <Labeled label="Nome" hint="opcional"><Input value={m.name} maxLength={50} placeholder={t(m.className)} onChange={(e) => setM({ ...m, name: e.target.value })} /></Labeled>
          </div>
          <Labeled label="Poderes" hint={`nível ${lvl} de 5`}>
            <ul className="space-y-1.5">
              {skills.map((s) => {
                const n = lv(s.skillName);
                return (
                  <li key={s.skillName} className={cn("flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5", n && "border-primary/60 bg-primary/5")}>
                    <span className="min-w-0 text-sm font-medium">{t(s.skillName)} <span className="text-xs text-muted-foreground">máx. {s.maxLvl}</span></span>
                    <Stepper className="w-28 shrink-0" value={n} min={0} max={Math.min(s.maxLvl, n + (5 - lvl))} label={t(s.skillName)} onChange={(v) => setLv(s.skillName, v)} />
                  </li>
                );
              })}
            </ul>
          </Labeled>
          {lvl >= 5 && (
            <Labeled label="Poder heroico" hint="a mnemosfera precisa cumprir os requisitos">
              <select aria-label="Poder heroico da mnemosfera" className={cn(selectCls, "h-9 w-full")} value={m.heroic || ""} onChange={(e) => setM({ ...m, heroic: e.target.value })}>
                <option value="">Escolha…</option>
                {heroics.map((h) => <option key={h.name} value={h.name}>{h.name}</option>)}
              </select>
            </Labeled>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => onSave({ ...m, heroic: lvl >= 5 ? m.heroic : "" })}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HoploPicker({ open, onOpenChange, onAdd }) {
  const [q, setQ] = useState("");
  const [n, setN] = useState(0);
  const list = HOPLOSPHERES.filter((h) => !q || norm(`${h.name} ${h.text} ${h.c2 || ""}`).includes(norm(q)));
  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setN(0); }}>
      <DialogContent className="tw flex max-h-[88vh] flex-col gap-3 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Hoplosferas</DialogTitle>
          <DialogDescription>Valem cerca de 500 z cada.{n > 0 ? ` ${n} adicionada${n > 1 ? "s" : ""}.` : ""}</DialogDescription>
        </DialogHeader>
        <SearchBox value={q} onChange={setQ} placeholder="Buscar por nome ou efeito" />
        <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
          {list.map((h) => (
            <li key={h.key} className="flex items-start gap-3 rounded-xl border px-3 py-2">
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold">{h.name} <span className="text-xs font-normal text-muted-foreground">{[h.weapon && "só armas", h.size === 2 && "2 espaços"].filter(Boolean).join(" · ")}</span></p>
                <p>{h.text}</p>
                {h.c2 && <p className="text-xs text-muted-foreground">2 iguais: {h.c2}</p>}
                {h.c3 && <p className="text-xs text-muted-foreground">3 iguais: {h.c3}</p>}
              </div>
              <Button size="sm" variant="outline" aria-label={`Adicionar ${h.name}`} onClick={() => { onAdd(h.key); setN((x) => x + 1); }}><Plus /> Adicionar</Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

/** Regras de tecnosferas (aba Equipamento). Numa mesa, só com a liberação do mestre: sem ela, não liga nem edita, só desliga. */
export default function Technospheres({ player, setPlayer, isEditMode: canEdit }) {
  const { tables, on } = useTableRules(player.groups);
  const allowed = on("technospheres");
  const isEditMode = canEdit && allowed;
  const { t } = useTranslate();
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState(null);
  const tech = player.tech || {};
  if (!tech.on && !canEdit) return null;
  const mode = tech.mode || "full";
  const useH = mode !== "mnemo";
  const useM = mode !== "hoplo";
  const selfM = mode === "mnemo" || mode === "integrated";
  const set = (fn) => setPlayer((p) => ({ ...p, tech: { mode: "full", hoplo: [], mnemo: [], ...(p.tech || {}), ...fn(p.tech || {}) } }));

  // Encaixar num item dá a ele uma identificação própria na primeira vez.
  const attach = (kind, id, ref) =>
    setPlayer((p) => {
      let at = ref === "" ? null : ref;
      let next = p;
      if (ref.includes(":")) {
        const [list, i] = ref.split(":");
        const cur = p[list][Number(i)];
        at = cur.techId || uid();
        if (!cur.techId) next = { ...p, [list]: p[list].map((x, j) => (j === Number(i) ? { ...x, techId: at } : x)) };
      }
      return { ...next, tech: { ...next.tech, [kind]: (next.tech[kind] || []).map((s) => (s.id === id ? { ...s, at } : s)) } };
    });
  const setSlot = (h, techSlot) => setPlayer((p) => ({ ...p, [h.list]: p[h.list].map((x, j) => (j === h.i ? { ...x, techSlot, techId: x.techId || uid() } : x)) }));
  const items = hosts(player);
  const refOf = (at) => {
    if (at === "self") return "self";
    const h = at && items.find((x) => x.x.techId === at);
    return h ? `${h.list}:${h.i}` : "";
  };
  const Where = ({ kind, s, label }) => (
    <select aria-label={`Onde está ${label}`} disabled={!isEditMode} className={cn(selectCls, "w-44")} value={refOf(s.at)} onChange={(e) => attach(kind, s.id, e.target.value)}>
      <option value="">Guardada</option>
      {kind === "mnemo" && selfM ? <option value="self">Com você</option> : items.map((h) => <option key={`${h.list}:${h.i}`} value={`${h.list}:${h.i}`}>{h.x.name || (h.kind === "weapon" ? "Arma" : "Armadura")}</option>)}
    </select>
  );
  const del = (kind, id) => set((o) => ({ [kind]: (o[kind] || []).filter((s) => s.id !== id) }));
  const selfCount = (tech.mnemo || []).filter((m) => m.at === "self").length;

  // Um poder não pode vir de duas fontes ao mesmo tempo.
  const innate = new Set((player.classes || []).flatMap((c) => c.skills || []).filter((s) => Number(s.currentLvl) > 0).map((s) => s.skillName));
  const seen = new Set();
  const repeated = new Set();
  activeMnemo(player).forEach((m) => m.skills.forEach((s) => { if (innate.has(s.skillName) || seen.has(s.skillName)) repeated.add(t(s.skillName)); seen.add(s.skillName); }));

  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Gem}
        title="Tecnosferas"
        subtitle="Regra opcional · Atlas: Techno Fantasia, p. 130"
        action={canEdit && <Switch aria-label="Usar tecnosferas" disabled={!allowed && !tech.on} checked={!!tech.on} onCheckedChange={(v) => set(() => ({ on: v }))} />}
      >
        {!allowed && (
          <p className={cn("m-0 flex items-start gap-2 text-sm text-muted-foreground", tech.on && "mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-foreground")}>
            <Lock className="mt-0.5 size-4 shrink-0" />
            <span>O mestre não liberou tecnosferas em {tables.map((g) => g.name).join(", ")}. Ele libera em Ajustes da mesa, nas regras opcionais.{tech.on && " O que está aqui fica guardado e continua contando até você desligar."}</span>
          </p>
        )}
        {!tech.on ? allowed && (
          <p className="text-sm text-muted-foreground">Cristais que entram em armas personalizadas e armaduras: mnemosferas dão poderes de classe e hoplosferas dão efeitos ao item. Só ligue se o grupo todo usar a regra.</p>
        ) : (
          <div className="flex flex-col gap-5">
            <Labeled label="Variante">
              <div className="flex flex-wrap gap-1.5">{TECH_MODES.map((m) => <Choice key={m.key} disabled={!isEditMode} on={mode === m.key} onClick={() => set(() => ({ mode: m.key }))}>{m.name}</Choice>)}</div>
              <p className="text-xs text-muted-foreground">{TECH_MODES.find((m) => m.key === mode)?.hint}{useM ? " Seus PV e PM máximos já contam o +5 da regra." : ""}</p>
            </Labeled>

            {mode !== "mnemo" && (
              <Labeled label="Espaços dos itens">
                {!items.length && <p className="text-sm text-muted-foreground">Crie uma arma personalizada ou uma armadura para encaixar tecnosferas.</p>}
                <div className="grid gap-2 lg:grid-cols-2">
                  {items.map((h) => {
                    const r = itemSpheres(tech, h.x.techId || "-", h.kind, h.x.techSlot);
                    return (
                      <div key={`${h.list}:${h.i}`} className="rounded-xl border p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold">{h.x.name}{h.x.isEquipped && <span className="ml-1.5 text-xs font-normal text-primary">em uso</span>}</span>
                          <select aria-label={`Espaço de ${h.x.name}`} disabled={!isEditMode} className={selectCls} value={r.slot.key} onChange={(e) => setSlot(h, e.target.value)}>
                            {TECH_SLOTS.filter((s) => h.kind === "weapon" || !s.weapon).map((s) => <option key={s.key} value={s.key}>{s.sym} · {s.spaces} espaço{s.spaces > 1 ? "s" : ""}{s.cost ? ` (+${s.cost} z)` : ""}</option>)}
                          </select>
                        </div>
                        <div className="mt-2 flex gap-1" role="img" aria-label={`${r.used} de ${r.slot.spaces} espaços`}>
                          {Array.from({ length: r.slot.spaces }, (_, i) => <span key={i} className={cn("size-4 rounded-full border", i < r.used ? "border-primary bg-primary" : "bg-muted/50")} />)}
                        </div>
                        {coagulated(r.hop).map((g) => <p key={g.key} className="mt-1 text-xs"><b>{g.sphere.name}{g.n > 1 ? ` ×${g.n}` : ""}:</b> {g.lines.join(" ")}</p>)}
                        {r.mne.map((m) => <p key={m.id} className="mt-1 text-xs"><b>{m.name || t(m.className)}</b> (mnemosfera, nível {mnemoLevel(m)})</p>)}
                        {r.problems.map((x) => <p key={x} className="mt-1 flex items-start gap-1 text-xs font-medium text-amber-700 dark:text-amber-300"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {x}</p>)}
                      </div>
                    );
                  })}
                </div>
              </Labeled>
            )}

            {useM && (
              <Labeled label="Mnemosferas" hint={selfM ? `${selfCount} de ${selfMnemoLimit(player)} com você` : undefined}>
                {selfM && selfCount > selfMnemoLimit(player) && <p className="text-xs font-medium text-amber-700 dark:text-amber-300">Você passou do limite de mnemosferas ativas.</p>}
                {repeated.size > 0 && <p className="text-xs font-medium text-amber-700 dark:text-amber-300">Poder repetido entre suas fontes: {[...repeated].join(", ")}. A regra não permite.</p>}
                <ul className="space-y-1.5">
                  {(tech.mnemo || []).map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-sm">
                      <div className="min-w-48 flex-1">
                        <p className="font-semibold">{m.name || t(m.className)} <span className="text-xs font-normal text-muted-foreground">{t(m.className)} · nível {mnemoLevel(m)} · {mnemoValue(m)} z</span></p>
                        <p className="text-xs">{m.skills.map((s) => `${t(s.skillName)} ${s.lvl}`).join(", ") || "Sem poderes ainda"}{m.heroic ? ` · ${m.heroic}` : ""}</p>
                      </div>
                      <Where kind="mnemo" s={m} label={m.name || t(m.className)} />
                      {isEditMode && <Button variant="ghost" size="icon-sm" aria-label={`Editar mnemosfera ${m.name || t(m.className)}`} onClick={() => setEditing(m)}><Pencil /></Button>}
                      {isEditMode && <Button variant="ghost" size="icon-sm" aria-label={`Excluir mnemosfera ${m.name || t(m.className)}`} onClick={() => del("mnemo", m.id)}><Trash2 /></Button>}
                    </li>
                  ))}
                </ul>
                {isEditMode && <Button size="sm" variant="outline" onClick={() => setEditing({ id: uid(), name: "", className: "Elementalist", skills: [], heroic: "", at: null })}><Plus /> Nova mnemosfera</Button>}
              </Labeled>
            )}

            {useH && (
              <Labeled label="Hoplosferas">
                <ul className="space-y-1.5">
                  {(tech.hoplo || []).filter((s) => hoplo(s.key)).map((s) => {
                    const h = hoplo(s.key);
                    return (
                      <li key={s.id} className="flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-sm">
                        <div className="min-w-48 flex-1">
                          <p className="font-semibold" style={{ color: h.type ? damageType(h.type)?.color : undefined }}>{h.name} <span className="text-xs font-normal text-muted-foreground">{[h.weapon && "só armas", h.size === 2 && "2 espaços"].filter(Boolean).join(" · ")}</span></p>
                          <p className="text-xs">{h.text}</p>
                        </div>
                        <Where kind="hoplo" s={s} label={h.name} />
                        {isEditMode && <Button variant="ghost" size="icon-sm" aria-label={`Excluir ${h.name}`} onClick={() => del("hoplo", s.id)}><Trash2 /></Button>}
                      </li>
                    );
                  })}
                </ul>
                {isEditMode && (
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => setPicking(true)}><Plus /> Adicionar hoplosfera</Button>
                    <Button data-ripple size="sm" variant="ghost" onClick={() => set((o) => ({ hoplo: [...(o.hoplo || []), { id: uid(), key: randomHoplo(), at: null }] }))}><Dices /> Sortear uma</Button>
                  </div>
                )}
              </Labeled>
            )}
          </div>
        )}
      </SectionCard>
      <HoploPicker open={picking} onOpenChange={setPicking} onAdd={(key) => set((o) => ({ hoplo: [...(o.hoplo || []), { id: uid(), key, at: null }] }))} />
      {editing && <MnemoEditor playtest={!!player.playtest} key={editing.id} sphere={editing} t={t} onClose={() => setEditing(null)} onSave={(m) => { set((o) => ({ mnemo: (o.mnemo || []).some((x) => x.id === m.id) ? o.mnemo.map((x) => (x.id === m.id ? { ...m, at: x.at } : x)) : [...(o.mnemo || []), m] })); setEditing(null); }} />}
    </div>
  );
}

/** O que as tecnosferas em uso estão dando, na ficha. */
export function PlayerTechspheres({ player }) {
  const { t } = useTranslate();
  const tech = player.tech;
  if (!tech?.on) return null;
  const groups = tech.mode === "mnemo" ? [] : hosts(player).filter((h) => h.x.isEquipped && h.x.techId).map((h) => ({ h, g: coagulated(itemSpheres(tech, h.x.techId, h.kind, h.x.techSlot).hop) })).filter((x) => x.g.length);
  const mnemo = activeMnemo(player);
  if (!groups.length && !mnemo.length) return null;
  return (
    <div className="tw mt-3">
      <SectionCard icon={Gem} title="Tecnosferas em uso">
        <div className="flex flex-col gap-3 text-sm">
          {groups.map(({ h, g }) => (
            <div key={h.x.techId} className="rounded-xl border p-3">
              <p className="font-semibold">{h.x.name}</p>
              {g.map((x) => <p key={x.key}><b>{x.sphere.name}{x.n > 1 ? ` ×${x.n}` : ""}:</b> {x.lines.join(" ")}</p>)}
            </div>
          ))}
          {mnemo.map((m) => (
            <div key={m.id} className="rounded-xl border p-3">
              <p className="font-semibold">{m.name || t(m.className)} <span className="text-xs font-normal text-muted-foreground">{t(m.className)} · nível {mnemoLevel(m)}</span></p>
              {m.skills.map((s) => {
                const d = classOf(m.className)?.skills.find((x) => x.skillName === s.skillName);
                return (
                  <details key={s.skillName} className="mt-1">
                    <summary className="cursor-pointer font-medium">{t(s.skillName)} · NP {s.lvl}</summary>
                    {d && <Markdown className="mt-1">{t(d.description)}</Markdown>}
                  </details>
                );
              })}
              {m.heroic && <details className="mt-1"><summary className="cursor-pointer font-medium">{m.heroic} · heroico</summary><Markdown className="mt-1">{heroicSkills.find((h) => h.name === m.heroic)?.description || ""}</Markdown></details>}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
