import React, { useEffect, useMemo, useState } from "react";
import { Check, Plus, Search, Trash2, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useTranslate } from "../../../translation/translate";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { SYMBOLS, SYMBOL_ORDER, symbolMeta } from "../../../libs/symbolSigils";
import SymbolSigil from "./SymbolSigil";

/** Descrição completa do símbolo (texto do livro, com negritos). */
export function SymbolDescription({ sym, className }) {
  const { t } = useTranslate();
  const text = SYMBOLS[sym.name] ? t(`${sym.name}_desc`) : sym.effect || "";
  if (!text) return null;
  return (
    <div className={cn("text-left text-xs leading-relaxed text-slate-300 [&_p]:m-0 [&_strong]:text-slate-100", className)}>
      <ReactMarkdown>{text}</ReactMarkdown>
    </div>
  );
}

/** Nome do símbolo como no livro: "Símbolo da" pequeno + nome. */
export function SymbolTitle({ meta, size = "text-lg" }) {
  return (
    <div className="flex max-w-full flex-col items-center text-center leading-tight">
      <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400">{meta.prefix}</span>
      <span className={cn("max-w-full break-words font-serif uppercase tracking-[0.1em]", size)} style={{ color: meta.color }}>
        {meta.title}
      </span>
    </div>
  );
}

/** Opções escolhidas, com rótulo (inclui ganhar/perder do Fluxo). */
export function symbolChoiceLabel(sym) {
  const meta = symbolMeta(sym);
  if (!meta.options || sym.choice == null) return null;
  const opt = meta.options[sym.choice];
  if (!opt) return null;
  const mode = meta.modes?.find((m) => m.id === sym.mode);
  return mode ? `${opt} · ${mode.label}` : opt;
}

function SymbolTile({ sym, onChange, onRemove }) {
  const meta = symbolMeta(sym);
  const custom = !SYMBOLS[sym.name];
  return (
    <div
      className="relative flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-[#0b1020] p-4 text-slate-200"
      style={{ boxShadow: `inset 0 0 40px ${meta.color}14` }}
    >
      <button
        type="button"
        onClick={onRemove}
        className="absolute right-2 top-2 rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-red-400"
        aria-label="Remover símbolo"
      >
        <Trash2 className="size-4" />
      </button>
      <SymbolSigil
        meta={meta}
        choice={sym.choice ?? null}
        onPick={meta.options ? (i) => onChange({ ...sym, choice: i }) : undefined}
        size={150}
      />
      {custom ? (
        <div className="flex w-full flex-col gap-2">
          <input
            value={sym.customName || ""}
            onChange={(e) => onChange({ ...sym, customName: e.target.value })}
            placeholder="Nome do símbolo"
            className="w-full rounded-md border border-white/15 bg-white/5 px-2 py-1.5 text-center font-serif text-base uppercase tracking-[0.12em] text-slate-100 outline-none focus:border-white/40"
          />
          <textarea
            value={sym.effect || ""}
            onChange={(e) => onChange({ ...sym, effect: e.target.value })}
            placeholder="Efeito"
            rows={3}
            className="w-full resize-none rounded-md border border-white/15 bg-white/5 px-2 py-1.5 font-[inherit] text-sm text-slate-200 outline-none focus:border-white/40"
          />
        </div>
      ) : (
        <>
          <SymbolTitle meta={meta} />
          <SymbolDescription sym={sym} />
        </>
      )}
      {meta.options && (
        <div className="flex flex-wrap justify-center gap-1">
          {meta.options.map((o, i) => {
            const on = sym.choice === i;
            return (
              <button
                key={o}
                type="button"
                onClick={() => onChange({ ...sym, choice: i })}
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[11px] transition-colors",
                  on ? "font-semibold text-[#0b1020]" : "border-white/15 text-slate-300 hover:border-white/40"
                )}
                style={on ? { background: meta.color, borderColor: meta.color } : undefined}
              >
                {o}
              </button>
            );
          })}
        </div>
      )}
      {meta.modes && (
        <div className="flex gap-1">
          {meta.modes.map((m) => {
            const on = (sym.mode || "gain") === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChange({ ...sym, mode: m.id })}
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[11px]",
                  on ? "border-white/50 bg-white/10 text-white" : "border-white/15 text-slate-400"
                )}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      )}
      {meta.options && sym.choice == null && (
        <span className="text-[11px] italic text-amber-300/80">Escolha uma opção (ou clique num astro)</span>
      )}
    </div>
  );
}

