import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { Compass,
  ArrowLeft,
  Menu,
  UsersRound,
  UserRound,
  Skull,
  BookOpen,
  Swords,
  Sparkles,
  Dices,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { CLOUD_AVAILABLE } from "@local-db/config";
import ThemePanel from "./ThemePanel";
import NotificationBell from "./NotificationBell";
import { TableButton } from "@/components/table/TableLive";
import AccountMenu from "./AccountMenu";
import SaveStatus from "./SaveStatus";
import { GuestBadge } from "./AccountMode";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { openSearch, SEARCH_KEYS } from "./CommandPalette";

export interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  match: RegExp;
}

export const NAV: NavItem[] = [
  { to: "/pc-gallery", label: "Personagens", icon: UserRound, match: /^\/(pc-gallery|character-sheet)/ },
  ...(CLOUD_AVAILABLE
    ? [{ to: "/groups", label: "Grupos", icon: UsersRound, match: /^\/(groups|join)/ }]
    : []),
  { to: "/npc-gallery", label: "NPC's", icon: Skull, match: /^\/npc-gallery/ },
  { to: "/npc-compedium", label: "Compêndio", icon: BookOpen, match: /^\/npc-compedium/ },
  { to: "/combat-sim", label: "Combate", icon: Swords, match: /^\/combat-sim/ },
  { to: "/gm", label: "Mestre", icon: Compass, match: /^\/gm/ },
  { to: "/generate", label: "Gerador", icon: Sparkles, match: /^\/generate/ },
  { to: "/roller", label: "Dados", icon: Dices, match: /^\/roller/ },
];

/** `mark`: só o emblema, para dar lugar às abas abertas. */
function Brand({ mark }: { mark?: boolean }) {
  return (
    <Link to="/" aria-label="Aniquimator" className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <img src="/aniquimator-emblem.svg" alt="" className="size-7" />
      {/* No celular, com o botão da mesa no topo, só o emblema cabe. */}
      {!mark && <span className="text-[15px] font-semibold tracking-tight max-[480px]:group-has-[[data-table-button]]/bar:hidden">Aniquimator</span>}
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
  const [open, setOpen] = React.useState(false);
  const active = NAV.find((n) => n.match.test(pathname))?.to;

  React.useEffect(() => setOpen(false), [pathname]);

  return (
    <header
      data-slot="topbar"
      className="tw group/bar fixed inset-x-0 top-0 z-[1100] border-b border-border/70 bg-background/80 text-foreground backdrop-blur-md supports-[backdrop-filter]:bg-background/70"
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
          {NAV.map((item) => {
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
                    transition={{ type: "spring", stiffness: 1000, damping: 57 }}
                  />
                )}
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={cn("flex items-center gap-1", !extra && "ml-auto")}>
          <SaveStatus />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={openSearch} aria-label="Buscar" className={cn(extra && "hidden sm:inline-flex")}>
                <Search className="size-[18px]" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Buscar <kbd className="ml-1 rounded border border-current/30 px-1 font-sans text-[10px]">{SEARCH_KEYS}</kbd></TooltipContent>
          </Tooltip>
          <GuestBadge />
          {/* No celular com abas e o botão da mesa, a aparência fica nas outras páginas. */}
          <span className={cn("contents", extra && "max-[480px]:group-has-[[data-table-button]]/bar:hidden")}><ThemePanel /></span>
          <TableButton />
          <NotificationBell />
          <AccountMenu />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className={cn(!extra && "xl:hidden")} aria-label="Menu">
                <Menu className="size-[18px]" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="tw w-[280px] gap-0 p-0">
              <SheetHeader className="border-b px-4 py-3">
                <SheetTitle asChild>
                  <div>
                    <Brand />
                  </div>
                </SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-0.5 p-2" aria-label="Principal">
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
                {NAV.map((item) => {
                  const isActive = active === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <item.icon className="size-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
