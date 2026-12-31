import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/components/shell/AccountMenu";
import { cn } from "@/lib/utils";

type Person = { uid: string; name?: string; picture?: string | null; away?: boolean };
const MAX = 5; // passou disso, o último lugar vira "+N"
const FACE = "relative block rounded-full transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/on:-translate-y-1 group-hover/on:scale-110 group-focus/on:-translate-y-1 group-focus/on:scale-110 motion-reduce:transform-none motion-reduce:transition-none";

/** Um lugar da fila: levanta e mostra o nome ao passar o mouse, no foco do teclado ou no toque. */
function Spot({ label, tip, children }: { label: string; tip: React.ReactNode; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} className="group/on relative -ml-2 cursor-default rounded-full outline-none first:ml-0 hover:z-10 focus:z-10">
      <span className={cn(FACE, "group-focus-visible/on:ring-2 group-focus-visible/on:ring-ring")}>{children}</span>
      <span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 mb-2 w-max max-w-44 -translate-x-1/2 translate-y-1 break-words rounded-md bg-foreground px-2 py-1 text-xs font-medium leading-snug text-background opacity-0 transition-[opacity,transform] duration-150 ease-out group-hover/on:translate-y-0 group-hover/on:opacity-100 group-focus/on:translate-y-0 group-focus/on:opacity-100 motion-reduce:transition-none">
        {tip}
      </span>
    </button>
  );
}

/** As fotos de quem está na mesa agora, sobrepostas. Os ausentes vêm no fim, mais apagados. */
export default function OnlineAvatars({ people }: { people: Person[] }) {
  if (!people.length) return null;
  const shown = people.length > MAX ? people.slice(0, MAX - 1) : people;
  const rest = people.slice(shown.length);
  const text = (p: Person) => `${p.name || "Sem nome"}${p.away ? " (ausente)" : ""}`;
  return (
    <span role="group" aria-label="Quem está na mesa agora" className="inline-flex items-center">
      {shown.map((p) => (
        <Spot key={p.uid} label={text(p)} tip={text(p)}>
          <Avatar className="size-8 border-2 border-background bg-background">
            {p.picture && <AvatarImage src={p.picture} alt="" className={cn("object-cover", p.away && "opacity-50")} />}
            <AvatarFallback className={cn("text-[0.6875rem] font-semibold", p.away && "opacity-60")}>{initials(p.name)}</AvatarFallback>
          </Avatar>
        </Spot>
      ))}
      {rest.length > 0 && (
        <Spot label={`Mais ${rest.length}: ${rest.map(text).join(", ")}`} tip={rest.map((p) => <span key={p.uid} className="block">{text(p)}</span>)}>
          <span className="grid size-8 place-items-center rounded-full border-2 border-background bg-muted text-[0.6875rem] font-semibold tabular-nums text-foreground">+{rest.length}</span>
        </Spot>
      )}
    </span>
  );
}
