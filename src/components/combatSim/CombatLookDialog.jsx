import React from "react";
import { Image as ImageIcon, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import ImagePicker from "@/components/shell/ImagePicker";
import { cn } from "@/lib/utils";
import { GROUP_ICONS } from "./groupStyle";

export const COMBAT_ICONS = GROUP_ICONS;

/** Ícone do combate: a imagem de perfil, o ícone escolhido ou as espadas. */
export function CombatIcon({ look, className }) {
  if (look?.img) return <img src={look.img} alt="" className={cn("size-full object-cover", className)} />;
  const Icon = (COMBAT_ICONS.find(([id]) => id === look?.icon) || COMBAT_ICONS.find(([id]) => id === "swords"))[2];
  return <Icon className={cn("size-4", className)} />;
}

/**
 * Aparência do combate (enc.look): imagem de perfil ou ícone, e o plano de fundo que aparece
 * dentro dos blocos da página, como uma imagem só.
 */
export default function CombatLookDialog({ open, onClose, look = {}, onChange }) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[88vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Aparência do combate</DialogTitle>
          <DialogDescription>O ícone aparece ao lado do nome; o plano de fundo, dentro dos blocos da tela. Com o combate aberto para a mesa, os jogadores veem os dois (a imagem de perfil fica só com você).</DialogDescription>
        </DialogHeader>
        <CombatLookBody look={look} onChange={onChange} />
      </DialogContent>
    </Dialog>
  );
}

/** O conteúdo da aparência: também usado na aba Aparência das Configurações do painel. */
export function CombatLookBody({ look = {}, onChange }) {
  const set = (patch) => onChange({ ...look, ...patch });
  return (
    <>
    <section className="flex flex-col gap-2">
      <h3 className="m-0 text-sm font-semibold">Imagem de perfil</h3>
      <ImagePicker preset="avatar" value={look.img || ""} onChange={(img) => set({ img: img || "" })} compact />
      <h3 className="m-0 mt-1 text-sm font-semibold">Ou um ícone</h3>
      <div role="radiogroup" aria-label="Ícone do combate" className="flex flex-wrap gap-1.5">
        {COMBAT_ICONS.map(([id, label, Icon]) => {
          const on = !look.img && (look.icon || "swords") === id;
          return (
            <button key={id} type="button" role="radio" aria-checked={on} aria-label={label} title={label} onClick={() => set({ icon: id, img: "" })} className={cn("grid size-9 place-items-center rounded-lg border outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}>
              <Icon className="size-4" />
            </button>
          );
        })}
      </div>
    </section>
    <section className="flex flex-col gap-2 border-t pt-3">
      <h3 className="m-0 flex items-center gap-1.5 text-sm font-semibold"><ImageIcon className="size-4" /> Plano de fundo</h3>
      <p className="m-0 text-xs text-muted-foreground">Uma imagem só, do tamanho da tela, que aparece por dentro de cada bloco (topo, lateral, ordem do combate, fichas), não no fundo do site.</p>
      <ImagePicker preset="combatBg" value={look.bg || ""} onChange={(bg) => set({ bg: bg || "" })} />
      {look.bg && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">A transparência dos blocos segue "Cards sobre o fundo", na aparência do site.</span>
          <Button variant="ghost" size="sm" className="ml-auto text-destructive" onClick={() => set({ bg: "" })}><Trash2 /> Tirar o fundo</Button>
        </div>
      )}
    </section>
    </>
  );
}
