import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { spotifyLink, youtubeLink, type SpotifyItem } from "./SpotifyPlayer";

const HOW = {
  spotify: { how: "No Spotify: ⋯ → Compartilhar → Copiar link da música, da playlist ou do álbum. Playlists precisam ser públicas.", label: "Link da música no Spotify", placeholder: "https://open.spotify.com/playlist/…" },
  youtube: { how: "No YouTube: abra a playlist → Compartilhar → Copiar. Ela precisa ser pública ou não listada. Uma música só (um vídeo) também serve.", label: "Link da playlist no YouTube", placeholder: "https://www.youtube.com/playlist?list=…" },
};

/** Campo para ligar uma playlist. `onSave` recebe o link (null = remover) e lança Error com o motivo se não der. */
export default function SpotifyField({ item, onSave, hint, provider = "spotify" }: { item?: { type: string; id: string } | null; onSave: (url: string | null) => unknown; hint: string; provider?: "spotify" | "youtube" }) {
  const saved = item ? (provider === "youtube" ? youtubeLink(item) : spotifyLink(item as SpotifyItem)) : "";
  const how = HOW[provider];
  const [url, setUrl] = React.useState(saved);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => setUrl(saved), [saved]);
  const save = async (value: string | null) => {
    setBusy(true);
    try {
      await onSave(value);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="tw flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        save(url.trim());
      }}
    >
      <p className="m-0 text-xs text-muted-foreground">{hint} {how.how}</p>
      <div className="flex flex-wrap gap-2">
        <Input value={url} inputMode="url" autoComplete="off" maxLength={1000} aria-label={how.label} placeholder={how.placeholder} className="min-w-48 flex-1" onChange={(e) => setUrl(e.target.value)} />
        <Button type="submit" disabled={busy || !url.trim() || url.trim() === saved}>{busy ? "Salvando…" : item ? "Atualizar" : "Ligar música"}</Button>
        {item && <Button type="button" variant="ghost" disabled={busy} onClick={() => save(null)}>Remover</Button>}
      </div>
    </form>
  );
}
