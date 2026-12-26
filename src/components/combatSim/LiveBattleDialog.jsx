import React, { useEffect, useState } from "react";
import { HoldButton } from "@/components/ui/fx-buttons";
import { Eye, EyeOff, Radio, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { appUrl } from "@/lib/appUrl";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { npcLabel } from "../../libs/combat";
import { Field, NativeSelect } from "../npc/forms/NpcBasicsForm";
import { Toggle } from "../player/equipment/GearEditor";

function Row({ shown, label, onClick }) {
  const Icon = shown ? Eye : EyeOff;
  return (
    <button type="button" aria-pressed={shown} onClick={onClick} className="flex min-h-10 w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm hover:bg-muted/50">
      <Icon className={cn("size-4 shrink-0", shown ? "text-primary" : "text-muted-foreground")} />
      <span className={cn("min-w-0 flex-1 break-words", !shown && "text-muted-foreground")}>{label}</span>
      <span className="shrink-0 text-xs text-muted-foreground">{shown ? "Aparece" : "Escondido"}</span>
    </button>
  );
}

/** Abrir o combate para os jogadores do grupo e escolher o que eles veem. */
export default function LiveBattleDialog({ open, onClose, enc, npcs, busy, onOpen, onChange, onEnd, onToggleNpc, onToggleClock }) {
  const { groups, loaded } = useGroups();
  const mine = groups.filter((g) => g.isOwner);
  const live = enc.live;
  const [draft, setDraft] = useState({});
  useEffect(() => {
    if (open && !live) {
      // O que foi escolhido ao criar o encontro (enc.liveDefaults) vale como ponto de partida.
      const d = enc.liveDefaults || {};
      setDraft({ title: d.title || enc.name || "Combate", showHp: !!d.showHp, showConds: d.showConds !== false, groupId: d.groupId || enc.party?.[0]?.groupId || "" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, !live]);
  const v = live || { ...draft, groupId: mine.some((g) => g.id === draft.groupId) ? draft.groupId : mine[0]?.id };
  const set = (patch) => (live ? onChange({ ...live, ...patch }) : setDraft((d) => ({ ...d, ...patch })));
  const players = (enc.party || []).filter((m) => m.groupId === v.groupId).length;
  const group = mine.find((g) => g.id === v.groupId);
  const none = !GROUPS_AVAILABLE || (loaded && !mine.length && !live);
  return (
    <Dialog open={open} onOpenChange={(x) => !x && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{live ? "Combate aberto para a mesa" : "Abrir para a mesa"}</DialogTitle>
          <DialogDescription>
            {live ? "Os jogadores veem cada mudança em poucos segundos." : "Os jogadores da mesa acompanham a luta pelo celular ou computador deles. Só você controla."}
          </DialogDescription>
        </DialogHeader>
        {none ? (
          <p className="m-0 rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
            {GROUPS_AVAILABLE ? "Você precisa ser o mestre de uma mesa. Crie uma em Mesas e convide os jogadores." : "Entre com uma conta para usar mesas e abrir o combate para os jogadores."}
          </p>
        ) : (
          <>
            {!live && mine.length > 1 && (
              <Field label="Mesa">
                <NativeSelect value={v.groupId || ""} onChange={(groupId) => set({ groupId })}>
                  {mine.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </NativeSelect>
              </Field>
            )}
            <Field label="Título que os jogadores veem">
              <Input value={v.title || ""} maxLength={80} onChange={(e) => set({ title: e.target.value })} placeholder="Combate" />
            </Field>
            <p className="m-0 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Users className="size-3.5 shrink-0" />
              {group ? `${group.name}: ` : ""}
              {players ? `${players} ${players === 1 ? "personagem" : "personagens"} na luta.` : "nenhum personagem na luta. Adicione em Jogadores, na tela do combate."}
            </p>
            <div className="flex flex-col gap-1.5">
              <Toggle checked={!!v.showHp} onChange={(showHp) => set({ showHp })} label="Mostrar PV e PM dos NPCs" />
              <Toggle checked={v.showConds !== false} onChange={(showConds) => set({ showConds })} label="Mostrar as condições e mudanças de atributo dos NPCs" />
              {!v.showHp && <p className="m-0 text-xs text-muted-foreground">Sem isso, os jogadores veem só Ileso, Ferido, Em crise ou Caído. Um Estudo bem-sucedido mostra os PV e PM daquele momento.</p>}
            </div>
            {npcs.some((n) => n.id) && (
              <div className="flex flex-col gap-1.5">
                <p className="m-0 text-xs font-medium text-muted-foreground">NPCs: toque para esconder ou mostrar</p>
                <div className="divide-y overflow-hidden rounded-xl border">
                  {npcs.filter((n) => n.id).map((n) => <Row key={n.combatId} shown={!n.combatStats.hidden} label={npcLabel(n)} onClick={() => onToggleNpc(n)} />)}
                </div>
              </div>
            )}
            {enc.clocks?.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <p className="m-0 text-xs font-medium text-muted-foreground">Relógios</p>
                <div className="divide-y overflow-hidden rounded-xl border">
                  {enc.clocks.map((c, i) => <Row key={i} shown={!!c.public} label={c.name} onClick={() => onToggleClock(i)} />)}
                </div>
              </div>
            )}
            <DialogFooter className="gap-2">
              {live ? (
                <>
                  <HoldButton variant="outline" className="text-destructive" disabled={busy} onConfirm={onEnd} title="Segure para encerrar: o combate sai da tela dos jogadores e continua salvo para você">Segure para encerrar</HoldButton>
                  <Button variant="outline" onClick={() => window.open(appUrl(`/battle/${live.groupId}`), "_blank")}>Ver como fica</Button>
                  <Button onClick={onClose}>Pronto</Button>
                </>
              ) : (
                <Button disabled={busy || !v.groupId} onClick={() => onOpen({ groupId: v.groupId, title: (v.title || "").trim() || "Combate", showHp: !!v.showHp, showConds: v.showConds !== false })}>
                  <Radio /> {busy ? "Abrindo…" : "Abrir agora"}
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
