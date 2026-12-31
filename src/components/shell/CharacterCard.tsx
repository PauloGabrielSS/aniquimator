import { ThoughtBubble } from "@/components/shell/ThoughtBubble";
import * as React from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { EyeOff, Hourglass, Lock, Swords } from "lucide-react";
// @ts-ignore módulo em JS
import { isSessionCopy, sessionLeft } from "@/libs/sessionCopy";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
// @ts-ignore módulo em JS
import PortraitFrame from "./PortraitFrame";
import { TEXTURE_PREVIEW } from "./ThemePanel";
import { Scene } from "./ThemeScene";
import { styleOf } from "@/theme/styles";
import { getPalette, isCharPalette } from "@/theme/palettes";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { heroNavigate } from "@/lib/heroNav";
import { useReducedMotion } from "@/lib/motionPref";
import { useTranslate } from "@/translation/translate";
import { initials } from "./AccountMenu";
import { physicalParts } from "@/libs/playerInfo";
import StatusDialog from "@/components/player/playerSheet/StatusDialog";
import { useBattleOf } from "@local-db/battles";
import { STATUS_DOT, STATUS_LABEL, STATUS_TEXT } from "@local-db/presence";
import { SPRING } from "@/lib/motion";

type Stat = { current?: number; max?: number } | undefined;

export interface CharacterLike {
  id: string;
  name?: string;
  lvl?: number;
  uid?: string;
  info?: { imgurl?: string; identity?: string; theme?: string; age?: string; height?: string; weight?: string };
  classes?: { name?: string; lvl?: number }[];
  stats?: { hp?: Stat; mp?: Stat; ip?: Stat };
  mood?: { emoji?: string; label?: string } | null;
}

/** Ícones de status que cabem numa linha do card; com mais, o último lugar vira "+N". */
const STATUS_MAX = 8;

function Meter({ label, stat, className }: { label: string; stat: Stat; className: string }) {
  const max = Number(stat?.max) || 0;
  const cur = Math.max(0, Math.min(Number(stat?.current) || 0, max || Infinity));
  const pct = max ? Math.round((cur / max) * 100) : 0;
  return (
    <div className="min-w-0 flex-1">
      <div className="mb-1 flex items-baseline justify-between text-[0.6875rem] text-muted-foreground">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums">
          {max ? `${cur}/${max}` : "—"}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <motion.div
          className={cn("h-full rounded-full", className)}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ ...SPRING }}
        />
      </div>
    </div>
  );
}

// Adianta o código da ficha enquanto o ponteiro está no cartão.
const preloadSheet = () => void import("@/routes/player-edit/player-edit").catch(() => {});

/** Cartão minimalista de personagem (usado nos grupos). */
/**
 * Fundo discreto do card: o tema e a paleta que a pessoa escolheu para a ficha.
 * Temas animados aparecem parados (um quadro só), para a mesa não virar um painel piscando.
 */
