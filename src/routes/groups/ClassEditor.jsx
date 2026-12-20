import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Crown, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { saveGroupClass } from "@local-db/classes";
import MarkdownField from "../../components/shell/MarkdownField";
import { NativeSelect, Stepper } from "../../components/npc/forms/NpcBasicsForm";
import { CLASS_ICONS, ClassBadge, classColor } from "../../libs/classIcons";
import classList from "../../libs/classes";
import { CHOICE_TEXT, emptyClass, fromClass, isChoice } from "../../libs/groupClasses";
import specialSkills from "../../libs/skills";
import spellClasses from "../../libs/spellClasses";
import { useTranslate } from "../../translation/translate";
import { globalConfirm } from "../../utility/globalConfirm";

const MARTIALS = [["melee", "Armas marciais corpo a corpo"], ["ranged", "Armas marciais à distância"], ["armor", "Armaduras marciais"], ["shields", "Escudos marciais"]];
const RITUALS = [["ritualism", "Ritualismo"], ["arcanism", "Arcanismo"], ["elementalism", "Elementalismo"]];
const MAX_SKILLS = 8;
const MAX_HEROICS = 8;

const Part = ({ title, hint, children }) => (
  <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 border-t p-0 pt-4">
    <legend className="float-left w-full p-0 text-sm font-semibold">{title}{hint && <span className="block text-xs font-normal text-muted-foreground">{hint}</span>}</legend>
    {children}
  </fieldset>
);
const Chip = ({ on, onClick, children }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cn("min-h-9 rounded-lg border px-2.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50")}>{children}</button>
);

/** Habilidade ou poder heroico: nome sempre à vista, o resto ao abrir. */
function Entry({ x, label, open, onToggle, onChange, onRemove, onMove, children, side }) {
  return (
    <li className="flex list-none flex-col gap-3 rounded-xl border p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <Input value={x.name} maxLength={50} aria-label={`Nome d${label}`} placeholder="Nome" className="h-9 min-w-40 flex-1" onChange={(e) => onChange({ name: e.target.value })} />
        {side}
        <span className="flex items-center">
          {onMove && <Button type="button" size="icon-sm" variant="ghost" aria-label={`Subir ${x.name || label}`} title="Subir" onClick={onMove}><ChevronUp /></Button>}
          <Button type="button" size="icon-sm" variant="ghost" className="hover:text-destructive" aria-label={`Tirar ${x.name || label}`} title="Tirar" onClick={onRemove}><Trash2 /></Button>
          <Button type="button" size="icon-sm" variant="ghost" aria-expanded={open} aria-label={`Descrição de ${x.name || label}`} title="Descrição" onClick={onToggle}><ChevronDown className={cn("transition-transform", open && "rotate-180")} /></Button>
        </span>
      </div>
      {open && children}
    </li>
  );
}

