import useDerived from "@/hooks/useDerived";
import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronsLeft, ChevronsRight, Crosshair, Dices, Feather, Flag, FlaskConical, Gem, Package, RotateCw, Search, Settings2, Shield, Shirt, Star, Sword, Swords, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { useSpend } from "@/lib/spend";
import { useLuxo } from "@/lib/look";
import { SpellTile } from "../../../libs/spellIcons";
import { useTranslate } from "../../../translation/translate";
import { getEquipment } from "../../../libs/playerEquipment";
import { spellMp } from "@/libs/spellCost";
import { weaponIcon } from "@/libs/weaponIcons";
import { useAttackRoll } from "./EquipmentPanel";
import { CastPanel } from "./PlayerSpells";
import { Hint, useAttributeTest } from "./CharacterOverview";
import { SkillGlyph, skillInfo } from "./PlayerSkills";
import SkillPrep, { canPrepare } from "./SkillPrep";
import { allItems, applyEquip, isUnarmed } from "../equipment/EquipmentInventory";
import { normalizeCustom } from "../../../libs/playerEquipment";
import { applyMoment, canTrack, isUsed, undoMoment } from "../../../libs/moments";
import { fabulaPoints, spendFabula } from "../../../libs/fabula";
import { askFabula } from "@/components/shell/ConfirmHost";
import { playSfx } from "@/lib/sfx";
import { flyGear } from "@/lib/moves";
import PotionShop, { PotionIcon } from "./PotionShop";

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
      .filter((s) => s && ["default", "gamble"].includes(s.spellType) && s.showInPlayerSheet !== false)
  );
}

/** Habilidades que se usam de propósito: as com preparo na ilha e as que têm painel próprio ficam de fora (essas vão pelas abas). */
function allSkills(player, t) {
  return (player.classes || []).flatMap((c) => {
    const own = c.isHomebrew === undefined ? true : c.isHomebrew;
    const list = (c.skills || []).filter((s) => s.currentLvl > 0).map((s) => ({ ...s, isHomebrew: own }));
    if (c.heroic?.name) list.push({ skillName: c.heroic.name, description: c.heroic.description, use: c.heroic.use, heroic: true, isHomebrew: true, currentLvl: 1 });
    return list.map((skill) => ({ key: `h:${c.name}:${skill.skillName}`, skill, cls: c.name, info: skillInfo(skill, t) })).filter((x) => canPrepare(x.skill, x.info.desc));
  });
}
const GEAR_ICON = { weapon: Sword, custom: Sword, shield: Shield, armor: Shirt, accessory: Gem };
const MOMENT_PINS = [
  { key: "m:turn", kind: "turn", name: "Novo turno", sub: "libera usos e encerra a dança" },
  { key: "m:scene", kind: "scene", name: "Fim da cena", sub: "encerra efeitos de cena" },
];
const gearKey = (e) => `e:${e.kind}:${e.item.name || ""}`;

/**
 * Ações rápidas da aba Principal (visual em abas): armas equipadas e o que a pessoa
 * fixou com a estrela (feitiços, itens e testes). Sem nada fixado, mostra os quatro
 * primeiros feitiços, com os ofensivos antes. `desk` (Principal no PC): linhas sem caixa,
 * sempre aberto e com as poções, que ali não têm os Controles. `mini`: só os ícones, cada um já fazendo
 * a ação; `onMini` é o botão de recolher e abrir a lateral. `onPrepare` avisa que um ataque ou teste vai para a
 * barra de rolagem ou para a ilha (a gaveta do celular se fecha). `places` e `onGo`: abas que dá para fixar como atalho.
 */
