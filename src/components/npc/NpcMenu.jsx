import React from "react";
import { Braces, ChevronsUpDown, Copy, Image as ImageIcon, Link2, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/shell/toast";
import useDownloadJSON from "../../hooks/useDownloadJSON";

/** Menu ⋯ do NPC: imagem, link, outro nível e exportar. */
export default function NpcMenu({ npc, onImage, onLink, onLevel }) {
  const [downloadJSON, copyJSON] = useDownloadJSON(npc.name || "NPC", { ...npc, dataType: "npc" });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="icon-sm" aria-label="Mais opções do NPC" title="Mais opções"><MoreHorizontal /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="tw min-w-56">
        <DropdownMenuItem onSelect={onImage}><ImageIcon /> Baixar como imagem</DropdownMenuItem>
        <DropdownMenuItem onSelect={onLink}><Link2 /> Copiar link</DropdownMenuItem>
        {onLevel && <DropdownMenuItem onSelect={onLevel}><ChevronsUpDown /> Criar em outro nível</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => downloadJSON()}><Braces /> Baixar arquivo JSON</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => (copyJSON(), toast.success("JSON copiado"))}><Copy /> Copiar JSON</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
