import * as React from "react";
import { ExternalLink, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import SpotifyField from "@/components/shell/SpotifyField";
import { toast } from "@/components/shell/toast";
import { openSpotify, SPOTIFY_OUTSIDE, SpotifyIcon, spotifyLink, useSpotify, YoutubeIcon, youtubeLink, type SpotifyItem } from "@/components/shell/SpotifyPlayer";
import { updateGroup } from "@local-db/groups";

/** Playlist da mesa, na aba Mesa. Todos veem. O player só é carregado quando a pessoa pede. */
export function SpotifyCard({ group }: { group: any }) {
  const s = group.spotify as SpotifyItem | null;
  const playing = useSpotify();
  if (!s) return null;
  const on = playing?.id === s.id;
  return (
    <section aria-label="Playlist da mesa no Spotify" className="tw mb-4 flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3">
      <SpotifyIcon big />
      <span className="min-w-36 flex-1">
        <span className="block text-sm font-semibold">{s.type === "track" ? "Música da mesa" : s.type === "album" ? "Álbum da mesa" : "Playlist da mesa"}</span>
        <span className="block text-xs text-muted-foreground">{on ? "O player está no canto da tela e continua tocando nas outras páginas." : SPOTIFY_OUTSIDE ? "No app, ela abre no seu navegador, com a sua conta e a música inteira." : "Cada pessoa ouve no próprio aparelho. Ao tocar, o player do Spotify é carregado."}</span>
      </span>
      <span className="flex flex-wrap gap-1.5">
        {!SPOTIFY_OUTSIDE && <Button asChild size="sm" variant="ghost"><a href={spotifyLink(s)} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink /> Abrir no Spotify</a></Button>}
        <Button size="sm" variant={on ? "outline" : "default"} onClick={() => openSpotify(on ? null : s)}>{on ? "Fechar o player" : SPOTIFY_OUTSIDE ? <><ExternalLink /> Ouvir no Spotify</> : <><Play /> Ouvir aqui</>}</Button>
      </span>
    </section>
  );
}

/** O mestre cola o link da playlist (aba Ajustes). */
export function SpotifyForm({ group }: { group: any }) {
  const save = async (url: string | null) => {
    const g: any = await updateGroup(group.id, { spotify: url ? { url } : null } as any);
    if (url && !g?.spotify) throw new Error("O servidor ainda está atualizando. Tente de novo em um minuto.");
    toast.success(url ? "Música ligada à mesa" : "Música removida da mesa");
  };
  return <SpotifyField item={group.spotify} onSave={save} hint="Cole o link de uma música, playlist ou álbum, e a mesa ganha um player na aba Mesa." />;
}

/** Playlist (ou vídeo) do YouTube da mesa, na aba Mesa. Toca no site e no app. */
export function YoutubeCard({ group }: { group: any }) {
  const y = group.youtube as { type: "playlist" | "video"; id: string } | null;
  const playing = useSpotify();
  if (!y) return null;
  const on = playing?.id === y.id;
  return (
    <section aria-label="Playlist da mesa no YouTube" className="tw mb-4 flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3">
      <YoutubeIcon big />
      <span className="min-w-36 flex-1">
        <span className="block text-sm font-semibold">{y.type === "video" ? "Vídeo da mesa" : "Playlist da mesa"}</span>
        <span className="block text-xs text-muted-foreground">{on ? "O player está no canto da tela e continua tocando nas outras páginas." : "Cada pessoa assiste no próprio aparelho. Ao tocar, o player do YouTube é carregado."}</span>
      </span>
      <span className="flex flex-wrap gap-1.5">
        <Button asChild size="sm" variant="ghost"><a href={youtubeLink(y)} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink /> Abrir no YouTube</a></Button>
        <Button size="sm" variant={on ? "outline" : "default"} onClick={() => openSpotify(on ? null : { provider: "youtube", ...y })}>{on ? "Fechar o player" : <><Play /> Ouvir aqui</>}</Button>
      </span>
    </section>
  );
}

/** O mestre cola o link da playlist do YouTube (aba Ajustes). */
export function YoutubeForm({ group }: { group: any }) {
  const save = async (url: string | null) => {
    const g: any = await updateGroup(group.id, { youtube: url ? { url } : null } as any);
    if (url && !g?.youtube) throw new Error("O servidor ainda está atualizando. Tente de novo em um minuto.");
    toast.success(url ? "Playlist do YouTube ligada à mesa" : "Playlist do YouTube removida da mesa");
  };
  return <SpotifyField provider="youtube" item={group.youtube} onSave={save} hint="Cole o link de uma playlist ou de um vídeo do YouTube, e a mesa ganha um player na aba Mesa." />;
}