/** Cria ou muda uma classe da mesa. `sheets`: classes próprias das fichas do grupo, que servem de molde. */
export default function ClassEditor({ groupId, editing, open, onClose, sheets }) {
  const { t } = useTranslate();
  const [c, setC] = useState(emptyClass);
  const [from, setFrom] = useState("");
  const [shown, setShown] = useState(null); // "s0", "h1"…
  const [start, setStart] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    const next = editing ? JSON.parse(JSON.stringify(editing)) : emptyClass();
    setC(next);
    setStart(JSON.stringify(next));
    setFrom("");
    setShown(null);
    setBusy(false);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const official = useMemo(() => classList.filter((x) => x.name !== "Blank Class").map((x) => [x.name, t(x.name)]).sort((a, b) => a[1].localeCompare(b[1], "pt-BR")), [t]);
  const set = (patch) => setC((v) => ({ ...v, ...patch }));
  const setB = (patch) => setC((v) => ({ ...v, benefits: { ...v.benefits, ...patch } }));
  const b = c.benefits;
  const extra = (b.custom || []).filter((x) => !isChoice(x));
  const choice = (b.custom || []).some(isChoice);
  const setCustom = (list, pick = choice) => setB({ custom: [...(pick ? [CHOICE_TEXT] : []), ...list] });
  const setAt = (key, i, patch) => setC((v) => ({ ...v, [key]: v[key].map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const dropAt = (key, i) => {
    setC((v) => ({ ...v, [key]: v[key].filter((_, j) => j !== i) }));
    setShown(null);
  };
  const raise = (key, i) => {
    setC((v) => {
      const list = [...v[key]];
      list.splice(i - 1, 0, list.splice(i, 1)[0]);
      return { ...v, [key]: list };
    });
    setShown(null);
  };
  const useMold = async (v) => {
    const own = v.startsWith("own:") ? sheets[Number(v.slice(4))]?.cls : null;
    const source = own || classList.find((x) => x.name === v);
    if (!source) return;
    if (JSON.stringify(c) !== start && !(await globalConfirm("Trocar o que você já preencheu por este molde?"))) return;
    const next = fromClass(source, t, !!own && own.isHomebrew !== false);
    setC(next);
    setStart(JSON.stringify(next));
    setFrom(v);
  };
  const close = async () => {
    if (busy) return;
    if (JSON.stringify(c) !== start && !(await globalConfirm("Sair sem salvar a classe?"))) return;
    onClose();
  };
  const save = async (published) => {
    setBusy(true);
    try {
      await saveGroupClass(groupId, { ...c, published });
      toast.success(published ? `${c.name.trim()} está na mesa` : "Rascunho salvo: só você vê");
      onClose();
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
    }
  };
  const special = specialSkills.map((s) => [s.name, `${t(s.name)} (${t(s.class)})`, s.maxLvl]).sort((a, z) => a[1].localeCompare(z[1], "pt-BR"));
  const total = c.skills.reduce((n, s) => n + (Number(s.maxLvl) || 0), 0);
  return (
    <Dialog open={open} onOpenChange={(v) => !v && close()}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-2xl" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 pr-6"><ClassBadge name="" look={c.look} size="md" /> <span className="min-w-0 break-words">{c.name.trim() || "Nova classe"}</span></DialogTitle>
          <DialogDescription>Só esta mesa usa. Os jogadores escolhem em “Adicionar classe”, na ficha.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {!editing && (
            <label className="block space-y-1 text-sm font-medium">Começar de
              <NativeSelect value={from} onChange={useMold}>
                <option value="">Em branco</option>
                {sheets.length > 0 && <optgroup label="Criadas nas fichas do grupo">{sheets.map((s, i) => <option key={i} value={`own:${i}`}>{s.cls.name} ({s.who})</option>)}</optgroup>}
                <optgroup label="Dos livros">{official.map(([k, name]) => <option key={k} value={k}>{name}</option>)}</optgroup>
              </NativeSelect>
            </label>
          )}
          <div className="grid gap-3 sm:grid-cols-[1fr_11rem_4.5rem]">
            <label className="block space-y-1 text-sm font-medium">Nome<Input value={c.name} maxLength={50} placeholder="Cavaleiro de Cinzas" onChange={(e) => set({ name: e.target.value })} /></label>
            <label className="block space-y-1 text-sm font-medium">Ícone
              <NativeSelect value={c.look.icon} onChange={(icon) => set({ look: { icon, color: classColor(icon) || c.look.color } })}>
                <option value="">Padrão</option>
                {CLASS_ICONS.map((k) => <option key={k} value={k}>{t(k)}</option>)}
              </NativeSelect>
            </label>
            <label className="block space-y-1 text-sm font-medium">Cor<input type="color" value={c.look.color || classColor(c.look.icon) || "#4a6b86"} onChange={(e) => set({ look: { ...c.look, color: e.target.value } })} className="block h-9 w-full cursor-pointer rounded-md border bg-background p-1" /></label>
          </div>
          <label className="block space-y-1 text-sm font-medium">Sobre a classe<Textarea rows={2} maxLength={600} value={c.about} placeholder="Quem são, o que fazem e por que existem nesta história." onChange={(e) => set({ about: e.target.value })} /></label>

          <Part title="Benefícios gratuitos" hint="O que o personagem ganha ao pegar o 1º nível.">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[["hpplus", "PV máximos", 50, 5], ["mpplus", "PM máximos", 50, 5], ["ipplus", "PI máximos", 20, 1]].map(([k, label, max, step]) => <label key={k} className="flex items-center justify-between gap-2 text-sm sm:block sm:space-y-1">{label}<Stepper className="w-32 sm:w-full" label={label} value={b[k]} min={0} max={max} step={step} onChange={(v) => setB({ [k]: v })} /></label>)}
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm"><Switch checked={choice} onCheckedChange={(v) => setCustom(extra, v)} /> PV ou PM +5, à escolha do jogador</label>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Equipamento marcial">{MARTIALS.map(([k, label]) => <Chip key={k} on={!!b.martials[k]} onClick={() => setB({ martials: { ...b.martials, [k]: !b.martials[k] } })}>{label}</Chip>)}</div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Rituais"><span className="text-xs text-muted-foreground">Rituais de</span>{RITUALS.map(([k, label]) => <Chip key={k} on={!!b.rituals[k]} onClick={() => setB({ rituals: { ...b.rituals, [k]: !b.rituals[k] } })}>{label}</Chip>)}</div>
            {extra.map((x, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <Input value={x} maxLength={300} aria-label={`Outro benefício ${i + 1}`} placeholder="Começa com um cavalo de guerra" onChange={(e) => setCustom(extra.map((y, j) => (j === i ? e.target.value : y)))} />
                <Button type="button" size="icon-sm" variant="ghost" className="hover:text-destructive" aria-label={`Tirar o benefício ${i + 1}`} onClick={() => setCustom(extra.filter((_, j) => j !== i))}><Trash2 /></Button>
              </div>
            ))}
            {extra.length + (choice ? 1 : 0) < 5 && <Button type="button" size="sm" variant="ghost" className="self-start" onClick={() => setCustom([...extra, ""])}><Plus /> Outro benefício</Button>}
          </Part>

          <Part title={`Habilidades (${c.skills.length})`} hint={`As classes dos livros têm 5. O personagem distribui 10 níveis; estas somam até ${total}.`}>
            <ul className="m-0 flex flex-col gap-2 p-0">
              {c.skills.map((s, i) => (
                <Entry key={i} label="a habilidade" x={{ name: s.skillName }} open={shown === `s${i}`} onToggle={() => setShown(shown === `s${i}` ? null : `s${i}`)} onChange={({ name }) => setAt("skills", i, { skillName: name })} onRemove={() => dropAt("skills", i)} onMove={i > 0 ? () => raise("skills", i) : null}
                  side={<span className="flex items-center gap-1.5 text-xs text-muted-foreground">Nível máx. <Stepper className="w-24" label={`nível máximo de ${s.skillName || "habilidade"}`} value={s.maxLvl} min={1} max={10} onChange={(v) => setAt("skills", i, { maxLvl: v })} /></span>}>
                  <MarkdownField brackets label="Descrição" value={s.description} maxLength={1500} onChange={(description) => setAt("skills", i, { description })} placeholder="Use 【NH】 para o nível da habilidade." />
                  <label className="block space-y-1 text-sm font-medium">Efeito automático na ficha
                    <NativeSelect value={s.specialSkill} onChange={(v) => setAt("skills", i, { specialSkill: v, ...(v && { maxLvl: special.find(([k]) => k === v)[2] }) })}>
                      <option value="">Nenhum</option>
                      {special.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                    </NativeSelect>
                    <span className="block text-xs font-normal text-muted-foreground">Faz a ficha contar esta habilidade como a do livro, por exemplo somando PV.</span>
                  </label>
                </Entry>
              ))}
            </ul>
            {c.skills.length < MAX_SKILLS && <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => { setC((v) => ({ ...v, skills: [...v.skills, { skillName: "", maxLvl: 1, description: "", specialSkill: "" }] })); setShown(`s${c.skills.length}`); }}><Plus /> Habilidade</Button>}
          </Part>

          <Part title="Magias" hint="Que tipos de magia a classe pode ter na aba Magias da ficha.">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipos de magia">{spellClasses.filter((k) => k !== "arcanist-rework" || b.spellClasses.includes(k)).map((k) => <Chip key={k} on={b.spellClasses.includes(k)} onClick={() => setB({ spellClasses: b.spellClasses.includes(k) ? b.spellClasses.filter((x) => x !== k) : [...b.spellClasses, k] })}>{k === "default" ? "Feitiços" : t(k)}</Chip>)}</div>
          </Part>

          <Part title={`Poderes heroicos (${c.heroics.length})`} hint="Opcional. Quem dominar a classe pode escolher um destes, além dos gerais.">
            <ul className="m-0 flex flex-col gap-2 p-0">
              {c.heroics.map((h, i) => (
                <Entry key={i} label="o poder heroico" x={h} open={shown === `h${i}`} onToggle={() => setShown(shown === `h${i}` ? null : `h${i}`)} onChange={(p) => setAt("heroics", i, p)} onRemove={() => dropAt("heroics", i)}>
                  <MarkdownField brackets label="Descrição" value={h.description} maxLength={1500} onChange={(description) => setAt("heroics", i, { description })} />
                </Entry>
              ))}
            </ul>
            {c.heroics.length < MAX_HEROICS && <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => { setC((v) => ({ ...v, heroics: [...v.heroics, { name: "", description: "" }] })); setShown(`h${c.heroics.length}`); }}><Crown /> Poder heroico</Button>}
          </Part>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={busy || !c.name.trim()} onClick={() => save(false)}>{editing?.published ? "Recolher para rascunho" : "Salvar rascunho"}</Button>
          <Button type="button" disabled={busy || !c.name.trim()} onClick={() => save(true)}>{busy ? "Salvando…" : editing?.published ? "Salvar" : "Publicar na mesa"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
