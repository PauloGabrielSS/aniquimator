import React, { useState } from "react";
import { Presentation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GROUPS_AVAILABLE, useGroups } from "@/local-db/groups";
import { showToTable } from "@/local-db/flashes";
import { appConfirm } from "../shell/appDialog";
import { toast } from "../shell/toast";

/**
 * "Mostrar à mesa": manda um cartão (habilidade ou feitiço) para quem está nas mesas
 * da ficha, depois de confirmar. `card()` monta o cartão na hora do clique.
 * `compact`: só o ícone (para caber ao lado de outros botões).
 */
export default function ShowToTable({ player, name, card, compact = false }) {
  const { groups } = useGroups();
  const [busy, setBusy] = useState(false);
  const mine = (groups || []).filter((g) => (player?.groups || []).includes(g.id));
  if (!GROUPS_AVAILABLE || !mine.length) return null;
  const send = async (g) => {
    const ok = await appConfirm({
      title: `Mostrar ${name} à mesa?`,
      text: `Todos de ${g.name} recebem um aviso por alguns segundos e podem abrir o cartão.`,
      ok: "Mostrar",
    });
    if (!ok) return;
    setBusy(true);
    try {
      await showToTable(g.id, card());
      toast(`${name} foi mostrado a ${g.name}.`, "success");
    } catch (e) {
      toast(e.message || "Não deu para mostrar agora.", "error");
    } finally {
      setBusy(false);
    }
  };
  return mine.map((g) => (
    <Button
      key={g.id}
      type="button"
      size={compact ? "icon-sm" : "sm"}
      variant="outline"
      disabled={busy}
      onClick={() => send(g)}
      aria-label={mine.length > 1 ? `Mostrar a ${g.name}` : "Mostrar à mesa"}
      title={mine.length > 1 ? `Mostrar a ${g.name}` : "Mostrar à mesa"}
    >
      <Presentation /> {!compact && (mine.length > 1 ? `Mostrar a ${g.name}` : "Mostrar à mesa")}
    </Button>
  ));
}
