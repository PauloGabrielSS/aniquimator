import React from "react";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import * as D from "@/components/ui/dropdown-menu";
import * as C from "@/components/ui/context-menu";

// As mesmas ações no botão "…" e no botão direito: `items` recebe as peças do menu
// (Item, Sep, Label, Sub, SubTrigger, SubContent) e devolve o conteúdo.
const DROPDOWN = { Item: D.DropdownMenuItem, Sep: D.DropdownMenuSeparator, Label: D.DropdownMenuLabel, Sub: D.DropdownMenuSub, SubTrigger: D.DropdownMenuSubTrigger, SubContent: D.DropdownMenuSubContent };
const CONTEXT = { Item: C.ContextMenuItem, Sep: C.ContextMenuSeparator, Label: C.ContextMenuLabel, Sub: C.ContextMenuSub, SubTrigger: C.ContextMenuSubTrigger, SubContent: C.ContextMenuSubContent };

/** Botão "…" do cartão. */
export function CardMenu({ label = "Mais ações", items }) {
  return (
    <D.DropdownMenu>
      <D.DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label} onClick={(e) => e.stopPropagation()}>
          <MoreHorizontal />
        </Button>
      </D.DropdownMenuTrigger>
      <D.DropdownMenuContent align="end" className="w-56">{items(DROPDOWN)}</D.DropdownMenuContent>
    </D.DropdownMenu>
  );
}

const coarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;

/**
 * Envolve o cartão: botão direito (ou segurar, no celular) abre o mesmo menu.
 * `drag` = { type, id } deixa arrastar com o mouse para uma pasta.
 */
export function CardContext({ items, drag, children }) {
  return (
    <C.ContextMenu>
      <C.ContextMenuTrigger asChild>
        <div
          className="h-full"
          // No toque, segurar abre o menu; arrastar o cartão atrapalharia.
          draggable={!!drag && !coarse}
          onDragStart={
            drag &&
            ((e) => {
              e.dataTransfer.setData(drag.type, drag.id);
              e.dataTransfer.effectAllowed = "move";
            })
          }
        >
          {children}
        </div>
      </C.ContextMenuTrigger>
      <C.ContextMenuContent className="w-56">{items(CONTEXT)}</C.ContextMenuContent>
    </C.ContextMenu>
  );
}
