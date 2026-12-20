import React from "react";
import { PawPrint, Pencil } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { companionOf } from "../../../libs/companion";
import NpcSheet from "../../npc/NpcSheet";
import { SectionCard } from "../informations/EditPlayerBasics";

/** Companheiro Fiel na ficha, no mesmo visual dos NPCs. Os números já contam o NH e os poderes do dono. */
export default function PlayerCompanion({ player, isEditMode }) {
  const navigate = useNavigate();
  const c = companionOf(player);
  if (!c) return null;
  const edit = () => navigate(`/npc-gallery/${c.npc.id}`, { state: { from: `/pc-gallery/${player.id}` } });
  return (
    <SectionCard
      icon={PawPrint}
      title="Companheiro Fiel"
      subtitle={`NH ${c.level}${isEditMode ? " · o que você mudar nele em NPC's chega aqui sozinho" : ""}`}
      action={isEditMode && c.npc.id && <Button size="sm" variant="ghost" onClick={edit}><Pencil /> Editar</Button>}
    >
      <NpcSheet npc={c.npc} maxHp={c.maxHp} />
    </SectionCard>
  );
}
