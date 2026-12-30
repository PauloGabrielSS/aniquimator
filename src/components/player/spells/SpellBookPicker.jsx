import React, { useMemo, useState } from "react";
import { Check, Cog, Plus, Search, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { spellList } from "../../../libs/classes";
import { useTranslate } from "../../../translation/translate";
import SpellDefault from "./SpellDefault";
import { oldSpellName } from "../../../libs/spellErrata";

/**
 * De quais listas do livro cada classe pode tirar feitiços.
 * O Inventor cria Magisferas com feitiços de Elementalista, Entropista e
 * Espiritualista (Livro Básico, p. 211).
 */
const MAGISPHERE_SOURCES = ["Elementalist", "Entropist", "Spiritist"];
export function spellSourcesFor(className, anyList) {
  if (anyList) return [...new Set(spellList.map((s) => s.class))];
  if (className === "Tinkerer") return MAGISPHERE_SOURCES;
  return spellList.some((s) => s.class === className) ? [className] : [];
}
export const isMagisphereClass = (className) => className === "Tinkerer";

/** Feitiços dos livros disponíveis para uma classe (`anyList`: de todas, para categorias próprias). */
export function bookSpellsFor(className, anyList) {
  const sources = spellSourcesFor(className, anyList);
  return spellList.filter((s) => sources.includes(s.class));
}

/**
 * Janela para escolher feitiços prontos da classe (dos livros), com a mesma
 * prévia do card da ficha: ícone, custo, alvo, duração, tipo de dano.
 */
export default function SpellBookPicker({ open, onOpenChange, className, anyList, owned = [], onAdd }) {
  const { t } = useTranslate();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all"); // all | offensive | support
  const [magisphere, setMagisphere] = useState(isMagisphereClass(className));
  const [source, setSource] = useState("all");
  const sources = spellSourcesFor(className, anyList);
  React.useEffect(() => {
    if (open) {
      setMagisphere(isMagisphereClass(className));
      setSource("all");
    }
  }, [open, className]);
  const [added, setAdded] = useState([]);

  const list = useMemo(() => {
    const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    return bookSpellsFor(className, anyList)
      .map((s) => ({ ...s, tName: t(s.name), tDesc: t(s.description), tTarget: t(s.targetDesc), tDuration: t(s.duration) }))
      .filter((s) => source === "all" || s.class === source)
      .filter((s) => (filter === "all" ? true : filter === "offensive" ? s.isOffensive : !s.isOffensive))
      .filter((s) => !q || norm(s.tName).includes(norm(q)) || norm(s.tDesc).includes(norm(q)))
      .sort((a, b) => a.tName.localeCompare(b.tName, "pt-BR"));
  }, [className, anyList, q, filter, source, t]);

  const ownedSet = new Set([...owned, ...added].map((n) => String(n).toLowerCase()));

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) {
          setQ("");
          setAdded([]);
        }
      }}
    >
      <DialogContent className="tw flex max-h-[88vh] flex-col gap-3 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isMagisphereClass(className) ? "Magisferas" : `Feitiços de ${t(className)}`}</DialogTitle>
          <DialogDescription>
            {isMagisphereClass(className)
              ? "Cada magisfera guarda um feitiço das listas de Elementalista, Entropista ou Espiritualista (Livro Básico, p. 211). Clique em “Adicionar” em quantos quiser."
              : "Feitiços prontos do livro. Clique em “Adicionar” em quantos quiser; dá para editar tudo depois."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-48 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nome ou efeito…"
              className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary"
            />
          </label>
          <div className="flex rounded-lg bg-muted p-0.5 text-xs font-medium">
            {[
              ["all", "Todos"],
              ["offensive", "Ofensivos"],
              ["support", "Suporte"],
            ].map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={cn("flex items-center gap-1 rounded-md px-2.5 py-1.5 transition-colors", filter === k ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {k === "offensive" && <Zap className="size-3 fill-red-500 text-red-600" />}
                {label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium" title="Adiciona como feitiço vindo de uma magisfera">
            <Cog className="size-3.5" /> Magisfera
            <Switch checked={magisphere} onCheckedChange={setMagisphere} />
          </label>
        </div>

        {sources.length > 1 && (
          <div className="flex flex-wrap gap-1">
            {["all", ...sources].map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSource(src)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  source === src ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/50 hover:text-foreground"
                )}
              >
                {src === "all" ? "Todas as listas" : t(src)}
              </button>
            ))}
          </div>
        )}

        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
          {list.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Nenhum feitiço encontrado.</p>
          ) : (
            <ul className="space-y-1">
              {list.map((s) => {
                const has = ownedSet.has(s.tName.toLowerCase()) || ownedSet.has(String(oldSpellName(s.name) || "").toLowerCase());
                return (
                  <li key={s.name}>
                    <SpellDefault
                      cls={anyList ? s.class : className}
                      spell={{ name: s.tName, description: s.tDesc, isOffensive: s.isOffensive }}
                      spellName={s.tName}
                      mp={s.mp}
                      maxTargets={s.maxTargets}
                      targetDesc={s.tTarget}
                      duration={s.tDuration}
                      description={s.tDesc}
                      isOffensive={s.isOffensive}
                      attr1={s.attr1}
                      attr2={s.attr2}
                      isMagisphere={magisphere}
                      showInPlayerSheet
                      isEditMode={false}
                      action={
                        <span className="self-center">
                      {has ? (
                        <span className="flex items-center gap-1 rounded-lg bg-primary/12 px-2.5 py-1.5 text-xs font-semibold text-primary">
                          <Check className="size-3.5" /> Na ficha
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => {
                            onAdd({ ...s, isMagisphere: magisphere });
                            setAdded((a) => [...a, s.tName]);
                          }}
                        >
                          <Plus /> Adicionar
                        </Button>
                      )}
                                            </span>
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {added.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {added.length} adicionado{added.length > 1 ? "s" : ""}: {added.join(", ")}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
