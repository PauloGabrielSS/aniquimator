import React from "react";
import { Eye, Pencil } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const initials = (name) =>
  String(name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

function Face({ person, className }) {
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary font-bold text-primary-foreground", className)}>
      {person.picture ? <img src={person.picture} alt="" className="size-full object-cover" /> : initials(person.name)}
    </span>
  );
}

const role = (p) => `${p.isMaster ? "Mestre" : p.isOwner ? "Dono da ficha" : "Da mesa"}${p.editing ? " · editando" : ""}`;

/** Selo com quem mais está com a ficha aberta. Some quando só você está nela. */
export default function SheetViewers({ viewers, groups = [] }) {
  if (!viewers?.length) return null;
  const members = groups.flatMap((g) => g.members || []);
  const people = viewers.map((v) => ({ ...v, picture: members.find((m) => m.uid === v.uid)?.picture }));
  const names = people.map((p) => `${p.name}${p.editing ? " (editando)" : ""}`).join(", ");
  const Icon = people.some((p) => p.editing) ? Pencil : Eye;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          title={`Vendo agora: ${names}`}
          aria-label={`Vendo esta ficha agora: ${names}`}
          className="tw flex items-center gap-1.5 rounded-full border border-emerald-500/50 bg-card py-0.5 pl-2 pr-1 text-[0.6875rem] font-semibold text-foreground shadow-md outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon className={cn("size-3.5", Icon === Pencil ? "text-amber-700 dark:text-amber-400" : "text-emerald-700 dark:text-emerald-400")} aria-hidden />
          <span className="flex -space-x-1.5">
            {people.slice(0, 4).map((p) => (
              <Face key={p.uid} person={p} className="size-5 text-[0.5rem] ring-2 ring-card" />
            ))}
          </span>
          {people.length > 4 && <span className="pr-1">+{people.length - 4}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="tw w-60 p-3">
        <p className="mb-2 text-xs font-semibold text-muted-foreground">Vendo esta ficha agora</p>
        <ul className="flex flex-col gap-2">
          {people.map((p) => (
            <li key={p.uid} className="flex items-center gap-2.5">
              <Face person={p} className="size-8 text-xs" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{p.name}</span>
                <span className="block text-[0.6875rem] text-muted-foreground">{role(p)}</span>
              </span>
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
