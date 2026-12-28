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
  type: "track" | "playlist" | "album";
  id: string;
}
export const spotifyLink = (s: SpotifyItem) => `https://open.spotify.com/${s.type}/${encodeURIComponent(s.id)}`;

/*
 * YouTube (developers.google.com/youtube/terms e /branding): o player fica como eles
 * o entregam, com pelo menos 200 × 200 px e nada por cima; o ícone vai nas cores
 * oficiais (vermelho com o triângulo branco), sem mudar a forma; e nada sugere parceria.
 * Usamos o youtube-nocookie.com, o modo de privacidade aprimorada deles.
 */
export interface YoutubeItem {
  provider: "youtube";
  type: "playlist" | "video";
  id: string;
}
export type MusicItem = SpotifyItem | YoutubeItem;
export const isYoutube = (i: MusicItem | null | undefined): i is YoutubeItem => (i as any)?.provider === "youtube";
export const youtubeLink = (y: { type: string; id: string }) =>
  y.type === "video" ? `https://www.youtube.com/watch?v=${encodeURIComponent(y.id)}` : `https://www.youtube.com/playlist?list=${encodeURIComponent(y.id)}`;
const youtubeEmbed = (y: YoutubeItem) =>
  y.type === "video" ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(y.id)}?rel=0` : `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(y.id)}&rel=0`;

/** Ícone do YouTube nas cores oficiais: o retângulo vermelho com o triângulo branco. */
export const YoutubeIcon = ({ big }: { big?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("tw shrink-0", big ? "h-7 w-8" : "h-[18px] w-6")}>
    <path fill="#FF0000" d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81Z" />
    <path fill="#FFFFFF" d="M9.55 15.57V8.43L15.82 12l-6.27 3.57Z" />
  </svg>
);

/** Símbolo do Spotify. Só `big` muda o tamanho: cor do tema ou menos de 21 px não podem. */
export const SpotifyIcon = ({ big }: { big?: boolean }) => <FaSpotify aria-hidden="true" className={cn("tw shrink-0 text-black dark:text-white", big ? "size-8" : "size-[21px]")} />;

/* O player fica fora das telas, para a música seguir enquanto a pessoa troca de página. */
let now: MusicItem | null = null;
const listeners = new Set<() => void>();
/**
 * O app para Windows só tocaria trechos: a música inteira é protegida (Widevine), e o
 * Electron comum não traz esse componente. Lá, a playlist abre no navegador da pessoa.
 */
export const SPOTIFY_OUTSIDE = !!desktop;
/**
 * Abre o player com esta playlist do Spotify ou do YouTube (null fecha). Só um clique da
 * pessoa deve chamar: antes dele nada é carregado deles. O YouTube toca dentro do app também.
 */
export function openSpotify(item: MusicItem | null) {
  if (item && SPOTIFY_OUTSIDE && !isYoutube(item)) {
    window.open(spotifyLink(item), "_blank", "noopener"); // o app entrega ao navegador padrão
    toast.success("Música aberta no seu navegador");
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
  const yt = isYoutube(item);
  return (
    <section
      ref={ref}
      aria-label={yt ? "Player do YouTube" : "Player de música"}
      data-slot="spotify-player"
      style={{ bottom: "calc(0.5rem + var(--aniq-dock-left-h, 0px))" }}
      className="tw fixed left-2 z-[1095] flex items-start gap-0.5 rounded-2xl border bg-card p-1 text-card-foreground shadow-lg"
    >
      {yt ? (
        <iframe
          key={`yt-${item.id}`}
          title="Player do YouTube"
          src={youtubeEmbed(item)}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          style={{ width: WIDTH, aspectRatio: "16 / 9", minHeight: 200 }}
          className="rounded-xl border-0 bg-black"
        />
      ) : (
        <iframe
          key={item.id}
          title="Player do Spotify"
          src={`https://open.spotify.com/embed/${item.type}/${encodeURIComponent(item.id)}`}
          height={tall ? TALL : SMALL}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          style={{ width: WIDTH }}
          className="rounded-xl border-0"
        />
      )}
      {/* Ao lado, e não por cima: cobrir o player vai contra as regras deles. */}
      <div className="flex flex-col">
        <Button size="icon-sm" variant="ghost" className="size-[26px]" aria-label="Fechar o player" title="Fechar" onClick={() => openSpotify(null)}><X /></Button>
        {!yt && item.type !== "track" && <Button size="icon-sm" variant="ghost" className="size-[26px]" aria-expanded={tall} aria-label={tall ? "Diminuir o player" : "Abrir a lista de músicas"} title={tall ? "Diminuir" : "Lista de músicas"} onClick={() => setTall(!tall)}>{tall ? <ChevronDown /> : <ChevronUp />}</Button>}
        {yt ? (
          <InfoTip label="Sobre o player do YouTube" align="start" className="size-[26px] rounded-md">
            <p className="m-0 text-muted-foreground">O volume, a lista e a tela cheia ficam nos controles do próprio player. Ele usa o modo de privacidade aprimorada do YouTube.</p>
            <Button asChild size="sm" variant="outline" className="self-start"><a href={youtubeLink(item)} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink /> Abrir no YouTube</a></Button>
          </InfoTip>
        ) : (
        <InfoTip label="Volume e conta" align="start" className="size-[26px] rounded-md">
          <p className="m-0 text-muted-foreground"><b className="text-foreground">Volume:</b> o Spotify não deixa outros sites mudarem o volume do player. Use o do aparelho (no Windows, o Misturador de volume separa o navegador do resto) ou ouça pelo aplicativo deles, que tem controle próprio.</p>
          <p className="m-0 text-muted-foreground"><b className="text-foreground">Só toca um trecho?</b> Entre em open.spotify.com neste navegador e aperte o play aqui de novo. Se o navegador perguntar, permita que o Spotify use os cookies dele: assim a conta continua conectada.</p>
          <Button asChild size="sm" variant="outline" className="self-start"><a href={spotifyLink(item)} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink /> Abrir no Spotify</a></Button>
        </InfoTip>
        )}
      </div>
    </section>
  );
}
