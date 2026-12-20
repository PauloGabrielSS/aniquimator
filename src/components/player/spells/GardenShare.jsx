import React, { useEffect, useMemo, useState } from "react";
import { Send, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@local-db/auth";
import { addGroupEffect, removeGroupEffect, useGroups } from "@local-db/groups";
import { simulating } from "@local-db/simulation";
import { GARDEN, WHILE } from "../../../libs/gardenShare";
import AllyPicker, { applyToAllies, useGroupAllies } from "../playerSheet/AllyPicker";

const busy = new Set(); // efeitos já sendo trocados (o jardim pode estar em dois lugares da tela)

/** O que este personagem já enviou do jardim. */
function useSent(player) {
  const { groups } = useGroups();
  const uid = getCurrentUser()?.uid;
  return useMemo(
    () => (groups || []).flatMap((g) => (g.effects || []).filter((e) => e.fromUid === uid && e.fromName === player?.name && String(e.title).startsWith(GARDEN)).map((e) => ({ ...e, groupId: g.id }))),
    [groups, uid, player?.name]
  );
}

/**
 * Manda o efeito atual do jardim para a mesa. O que dura enquanto a magissemente
 * está plantada acompanha o jardim: troca quando o relógio avança e sai com ela.
 */
export default function GardenShare({ player, name, effect }) {
  const groupAllies = useGroupAllies(player?.id);
  const sent = useSent(player);
  const title = `${GARDEN}${name}`.slice(0, 80);
  const texts = effect?.options.map((o) => o.text) || [];
  const key = `${title}|${effect?.when}|${texts.join("|")}`;
  const people = effect?.who === "enemies" ? groupAllies.filter((a) => a.npc) : groupAllies;
  // "Cada aliado": já vem com os personagens marcados. NPCs e alvo único, a pessoa escolhe.
  const all = effect && !effect.one && effect.who === "allies" ? groupAllies.filter((a) => !a.npc).map((a) => a.id) : [];
  const [picked, setPicked] = useState({ key: "", ids: [], option: 0 });
  const now = picked.key === key ? picked : { key, ids: all, option: 0 };
  const [sending, setSending] = useState(false);

  const lasting = sent.filter((e) => e.duration === WHILE);
  const valid = (e) => effect?.when === "while" && e.title === title && texts.includes(e.text);
  const stale = lasting.filter((e) => !valid(e));
  const staleKey = stale.map((e) => e.id).join();
  useEffect(() => {
    const list = stale.filter((e) => !busy.has(e.id));
    if (!list.length || simulating()) return;
    list.forEach((e) => busy.add(e.id));
    // O novo também dura e vale para aliados, sem nada a escolher: passa para as mesmas pessoas.
    const next = effect?.when === "while" && effect.who === "allies" && effect.options.length === 1 ? effect.options[0].text : null;
    (async () => {
      try {
        for (const e of list) {
          await removeGroupEffect(e.groupId, e.id);
          if (next) await addGroupEffect(e.groupId, { title, text: next, duration: WHILE, fromName: player.name, targetId: e.targetId });
        }
        toast(`${next ? "Efeito do jardim trocado" : "O efeito do jardim acabou"} para ${list.map((e) => e.targetName).join(", ")}`);
      } catch {
        list.forEach((e) => busy.delete(e.id)); // sem conexão: tenta de novo quando os grupos atualizarem
      }
    })();
  }, [staleKey, key]); // eslint-disable-line react-hooks/exhaustive-deps

  const active = lasting.filter(valid);
  if (!effect || !groupAllies.length) return null;
  if (effect.who === "self") return <p className="m-0 text-xs text-muted-foreground">Nesta seção o efeito é só seu: não há o que enviar para a mesa.</p>;
  if (!people.length) return <p className="m-0 text-xs text-muted-foreground">Este efeito é em inimigos. Para enviar, o mestre precisa mostrar o NPC na mesa.</p>;

  const set = (patch) => setPicked({ ...now, ...patch });
  const send = async () => {
    setSending(true);
    try {
      const { text } = effect.options[now.option];
      // O mesmo efeito de novo no mesmo alvo substitui o anterior.
      for (const e of sent.filter((x) => now.ids.includes(x.targetId) && x.duration === effect.duration && x.title === title)) {
        busy.add(e.id);
        await removeGroupEffect(e.groupId, e.id);
      }
      await applyToAllies(people, now.ids, { title, text, duration: effect.duration, fromName: player.name || "Floralista" });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSending(false);
    }
  };
  const takeBack = async () => {
    setSending(true);
    try {
      for (const e of active) {
        busy.add(e.id);
        await removeGroupEffect(e.groupId, e.id);
      }
      toast.success("Efeito retirado da mesa");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div role="group" aria-label="Enviar efeito do jardim" className="flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-2.5">
      {effect.options.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-medium text-muted-foreground">Tipo de dano:</span>
          {effect.options.map((o, i) => (
            <button key={o.label} type="button" aria-pressed={now.option === i} onClick={() => set({ option: i })} className={cn("rounded-full border px-2.5 py-1 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", now.option === i ? "border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200" : "hover:bg-muted")}>{o.label}</button>
          ))}
        </div>
      )}
      <AllyPicker allies={people} selected={now.ids} onChange={(ids) => set({ ids })} max={effect.one ? 1 : undefined} label={effect.who === "enemies" ? "Inimigos" : "Enviar para"} />
      <p className="m-0 text-xs text-muted-foreground">Quem recebe lê: <span className="text-foreground">{effect.options[now.option].text}</span></p>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={sending || !now.ids.length} onClick={send}><Send /> {sending ? "Enviando…" : "Enviar efeito"}</Button>
        {active.length > 0 && (
          <>
            <span className="min-w-0 text-xs text-muted-foreground">Valendo em {active.map((e) => e.targetName).join(", ")}</span>
            <Button size="sm" variant="ghost" disabled={sending} onClick={takeBack}><Undo2 /> Retirar</Button>
          </>
        )}
      </div>
    </div>
  );
}
