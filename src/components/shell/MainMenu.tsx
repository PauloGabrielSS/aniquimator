import { playSfx } from "@/lib/sfx";
import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { Search } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { openSearch } from "./CommandPalette";
import { Brand, NAV } from "./TopBar";

const listeners = new Set<() => void>();
/** Abre o menu lateral (botão ☰ da barra do topo). */
export const openMenu = () => listeners.forEach((fn) => fn());

/**
 * Menu lateral, montado uma vez só, fora das páginas: a barra do topo é refeita a
 * cada troca de página, e o menu sumia de repente no meio da animação de fechar.
 */
export default function MainMenu() {
  const { pathname } = useLocation();
  const [open, setOpen] = React.useState(false);
  const back = React.useRef<HTMLElement | null>(null);
  const active = NAV.find((n) => n.match.test(pathname))?.to;
  React.useEffect(() => {
    const show = () => {
      back.current = document.activeElement as HTMLElement | null;
      setOpen(true);
      playSfx("tap");
    };
    listeners.add(show);
    return () => void listeners.delete(show);
  }, []);
  React.useEffect(() => setOpen(false), [pathname]);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        aria-describedby={undefined}
        className="tw w-[280px] gap-0 p-0"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          if (back.current?.isConnected) back.current.focus({ preventScroll: true });
        }}
      >
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle asChild>
            <div>
              <Brand />
            </div>
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-0.5 overflow-y-auto p-2" aria-label="Principal">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              openSearch();
            }}
            className="mb-1 flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Search className="size-4" /> Buscar
          </button>
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              aria-current={active === item.to ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active === item.to ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
