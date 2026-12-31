// "Iniciar confronto": tudo o que o combate precisa numa janela só, antes de começar. Nada muda até confirmar.
import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, Eye, EyeOff, Minus, Plus, Search, Settings2, Skull, Swords, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { npcLabel } from "@/libs/combat";
import { CombatSettingsBody } from "./SettingsDialog";

const Face = ({ img, name, npc }) => (
  <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-xs font-bold text-muted-foreground">
    {img ? <img src={img} alt="" className="size-full object-cover" /> : npc ? <Skull className="size-4" /> : (name || "?").trim()[0]?.toUpperCase()}
  </span>
);
const Part = ({ title, hint, children }) => (
  <section aria-label={title} className="flex flex-col gap-2 border-t pt-4 first:border-t-0 first:pt-0">
    <h3 className="m-0 text-sm font-semibold">{title}{hint && <span className="ml-1.5 text-xs font-normal text-muted-foreground">{hint}</span>}</h3>
    {children}
  </section>
);
const Row = ({ label, checked, onChange }) => (
  <label className="flex min-h-10 items-center justify-between gap-3 text-sm">{label}<Switch checked={checked} onCheckedChange={onChange} aria-label={label} /></label>
);
const START = { q: "", add: {}, drop: [], veiled: [], out: [], first: "pc", surprise: false, place: true };

/**
 * `foes`: os NPCs que já estão aqui; `library`: todos os NPCs do mestre; `party`: [{ id, name, img }];
 * `live`: { showHp, showConds } com a mesa aberta; `map`: há mapa na tela; `canTest`: dá para pedir a Iniciativa.
 * onStart({ add: { npcId: n }, drop, veiled, out, first: "pc" | "npc" | "test", surprise, place, showHp, showConds })
 */
