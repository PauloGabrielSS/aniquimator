import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Menu,
  UsersRound,
  UserRound,
  Skull,
  BookOpen,
  Swords,
  Sparkles,
  Dices,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { CLOUD_AVAILABLE } from "@local-db/config";
import ThemePanel, { ModeSwitch } from "./ThemePanel";
import NotificationBell from "./NotificationBell";
import ThemeToggler from "./ThemeToggler";
import AccountMenu from "./AccountMenu";
import SaveStatus from "./SaveStatus";
import { GuestBadge } from "./AccountMode";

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
  { to: "/generate", label: "Gerador", icon: Sparkles, match: /^\/generate/ },
  { to: "/roller", label: "Dados", icon: Dices, match: /^\/roller/ },
];

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <img src="/aniquimator-emblem.svg" alt="" className="size-7" />
      <span className="text-[15px] font-semibold tracking-tight">Aniquimator</span>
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
      className="tw fixed inset-x-0 top-0 z-[1100] border-b border-border/70 bg-background/80 text-foreground backdrop-blur-md supports-[backdrop-filter]:bg-background/70"
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 sm:px-5">
        {showBack && (
          <Button variant="ghost" size="icon" onClick={onBack} aria-label="Voltar">
            <ArrowLeft className="size-[18px]" />
          </Button>
        )}

        <div className={cn(compact && "hidden sm:block")}>
          <Brand />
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
                    className="absolute inset-0 rounded-md bg-muted"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={cn("flex items-center gap-1", !extra && "ml-auto")}>
          <SaveStatus />
          <GuestBadge />
          <ThemeToggler />
          <ThemePanel />
          <NotificationBell />
          <AccountMenu />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Menu">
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
              <Separator />
              <div className="space-y-2 p-4">
                <p className="text-xs font-medium text-muted-foreground">Modo</p>
                <ModeSwitch />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