export default function QuickActions({ player, setPlayer, isEditMode, onMore, highlight = false, desk = false, mini = false, onMini, onPrepare, places = [], onGo }) {
  const { t } = useTranslate();
  const eq = useMemo(() => getEquipment(player), [player]);
  const d = useDerived(player);
  const { doRoll, dialog } = useAttackRoll(player, setPlayer, isEditMode, eq);
  const test = useAttributeTest(player, setPlayer, isEditMode, d);
  const [useMp] = useSpend(player.id, "mp");
  const [useIp] = useSpend(player.id, "ip");
  const [casting, setCasting] = useState(null);
  const [picking, setPicking] = useState(false);
  const [unfolded, setOpen] = useState(() => {
    try {
      return localStorage.getItem("aniq.quickActions") !== "closed";
    } catch {
      return true;
    }
  });
  const open = desk || unfolded;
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
  // O resto do que se fixa (habilidades, equipar, momentos, Fabula e abas) tem a mesma cara: ícone, nome, detalhe e botão.
  const [skillPrep, setSkillPrep] = useState(null);
  const skills = useMemo(() => allSkills(player, t), [player.classes, t]); // eslint-disable-line react-hooks/exhaustive-deps
  const gear = allItems(player).filter((e) => e.kind !== "item" && e.item.name && !isUnarmed(e));
  const gearName = (e) => t(e.kind === "custom" ? normalizeCustom(e.item).name : e.item.name) || "Item";
  const equip = (e) => {
    flyGear(e.key, true, gearName(e));
    const { next, swapped = [] } = applyEquip(player, e, true);
    setPlayer((p) => applyEquip(p, allItems(p).find((x) => x.key === e.key) || e, true).next);
    playSfx("equip");
    toast.success(`${gearName(e)} equipado${next && swapped.length ? `. Guardado: ${swapped.filter(Boolean).map((n) => t(n)).join(", ")}` : ""}`);
  };
  const moment = (m) => {
    const before = player;
    setPlayer((p) => applyMoment(p, m.kind));
    toast(`${m.name} aplicado.`, "success", 8000, { action: { label: "Desfazer", run: () => setPlayer((p) => undoMoment(p, before)) } });
  };
  const fp = fabulaPoints(player);
  const options = [
    { title: "Habilidades", rows: skills.map((x) => ({ key: x.key, art: <SkillGlyph skill={x.skill} className="size-5" />, name: x.info.name, sub: canTrack(x.info.limit) && isUsed(player, x.skill) ? "usada" : "", pinSub: x.skill.heroic ? "Heroica" : t(x.cls), label: "Preparar", run: () => (onPrepare?.(), setSkillPrep(x)) })) },
    { title: "Equipar", hint: "Aparece enquanto estiver guardado na mochila.", rows: gear.map((e) => ({ key: gearKey(e), icon: GEAR_ICON[e.kind] || Package, name: gearName(e), hide: e.item.isEquipped, label: "Equipar", run: () => equip(e) })) },
    { title: "Momentos", rows: [...MOMENT_PINS.map((m) => ({ key: m.key, icon: m.kind === "turn" ? RotateCw : Flag, name: m.name, pinSub: m.sub, label: "Aplicar", run: () => moment(m) })), { key: "f:spend", icon: Feather, name: "Ponto de Fabula", sub: `${fp}`, pinSub: "gasta 1", label: "Gastar", disabled: fp < 1, run: () => askFabula(() => setPlayer((p) => spendFabula(p))) }] },
    ...(onGo ? [{ title: "Atalhos", hint: "Abre a aba.", free: true, rows: places.map((o) => ({ key: `a:${o.key}`, icon: o.icon, name: o.label, label: "Abrir", run: () => (onPrepare?.(), onGo(o.key)) })) }] : []),
  ];
  const extras = options.map((s) => ({ ...s, rows: s.rows.filter((r) => pinned(r.key) && !r.hide) })).filter((s) => s.rows.length);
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
  const row = desk ? "grid min-h-12 grid-cols-[1.75rem_minmax(0,1fr)_auto_6.25rem] items-center [&>:first-child]:justify-self-center gap-2.5 border-t py-1.5" : "grid grid-cols-[1.75rem_minmax(0,1fr)_auto_6.25rem] items-center [&>:first-child]:justify-self-center gap-2 rounded-lg border px-2.5 py-1.5";
  const named = cn("text-sm font-medium", desk ? "line-clamp-2 break-words leading-snug" : "truncate"); // no PC o nome quebra em vez de cortar
  const Block = desk ? Divided : Group;
  const action = "w-full justify-center";
  const count = eq.weapons.length + shownSpells.length + shownItems.length + shownTests.length;
  const can = isEditMode && !!setPlayer;
  const skillIsland = skillPrep && can && <SkillPrep key={skillPrep.key} skill={skillPrep.skill} info={skillPrep.info} cls={skillPrep.cls} player={player} setPlayer={setPlayer} onClose={() => setSkillPrep(null)} />;

  const pinDialog = <PinDialog open={picking} options={options} onOpenChange={setPicking} spells={spells} items={items} pinned={(k) => (pins ? pinned(k) : shownSpells.some((s) => spellKey(s) === k))} setPin={setPin} t={t} />;
  const headButton = "grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-primary/15 hover:text-foreground";

  if (desk && mini) {
    const cell = "grid size-10 place-items-center rounded-xl outline-none transition-[background-color,scale] hover:bg-muted active:scale-95 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40";
    const group = "flex flex-col items-center gap-1 border-t py-2";
    return (
      <section data-luxo="panel" aria-label="Ações rápidas" className={cn("tw flex flex-col items-center rounded-2xl border bg-card px-1.5 pt-1.5", highlight && "ring-2 ring-primary ring-offset-2 ring-offset-background")}>
        {onMini && (
          <Hint side="left" title="Abrir as ações rápidas">
            <button type="button" onClick={onMini} aria-expanded={false} aria-label="Abrir as ações rápidas" className={cn(headButton, "mb-1.5")}><ChevronsLeft className="size-4" /></button>
          </Hint>
        )}
        {eq.weapons.length > 0 && (
          <div className={cn(group, !onMini && "border-t-0")}>
            {eq.weapons.map((w, i) => {
              const Icon = weaponIcon(w.icon) || (w.melee ? Sword : Crosshair);
              return (
                <Hint key={`${w.name}-${i}`} side="left" title={t(w.name)} lines={[can ? "Preparar ataque" : "Arma equipada"]}>
                  <button type="button" disabled={!can} onClick={() => doRoll(w)} aria-label={`Preparar ataque com ${t(w.name)}`} className={cell}><Icon className="size-5 text-primary" /></button>
                </Hint>
              );
            })}
          </div>
        )}
        {shownSpells.length > 0 && (
          <div className={group}>
            {shownSpells.map((s) => {
              const cost = spellMp(s, player).mp;
              const name = t(s.name || s.spellName);
              return (
                <Popover key={s._key} open={casting === s._key} onOpenChange={(v) => setCasting(v ? s._key : null)}>
                  <Hint side="left" title={name} lines={[cost > mpNow ? `${cost} PM (faltam ${cost - mpNow})` : `${cost} PM`]}>
                    <PopoverTrigger asChild>
                      <button type="button" disabled={!can} aria-label={`Preparar ${name}, ${cost} PM`} className={cn(cell, cost > mpNow && "opacity-45")}>
                        <SpellTile spell={s} cls={s.isMagisphere ? "Tinkerer" : s._cls} className="size-7 rounded-lg" glyph="size-4" />
                      </button>
                    </PopoverTrigger>
                  </Hint>
                  <PopoverContent side="left" align="start" sideOffset={10} className="tw max-h-[min(36rem,80dvh)] w-80 overflow-y-auto p-3">
                    <p className="m-0 mb-2 flex items-baseline justify-between gap-2 text-sm font-semibold">{name}<span className="text-xs font-normal tabular-nums text-muted-foreground">{cost} PM</span></p>
                    <CastPanel spell={s} player={player} setPlayer={setPlayer} onClose={() => setCasting(null)} useMp={useMp} useIp={useIp} />
                  </PopoverContent>
                </Popover>
              );
            })}
          </div>
        )}
        {shownItems.length > 0 && (
          <div className={group}>
            {shownItems.map((it, i) => {
              const qty = Number(it.quantity ?? 1);
              return (
                <Hint key={`${it.name}-${i}`} side="left" title={it.name} lines={[`×${qty}`, can ? "Usar um" : null]}>
                  <button type="button" disabled={!can || qty <= 0} onClick={() => consumeItem(it)} aria-label={`Usar ${it.name} (×${qty})`} className={cell}><FlaskConical className="size-5 text-emerald-600" /></button>
                </Hint>
              );
            })}
          </div>
        )}
        {shownTests.length > 0 && (
          <div className={group}>
            {shownTests.map((x) => {
              const name = x[0] === x[1] ? `${x[0]} dobrado` : x.join(" + ");
              return (
                <Hint key={testKey(x)} side="left" title={`Testar ${name}`} lines={[`d${test.sizes[x[0]]}+d${test.sizes[x[1]]}`]}>
                  {/* O dado é igual em todos: as iniciais dizem qual teste é. */}
                  <button type="button" disabled={!can} onClick={() => test.setSelection(x)} aria-label={`Testar ${name}`} className={cn(cell, "gap-0 py-1")}>
                    <Dices className="size-4 text-primary" />
                    <span className="text-[0.625rem] font-semibold leading-none text-muted-foreground">{x.map((a) => a[0] + a[1]).join("+")}</span>
                  </button>
                </Hint>
              );
            })}
          </div>
        )}
        {extras.map((s) => (
          <div key={s.title} className={group}>
            {s.rows.map((r) => {
              const Icon = r.icon;
              return (
                <Hint key={r.key} side="left" title={r.name} lines={[r.label, r.sub].filter(Boolean)}>
                  <button type="button" disabled={r.disabled || (!can && !s.free)} onClick={r.run} aria-label={`${r.label}: ${r.name}`} className={cell}>{r.art || <Icon className="size-5 text-primary" />}</button>
                </Hint>
              );
            })}
          </div>
        ))}
        {can && (
          <div className={group}>
            <PotionShop player={player} setPlayer={setPlayer} row={(p, use, short) => (
              <Hint key={p.id} side="left" title={p.name} lines={[short ? `${p.cost} PI (faltam ${short})` : `${p.cost} PI`, p.effect]}>
                <button type="button" aria-disabled={short > 0} onClick={short > 0 ? undefined : use} aria-label={`Usar ${p.name}, ${p.cost} PI`} className={cn(cell, short > 0 && "opacity-40")}><PotionIcon color={p.color} className="size-6" /></button>
              </Hint>
            )} />
          </div>
        )}
        {can && (
          <div className={cn(group, "py-1.5")}>
            <Hint side="left" title="Escolher as ações rápidas">
              <button type="button" onClick={() => setPicking(true)} aria-label="Escolher as ações rápidas" className={headButton}><Settings2 className="size-4" /></button>
            </Hint>
          </div>
        )}
        {dialog}
        {test.ui}
        {skillIsland}
        {pinDialog}
      </section>
    );
  }

  return (
    <section data-luxo="panel" className={cn("tw overflow-hidden rounded-2xl border bg-card transition-shadow", !desk && "border-primary/30", highlight && "ring-2 ring-primary ring-offset-2 ring-offset-background")}>
      <div data-luxo="head" className={cn("flex items-center", !desk && "bg-primary/10", !desk && open && "border-b border-primary/20", luxo && "dark")}>
        {desk ? <h2 className="m-0 flex-1 px-4 pt-3 pb-2 text-base font-semibold">Ações rápidas</h2> : <button type="button" onClick={toggle} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 px-4 py-2.5 text-left hover:bg-primary/15">
          <Zap className="size-4 text-primary" />
          <h2 className="m-0 flex-1 text-sm font-semibold">Ações rápidas</h2>
          {!open && <span className="text-xs tabular-nums text-muted-foreground">{count}</span>}
          <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
        </button>}
        {can && open && (
          <button type="button" onClick={() => setPicking(true)} aria-label="Escolher as ações rápidas" title="Escolher as ações rápidas" className={cn(headButton, !onMini && "mr-2")}>
            <Settings2 className="size-4" />
          </button>
        )}
        {desk && onMini && (
          <button type="button" onClick={onMini} aria-expanded aria-label="Recolher a lateral" title="Recolher: só os ícones" className={cn(headButton, "mr-2")}><ChevronsRight className="size-4" /></button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} className="overflow-hidden">
            <div className={desk ? "px-4 pb-2" : "flex flex-col gap-3 p-3"}>
              <Block title="Armas">
                {eq.weapons.map((w, i) => {
                  const Icon = weaponIcon(w.icon) || (w.melee ? Sword : Crosshair);
                  return (
                    <div key={`${w.name}-${i}`} data-luxo="row" className={row}>
                      <Icon className="size-4 text-primary" />
                      <span className={named} title={t(w.name)}>{t(w.name)}</span>
                      <span />
                      {can ? <Button size="sm" className={action} onClick={() => (onPrepare?.(), doRoll(w))} aria-label={`Preparar ataque com ${t(w.name)}`}><Swords /> Preparar</Button> : <span />}
                    </div>
                  );
                })}
              </Block>
              {shownSpells.length > 0 && (
                <Block title="Feitiços">
                  {shownSpells.map((s) => {
                    const cost = spellMp(s, player).mp;
                    const short = cost > mpNow;
                    return (
                      <div key={s._key} data-luxo="row" data-island-host={onPrepare ? "" : undefined} className={desk ? "border-t" : "overflow-hidden rounded-lg border"}>
                        <div className={cn(row, "rounded-none border-0")}>
                          <SpellTile spell={s} cls={s.isMagisphere ? "Tinkerer" : s._cls} className="size-7 rounded-lg" glyph="size-4" />
                          <span className={named} title={t(s.name || s.spellName)}>{t(s.name || s.spellName)}</span>
                          <span className="text-right text-xs tabular-nums text-muted-foreground">{cost} PM</span>
                          {can ? (
                            <Button size="sm" className={cn(action, short && "text-amber-700 dark:text-amber-300")} variant={casting === s._key ? "secondary" : "outline"} onClick={() => setCasting(casting === s._key ? null : s._key)} title={short ? `Faltam ${cost - mpNow} PM` : undefined}>
                              {short ? `Faltam ${cost - mpNow}` : casting === s._key ? "Fechar" : "Preparar"}
                            </Button>
                          ) : <span />}
                        </div>
                        {casting === s._key && <div className="border-t p-2"><CastPanel spell={s} player={player} setPlayer={setPlayer} onClose={() => setCasting(null)} useMp={useMp} useIp={useIp} /></div>}
                      </div>
                    );
                  })}
                </Block>
              )}
              {shownItems.length > 0 && (
                <Block title="Itens">
                  {shownItems.map((it, i) => {
                    const qty = Number(it.quantity ?? 1);
                    return (
                      <div key={`${it.name}-${i}`} data-luxo="row" className={row}>
                        <FlaskConical className="size-4 text-emerald-600" />
                        <span className={named} title={it.name}>{it.name}</span>
                        <span className="text-right text-xs tabular-nums text-muted-foreground">×{qty}</span>
                        {can ? <Button size="sm" variant="outline" className={action} disabled={qty <= 0} onClick={() => consumeItem(it)}>Usar</Button> : <span />}
                      </div>
                    );
                  })}
                </Block>
              )}
              {shownTests.length > 0 && (
                <Block title="Testes">
                  {shownTests.map((x) => (
                    <div key={testKey(x)} data-luxo="row" className={row}>
                      <Dices className="size-4 text-primary" />
                      <span className={named}>{x[0] === x[1] ? `${x[0]} dobrado` : x.join(" + ")}</span>
                      <span className="text-right text-xs tabular-nums text-muted-foreground">d{test.sizes[x[0]]}+d{test.sizes[x[1]]}</span>
                      {can ? <Button size="sm" variant="outline" className={action} onClick={() => (onPrepare?.(), test.setSelection(x))}>Testar</Button> : <span />}
                    </div>
                  ))}
                </Block>
              )}
              {extras.map((s) => (
                <Block key={s.title} title={s.title}>
                  {s.rows.map((r) => {
                    const Icon = r.icon;
                    return (
                      <div key={r.key} data-luxo="row" className={row}>
                        {r.art || <Icon className="size-4 text-primary" />}
                        <span className={named} title={r.name}>{r.name}</span>
                        <span className="text-right text-xs tabular-nums text-muted-foreground">{r.sub}</span>
                        {can || s.free ? <Button size="sm" variant="outline" className={action} disabled={r.disabled} onClick={r.run} aria-label={`${r.label}: ${r.name}`}>{r.label}</Button> : <span />}
                      </div>
                    );
                  })}
                </Block>
              ))}
              {desk && can && (
                <Block title="Poções">
                  <PotionShop player={player} setPlayer={setPlayer} row={(p, use, short) => (
                    <div key={p.id} data-luxo="row" className={row}>
                      <PotionIcon color={p.color} className="size-5" />
                      <span className={named} title={p.effect}>{p.name}</span>
                      <span className="text-right text-xs tabular-nums text-muted-foreground">{p.cost} PI</span>
                      <Button size="sm" variant="outline" className={action} disabled={short > 0} onClick={() => (onPrepare?.(), use())}>{short ? `Faltam ${short}` : "Usar"}</Button>
                    </div>
                  )} />
                </Block>
              )}
              {onMore && !desk && <Button variant="ghost" size="sm" className="self-start" onClick={onMore}>Ver todos os feitiços</Button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {dialog}
      {test.ui}
      {skillIsland}
      {pinDialog}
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

/** No PC: nome da categoria com um fio ao lado; a primeira linha dispensa a borda de cima. */
function Divided({ title, children }) {
  return (
    <div className="[&>*:nth-child(2)]:border-t-0">
      <h3 data-luxo="title" className="m-0 flex items-center gap-2.5 pt-2 text-xs font-medium text-muted-foreground after:h-px after:flex-1 after:bg-border">{title}</h3>
      {children}
    </div>
  );
}

/** Janela das estrelas: o que aparece nas ações rápidas. */
function PinDialog({ open, onOpenChange, spells, items, options = [], pinned, setPin, t }) {
  const [q, setQ] = useState("");
  const plain = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const hit = (name) => plain(name).includes(plain(q.trim()));
  const shownSpells = spells.filter((s) => hit(t(s.name || s.spellName)));
  const shownItems = items.filter((it) => hit(it.name));
  const shownTests = TESTS.filter((x) => hit(x.join(" + ")) || hit("teste de atributo"));
  const shownOptions = options.map((o) => ({ ...o, rows: o.rows.filter((r) => hit(r.name)) })).filter((o) => o.rows.length);
  const Row = ({ k, icon: Icon, art, label, sub }) => {
    const on = pinned(k);
    return (
      <button type="button" aria-pressed={on} onClick={() => setPin(k, !on)} className={cn("flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm hover:bg-muted/50", on && "border-amber-500/50 bg-amber-500/5")}>
        {art || <Icon className="size-4 shrink-0 text-muted-foreground" />}
        <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
        {sub && <span className="shrink-0 text-xs text-muted-foreground">{sub}</span>}
        <Star className={cn("size-4 shrink-0", on ? "fill-amber-400 text-amber-500" : "text-muted-foreground")} />
      </button>
    );
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onOpenAutoFocus={(e) => window.matchMedia("(pointer: coarse)").matches && e.preventDefault()} className="tw flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle>Ações rápidas</DialogTitle>
          <DialogDescription>Marque com a estrela o que aparece nas Ações rápidas. As armas em uso e as poções aparecem sempre.</DialogDescription>
        </DialogHeader>
        <div className="border-b px-4 py-3">
          <label className="flex h-10 items-center gap-2 rounded-lg border bg-background px-3 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/40">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar ação" aria-label="Buscar ação" className="min-w-0 flex-1 bg-transparent text-sm outline-none max-sm:text-base" />
          </label>
        </div>
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-4">
          {!shownSpells.length && !shownItems.length && !shownTests.length && !shownOptions.length && <p className="m-0 py-6 text-center text-sm text-muted-foreground">Nada com esse nome.</p>}
          {(shownSpells.length > 0 || !q) && (
            <section className="flex flex-col gap-1.5">
              <h3 className="m-0 text-xs font-semibold text-muted-foreground">Feitiços</h3>
              {shownSpells.length ? shownSpells.map((s) => <Row key={s._key} k={spellKey(s)} art={<SpellTile spell={s} cls={s.isMagisphere ? "Tinkerer" : s._cls} className="size-6 rounded-md" glyph="size-4" />} label={t(s.name || s.spellName)} sub={`${s.mp || 0} PM`} />) : <p className="m-0 text-sm text-muted-foreground">Nenhum feitiço.</p>}
            </section>
          )}
          {shownOptions.map((o) => (
            <section key={o.title} className="flex flex-col gap-1.5">
              <h3 className="m-0 text-xs font-semibold text-muted-foreground">{o.title}{o.hint && <span className="ml-1.5 font-normal">{o.hint}</span>}</h3>
              {o.rows.map((r, i) => <Row key={`${r.key}-${i}`} k={r.key} art={r.art} icon={r.icon} label={r.name} sub={r.pinSub} />)}
            </section>
          ))}
          {(shownItems.length > 0 || !q) && (
            <section className="flex flex-col gap-1.5">
              <h3 className="m-0 text-xs font-semibold text-muted-foreground">Itens</h3>
              {shownItems.length ? shownItems.map((it, i) => <Row key={`${itemKey(it)}-${i}`} k={itemKey(it)} icon={Package} label={it.name} sub={`×${it.quantity ?? 1}`} />) : <p className="m-0 text-sm text-muted-foreground">Nenhum item comum na mochila.</p>}
            </section>
          )}
          {shownTests.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="m-0 text-xs font-semibold text-muted-foreground">Testes de atributo</h3>
              <div className="grid grid-cols-2 gap-1.5">
                {shownTests.map((x) => <Row key={testKey(x)} k={testKey(x)} icon={Dices} label={x[0] === x[1] ? `${x[0]} dobrado` : x.join(" + ")} />)}
              </div>
            </section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
