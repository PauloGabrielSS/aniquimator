import * as React from "react";
import { FaSpotify } from "react-icons/fa";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
const NARROW = 700; // abaixo disto, o player ocupa a largura e os avisos da direita também sobem

export default function SpotifyPlayer() {
  const item = useSpotify();
  const [tall, setTall] = React.useState(false);
  const ref = React.useRef<HTMLElement | null>(null);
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
      aria-label="Música da mesa"
      data-slot="spotify-player"
      style={{ bottom: "calc(0.5rem + var(--aniq-dock-left-h, 0px))" }}
      className="tw fixed left-2 z-[1095] flex w-80 max-w-[calc(100vw-1rem)] flex-col gap-1 rounded-2xl border bg-card p-1.5 text-card-foreground shadow-lg"
    >
      <div className="flex items-center gap-1 pl-1.5">
        <span className="min-w-0 flex-1 truncate text-xs font-medium">Música da mesa</span>
        <Button size="icon-sm" variant="ghost" aria-expanded={tall} aria-label={tall ? "Mostrar só o player" : "Mostrar a lista de músicas"} onClick={() => setTall(!tall)}>{tall ? <ChevronDown /> : <ChevronUp />}</Button>
        <Button size="icon-sm" variant="ghost" aria-label="Fechar a música" onClick={() => openSpotify(null)}><X /></Button>
      </div>
      <iframe
        key={item.id}
        title="Player do Spotify"
        src={`https://open.spotify.com/embed/${item.type}/${encodeURIComponent(item.id)}`}
        height={tall ? TALL : SMALL}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        className="w-full rounded-xl border-0"
      />
    </section>
  );
}
