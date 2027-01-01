import React, { useState } from "react";
import { FlaskConical, History, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import InlineMd from "../../shell/InlineMd";
import { DamageChips } from "../spells/TinkererParts";
import { mixColor } from "../../../libs/alchemyLook";
import AllyPicker, { SELF_ID, applyToTargets, useGroupAllies } from "./AllyPicker";

const MAX = 12;
const plain = (x) => String(x || "").replace(/\*\*/g, "").replace(/[【】]/g, "").trim();

/** Põe a mistura no histórico; a mesma rolagem com outros dados troca a entrada, sem repetir. */
export function addMix(log, mix) {
  const list = log || [];
  const was = list.find((m) => m.id === mix.id);
  if (was) return list.map((m) => (m.id === mix.id ? { ...m, ...mix } : m));
  return [...list, { ...mix, at: Date.now() }].slice(-MAX);
}

/** Até quando vale, pelo texto da poção (para o efeito sair sozinho do aliado). */
function durationOf(text) {
  if (/fim da (pr[óo]xima )?cena/i.test(text)) return "Cena";
  if (/pr[óo]ximo turno/i.test(text)) return "Até o início do próximo turno";
  return "Instantânea";
}

/** Aplica a poção em quem foi escolhido e anota no histórico. */
export async function sendMix({ mix, ids, allies, player, setPlayer, note = "" }) {
  const text = `${plain(mix.target)} ${plain(mix.effect)}${note}`.trim();
  const sent = await applyToTargets({ allies, ids, setPlayer, from: player, kind: "other", effect: { title: `Poção ${mix.mix}`, text: text.slice(0, 780), duration: durationOf(text), fromName: player.name || "Inventor", source: "potion" } });
  const others = ids.filter((x) => x !== SELF_ID);
  const names = [...(ids.includes(SELF_ID) ? ["você"] : []), ...(sent === others.length ? allies.filter((a) => others.includes(a.id)).map((a) => a.name) : [])];
  markSent(setPlayer, mix.id, names);
}
export const markSent = (setPlayer, id, names) =>
  names.length && setPlayer((p) => ({ ...p, alchemyLog: (p.alchemyLog || []).map((m) => (m.id === id ? { ...m, sent: [...new Set([...(m.sent || []), ...names])] } : m)) }));

function Entry({ mix, allies, player, setPlayer }) {
  const [open, setOpen] = useState(false);
  const [ids, setIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const patch = (fn) => setPlayer((p) => ({ ...p, alchemyLog: fn(p.alchemyLog || []) }));
  const send = async () => {
    setBusy(true);
    await sendMix({ mix, ids, allies, player, setPlayer });
    setBusy(false);
    setIds([]);
    setOpen(false);
  };
  return (
    <li className="flex list-none flex-col gap-2 rounded-lg border bg-background/60 p-2.5 text-sm">
      <div className="flex flex-wrap items-start gap-2">
        <FlaskConical className="mt-0.5 size-4 shrink-0" style={{ color: mixColor(mix.target, mix.effect) }} />
        <div className="min-w-40 flex-1">
          <p className="m-0 text-xs text-muted-foreground">Mistura {mix.mix} · {new Date(mix.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}{mix.sent?.length ? ` · enviada a ${mix.sent.join(", ")}` : ""}</p>
          <p className="m-0"><b><InlineMd>{mix.target}</InlineMd></b> <InlineMd>{mix.effect}</InlineMd></p>
          <DamageChips text={mix.effect} className="mt-1" />
        </div>
        {setPlayer && (
          <span className="ml-auto flex gap-1">
            <Button size="sm" variant={open ? "secondary" : "outline"} aria-expanded={open} onClick={() => setOpen(!open)}><Send /> Enviar</Button>
            <Button size="icon-sm" variant="ghost" aria-label="Tirar do histórico" title="Tirar do histórico" onClick={() => patch((l) => l.filter((m) => m.id !== mix.id))}><Trash2 /></Button>
          </span>
        )}
      </div>
      {open && (
        <div className="flex flex-wrap items-center gap-2 border-t border-dashed pt-2">
          <AllyPicker allies={allies} selected={ids} onChange={setIds} label="Para" self={{ img: player.info?.imgurl }} />
          <Button size="sm" className="ml-auto" disabled={busy || !ids.length} onClick={send}>{busy ? "Enviando…" : "Aplicar poção"}</Button>
          {!allies.length && <p className="m-0 basis-full text-xs text-muted-foreground">Para enviar a outra pessoa, o personagem precisa estar numa mesa.</p>}
        </div>
      )}
    </li>
  );
}

/** Misturas criadas nesta cena, para reler ou mandar a um aliado. Some no fim da cena. */
export default function AlchemyLog({ player, setPlayer }) {
  const allies = useGroupAllies(player.id);
  const log = player.alchemyLog || [];
  if (!log.length) return null;
  return (
    <section aria-label="Misturas criadas" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 flex items-center gap-1.5 text-xs font-semibold"><History className="size-3.5 text-muted-foreground" /> Misturas criadas ({log.length}) <span className="font-normal text-muted-foreground">· até o fim da cena</span></p>
        {setPlayer && <Button size="sm" variant="ghost" className="h-7 text-xs text-muted-foreground" onClick={() => setPlayer((p) => ({ ...p, alchemyLog: [] }))}>Limpar</Button>}
      </div>
      <ul className="m-0 flex flex-col gap-1.5 p-0">
        {[...log].reverse().map((m) => <Entry key={m.id} mix={m} allies={allies} player={player} setPlayer={setPlayer} />)}
      </ul>
    </section>
  );
}
