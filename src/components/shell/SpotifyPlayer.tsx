import * as React from "react";
import { FaSpotify } from "react-icons/fa";
import { ChevronDown, ChevronUp, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { desktop } from "@/lib/desktop";
import { cn } from "@/lib/utils";
import InfoTip from "./InfoTip";
import { toast } from "./toast";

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
/**
 * O app para Windows só tocaria trechos: a música inteira é protegida (Widevine), e o
 * Electron comum não traz esse componente. Lá, a playlist abre no navegador da pessoa.
 */
export const SPOTIFY_OUTSIDE = !!desktop;
/** Abre o player com esta playlist (null fecha). Só um clique da pessoa deve chamar: antes dele nada é carregado do Spotify. */
export function openSpotify(item: SpotifyItem | null) {
  if (item && SPOTIFY_OUTSIDE) {
    window.open(spotifyLink(item), "_blank", "noopener"); // o app entrega ao navegador padrão
    toast.success("Playlist aberta no seu navegador");
    return;
  }
  now = item;
  listeners.forEach((fn) => fn());
}
const subscribe = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));
export const useSpotify = () => React.useSyncExternalStore(subscribe, () => now);

const SMALL = 80; // alturas que o Spotify oferece
const TALL = 352;
const WIDTH = "min(372px, calc(100vw - 3.5rem))"; // o mínimo deles é 280
const NARROW = 940; // abaixo disto, a barra de rolagem (à direita) passaria por cima do player: sobe
const MIDDLE = 1240; // o mesmo para os avisos do centro

export default function SpotifyPlayer() {
  const item = useSpotify();
  const [tall, setTall] = React.useState(false); // lista de músicas aberta
  const ref = React.useRef<HTMLElement | null>(null);
  React.useEffect(() => setTall(false), [item?.id]);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const root = document.documentElement.style;
    const update = () => {
      const h = `${Math.round(el.getBoundingClientRect().height) + 8}px`;
      root.setProperty("--aniq-player-h", h);
      root.setProperty("--aniq-player-wide-h", window.innerWidth < NARROW ? h : "0px");
      root.setProperty("--aniq-player-mid-h", window.innerWidth < MIDDLE ? h : "0px");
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
      root.removeProperty("--aniq-player-mid-h");
    };
  }, [item?.id]);
  if (!item) return null;
  return (
    <section
      ref={ref}
      aria-label="Player de música"
      data-slot="spotify-player"
      style={{ bottom: "calc(0.5rem + var(--aniq-dock-left-h, 0px))" }}
      className="tw fixed left-2 z-[1095] flex items-start gap-0.5 rounded-2xl border bg-card p-1 text-card-foreground shadow-lg"
    >
      <iframe
        key={item.id}
        title="Player do Spotify"
        src={`https://open.spotify.com/embed/${item.type}/${encodeURIComponent(item.id)}`}
        height={tall ? TALL : SMALL}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        style={{ width: WIDTH }}
        className="rounded-xl border-0"
      />
      {/* Ao lado, e não por cima: cobrir o player vai contra as regras deles. */}
      <div className="flex flex-col">
        <Button size="icon-sm" variant="ghost" className="size-[26px]" aria-label="Fechar o player" title="Fechar" onClick={() => openSpotify(null)}><X /></Button>
        <Button size="icon-sm" variant="ghost" className="size-[26px]" aria-expanded={tall} aria-label={tall ? "Diminuir o player" : "Abrir a lista de músicas"} title={tall ? "Diminuir" : "Lista de músicas"} onClick={() => setTall(!tall)}>{tall ? <ChevronDown /> : <ChevronUp />}</Button>
        <InfoTip label="Volume e conta" align="start" className="size-[26px] rounded-md">
          <p className="m-0 text-muted-foreground"><b className="text-foreground">Volume:</b> o Spotify não deixa outros sites mudarem o volume do player. Use o do aparelho (no Windows, o Misturador de volume separa o navegador do resto) ou ouça pelo aplicativo deles, que tem controle próprio.</p>
          <p className="m-0 text-muted-foreground"><b className="text-foreground">Só toca um trecho?</b> Entre em open.spotify.com neste navegador e aperte o play aqui de novo. Se o navegador perguntar, permita que o Spotify use os cookies dele: assim a conta continua conectada.</p>
          <Button asChild size="sm" variant="outline" className="self-start"><a href={spotifyLink(item)} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink /> Abrir no Spotify</a></Button>
        </InfoTip>
      </div>
    </section>
  );
}
