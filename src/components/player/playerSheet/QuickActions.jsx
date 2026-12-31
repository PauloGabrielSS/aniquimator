import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Crosshair, Dices, FlaskConical, Package, Settings2, Sparkles, Star, Sword, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { useLuxo } from "@/lib/look";
import { SpellTile } from "../../../libs/spellIcons";
import { useTranslate } from "../../../translation/translate";
import { getEquipment } from "../../../libs/playerEquipment";
import { derivePlayer } from "../../../libs/playerDerived";
import { spellMp } from "@/libs/spellCost";
import { weaponIcon } from "@/libs/weaponIcons";
import { useAttackRoll } from "./EquipmentPanel";
import { CastPanel } from "./PlayerSpells";
import { useAttributeTest } from "./CharacterOverview";

/** Testes que dá para fixar: os pares mais usados em Fabula Ultima. */
const TESTS = [
  ["DES", "AST"], ["DES", "VIG"], ["DES", "VON"], ["AST", "VIG"], ["AST", "VON"], ["VIG", "VON"],
  ["DES", "DES"], ["AST", "AST"], ["VIG", "VIG"], ["VON", "VON"],
];
const testKey = (t) => `t:${t.join("+")}`;
const spellKey = (s) => `s:${s._cls}:${s.name || s.spellName}`;
const itemKey = (it) => `i:${it.name}`;

/** Feitiços comuns da ficha (os que se lançam). */
function allSpells(player) {
  return (player.classes || []).flatMap((c) =>
    (c.spells || [])
      .map((s, i) => (s ? { ...s, _cls: c.name, _key: `${c.name}-${i}` } : null))
      .filter((s) => s && s.spellType === "default" && s.showInPlayerSheet !== false)
  );
}

/**
 * Ações rápidas da aba Principal (visual em abas): armas equipadas e o que a pessoa
 * fixou com a estrela (feitiços, itens e testes). Sem nada fixado, mostra os quatro
 * primeiros feitiços, com os ofensivos antes.
 */
