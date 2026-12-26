import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, Search, Zap } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { spellList } from "../../../libs/classes";
import { NativeSelect } from "../../npc/forms/NpcBasicsForm";
import { Toggle } from "../equipment/GearEditor";

const Md = ({ children }) => (
  <ReactMarkdown allowedElements={["strong", "em", "p"]} unwrapDisallowed components={{ p: (p) => <span {...p} /> }}>
    {children || ""}
  </ReactMarkdown>
);
const norm = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Escolher um feitiço dos livros para a classe (com opção de pôr como magisfera). */
export default function SpellCompendiumModal({ open, onClose, typeName, onSave }) {
  const { t } = useTranslate();
  const classes = useMemo(() => [...new Set(spellList.map((s) => s.class))], []);
  const [cls, setCls] = useState(typeName || "Elementalist");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(null);
  const [magisphere, setMagisphere] = useState(false);
  useEffect(() => {
    if (open) {
      setCls(typeName || "Elementalist");
      setQ("");
      setMagisphere(false);
    }
  }, [open, typeName]);
  const list = useMemo(() => spellList.filter((s) => s.class === cls && (!q.trim() || norm(t(s.name) || t(s.spellName)).includes(norm(q)))), [cls, q, t]);
  useEffect(() => setSel(list[0] || null), [list]);

  const meta = (s) => (
    <p className="m-0 text-sm font-semibold">
      {s.spellType === "gamble" ? <>{t("Up to")} {s.mp * s.maxTargets} {t("MP")}</> : <>{s.mp}{s.maxTargets !== 1 ? ` × ${t("T")}` : ""} {t("MP")}</>}
      <span className="mx-1.5 text-muted-foreground">◆</span>
      <Md>{t(s.targetDesc)}</Md>
      <span className="mx-1.5 text-muted-foreground">◆</span>
      <Md>{t(s.duration)}</Md>
    </p>
  );

  return (
    <Dialog open={!!open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[92vh] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><BookOpen className="size-5 text-primary" /> Feitiços dos livros</DialogTitle>
          <DialogDescription>Escolha um feitiço; ele entra na ficha e você pode editar depois.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2 border-b px-5 py-3">
          <NativeSelect value={cls} onChange={setCls} className="w-auto min-w-44" aria-label="Classe">
            {classes.map((c) => <option key={c} value={c}>{t(c)}</option>)}
          </NativeSelect>
          <div className="relative min-w-48 flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar feitiço" className="pl-8" />
          </div>
        </div>
        <div className="grid min-h-0 flex-1 sm:grid-cols-[15rem_1fr]">
          <ul className="m-0 max-h-[40vh] list-none overflow-y-auto border-b p-1 sm:max-h-[55vh] sm:border-b-0 sm:border-r">
            {list.map((s, i) => (
              <li key={i}>
                <button type="button" aria-pressed={sel === s} onClick={() => setSel(s)} className={cn("flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm hover:bg-accent", sel === s && "bg-primary/10 font-semibold text-primary")}>
                  <span className="min-w-0 flex-1 truncate">{t(s.name) || t(s.spellName)}</span>
                  {s.isOffensive && <Zap className="size-3.5 shrink-0 text-rose-500" aria-label="Ofensivo" />}
                </button>
              </li>
            ))}
            {!list.length && <li className="p-3 text-sm text-muted-foreground">Nenhum feitiço com esse nome.</li>}
          </ul>
          <div className="max-h-[40vh] overflow-y-auto px-5 py-4 sm:max-h-[55vh]">
            {sel ? (
              <div className="flex flex-col gap-2">
                <h3 className="m-0 flex items-center gap-2 text-lg font-bold">{t(sel.name)} {sel.isOffensive && <Zap className="size-4 text-rose-500" aria-label="Ofensivo" />}</h3>
                {meta(sel)}
                <p className="m-0 whitespace-pre-line text-sm leading-relaxed"><Md>{sel.spellType === "gamble" ? t("GambleSpell_desc") : t(sel.description)}</Md></p>
              </div>
            ) : (
              <p className="m-0 text-sm text-muted-foreground">Escolha um feitiço na lista.</p>
            )}
          </div>
        </div>
        <DialogFooter className="flex-row flex-wrap items-center gap-2 border-t px-5 py-3">
          <div className="mr-auto"><Toggle checked={magisphere} onChange={setMagisphere} label={t("Add as Magisphere")} /></div>
          <Button variant="ghost" onClick={onClose}>{t("Cancel")}</Button>
          <Button
            disabled={!sel}
            onClick={() => {
              if (sel) onSave({ ...sel, isMagisphere: magisphere });
              onClose();
            }}
          >
            {t("Add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
