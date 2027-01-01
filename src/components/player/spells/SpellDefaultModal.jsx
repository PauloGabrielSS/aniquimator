import React, { useEffect, useState } from "react";
import { Cog, Eye, Minus, Plus, Search, Sparkles, Trash2, Zap } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { SumResult, useSumField } from "@/lib/sumField";
import MarkdownField from "../../shell/MarkdownField";
import SpellDefault from "./SpellDefault";
import { DAMAGE_TYPES, damageType, detectDamageTypes } from "../../../libs/damageTypes";
import { TypeIcon } from "../stats/types";
import { SpellGlyph, suggestSpellIcon, useSpellIcons } from "../../../libs/spellIcons";

const ATTRS = [
  { key: "dexterity", label: "DES", name: "Destreza" },
  { key: "insight", label: "AST", name: "Astúcia" },
  { key: "might", label: "VIG", name: "Vigor" },
  { key: "will", label: "VON", name: "Vontade" },
];

const TARGETS = ["Você", "Uma criatura", "Até duas criaturas", "Até três criaturas", "Até quatro criaturas", "Até cinco criaturas", "Uma arma equipada", "Especial"];
const DURATIONS = ["Instantânea", "Cena", "Especial"];

/** Quantos alvos cabem na descrição escolhida (para sugerir o “× A”). */
const TARGET_COUNT = { "Até duas criaturas": 2, "Até três criaturas": 3, "Até quatro criaturas": 4, "Até cinco criaturas": 5 };

