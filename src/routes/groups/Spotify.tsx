import * as React from "react";
import { ExternalLink, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { openSpotify, SpotifyIcon, spotifyLink, useSpotify, type SpotifyItem } from "@/components/shell/SpotifyPlayer";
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
        <span className="block text-sm font-semibold">{s.type === "album" ? "Álbum da mesa" : "Playlist da mesa"}</span>
        <span className="block text-xs text-muted-foreground">{on ? "O player está no canto da tela e continua tocando nas outras páginas." : "Cada pessoa ouve no próprio aparelho. Ao tocar, o player do Spotify é carregado."}</span>
      </span>
      <span className="flex flex-wrap gap-1.5">
        <Button asChild size="sm" variant="ghost"><a href={spotifyLink(s)} target="_blank" rel="noopener noreferrer nofollow"><ExternalLink /> Abrir no Spotify</a></Button>
        <Button size="sm" variant={on ? "outline" : "default"} onClick={() => openSpotify(on ? null : s)}>{on ? "Fechar o player" : <><Play /> Ouvir aqui</>}</Button>
      </span>
    </section>
  );
}

/** O mestre cola o link da playlist (aba Ajustes). */
export function SpotifyForm({ group }: { group: any }) {
  const s = group.spotify as SpotifyItem | null;
  const saved = s ? spotifyLink(s) : "";
  const [url, setUrl] = React.useState(saved);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => setUrl(saved), [saved]);
  const save = async (value: { url: string } | null) => {
    setBusy(true);
    try {
      const g: any = await updateGroup(group.id, { spotify: value } as any);
      if (value && !g?.spotify) throw new Error("O servidor ainda está atualizando. Tente de novo em um minuto.");
      toast.success(value ? "Playlist ligada ao grupo" : "Playlist removida do grupo");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        save({ url: url.trim() });
      }}
    >
      <p className="m-0 text-xs text-muted-foreground">Cole o link de uma playlist ou de um álbum, e a mesa ganha um player na aba Mesa. No Spotify: ⋯ → Compartilhar → Copiar link da playlist. Ela precisa ser pública.</p>
      <div className="flex flex-wrap gap-2">
        <Input value={url} inputMode="url" autoComplete="off" maxLength={1000} aria-label="Link da playlist no Spotify" placeholder="https://open.spotify.com/playlist/…" className="min-w-48 flex-1" onChange={(e) => setUrl(e.target.value)} />
        <Button type="submit" disabled={busy || !url.trim() || url.trim() === saved}>{busy ? "Salvando…" : s ? "Atualizar" : "Ligar playlist"}</Button>
        {s && <Button type="button" variant="ghost" disabled={busy} onClick={() => save(null)}>Remover</Button>}
      </div>
    </form>
  );
}
