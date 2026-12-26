import React, { useEffect, useMemo, useState } from "react";
import { FlaskConical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useTranslate } from "../../../translation/translate";

const FACES = Array.from({ length: 20 }, (_, i) => i + 1);
const sel = "h-9 rounded-md border bg-background px-2 text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/40";

/**
 * Tabela de d20 da Alquimia do Artífice. `mode="ranges"`: alvos por faixa (de/até, cobrindo 1 a 20
 * sem sobrepor, pelo menos dois). `mode="die"`: efeitos por face (0 = qualquer; faces repetidas não).
 * O rascunho só é lido ao abrir.
 */
export default function AlchemyTableDialog({ open, onClose, onSave, alchemy, mode, title }) {
  const { t } = useTranslate();
  const key = mode === "ranges" ? "targets" : "effects";
  const [rows, setRows] = useState([]);
  useEffect(() => {
    if (open) setRows((alchemy?.[key] || []).map((r) => ({ ...r })));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const error = useMemo(() => {
    if (mode === "ranges") {
      const flat = rows.flatMap(({ rangeFrom, rangeTo }) => {
        const a = [];
        for (let i = Number(rangeFrom) || 0; i <= (Number(rangeTo) || -1); i++) a.push(i);
        return a;
      });
      if (flat.some((v, i, arr) => arr.indexOf(v) !== i)) return t("Ranges cannot overlap.");
      if (flat.length < 20 || new Set(flat).size !== 20) return t("All die faces from 1 to 20 must be covered without overlap.");
      if (rows.length < 2) return t("At least two targets are required.");
      return "";
    }
    const used = rows.map((r) => r.dieValue).filter((v) => v !== 0 && v !== "" && v !== undefined);
    return used.length !== new Set(used).size ? t("Each non-'Any' die value must be unique.") : "";
  }, [rows, mode, t]);

  const set = (i, field, v) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [field]: field === "effect" ? v : parseInt(v, 10) } : r)));
  const add = () => setRows((rs) => [...rs, mode === "ranges" ? { rangeFrom: "", rangeTo: "", effect: "" } : { dieValue: "", effect: "" }]);
  const save = () => {
    if (error) return;
    const sorted =
      mode === "ranges"
        ? [...rows].sort((a, b) => a.rangeFrom - b.rangeFrom)
        : [...rows.filter((r) => r.dieValue !== 0).sort((a, b) => a.dieValue - b.dieValue), ...rows.filter((r) => r.dieValue === 0)];
    onSave(alchemy.index, { ...alchemy, [key]: sorted });
  };

  return (
    <Dialog open={!!open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[92vh] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><FlaskConical className="size-5 text-primary" /> {title}</DialogTitle>
          <DialogDescription>{mode === "ranges" ? "Cada faixa do d20 leva a um alvo. Cubra de 1 a 20 sem repetir." : "Cada face do d20 leva a um efeito. \u201cQualquer\u201d vale para todas."}</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-5 py-4">
          {rows.map((r, i) => (
            <div key={i} className="flex items-center gap-2">
              {mode === "ranges" ? (
                <>
                  <select aria-label={`${t("Range From")} ${i + 1}`} className={sel} value={r.rangeFrom ?? ""} onChange={(e) => set(i, "rangeFrom", e.target.value)}>
                    <option value="">—</option>
                    {FACES.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                  <span className="text-xs text-muted-foreground">a</span>
                  <select aria-label={`${t("Range To")} ${i + 1}`} className={sel} value={r.rangeTo ?? ""} onChange={(e) => set(i, "rangeTo", e.target.value)}>
                    <option value="">—</option>
                    {FACES.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </>
              ) : (
                <select aria-label={`${t("Die")} ${i + 1}`} className={sel} value={r.dieValue ?? ""} onChange={(e) => set(i, "dieValue", e.target.value)}>
                  <option value="">—</option>
                  <option value={0}>{t("Any")}</option>
                  {FACES.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              )}
              <Input value={r.effect || ""} onChange={(e) => set(i, "effect", e.target.value)} placeholder={t("Effect")} aria-label={`${t("Effect")} ${i + 1}`} className="min-w-0 flex-1" />
              <Button variant="ghost" size="icon" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} aria-label={`${t("Remove")} ${i + 1}`}><Trash2 /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" className="self-start" onClick={add}><Plus /> {mode === "ranges" ? t("Add Target") : t("Add Effect")}</Button>
          <p role="status" aria-live="polite" className="m-0 min-h-5 text-sm text-destructive">{error}</p>
        </div>
        <DialogFooter className="flex-row justify-end gap-2 border-t px-5 py-3">
          <Button variant="ghost" onClick={onClose}>{t("Cancel")}</Button>
          <Button onClick={save} disabled={!!error}>{t("Save Changes")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