function Section({ title, hint, children, className }) {
  return (
    <section className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h4>
        {hint && <span className="text-[0.6875rem] text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

function Chips({ options, value, onPick }) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((o) => {
        const on = (value || "").trim().toLowerCase() === o.toLowerCase();
        return (
          <button
            key={o}
            type="button"
            onClick={() => onPick(o)}
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
              on ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/50 hover:text-foreground"
            )}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

function Stepper({ value, onChange, min = 0, max = 999, label }) {
  const v = Number(value) || 0;
  const { input, result } = useSumField({ value: v, onChange, min, max });
  return (
    <div className="relative flex h-10 items-center rounded-lg border bg-background">
      <button type="button" aria-label={`Diminuir ${label}`} disabled={v <= min} onClick={() => onChange(Math.max(min, v - 1))} className="grid h-full w-9 place-items-center border-r text-muted-foreground hover:bg-muted disabled:opacity-30">
        <Minus className="size-3.5" />
      </button>
      <input
        {...input}
        aria-label={label}
        className="h-full w-14 bg-transparent text-center text-base font-semibold tabular-nums outline-none"
      />
      <button type="button" aria-label={`Aumentar ${label}`} disabled={v >= max} onClick={() => onChange(Math.min(max, v + 1))} className="grid h-full w-9 place-items-center border-l text-muted-foreground hover:bg-muted disabled:opacity-30">
        <Plus className="size-3.5" />
      </button>
      <SumResult value={result} above />
    </div>
  );
}

function AttrPicker({ value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-4 gap-1 rounded-lg bg-muted/60 p-1">
      {ATTRS.map((a) => (
        <button
          key={a.key}
          type="button"
          role="radio"
          aria-checked={value === a.key}
          title={a.name}
          onClick={() => onChange(a.key)}
          className={cn(
            "rounded-md py-1.5 text-xs font-bold transition-colors",
            value === a.key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-background/70 hover:text-foreground"
          )}
        >
          {a.label}
        </button>
      ))}
    </div>
  );
}

/** Escolha do ícone: automático (pelo nome/efeito) ou um da lista. */
function IconPicker({ spell, value, onChange }) {
  const icons = useSpellIcons();
  const [q, setQ] = useState("");
  const auto = suggestSpellIcon(icons, spell);
  const norm = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const list = (icons || []).filter((i) => !q || norm(i.label).includes(norm(q)) || i.kw.some((k) => norm(k).includes(norm(q))));
  const cell = "grid aspect-square place-items-center rounded-lg border transition-colors";
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar ícone (fogo, cura, escudo…)"
            className="h-9 w-full rounded-lg border bg-background pl-8 pr-2 text-sm outline-none focus:border-primary"
          />
        </label>
      </div>
      <div className="grid max-h-44 grid-cols-8 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-10">
        <button
          type="button"
          title={`Automático${auto ? ` (agora: ${auto.label})` : ""}`}
          aria-pressed={!value}
          onClick={() => onChange("")}
          className={cn(cell, "relative", !value ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/50")}
        >
          <SpellGlyph icon={auto} className="size-5" />
          <Sparkles className="absolute right-0.5 top-0.5 size-2.5" />
        </button>
        {list.map((i) => (
          <button
            key={i.id}
            type="button"
            title={i.label}
            aria-pressed={value === i.id}
            onClick={() => onChange(i.id)}
            className={cn(cell, value === i.id ? "border-primary bg-primary text-primary-foreground" : "text-foreground/80 hover:border-primary/50 hover:text-foreground")}
          >
            <SpellGlyph icon={i} className="size-5" />
          </button>
        ))}
      </div>
      <p className="text-[0.6875rem] text-muted-foreground">
        {value ? `Escolhido: ${(icons || []).find((i) => i.id === value)?.label || value}` : `Automático: ${auto?.label || "…"} (muda conforme o nome e o efeito)`}
      </p>
    </div>
  );
}

/** Editor de feitiço comum, com prévia de como fica na ficha. */
export default function SpellDefaultModal({ open, onClose, onSave, onDelete, spell, cls }) {
  const [s, setS] = useState(spell || {});
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (spell && open) {
      setS({ ...spell, name: spell.name === "New Spell" ? "" : spell.name });
      setConfirmDelete(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (field, value) => setS((prev) => ({ ...prev, [field]: value }));
  const detected = detectDamageTypes(s.description);
  const multi = (s.maxTargets ?? 1) !== 1;

  // Escolher o alvo já ajusta o “× A”: “Até três criaturas” → até 3 alvos.
  const pickTarget = (t) =>
    setS((prev) => ({
      ...prev,
      targetDesc: t,
      maxTargets: TARGET_COUNT[t] || (t === "Especial" ? prev.maxTargets ?? 1 : 1),
    }));

  const toggleOffensive = (on) =>
    setS((prev) => ({
      ...prev,
      isOffensive: on,
      // Padrão do livro para feitiços ofensivos: 【AST + VON】
      ...(on && (!prev.attr1 || (prev.attr1 === "dexterity" && prev.attr2 === "dexterity")) ? { attr1: "insight", attr2: "will" } : {}),
    }));

  const save = () => {
    const out = { ...s, name: (s.name || "").trim() || "Novo feitiço" };
    delete out._new;
    onSave(spell.index, out);
  };

  const preview = {
    ...s,
    spellName: (s.name || "").trim() || "Novo feitiço",
    showInPlayerSheet: s.showInPlayerSheet === undefined || s.showInPlayerSheet,
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle>{spell?.name && spell.name !== "New Spell" ? "Editar feitiço" : "Novo feitiço"}</DialogTitle>
          <DialogDescription>Preencha o que o livro diz. A prévia abaixo mostra como fica na ficha.</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div className="rounded-xl border border-dashed bg-muted/30 p-2">
            <p className="mb-1.5 flex items-center gap-1 px-1 text-[0.6875rem] font-medium text-muted-foreground">
              <Eye className="size-3" /> Prévia
            </p>
            <SpellDefault
              cls={cls}
              spellName={preview.spellName}
              mp={s.mp ?? 0}
              maxTargets={s.maxTargets ?? 1}
              targetDesc={s.targetDesc}
              duration={s.duration}
              description={s.description}
              isOffensive={s.isOffensive}
              attr1={s.attr1}
              attr2={s.attr2}
              isMagisphere={s.isMagisphere}
              showInPlayerSheet={preview.showInPlayerSheet}
              isEditMode={false}
              spell={{ ...s, name: preview.spellName }}
              icon={s.icon || ""}
            />
          </div>

          <Section title="Nome">
            <Input autoFocus value={s.name || ""} maxLength={50} placeholder="ex.: Bola de Fogo" onChange={(e) => set("name", e.target.value)} className="h-10 text-base font-medium" />
          </Section>

          <Section title="Ícone" hint="game-icons.net">
            <IconPicker spell={{ ...s, name: preview.spellName }} value={s.icon || ""} onChange={(v) => set("icon", v)} />
          </Section>

          <div className="grid gap-5 sm:grid-cols-2">
            <Section title="Custo em PM">
              <div className="flex flex-wrap items-center gap-2">
                <Stepper value={s.mp ?? 0} onChange={(v) => set("mp", v)} label="custo em PM" />
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={multi} onCheckedChange={(v) => set("maxTargets", v ? Math.max(2, s.maxTargets || 2) : 1)} />
                  por alvo <span className="text-muted-foreground">(× A)</span>
                </label>
              </div>
              {multi && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Máximo de alvos</span>
                  <Stepper value={s.maxTargets ?? 2} min={2} max={99} onChange={(v) => set("maxTargets", v)} label="máximo de alvos" />
                </div>
              )}
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={s.crisisMp != null && s.crisisMp !== ""} onCheckedChange={(v) => set("crisisMp", v ? Math.max(0, Math.floor((Number(s.mp) || 0) / 2)) : null)} />
                Custo menor em <span className="font-semibold text-rose-700 dark:text-rose-400">Crise</span>
              </label>
              {s.crisisMp != null && s.crisisMp !== "" && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Em Crise custa</span>
                  <Stepper value={s.crisisMp} onChange={(v) => set("crisisMp", v)} label="custo em PM em Crise" />
                  <span className="text-xs text-muted-foreground">PM{multi ? " por alvo" : ""}</span>
                </div>
              )}
            </Section>

            <Section title="Duração">
              <Input value={s.duration || ""} maxLength={50} placeholder="ex.: Cena" onChange={(e) => set("duration", e.target.value)} className="h-10" />
              <Chips options={DURATIONS} value={s.duration} onPick={(v) => set("duration", v)} />
            </Section>
          </div>

          <Section title="Alvo">
            <Input value={s.targetDesc || ""} maxLength={100} placeholder="ex.: Até três criaturas" onChange={(e) => set("targetDesc", e.target.value)} className="h-10" />
            <Chips options={TARGETS} value={s.targetDesc} onPick={pickTarget} />
          </Section>

          <Section title="Tipo">
            <label
              className={cn(
                "flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3 transition-colors",
                s.isOffensive && "border-red-500/50 bg-red-500/10"
              )}
            >
              <span className="flex items-start gap-2.5">
                <Zap className={cn("mt-0.5 size-4 shrink-0", s.isOffensive ? "fill-red-500 text-red-600" : "text-muted-foreground")} />
                <span>
                  <span className="block text-sm font-semibold">Feitiço ofensivo</span>
                  <span className="block text-xs text-muted-foreground">Causa dano ou efeito contra alvos: exige um Teste Mágico contra a Defesa Mágica.</span>
                </span>
              </span>
              <Switch checked={!!s.isOffensive} onCheckedChange={toggleOffensive} />
            </label>
            {s.isOffensive && (
              <div className="grid gap-2 rounded-xl border p-3 sm:grid-cols-[auto_1fr_auto_1fr] sm:items-center">
                <span className="text-xs font-medium text-muted-foreground">Teste Mágico【</span>
                <AttrPicker value={s.attr1 || "insight"} onChange={(v) => set("attr1", v)} label="Primeiro atributo" />
                <span className="text-center text-sm font-bold text-muted-foreground">+</span>
                <div className="flex items-center gap-2">
                  <AttrPicker value={s.attr2 || "will"} onChange={(v) => set("attr2", v)} label="Segundo atributo" />
                  <span className="text-xs font-medium text-muted-foreground">】</span>
                </div>
              </div>
            )}
            {s.isOffensive && (
              <div className="flex flex-col gap-2 rounded-xl border p-3">
                <label className="flex items-center justify-between gap-3">
                  <span>
                    <span className="block text-sm font-semibold">Causa dano</span>
                    <span className="block text-xs text-muted-foreground">【RA + N】: o Resultado Alto do teste mais um valor fixo. Desligado, a ficha procura o dano no texto do efeito.</span>
                  </span>
                  <Switch checked={s.damage != null && s.damage !== ""} onCheckedChange={(v) => set("damage", v ? 15 : null)} />
                </label>
                {s.damage != null && s.damage !== "" && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold">【RA +</span>
                    <Stepper value={s.damage} onChange={(v) => set("damage", v)} label="dano além do RA" />
                    <span className="font-semibold">】</span>
                    <span className="text-xs text-muted-foreground">de dano do tipo escolhido abaixo</span>
                  </div>
                )}
              </div>
            )}
          </Section>

          <Section title="Tipo de dano" hint={detected.length ? `Detectado no efeito: ${detected.map((k) => damageType(k).label).join(", ")}` : "Detecta “dano de fogo” etc. no efeito"}>
            <div className="flex flex-wrap gap-1">
              {[
                { key: "", label: "Automático" },
                { key: "none", label: "Nenhum" },
                ...DAMAGE_TYPES,
              ].map((d) => {
                const on = (s.damageType || "") === d.key;
                return (
                  <button
                    key={d.key || "auto"}
                    type="button"
                    onClick={() => set("damageType", d.key)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                      on ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/50 hover:text-foreground"
                    )}
                    style={!on && d.color ? { borderColor: `color-mix(in oklab, ${d.color} 45%, transparent)` } : undefined}
                  >
                    {d.color && (
                      <span className="flex scale-[0.75]">
                        <TypeIcon type={d.key} />
                      </span>
                    )}
                    {d.label}
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title="Efeito" hint="Use 【】 para fórmulas, ex.: 【AR + 15】">
            <MarkdownField
              value={s.description || ""}
              onChange={(v) => set("description", v)}
              maxLength={1500}
              minRows={4}
              placeholder="O que o feitiço faz, como no livro."
              brackets
            />
          </Section>

          <Section title="Opções">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
                <span>
                  <span className="block text-sm font-medium">Mostrar na ficha</span>
                  <span className="block text-xs text-muted-foreground">Aparece na ficha de combate</span>
                </span>
                <Switch checked={preview.showInPlayerSheet} onCheckedChange={(v) => set("showInPlayerSheet", v)} />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
                <span>
                  <span className="flex items-center gap-1 text-sm font-medium">
                    <Cog className="size-3.5" /> Magisfera
                  </span>
                  <span className="block text-xs text-muted-foreground">Feitiço vindo de uma magisfera</span>
                </span>
                <Switch checked={!!s.isMagisphere} onCheckedChange={(v) => set("isMagisphere", v)} />
              </label>
            </div>
          </Section>
        </div>

        <DialogFooter className="flex-row items-center gap-2 border-t px-5 py-3 sm:justify-between">
          {confirmDelete ? (
            <span className="flex items-center gap-2 text-sm">
              Apagar este feitiço?
              <Button size="sm" variant="destructive" onClick={() => onDelete(spell.index)}>
                Apagar
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                Não
              </Button>
            </span>
          ) : onDelete && (
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={() => setConfirmDelete(true)}>
              <Trash2 /> Apagar
            </Button>
          )}
          <span className="ml-auto flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={save}>Salvar</Button>
          </span>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
