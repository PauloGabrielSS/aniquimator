import { playSfx } from "@/lib/sfx";
import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, Search } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { openSearch } from "./CommandPalette";
import { useRole } from "@/lib/role";
import { navAt, navFor, type NavItem } from "./nav";
import RoleSwitch from "./RoleSwitch";
import { Brand } from "./TopBar";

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
  const active = navAt(pathname);
  const { main, more } = navFor(useRole());
  const [showMore, setMore] = React.useState(false);
  React.useEffect(() => {
    const show = () => {
      setMore(false);
      back.current = document.activeElement as HTMLElement | null;
      setOpen(true);
      playSfx("tap");
    };
    listeners.add(show);
    return () => void listeners.delete(show);
  }, []);
  React.useEffect(() => setOpen(false), [pathname]);
  const link = (item: NavItem) => (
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
  );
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
          <RoleSwitch className="mb-2 flex" />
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
          {main.map(link)}
          <button type="button" aria-expanded={showMore} onClick={() => setMore(!showMore)} className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <ChevronDown className={cn("size-4 transition-transform", showMore && "rotate-180")} /> Mais
          </button>
          {showMore && more.map(link)}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