function CardTheme({ style, palette, banner }: { style?: string; palette?: string; banner?: string }) {
  const base = isCharPalette(palette) ? getPalette(palette).base : null;
  const theme = style && style !== "default" ? styleOf(style) : null;
  if (!base && !theme && !banner) return null;
  const tex = theme ? TEXTURE_PREVIEW[theme.id] : null;
  const fade = "linear-gradient(115deg, #000 0%, rgb(0 0 0 / 0.7) 50%, transparent 92%)";
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-2xl">
      {/* Um pedaço da capa da ficha, só no lado direito, na mesma intensidade do tema. */}
      {banner && (
        <span
          className="absolute inset-y-0 right-0 w-[45%] bg-cover bg-center opacity-[0.22]"
          style={{ backgroundImage: `url("${banner}")`, WebkitMaskImage: "linear-gradient(to left, #000 0%, rgb(0 0 0 / 0.5) 55%, transparent 100%)", maskImage: "linear-gradient(to left, #000 0%, rgb(0 0 0 / 0.5) 55%, transparent 100%)" }}
        />
      )}
      {base && <span className="absolute inset-0" style={{ background: `linear-gradient(120deg, color-mix(in oklab, ${base} 24%, transparent), transparent 75%)` }} />}
      {theme?.kind === "animated" && (
        <span className="absolute inset-0 opacity-75" style={{ WebkitMaskImage: fade, maskImage: fade }}>
          <Scene id={theme.id} still zoom={0.45} primary={base || undefined} className="size-full" />
        </span>
      )}
      {tex && (
        <span
          className="absolute inset-0 opacity-[0.18]"
          style={{ background: base || "var(--foreground)", WebkitMaskImage: `${tex.bg}, ${fade}`, maskImage: `${tex.bg}, ${fade}`, WebkitMaskSize: `${tex.size}, 100% 100%`, maskSize: `${tex.size}, 100% 100%`, WebkitMaskComposite: "source-in", maskComposite: "intersect" }}
        />
      )}
    </span>
  );
}

