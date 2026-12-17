import React, { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { npcLabel } from "../../../libs/combat";
import { Field } from "../../npc/forms/NpcBasicsForm";

/** Apelido no combate, anotações do NPC e mensagem livre no registro. */
export default function NotesTab({ npc, onChange, addLog, hideLogs }) {
  const [text, setText] = useState("");
  const send = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    addLog(`${npcLabel(npc)}: ${text.trim()}`);
    setText("");
  };
  return (
    <div className="space-y-4">
      <Field label="Apelido no combate" hint="Aparece ao lado do nome. Ajuda quando há NPCs repetidos. Os jogadores também veem, se o combate estiver aberto para a mesa.">
        <Input value={npc.combatStats?.combatNotes || ""} maxLength={50} placeholder="Ex.: o da esquerda" onChange={(e) => onChange({ combatNotes: e.target.value })} />
      </Field>
      <Field label="Anotações">
        <Textarea rows={8} value={npc.combatStats?.notes || ""} maxLength={2000} placeholder="O que este NPC já fez, quem ele persegue, o que planeja…" onChange={(e) => onChange({ notes: e.target.value })} />
      </Field>
      {!hideLogs && (
        <form onSubmit={send}>
          <Field label="Escrever no registro">
            <div className="flex gap-2">
              <Input value={text} maxLength={300} placeholder="Ex.: foge pela janela" onChange={(e) => setText(e.target.value)} />
              <Button type="submit" disabled={!text.trim()}><Send /> Enviar</Button>
            </div>
          </Field>
        </form>
      )}
    </div>
  );
}
