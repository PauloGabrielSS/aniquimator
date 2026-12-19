import React, { useState } from "react";
import { HandCoins, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { chatAllowed, sendChat } from "@local-db/groups";
import { simulating } from "@local-db/simulation";
import { ruleOn, useTableRules } from "../../../libs/tableRules";

/** Regra opcional Sucesso custoso: propõe à mesa o preço para passar num teste que falhou. */
export default function SuccessCost({ player, roll }) {
  const { tables } = useTableRules(player.groups);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const to = tables.filter((g) => ruleOn(g, "costSuccess") && chatAllowed(g, null));
  if (simulating() || !to.length || !roll || roll.critFail || roll.critSuccess) return null;
  const send = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    const sent = await Promise.allSettled(to.map((g) => sendChat(g.id, `🤝 ${player.name || "Meu personagem"} propõe um sucesso custoso no teste de ${roll.dice.map((d) => d.attr).join(" + ")} (${roll.total}): ${text.trim()}`)));
    setBusy(false);
    if (sent.some((r) => r.status === "rejected")) return toast.error("O chat da mesa não recebeu a proposta.");
    toast.success("Proposta no chat. O mestre ajusta o preço, e você aceita ou não.");
    setText("");
    setOpen(false);
  };
  if (!open) return <Button variant="outline" size="sm" className="w-full" onClick={() => setOpen(true)}><HandCoins /> Falhou? Propor um sucesso custoso</Button>;
  return (
    <form onSubmit={send} className="flex gap-2">
      <Input autoFocus value={text} maxLength={300} aria-label="O preço do sucesso" placeholder="Que preço você paga para passar?" onChange={(e) => setText(e.target.value)} />
      <Button type="submit" size="icon" disabled={busy || !text.trim()} aria-label="Enviar a proposta à mesa"><Send /></Button>
    </form>
  );
}
