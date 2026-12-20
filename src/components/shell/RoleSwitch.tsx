import * as React from "react";
import { Crown, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { setRole, useRole, type Role } from "@/lib/role";

const ROLES: { id: Role; label: string; icon: React.ElementType }[] = [
  { id: "player", label: "Jogador", icon: UserRound },
  { id: "master", label: "Mestre", icon: Crown },
];

/** Troca o modo do site. Só muda o que fica à vista: o resto continua em "Mais". */
export default function RoleSwitch({ className }: { className?: string }) {
  const role = useRole();
  return (
    <div role="group" aria-label="Ver o site como" className={cn("inline-flex rounded-lg border bg-muted/60 p-0.5", className)}>
      {ROLES.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={role === id}
          onClick={() => setRole(id)}
          className={cn(
            "flex min-h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            role === id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon className="size-4 shrink-0" /> {label}
        </button>
      ))}
    </div>
  );
}
