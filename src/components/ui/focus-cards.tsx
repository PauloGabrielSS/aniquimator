import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Cards de foto com foco: o que está sob o mouse (ou no foco do teclado) fica nítido e mostra
 * o título; os outros desfocam e recuam. Base: "Focus Cards", da Aceternity UI.
 */
export type FocusCard = {
  id: string;
  title: string;
  src?: string;
  /** Classes da imagem (ex.: cinza para quem morreu). */
  imgClass?: string;
  /** Linha pequena acima do título. */
  detail?: React.ReactNode;
  /** Sempre visível, no canto de cima. */
  badge?: React.ReactNode;
};

export const Card = React.memo(
  ({ card, index, hovered, setHovered, onOpen }: { card: FocusCard; index: number; hovered: number | null; setHovered: React.Dispatch<React.SetStateAction<number | null>>; onOpen: (id: string) => void }) => (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`Ver ${card.title}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(index)}
      onPointerLeave={() => setHovered(null)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHovered(index)}
      onBlur={() => setHovered(null)}
      onClick={() => (setHovered(null), onOpen(card.id))}
      className={cn(
        "relative block h-60 w-full cursor-pointer overflow-hidden rounded-lg bg-gray-100 p-0 text-left outline-none transition-all duration-300 ease-out focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none md:h-96 dark:bg-neutral-900",
        hovered !== null && hovered !== index && "scale-[0.98] blur-sm motion-reduce:scale-100 motion-reduce:opacity-60 motion-reduce:blur-none"
      )}
    >
      {card.src ? (
        <img src={card.src} alt="" loading="lazy" draggable={false} className={cn("absolute inset-0 size-full object-cover object-top", card.imgClass)} />
      ) : (
        <span aria-hidden className="absolute inset-0 grid place-items-center bg-muted text-6xl font-bold text-muted-foreground/60">{card.title.slice(0, 1).toUpperCase()}</span>
      )}
      {card.badge && <span className="absolute right-2 top-2 z-10 flex gap-1">{card.badge}</span>}
      <span
        className={cn(
          // No toque não há mouse: o nome fica à vista, com a sombra só embaixo.
          "absolute inset-0 flex flex-col justify-end bg-black/50 px-4 py-8 transition-opacity duration-300 [@media(hover:none)]:bg-transparent [@media(hover:none)]:bg-gradient-to-t [@media(hover:none)]:from-black/80 [@media(hover:none)]:to-transparent [@media(hover:none)]:to-50% [@media(hover:none)]:px-3 [@media(hover:none)]:py-3 [@media(hover:none)]:opacity-100",
          hovered === index || !card.src ? "opacity-100" : "opacity-0"
        )}
      >
        {card.detail}
        <span className="line-clamp-3 break-words bg-gradient-to-b from-neutral-50 to-neutral-200 bg-clip-text pb-0.5 text-base font-medium text-transparent sm:text-xl md:text-2xl">{card.title}</span>
      </span>
    </button>
  )
);
Card.displayName = "Card";

export function FocusCards({ cards, onOpen, className }: { cards: FocusCard[]; onOpen: (id: string) => void; className?: string }) {
  const [hovered, setHovered] = React.useState<number | null>(null);
  return (
    <ul className={cn("m-0 grid w-full grid-cols-2 gap-3 p-0 md:grid-cols-3 md:gap-6", className)}>
      {cards.map((card, index) => (
        <li key={card.id} className="min-w-0 list-none">
          <Card card={card} index={index} hovered={hovered} setHovered={setHovered} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}