export default function QuickActions({ player, setPlayer, isEditMode, onMore, highlight = false }) {
  const { t } = useTranslate();
  const eq = useMemo(() => getEquipment(player), [player]);
  const d = useMemo(() => derivePlayer(player), [player]);
  const { doRoll, dialog } = useAttackRoll(player, setPlayer, isEditMode, eq);
  const test = useAttributeTest(player, setPlayer, isEditMode, d);
  const [casting, setCasting] = useState(null);
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem("aniq.quickActions") !== "closed";
    } catch {
      return true;
    }
  });
  const toggle = () =>
    setOpen((v) => {
      try {
        localStorage.setItem("aniq.quickActions", v ? "closed" : "open");
      } catch {
        /* só nesta página */
      }
      return !v;
    });

  const spells = useMemo(() => allSpells(player), [player.classes]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = (player.items || []).filter((it) => it?.name);
  const pins = Array.isArray(player.quickPins) ? player.quickPins : null;
  const pinned = (k) => !!pins?.includes(k);
  const shownSpells = pins
    ? spells.filter((s) => pinned(spellKey(s)))
    : [...spells].sort((a, b) => (b.isOffensive ? 1 : 0) - (a.isOffensive ? 1 : 0)).slice(0, 4);
  const shownItems = pins ? items.filter((it) => pinned(itemKey(it))) : [];
  const shownTests = pins ? TESTS.filter((x) => pinned(testKey(x))) : [];
  const setPin = (k, on) =>
    setPlayer((p) => {
      const base = Array.isArray(p.quickPins) ? p.quickPins : shownSpells.map(spellKey);
      return { ...p, quickPins: on ? [...new Set([...base, k])] : base.filter((x) => x !== k) };
    });

  const mpNow = player.stats?.mp?.current ?? 0;
  const consumeItem = (it) => {
    const idx = (player.items || []).indexOf(it);
    const qty = Number(it.quantity ?? 1);
    if (idx < 0 || qty <= 0) return toast(`Acabou: ${it.name}.`, "info");
    setPlayer((p) => ({ ...p, items: (p.items || []).map((x, j) => (j === idx ? { ...x, quantity: Math.max(0, Number(x.quantity ?? 1) - 1) } : x)) }));
    toast.success(`Usou ${it.name} (sobram ${qty - 1}).`);
  };

  // Todas as linhas na mesma grade: ícone, nome, custo e botão com a mesma largura.
  const luxo = useLuxo();
  const row = "grid grid-cols-[1rem_minmax(0,1fr)_auto_6.25rem] items-center gap-2 rounded-lg border px-2.5 py-1.5";
  const action = "w-full justify-center";
  const count = eq.weapons.length + shownSpells.length + shownItems.length + shownTests.length;
  const can = isEditMode && !!setPlayer;

  return (
    <section data-luxo="panel" className={cn("tw overflow-hidden rounded-2xl border border-primary/30 bg-card transition-shadow", highlight && "ring-2 ring-primary ring-offset-2 ring-offset-background")}>
      <div data-luxo="head" className={cn("flex items-center bg-primary/10", open && "border-b border-primary/20", luxo && "dark")}>
        <button type="button" onClick={toggle} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 px-4 py-2.5 text-left hover:bg-primary/15">
          <Zap className="size-4 text-primary" />
          <h2 className="m-0 flex-1 text-sm font-semibold">Ações rápidas</h2>
          {!open && <span className="text-xs tabular-nums text-muted-foreground">{count}</span>}
          <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
        </button>
        {can && open && (
          <button type="button" onClick={() => setPicking(true)} aria-label="Escolher as ações rápidas" title="Escolher as ações rápidas" className="mr-2 grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-primary/15 hover:text-foreground">
            <Settings2 className="size-4" />
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} className="overflow-hidden">
            <div className="flex flex-col gap-3 p-3">
              <Group title="Armas equipadas">
                {eq.weapons.length === 0 && <p className="m-0 text-sm text-muted-foreground">Nenhuma arma equipada.</p>}
                {eq.weapons.map((w, i) => {
                  const Icon = weaponIcon(w.icon) || (w.melee ? Sword : Crosshair);
                  return (
                    <div key={`${w.name}-${i}`} data-luxo="row" className={row}>
                      <Icon className="size-4 text-primary" />
                      <span className="truncate text-sm font-medium" title={t(w.name)}>{t(w.name)}</span>
                      <span />
                      {can ? <Button size="sm" className={action} onClick={() => doRoll(w)} aria-label={`Rolar ataque com ${t(w.name)}`}><Dices /> Rolar</Button> : <span />}
                    </div>
                  );
                })}
              </Group>
              {shownSpells.length > 0 && (
                <Group title="Feitiços">
                  {shownSpells.map((s) => {
                    const cost = spellMp(s, player).mp;
                    const short = cost > mpNow;
                    return (
                      <div key={s._key} data-luxo="row" className="overflow-hidden rounded-lg border">
                        <div className={cn(row, "rounded-none border-0", luxo && "grid-cols-[2.25rem_minmax(0,1fr)_auto_6.25rem]")}>
                          {luxo ? <SpellTile spell={s} cls={s.isMagisphere ? "Tinkerer" : s._cls} className="size-7 rounded-lg" glyph="size-4" /> : <Sparkles className={cn("size-4", s.isOffensive ? "text-rose-600" : "text-sky-600")} />}
                          <span className="truncate text-sm font-medium" title={t(s.name || s.spellName)}>{t(s.name || s.spellName)}</span>
                          <span className="text-right text-xs tabular-nums text-muted-foreground">{cost} PM</span>
                          {can ? (
                            <Button size="sm" className={cn(action, short && "text-amber-700 dark:text-amber-300")} variant={casting === s._key ? "secondary" : "outline"} onClick={() => setCasting(casting === s._key ? null : s._key)} title={short ? `Faltam ${cost - mpNow} PM` : undefined}>
                              {short ? `Faltam ${cost - mpNow}` : casting === s._key ? "Fechar" : "Preparar"}
                            </Button>
                          ) : <span />}
                        </div>
                        {casting === s._key && <div className="border-t p-2"><CastPanel spell={s} player={player} setPlayer={setPlayer} onClose={() => setCasting(null)} useMp useIp={false} /></div>}
                      </div>
                    );
                  })}
                </Group>
              )}
              {shownItems.length > 0 && (
                <Group title="Itens">
                  {shownItems.map((it, i) => {
                    const qty = Number(it.quantity ?? 1);
                    return (
                      <div key={`${it.name}-${i}`} data-luxo="row" className={row}>
                        <FlaskConical className="size-4 text-emerald-600" />
                        <span className="truncate text-sm font-medium" title={it.name}>{it.name}</span>
                        <span className="text-right text-xs tabular-nums text-muted-foreground">×{qty}</span>
                        {can ? <Button size="sm" variant="outline" className={action} disabled={qty <= 0} onClick={() => consumeItem(it)}>Usar</Button> : <span />}
                      </div>
                    );
                  })}
                </Group>
              )}
              {shownTests.length > 0 && (
                <Group title="Testes">
                  {shownTests.map((x) => (
                    <div key={testKey(x)} data-luxo="row" className={row}>
                      <Dices className="size-4 text-primary" />
                      <span className="truncate text-sm font-medium">{x[0] === x[1] ? `${x[0]} dobrado` : x.join(" + ")}</span>
                      <span className="text-right text-xs tabular-nums text-muted-foreground">d{test.sizes[x[0]]}+d{test.sizes[x[1]]}</span>
                      {can ? <Button size="sm" variant="outline" className={action} onClick={() => test.setSelection(x)}>Testar</Button> : <span />}
                    </div>
                  ))}
                </Group>
              )}
              {onMore && <Button variant="ghost" size="sm" className="self-start" onClick={onMore}>Ver todos os feitiços</Button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {dialog}
      {test.ui}
      <PinDialog open={picking} onOpenChange={setPicking} spells={spells} items={items} pinned={(k) => (pins ? pinned(k) : shownSpells.some((s) => spellKey(s) === k))} setPin={setPin} t={t} />
    </section>
  );
}

function Group({ title, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p data-luxo="title" className="m-0 text-xs font-semibold text-muted-foreground">{title}</p>
      {children}
    </div>
  );
}

/** Janela das estrelas: o que aparece nas ações rápidas. */
function PinDialog({ open, onOpenChange, spells, items, pinned, setPin, t }) {
  const Row = ({ k, icon: Icon, label, sub }) => {
    const on = pinned(k);
    return (
      <button type="button" aria-pressed={on} onClick={() => setPin(k, !on)} className={cn("flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm hover:bg-muted/50", on && "border-amber-500/50 bg-amber-500/5")}>
        <Icon className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
        {sub && <span className="shrink-0 text-xs text-muted-foreground">{sub}</span>}
        <Star className={cn("size-4 shrink-0", on ? "fill-amber-400 text-amber-500" : "text-muted-foreground")} />
      </button>
    );
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle>Ações rápidas</DialogTitle>
          <DialogDescription>Marque com a estrela o que aparece na Principal. As armas equipadas aparecem sempre.</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-4">
          <section className="flex flex-col gap-1.5">
            <h3 className="m-0 text-xs font-semibold text-muted-foreground">Feitiços</h3>
            {spells.length ? spells.map((s) => <Row key={spellKey(s)} k={spellKey(s)} icon={Sparkles} label={t(s.name || s.spellName)} sub={`${s.mp || 0} PM`} />) : <p className="m-0 text-sm text-muted-foreground">Nenhum feitiço.</p>}
          </section>
          <section className="flex flex-col gap-1.5">
            <h3 className="m-0 text-xs font-semibold text-muted-foreground">Itens</h3>
            {items.length ? items.map((it, i) => <Row key={`${itemKey(it)}-${i}`} k={itemKey(it)} icon={Package} label={it.name} sub={`×${it.quantity ?? 1}`} />) : <p className="m-0 text-sm text-muted-foreground">Nenhum item comum na mochila.</p>}
          </section>
          <section className="flex flex-col gap-1.5">
            <h3 className="m-0 text-xs font-semibold text-muted-foreground">Testes de atributo</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {TESTS.map((x) => <Row key={testKey(x)} k={testKey(x)} icon={Dices} label={x[0] === x[1] ? `${x[0]} dobrado` : x.join(" + ")} />)}
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
