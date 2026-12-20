import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { spotifyLink, type SpotifyItem } from "./SpotifyPlayer";

/** Campo para ligar uma playlist. `onSave` recebe o link (null = remover) e lança Error com o motivo se não der. */
export default function SpotifyField({ item, onSave, hint }: { item?: SpotifyItem | null; onSave: (url: string | null) => unknown; hint: string }) {
  const saved = item ? spotifyLink(item) : "";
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
      <p className="m-0 text-xs text-muted-foreground">{hint} No Spotify: ⋯ → Compartilhar → Copiar link da playlist. Ela precisa ser pública.</p>
      <div className="flex flex-wrap gap-2">
        <Input value={url} inputMode="url" autoComplete="off" maxLength={1000} aria-label="Link da playlist no Spotify" placeholder="https://open.spotify.com/playlist/…" className="min-w-48 flex-1" onChange={(e) => setUrl(e.target.value)} />
        <Button type="submit" disabled={busy || !url.trim() || url.trim() === saved}>{busy ? "Salvando…" : item ? "Atualizar" : "Ligar playlist"}</Button>
        {item && <Button type="button" variant="ghost" disabled={busy} onClick={() => save(null)}>Remover</Button>}
      </div>
    </form>
  );
}