export default function CharacterCard({
  character,
  ownerName,
  readOnly,
  onOpen,
  action,
  meta,
  index = 0,
  hideStats,
  hidden,
  locked,
  status,
  statusIcons,
  viewerUid,
  lastSeen,
  hideLevel,
  extra,
}: {
  /** Conteúdo no pé do card (as contas de combate, na visão do mestre). */
  extra?: React.ReactNode;
  /** Ícones de status (condições e efeitos) visíveis no grupo. */
  statusIcons?: { key: string; label: string; hint?: string; icon: React.ComponentType<{ className?: string }>; cls?: string; style?: React.CSSProperties; raw?: unknown }[];
  /** Seu uid, para saber quais efeitos você pode remover. */
  viewerUid?: string;
  /** "há 2 h" etc. quando o jogador não está online. */
  lastSeen?: string;
  /** Presença do jogador dono do personagem (undefined = não mostra). */
  status?: "online" | "away" | "offline";
  /** Ficha fechada: só o dono e o mestre podem abrir. */
  locked?: boolean;
  /** Esconde PV/PM/PI (para quem não é o dono nem o mestre). */
  hideStats?: boolean;
  /** O mestre escondeu o nível. */
  hideLevel?: boolean;
  /** Ficha oculta no grupo (só dono e mestre veem). */
  hidden?: boolean;
  character: CharacterLike;
  ownerName?: string;
  readOnly?: boolean;
  onOpen?: () => void;
  action?: React.ReactNode;
  /** Texto curto extra ao lado do nível (ex.: a pasta). */
  meta?: React.ReactNode;
  index?: number;
}) {
  const c = character;
  const { t } = useTranslate();
  const battle = useBattleOf(c.id) as { title?: string } | undefined;
  const [zoom, setZoom] = React.useState(false);
  const [statusKey, setStatusKey] = React.useState<string | null>(null);
  const img = c.info?.imgurl;
  const classes = (c.classes || [])
    .filter((k) => k?.name)
    .map((k) => `${t(k.name || "")}${k.lvl ? ` ${k.lvl}` : ""}`)
    .join(" · ");

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.154, delay: Math.min(index, 8) * 0.021 }}
      data-slot="character-card"
      className="group relative isolate flex h-full flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground transition-shadow hover:shadow-[0_6px_24px_-12px_rgb(0_0_0/0.25)]"
    >
      <CardTheme style={(c as any).themeStyle} palette={(c as any).palette} banner={(c as any).info?.banner} />
      <button
        type="button"
        onClick={onOpen && (() => heroNavigate(c.id, onOpen))}
        onPointerEnter={preloadSheet}
        title={locked ? "Ver o resumo e a música (a ficha é só do dono e do mestre)" : undefined}
        className="absolute inset-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Abrir ${c.name || "personagem"}`}
      />
      <div className="pointer-events-none flex items-start gap-3">
        <span className="relative shrink-0">
          <button
            type="button"
            disabled={!img}
            onClick={(e) => {
              e.stopPropagation();
              setZoom(true);
            }}
            style={{ padding: 0, border: 0, background: "transparent", font: "inherit", color: "inherit", lineHeight: 0 }}
            className="pointer-events-auto relative z-10 block rounded-xl outline-none transition-transform enabled:cursor-zoom-in enabled:hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
            aria-label={img ? `Ver retrato de ${c.name || "personagem"}` : undefined}
            tabIndex={img ? 0 : -1}
          >
            <PortraitFrame frame={(c as any).portraitFrame} emblemSize="size-4">
              <Avatar className="size-12 rounded-xl" data-hero={c.id}>
                {img && <AvatarImage src={img} alt="" className="object-cover" />}
                <AvatarFallback className="rounded-xl bg-[var(--brand-soft)] text-sm font-semibold text-[var(--brand)] dark:text-foreground">
                  {initials(c.name)}
                </AvatarFallback>
              </Avatar>
            </PortraitFrame>
          </button>
          <ThoughtBubble mood={(c as any).mood} />
          {battle && (
            <span role="img" data-slot="in-battle" aria-label="Em conflito" title={`Em conflito: ${battle.title || "combate"}`} className="pointer-events-auto absolute -left-1.5 -top-1.5 z-20 grid size-5 place-items-center rounded-full border-2 border-card bg-rose-600 text-white">
              <Swords className="size-2.5" strokeWidth={2.5} />
            </span>
          )}
          {status && (
            <span
              className={cn("pointer-events-none absolute -bottom-0.5 -right-0.5 z-20 size-3.5 rounded-full border-2 border-card", STATUS_DOT[status])}
              title={`Jogador ${STATUS_LABEL[status]}`}
            />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {/* O nome identifica a pessoa na mesa: quebra em até duas linhas antes de cortar. */}
            <h3 data-hero-name={c.id} title={c.name || undefined} className="min-w-0 break-words text-[0.9375rem] font-semibold leading-tight line-clamp-2">{c.name || "Sem nome"}</h3>
            {readOnly && <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-label="Somente leitura" />}
            {hidden && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-muted px-1.5 py-px text-[0.625rem] font-semibold text-muted-foreground" title="Visível só para o dono e o mestre">
                <EyeOff className="size-3" /> Oculto
              </span>
            )}
          </div>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground" title={classes || undefined}>
            {classes || c.info?.identity || (locked ? "" : "Sem classes ainda")}
          </p>
          <div className="mt-2 flex min-h-5 min-w-0 items-center gap-1.5 overflow-hidden">
            {!hideLevel && (
            <Badge variant="secondary" className="rounded-md px-1.5 py-0 text-[0.6875rem] font-medium">
              Nível {c.lvl ?? 5}
            </Badge>
            )}
            {isSessionCopy(c) && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-px text-[0.6875rem] font-medium text-amber-800 dark:text-amber-300" title={`Cópia de sessão: ${sessionLeft(c)}`}>
                <Hourglass className="size-3" /> Sessão
              </span>
            )}
            {meta}
          </div>
          {ownerName && (
            <p className="m-0 mt-1 truncate text-[0.6875rem] text-muted-foreground" title={`de ${ownerName}`}>
              <span>
                {/* Só o primeiro nome: nomes longos não empurram o resto (o completo fica no título). */}
                de {ownerName.trim().split(/\s+/)[0]}
                {status && (
                  <span className={STATUS_TEXT[status]}>
                    {" "}
                    · {STATUS_LABEL[status]}
                    {status !== "online" && lastSeen ? ` · visto ${lastSeen}` : ""}
                  </span>
                )}
              </span>
            </p>
          )}
        </div>
        {action && <div className="pointer-events-auto relative z-10">{action}</div>}
      </div>
      <div className="mt-auto flex flex-col gap-3">
      {hideStats ? (
        <p className="pointer-events-none m-0 flex min-h-[26px] items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
          <EyeOff className="size-3.5" /> PV, PM e PI visíveis só para o dono e o mestre
        </p>
      ) : (
        <div className="pointer-events-none flex gap-3">
          <Meter label="PV" stat={c.stats?.hp} className="bg-[var(--aq-hp,#e11d48)]" />
          <Meter label="PM" stat={c.stats?.mp} className="bg-[var(--aq-mp,#0284c7)]" />
          <Meter label="PI" stat={c.stats?.ip} className="bg-[var(--aq-ip,#059669)]" />
        </div>
      )}
      {statusIcons && statusIcons.length > 0 && (
        // Uma linha só: o que não cabe vira "+N" (abre a lista completa).
        <div className="pointer-events-auto relative z-10 flex h-6 items-center gap-1 overflow-hidden" aria-label="Status">
          {statusIcons.slice(0, statusIcons.length > STATUS_MAX ? STATUS_MAX - 1 : STATUS_MAX).map((it) => {
            const Icon = it.icon;
            return (
              <button
                type="button"
                key={it.key}
                aria-haspopup="dialog"
                onClick={() => setStatusKey(it.key)}
                title={it.hint ? `${it.label} — ${it.hint}` : it.label}
                aria-label={it.label}
                className={cn("aq-hit grid size-6 shrink-0 cursor-pointer place-items-center rounded-full border outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring", it.cls)}
                style={it.style}
              >
                <Icon className="size-3.5" />
              </button>
            );
          })}
          {statusIcons.length > STATUS_MAX && (
            <button
              type="button"
              aria-label={`Mais ${statusIcons.length - STATUS_MAX + 1} status`}
              title={statusIcons.slice(STATUS_MAX - 1).map((x) => x.label).join(", ")}
              onClick={() => setStatusKey(statusIcons[STATUS_MAX - 1].key)}
              className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full border bg-muted px-1.5 text-[0.6875rem] font-bold tabular-nums text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              +{statusIcons.length - STATUS_MAX + 1}
            </button>
          )}
          <StatusDialog items={statusIcons} openKey={statusKey} onOpenKey={setStatusKey} player={c} uid={viewerUid} setPlayer={undefined} />
        </div>
      )}
      {extra && <div className="relative z-10 cursor-pointer" onClick={onOpen}>{extra}</div>}
      </div>
    {img && (
        <Dialog open={zoom} onOpenChange={setZoom}>
          <DialogContent bottomSheet={false} className="tw max-w-[min(92vw,480px)] gap-3 border-0 bg-transparent p-0 shadow-none">
            <TiltPortrait src={img} alt={`Retrato de ${c.name || "personagem"}`}>
              <div className="space-y-1.5 px-4 pb-4 pt-3">
                <DialogTitle className="text-base">{c.name || "Sem nome"}</DialogTitle>
                <DialogDescription className="text-xs">
                  {classes || c.info?.identity || ""}
                  {ownerName ? `${classes || c.info?.identity ? " · " : ""}de ${ownerName}` : ""}
                </DialogDescription>
                {physicalParts(c.info || {}).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {physicalParts(c.info || {}).map((part: string) => (
                      <span key={part} className="rounded-md border bg-muted/50 px-1.5 py-px text-[0.6875rem] font-medium text-muted-foreground">
                        {part}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </TiltPortrait>
          </DialogContent>
        </Dialog>
      )}
    </motion.article>
  );
}


const ZOOM = 2.5;
const inside = (v: number) => Math.min(1, Math.max(0, v));

/**
 * A imagem da carta: o toque aproxima no ponto tocado e outro toque volta. Com zoom,
 * o mouse passeia pela imagem ao se mover e o dedo a arrasta.
 */
function ZoomImage({ src, alt, zoomed, onZoom, calm }: { src: string; alt: string; zoomed: boolean; onZoom: (v: boolean) => void; calm: boolean }) {
  const ox = useMotionValue(0.5);
  const oy = useMotionValue(0.5);
  const transformOrigin = useTransform([ox, oy] as any, ([a, b]: any) => `${a * 100}% ${b * 100}%`);
  const drag = React.useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const at = (e: { clientX: number; clientY: number; currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    ox.set(inside((e.clientX - r.left) / r.width));
    oy.set(inside((e.clientY - r.top) / r.height));
  };
  const move = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!zoomed) return;
    if (e.pointerType === "mouse") return at(e);
    const d = drag.current;
    if (!d) return;
    const r = e.currentTarget.getBoundingClientRect();
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    ox.set(inside(ox.get() - dx / (r.width * (ZOOM - 1))));
    oy.set(inside(oy.get() - dy / (r.height * (ZOOM - 1))));
    drag.current = { x: e.clientX, y: e.clientY, moved: true };
  };
  return (
    <button
      type="button"
      aria-pressed={zoomed}
      aria-label={zoomed ? "Afastar a imagem" : "Aproximar a imagem"}
      title={zoomed ? "Afastar" : "Aproximar"}
      onPointerDown={(e) => (drag.current = { x: e.clientX, y: e.clientY, moved: false })}
      onPointerMove={move}
      onClick={(e) => {
        if (drag.current?.moved) return void (drag.current = null); // foi arraste, não toque
        drag.current = null;
        if (!zoomed) {
          if (e.detail) at(e);
          else (ox.set(0.5), oy.set(0.5)); // pelo teclado, no centro
        }
        onZoom(!zoomed);
      }}
      className={cn("block w-full overflow-hidden p-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", zoomed ? "cursor-zoom-out touch-none" : "cursor-zoom-in")}
    >
      <motion.img src={src} alt={alt} draggable={false} initial={false} animate={{ scale: zoomed ? ZOOM : 1 }} transition={calm ? { duration: 0 } : { type: "spring", bounce: 0, duration: 0.35 }} style={{ transformOrigin }} className="block max-h-[70vh] w-full object-cover" />
    </button>
  );
}

/** Retrato ampliado com efeito de carta (inclina e brilha seguindo o ponteiro). O toque na imagem aproxima. */
export function TiltPortrait({ src, alt, children }: { src: string; alt: string; children?: React.ReactNode }) {
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const sx = useSpring(x, { stiffness: 220, damping: 28 });
  const sy = useSpring(y, { stiffness: 220, damping: 28 });
  const rotateY = useTransform(sx, [0, 1], [-10, 10]);
  const rotateX = useTransform(sy, [0, 1], [8, -8]);
  const glareX = useTransform(sx, (v) => `${v * 100}%`);
  const glareY = useTransform(sy, (v) => `${v * 100}%`);
  const glare = useTransform(
    [glareX, glareY] as any,
    ([gx, gy]: any) => `radial-gradient(circle at ${gx} ${gy}, rgb(255 255 255 / 0.55), transparent 55%)`
  );
  const reduce = useReducedMotion();
  const [zoomed, setZoomed] = React.useState(false);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || zoomed) return; // com zoom, a carta fica parada
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width);
    y.set((e.clientY - r.top) / r.height);
  };
  const leave = () => {
    x.set(0.5);
    y.set(0.5);
  };
  return (
    <div style={{ perspective: 1000 }} onPointerMove={move} onPointerLeave={leave}>
      <motion.div
        style={{ rotateX: reduce ? 0 : rotateX, rotateY: reduce ? 0 : rotateY, transformStyle: "preserve-3d" }}
        className="relative overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)]"
      >
        <ZoomImage src={src} alt={alt} zoomed={zoomed} calm={!!reduce} onZoom={(v) => (leave(), setZoomed(v))} />
        {!reduce && !zoomed && (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-soft-light"
            style={{ background: glare }}
          />
        )}
        {children}
      </motion.div>
    </div>
  );
}