export default function StartFightDialog({ open, onClose, foes, library, party, live, map, canTest, canSurprise, max, sides, onStart }) {
  const [s, setS] = useState(START);
  const [more, setMore] = useState(false);
  const set = (patch) => setS((x) => ({ ...x, ...patch }));
  const flip = (k, id) => setS((x) => ({ ...x, [k]: x[k].includes(id) ? x[k].filter((y) => y !== id) : [...x[k], id] }));
  useEffect(() => {
    if (open) (setS({ ...START, showHp: !!live?.showHp, showConds: live?.showConds !== false }), setMore(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const here = foes.filter((n) => !s.drop.includes(n.combatId));
  const fresh = Object.entries(s.add).map(([id, n]) => ({ npc: library.find((x) => x.id === id), n })).filter((x) => x.npc);
  const total = here.length + fresh.reduce((t, x) => t + x.n, 0);
  const qty = (id, by) => {
    const n = (s.add[id] || 0) + by;
    if (by > 0 && total >= max) return;
    set({ add: n > 0 ? { ...s.add, [id]: n } : Object.fromEntries(Object.entries(s.add).filter(([k]) => k !== id)) });
  };
  const term = s.q.trim().toLowerCase();
  const found = useMemo(() => library.filter((n) => !term || String(n.name || "").toLowerCase().includes(term)).sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "pt-BR")).slice(0, 40), [library, term]);
  const fighters = party.length - s.out.length;
  const ok = total > 0 && (fighters > 0 || !party.length);
  const eye = (key, name) => {
    const off = s.veiled.includes(key);
    return <Button size="icon-sm" variant="ghost" aria-pressed={off} aria-label={off ? `Mostrar ${name} à mesa ao começar` : `Começar com ${name} escondido`} title={off ? "Começa escondido da mesa" : "A mesa vê ao começar"} onClick={() => flip("veiled", key)}>{off ? <EyeOff className="text-amber-600 dark:text-amber-300" /> : <Eye />}</Button>;
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[92dvh] flex-col gap-0 p-0 sm:max-w-xl">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><Swords className="size-5 text-primary" /> Iniciar confronto</DialogTitle>
          <DialogDescription>A mesa só vê o combate depois que você confirmar.</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
          <Part title="Adversários" hint={total ? `${total} ${total === 1 ? "escolhido" : "escolhidos"}` : "escolha pelo menos um"}>
            {total > 0 && (
              <ul className="m-0 flex list-none flex-col divide-y rounded-xl border p-0">
                {here.map((n) => (
                  <li key={n.combatId} className="flex items-center gap-2 p-1.5">
                    <Face img={n.imgurl} npc /> <span className="min-w-0 flex-1 truncate text-sm font-medium">{npcLabel(n)}</span>
                    {live && eye(n.combatId, npcLabel(n))}
                    <Button size="icon-sm" variant="ghost" aria-label={`Tirar ${npcLabel(n)} do combate`} title="Tirar do combate" onClick={() => flip("drop", n.combatId)}><X /></Button>
                  </li>
                ))}
                {fresh.map(({ npc, n }) => (
                  <li key={npc.id} className="flex items-center gap-2 p-1.5">
                    <Face img={npc.imgurl} npc /> <span className="min-w-0 flex-1 truncate text-sm font-medium">{npc.name || "Sem nome"}</span>
                    {live && eye(npc.id, npc.name)}
                    <Button size="icon-sm" variant="ghost" aria-label={`Menos um ${npc.name}`} onClick={() => qty(npc.id, -1)}><Minus /></Button>
                    <span className="w-5 text-center text-sm font-semibold tabular-nums">{n}</span>
                    <Button size="icon-sm" variant="ghost" aria-label={`Mais um ${npc.name}`} disabled={total >= max} onClick={() => qty(npc.id, 1)}><Plus /></Button>
                  </li>
                ))}
              </ul>
            )}
            {library.length ? (
              <>
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={s.q} onChange={(e) => set({ q: e.target.value })} placeholder="Procurar nos seus NPCs" aria-label="Procurar NPC" className="pl-8" />
                </label>
                <ul className="m-0 grid max-h-44 list-none gap-1 overflow-y-auto p-0 sm:grid-cols-2">
                  {found.map((n) => (
                    <li key={n.id}>
                      <button type="button" disabled={total >= max} onClick={() => qty(n.id, 1)} aria-label={`Pôr ${n.name} no combate`} className="flex w-full items-center gap-2 rounded-lg p-1 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">
                        <Face img={n.imgurl} npc /> <span className="min-w-0 flex-1"><span className="block truncate text-sm">{n.name || "Sem nome"}</span><span className="block text-[0.6875rem] text-muted-foreground">Nível {n.lvl || 5}</span></span> <Plus className="mr-1 size-4 shrink-0 text-muted-foreground" />
                      </button>
                    </li>
                  ))}
                  {!found.length && <li className="py-2 text-sm text-muted-foreground">Nenhum NPC com esse nome.</li>}
                </ul>
              </>
            ) : <p className="m-0 text-sm text-muted-foreground">Você ainda não tem NPCs. Crie um na página NPCs.</p>}
          </Part>
          {party.length > 0 && (
            <Part title="Quem luta" hint="quem fica de fora continua no mapa">
              <div className="flex flex-wrap gap-1.5">
                {party.map((m) => {
                  const on = !s.out.includes(m.id);
                  return <button key={m.id} type="button" aria-pressed={on} onClick={() => flip("out", m.id)} className={cn("flex min-h-11 max-w-56 items-center gap-2 rounded-xl border p-1 pr-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "opacity-55")}><Face img={m.img} name={m.name} /> <span className="truncate">{m.name}</span></button>;
                })}
              </div>
            </Part>
          )}
          <Part title="Quem começa">
            <div role="radiogroup" aria-label="Quem começa" className="grid gap-1.5 sm:grid-cols-3">
              {[["pc", sides.pc], ["npc", sides.npc], ...(canTest ? [["test", "Teste de Iniciativa"]] : [])].map(([v, label]) => (
                <button key={v} type="button" role="radio" aria-checked={s.first === v} onClick={() => set({ first: v })} className={cn("min-h-11 truncate rounded-xl border px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", s.first === v ? "border-primary bg-primary/10" : "hover:bg-accent")}>{label}</button>
              ))}
            </div>
            {canSurprise && s.first !== "test" && <Row label="Rodada surpresa: só esse lado age primeiro" checked={s.surprise} onChange={(v) => set({ surprise: v })} />}
          </Part>
          <Part title="Opções">
            {map && <Row label="Pôr no mapa quem ainda está fora" checked={s.place} onChange={(v) => set({ place: v })} />}
            {live && <Row label="A mesa vê PV e PM dos adversários" checked={!!s.showHp} onChange={(v) => set({ showHp: v })} />}
            {live && <Row label="A mesa vê as condições dos adversários" checked={!!s.showConds} onChange={(v) => set({ showConds: v })} />}
            <div className={cn("rounded-xl border", more && "bg-card")}>
              <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Settings2 className="size-4 text-muted-foreground" /> <span className="flex-1">Configurações do combate</span> <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", more && "rotate-180")} />
              </button>
              {more && <div className="flex flex-col gap-3 border-t p-3"><CombatSettingsBody /></div>}
            </div>
          </Part>
        </div>
        <DialogFooter className="border-t px-5 py-3">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button disabled={!ok} title={ok ? undefined : "Escolha pelo menos um adversário e um personagem"} onClick={() => (onClose(), onStart(s))}><Swords /> Começar o combate</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
