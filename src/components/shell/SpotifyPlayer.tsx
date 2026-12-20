import * as React from "react";
import { FaSpotify } from "react-icons/fa";
import { ChevronDown, ChevronUp, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import InfoTip from "./InfoTip";

/*
 * Regras do Spotify (developer.spotify.com/documentation/embeds/terms e /design):
 * o player aparece como eles o entregam, sem nada por cima e sem mudar a forma;
 * o símbolo fica em preto ou branco sobre as cores do site, com 21 px ou mais, sem
 * distorcer; e o site não pode sugerir parceria com o Spotify.
 */
export interface SpotifyItem {
  type: "playlist" | "album";
  id: string;
}
export const spotifyLink = (s: SpotifyItem) => `https://open.spotify.com/${s.type}/${encodeURIComponent(s.id)}`;

/** Símbolo do Spotify. Só `big` muda o tamanho: cor do tema ou menos de 21 px não podem. */
export const SpotifyIcon = ({ big }: { big?: boolean }) => <FaSpotify aria-hidden="true" className={cn("tw shrink-0 text-black dark:text-white", big ? "size-8" : "size-[21px]")} />;

/* O player fica fora das telas, para a música seguir enquanto a pessoa troca de página. */
let now: SpotifyItem | null = null;
const listeners = new Set<() => void>();
/** Abre o player com esta playlist (null fecha). Só um clique da pessoa deve chamar: antes dele nada é carregado do Spotify. */
export function openSpotify(item: SpotifyItem | null) {
  now = item;
  listeners.forEach((fn) => fn());
}
const subscribe = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));
export const useSpotify = () => React.useSyncExternalStore(subscribe, () => now);

const SMALL = 80; // alturas que o Spotify oferece
const TALL = 352;
const WIDTH = 280; // largura mínima deles: menos que isso corta o player
const NARROW = 700; // abaixo disto, o player ocupa a largura e os avisos da direita também sobem
const OPEN_MS = 250; // só passar por cima não abre
const CLOSE_MS = 500;

export default function SpotifyPlayer() {
  const item = useSpotify();
  const [pinned, setPinned] = React.useState(false); // lista aberta pelo botão
  const [hover, setHover] = React.useState(false);
  const timer = React.useRef(0);
  const ref = React.useRef<HTMLElement | null>(null);
  const tall = pinned || hover;
  const point = (on: boolean) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return; // no toque, quem abre é o botão
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setHover(on), on ? OPEN_MS : CLOSE_MS);
  };
  React.useEffect(() => {
    setPinned(false);
    setHover(false);
    return () => window.clearTimeout(timer.current);
  }, [item?.id]);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const root = document.documentElement.style;
    const update = () => {
      const h = `${Math.round(el.getBoundingClientRect().height) + 8}px`;
      root.setProperty("--aniq-player-h", h);
      root.setProperty("--aniq-player-wide-h", window.innerWidth < NARROW ? h : "0px");
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
      root.removeProperty("--aniq-player-h");
      root.removeProperty("--aniq-player-wide-h");
    };
  }, [item?.id]);
  if (!item) return null;
  return (
    <section
      ref={ref}
      aria-label="Player de música"
      data-slot="spotify-player"
      onPointerEnter={point(true)}
      onPointerLeave={point(false)}
      style={{ bottom: "calc(0.5rem + var(--aniq-dock-left-h, 0px))" }}
      className="tw fixed left-2 z-[1095] flex items-start gap-0.5 rounded-2xl border bg-card p-1 text-card-foreground shadow-lg"
    >
      <iframe
        key={item.id}
        title="Player do Spotify"
        src={`https://open.spotify.com/embed/${item.type}/${encodeURIComponent(item.id)}`}
        width={WIDTH}
        height={tall ? TALL : SMALL}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        className="rounded-xl border-0"
      />
      {/* Ao lado, e não por cima: cobrir o player vai contra as regras deles. */}
      <div className="flex flex-col">
        <Button size="icon-sm" variant="ghost" className="size-[26px]" aria-label="Fechar o player" title="Fechar" onClick={() => openSpotify(null)}><X /></Button>
        <Button size="icon-sm" variant="ghost" className="size-[26px]" aria-pressed={pinned} aria-label={pinned ? "Diminuir o player" : "Manter a lista de músicas aberta"} title={pinned ? "Diminuir" : "Manter aberto"} onClick={() => (setPinned(!pinned), setHover(false))}>{pinned ? <ChevronDown /> : <ChevronUp />}</Button>
        <InfoTip label="Volume e conta" align="start" className="size-[26px] rounded-md">
          <p className="m-0 text-muted-foreground"><b className="text-foreground">Volume:</b> o Spotify não deixa outros sites mudarem o volume do player. Use o do aparelho (no Windows, o Misturador de volume separa o navegador do resto) ou ouça pelo aplicativo deles, que tem controle próprio.</p>
          <p className="m-0 text-muted-foreground"><b className="text-foreground">Só toca um trecho?</b> Entre em open.spotify.com neste navegador e aperte o play aqui de novo. Se o navegador perguntar, permita que o Spotify use os cookies dele: assim a conta continua conectada.</p>
          <Button asChild size="sm" variant="outline" className="self-start"><a href={spotifyLink(item)} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink /> Abrir no Spotify</a></Button>
        </InfoTip>
      </div>
    </section>
  );
}