export default function SpellSymbolistSymbolsModal({ open, onClose, onSave, symbol }) {
  const { t } = useTranslate();
  const [current, setCurrent] = useState(symbol?.symbols || []);
  const [show, setShow] = useState(symbol ? symbol.showInPlayerSheet !== false : true);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (open) {
      setCurrent(symbol?.symbols || []);
      setShow(symbol ? symbol.showInPlayerSheet !== false : true);
      setQ("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const owned = useMemo(() => new Set(current.map((s) => s.name)), [current]);
  const catalog = SYMBOL_ORDER.filter((k) => {
    const m = SYMBOLS[k];
    const s = q.trim().toLowerCase();
    return !s || m.title.toLowerCase().includes(s) || t(`${k}_desc`).toLowerCase().includes(s);
  });

  const add = (name) => setCurrent((c) => [...c, { name, effect: `${name}_desc`, customName: "", choice: null }]);
  const addCustom = () =>
    setCurrent((c) => [...c, { name: "symbol_custom_name", effect: "", customName: "" }]);

  const save = () => {
    onSave(symbol.index, { ...symbol, symbols: current, showInPlayerSheet: show });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-5 text-primary" /> Símbolos
          </DialogTitle>
          <DialogDescription asChild>
            <div className="[&_p]:m-0">
              <ReactMarkdown>{t("symbol_details_1")}</ReactMarkdown>
              <p className="mt-1 text-xs">Atlas: Alta Fantasia, p. 144. Clique nos astros da borda para escolher a opção.</p>
            </div>
          </DialogDescription>
        </DialogHeader>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Aprendidos ({current.length})
            </h3>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={show} onCheckedChange={setShow} /> Mostrar na ficha
            </label>
          </div>
          {current.length === 0 ? (
            <p className="rounded-xl border border-dashed p-4 text-center text-sm italic text-muted-foreground">
              Nenhum símbolo aprendido ainda. Escolha abaixo.
            </p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3">
              {current.map((sym, i) => (
                <SymbolTile
                  key={i}
                  sym={sym}
                  onChange={(next) => setCurrent((c) => c.map((s, j) => (j === i ? next : s)))}
                  onRemove={() => setCurrent((c) => c.filter((_, j) => j !== i))}
                />
              ))}
            </div>
          )}
        </section>

        <section className="mt-2 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="mr-auto text-sm font-semibold uppercase tracking-wide text-muted-foreground">Do livro</h3>
            <div className="relative">
              <Search className="absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar símbolo"
                className="h-9 rounded-md border bg-background pl-8 pr-2 text-sm outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <Button variant="outline" size="sm" onClick={addCustom}>
              <Plus className="size-4" /> Personalizado
            </Button>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2">
            {catalog.map((k) => {
              const m = SYMBOLS[k];
              const has = owned.has(k);
              return (
                <button
                  key={k}
                  type="button"
                  disabled={has}
                  onClick={() => add(k)}
                  className={cn(
                    "group flex flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-[#0b1020] p-2 text-slate-200 transition",
                    has ? "opacity-50" : "hover:-translate-y-0.5 hover:border-white/30"
                  )}
                >
                  <SymbolSigil meta={m} size={96} />
                  <SymbolTitle meta={m} size="text-sm" />
                  <SymbolDescription sym={{ name: k }} className="text-[11px]" />
                  {m.options && <span className="text-[10px] text-slate-400">{m.options.join(" · ")}</span>}
                  <span className="mt-auto pt-1 flex items-center gap-1 text-[11px] text-slate-300">
                    {has ? <><Check className="size-3" /> Aprendido</> : <><Plus className="size-3" /> Adicionar</>}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="sticky bottom-0 -mx-6 -mb-6 mt-2 flex justify-end gap-2 border-t bg-background/95 px-6 py-3 backdrop-blur">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={save}>Salvar símbolos</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
