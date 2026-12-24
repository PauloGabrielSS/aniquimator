import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, ChevronDown, Menu, PictureInPicture2, Search } from "lucide-react";
import { desktop } from "@/lib/desktop";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GUEST } from "@local-db/config";
import { GROUPS_AVAILABLE } from "@local-db/groups";
import ThemePanel from "./ThemePanel";
import NotificationBell from "./NotificationBell";
import { TableButton } from "@/components/table/TableLive";
import AccountMenu from "./AccountMenu";
import SaveStatus from "./SaveStatus";
import { GuestBadge } from "./AccountMode";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useRole } from "@/lib/role";
import { openMenu } from "./MainMenu";
import { navAt, navFor } from "./nav";
import RoleSwitch from "./RoleSwitch";
import { openSearch, SEARCH_KEYS } from "./CommandPalette";
import { SPRING } from "@/lib/motion";

/** `mark`: só o emblema, para dar lugar às abas abertas. */
export function Brand({ mark }: { mark?: boolean }) {
  return (
    <Link to="/" aria-label="Aniquimator" className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <img src="/aniquimator-emblem.svg" alt="" className="size-7" />
      {/* No celular, com o botão da mesa ou o de entrar no topo, só o emblema cabe. */}
      {!mark && <span className={cn("text-[0.9375rem] font-semibold tracking-tight max-[480px]:group-has-[[data-table-button]]/bar:hidden", GUEST && "max-[480px]:hidden")}>Aniquimator</span>}
    </Link>
  );
}

export interface TopBarProps {
  showBack?: boolean;
  onBack?: () => void;
  /** Título curto mostrado no celular ao editar uma ficha. */
  compact?: boolean;
  /** Conteúdo extra (ex.: contador de habilidades do NPC). */
  extra?: React.ReactNode;
}

export default function TopBar({ showBack, onBack, compact, extra }: TopBarProps) {
  const { pathname } = useLocation();
  const active = navAt(pathname);
  const { main, more } = navFor(useRole());
  const elsewhere = more.find((n) => n.to === active); // a página aberta é do outro modo
  const [moreOpen, setMoreOpen] = React.useState(false);
  // Linha e sombra embaixo da barra só quando há conteúdo passando por baixo.
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      data-slot="topbar"
      data-scrolled={scrolled || undefined}
      className="tw group/bar fixed inset-x-0 top-0 z-[1100] border-b text-foreground"
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 sm:px-5">
        {showBack && (
          <Button variant="ghost" size="icon" onClick={onBack} aria-label="Voltar">
            <ArrowLeft className="size-[18px]" />
          </Button>
        )}

        <div className={cn(compact && "hidden sm:block")}>
          <Brand mark={!!extra} />
        </div>

        {extra ? (
          <div className="flex min-w-0 flex-1 items-center gap-1">{extra}</div>
        ) : null}

        <nav className={cn("ml-4 hidden items-center gap-0.5", !extra && "xl:flex")} aria-label="Principal">
          {main.map((item) => {
            const isActive = active === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "relative rounded-md px-3 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active"
                    layoutDependency={active}
                    className="absolute inset-0 rounded-md bg-muted"
                    transition={{ ...SPRING }}
                  />
                )}
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
          <Popover open={moreOpen} onOpenChange={setMoreOpen}>
            <PopoverTrigger asChild>
              <button type="button" className={cn("flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", elsewhere ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {elsewhere ? elsewhere.label : "Mais"} <ChevronDown className={cn("size-3.5 transition-transform", moreOpen && "rotate-180")} />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="tw z-[1200] w-60 p-2">
              <RoleSwitch className="mb-2 flex w-full" />
              {more.map((item) => (
                <Link key={item.to} to={item.to} onClick={() => setMoreOpen(false)} aria-current={active === item.to ? "page" : undefined} className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", active === item.to ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                  <item.icon className="size-4" /> {item.label}
                </Link>
              ))}
            </PopoverContent>
          </Popover>
        </nav>

        <div className={cn("flex items-center gap-1", !extra && "ml-auto")}>
          <SaveStatus />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={openSearch} aria-label="Buscar" className={cn(extra && "hidden sm:inline-flex")}>
                <Search className="size-[18px]" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Buscar <kbd className="ml-1 rounded border border-current/30 px-1 font-sans text-[0.625rem]">{SEARCH_KEYS}</kbd></TooltipContent>
          </Tooltip>
          <GuestBadge />
          {/* No celular com abas e o botão da mesa, a aparência fica nas outras páginas. */}
          <span className={cn("contents", extra && "max-[480px]:group-has-[[data-table-button]]/bar:hidden")}><ThemePanel /></span>
          {desktop?.openMini && GROUPS_AVAILABLE && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label="Mini-janela por cima das outras" onClick={() => desktop?.openMini?.()}>
                  <PictureInPicture2 className="size-[18px]" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Mini-janela: PV, condições e combate por cima das outras janelas</TooltipContent>
            </Tooltip>
          )}
          <TableButton />
          <NotificationBell />
          <AccountMenu />
          <Button variant="ghost" size="icon" className={cn(!extra && "xl:hidden")} aria-label="Menu" aria-haspopup="dialog" onClick={openMenu}>
            <Menu className="size-[18px]" />
          </Button>
        </div>
      </div>
    </header>
  );
}
