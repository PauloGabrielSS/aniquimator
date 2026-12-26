import React, { useMemo, useState } from "react";
import { Check, Crown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import MarkdownField from "@/components/shell/MarkdownField";
import { cn } from "@/lib/utils";
import { Field } from "../../npc/forms/NpcBasicsForm";
import { useTranslate } from "../../../translation/translate";
import { useBooks } from "../../../libs/tableBooks";
import heroicSkills, {
  heroicBooks,
  heroicFullDescription,
  heroicRequirementText,
  isHeroicForClass,
  needsClass,
} from "../../../libs/heroicSkills";

/**
 * Editar o poder heroico de uma classe dominada. O catálogo traz todos os
 * poderes heroicos dos livros; escolher um preenche nome e descrição.
 *
 * classKey: classe deste cartão; masteredClasses: todas as classes dominadas
 * pelo personagem (qualquer uma delas pode liberar o poder).
 */
export default function EditHeroicSkillModal({
  open,
  onClose,
  onSave,
  heroic,
  setHeroic,
  classKey,
  masteredClasses = [],
  playtest = false,
  tableClasses = [],
}) {
  const { t } = useTranslate();
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [q, setQ] = useState("");

  const mastered = useMemo(
    () => Array.from(new Set([classKey, ...masteredClasses].filter(Boolean))),
    [classKey, masteredClasses]
  );

  // Playtest desligado ou livro fora da mesa: some da lista, menos o que a ficha já tem.
  const allowed = useBooks();
  const catalog = useMemo(() => [...tableClasses.flatMap((c) => c.heroics.map((h) => ({ ...h, own: true, book: "table", classes: [c.name] }))), ...heroicSkills.filter((s) => s.name === heroic.name || ((playtest || s.book !== "playtest") && allowed(s.book)))], [tableClasses, playtest, heroic.name, allowed]);

  const options = useMemo(() => {
    const available = (s) => mastered.some((c) => isHeroicForClass(s, c)) || !s.classes.length;
    const list = onlyAvailable && mastered.length ? catalog.filter(available) : catalog;
    // Primeiro os desta classe, depois os gerais, depois o resto (por livro).
    const rank = (s) => (needsClass(s, classKey) ? 0 : !s.classes.length ? 1 : 2);
    return [...list].sort(
      (a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "pt-BR")
    );
  }, [catalog, onlyAvailable, mastered, classKey]);

  const group = (s) =>
    needsClass(s, classKey)
      ? `Desta classe (${t(classKey)})`
      : !s.classes.length
      ? "Para qualquer personagem"
      : mastered.some((c) => needsClass(s, c))
      ? "De outras classes que você domina"
      : s.own ? "Desta mesa" : heroicBooks[s.book];

  const selected = catalog.find((s) => s.name === heroic.name) || null;

  const pick = (skill) => {
    if (!skill) return;
    setHeroic({
      ...heroic,
      name: skill.name,
      description: skill.own ? skill.description : heroicFullDescription(skill, (c) => t(c)),
    });
  };

  const norm = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const shown = options.filter((o) => !q.trim() || norm(o.name).includes(norm(q)));
  const groups = [];
  shown.forEach((o) => {
    const g = group(o);
    const last = groups[groups.length - 1];
    if (last && last[0] === g) last[1].push(o);
    else groups.push([g, [o]]);
  });

  return (
    <Dialog open={!!open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[92vh] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><Crown className="size-5 text-primary" /> {t("Edit Heroic Skill")}</DialogTitle>
          <DialogDescription>{catalog.length} poderes heroicos dos livros{playtest ? " e do material de teste" : ""}. Escolha um para preencher a ficha; você ainda pode editar tudo.</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-48 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar poder heroico" className="pl-8" />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={onlyAvailable} onCheckedChange={setOnlyAvailable} /> Só os que posso pegar
            </label>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-xl border">
            {groups.map(([g, list]) => (
              <div key={g}>
                <div className="sticky top-0 z-10 border-b bg-muted/90 px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur">{g}</div>
                {list.map((o) => {
                  const on = selected?.name === o.name;
                  return (
                    <button key={o.name} type="button" onClick={() => pick(o)} aria-pressed={on} className={cn("flex w-full items-start gap-2 border-b px-3 py-2 text-left last:border-b-0 hover:bg-accent", on && "bg-primary/10")}>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{o.name}</span>
                        <span className="block text-xs text-muted-foreground">{o.own ? `Criado pelo mestre para ${o.classes[0]}` : <>{heroicRequirementText(o, (c) => t(c))} · {heroicBooks[o.book]}, p. {o.page}</>}</span>
                      </span>
                      {on && <Check className="mt-0.5 size-4 shrink-0 text-primary" />}
                    </button>
                  );
                })}
              </div>
            ))}
            {!shown.length && <p className="m-0 p-4 text-center text-sm text-muted-foreground">Nenhum poder heroico com esse nome.</p>}
          </div>
          {selected && (
            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className="rounded-md bg-muted px-2 py-0.5">{selected.own ? "Desta mesa" : `${heroicBooks[selected.book]}, p. ${selected.page}`}</span>
              {selected.classes.length > 0 && !mastered.some((c) => needsClass(selected, c)) && (
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-medium text-amber-700 dark:text-amber-300">Requisito de classe não cumprido</span>
              )}
            </div>
          )}
          <Field label={t("Heroic Name")} hint="Os requisitos extras (como ter um poder específico) aparecem na descrição.">
            <Input value={heroic.name || ""} maxLength={50} onChange={(e) => setHeroic({ ...heroic, name: e.target.value })} />
          </Field>
          <MarkdownField label={t("Description")} value={heroic.description || ""} onChange={(v) => setHeroic({ ...heroic, description: v })} maxLength={1500} minRows={4} />
        </div>
        <DialogFooter className="flex-row justify-end gap-2 border-t px-5 py-3">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => onSave(heroic)}>{t("Save Changes")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
