import React, { useState } from "react";
import { Pause, Pencil, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SpotifyIcon, YoutubeIcon, isYoutube, openSpotify, useSpotify } from "@/components/shell/SpotifyPlayer";
import { npcTheme, withTheme } from "../../libs/npcTheme";

const Brand = ({ item }) => (isYoutube(item) ? <YoutubeIcon /> : <SpotifyIcon />);

/** Botão que toca (ou fecha) o tema do NPC no player do site. Some quando não há tema. */
export function ThemeButton({ npc, compact = false }) {
  const playing = useSpotify();
  const item = npcTheme(npc);
  if (!item) return null;
  const on = playing?.id === item.id;
  const label = on ? "Fechar o tema" : "Tocar o tema";
  return (
    <Button type="button" size="sm" variant={on ? "secondary" : "outline"} aria-pressed={on} aria-label={label} title={label} onClick={() => openSpotify(on ? null : item)}>
      <Brand item={item} /> {!compact && (on ? "Fechar" : "Tema")} {compact && (on ? <Pause /> : <Play />)}
    </Button>
  );
}

/** Campo do tema: um link só, e o site reconhece se é do YouTube ou do Spotify. */
export function ThemeField({ npc, setNpc }) {
  const item = npcTheme(npc);
  const [url, setUrl] = useState("");
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState("");
  const save = (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      withTheme({}, url); // confere antes: um erro dentro do setState não chegaria aqui
      setNpc((p) => withTheme(p, url));
      setUrl("");
      setErr("");
      setEditing(false);
    } catch (x) {
      setErr(x.message);
    }
  };
  if (item && !editing)
    return (
      <div className="flex min-h-10 flex-wrap items-center gap-2 rounded-lg border bg-background px-2.5 py-1.5 text-sm">
        <Brand item={item} />
        <span className="min-w-0 flex-1 truncate">{item.type === "video" ? "Vídeo" : item.type === "album" ? "Álbum" : "Playlist"} {isYoutube(item) ? "do YouTube" : "do Spotify"}</span>
        <ThemeButton npc={npc} compact />
        <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(true)}><Pencil /> Trocar</Button>
        <Button type="button" size="icon-sm" variant="ghost" aria-label="Tirar a música" title="Tirar a música" className="text-muted-foreground hover:text-destructive" onClick={() => setNpc((p) => withTheme(p, ""))}><Trash2 /></Button>
      </div>
    );
  return (
    <form onSubmit={save} className="space-y-1.5">
      <div className="flex gap-2">
        <Input value={url} inputMode="url" autoComplete="off" autoFocus={editing} maxLength={1000} onChange={(e) => (setUrl(e.target.value), setErr(""))} placeholder="Link do YouTube ou do Spotify" aria-label="Link da música tema" aria-invalid={!!err} className="h-10 min-w-0 flex-1" />
        <Button type="submit" className="h-10" disabled={!url.trim()}>Usar</Button>
        {editing && <Button type="button" variant="ghost" className="h-10" onClick={() => (setEditing(false), setUrl(""), setErr(""))}>Cancelar</Button>}
      </div>
      {err ? <p role="alert" className="m-0 text-xs text-destructive">{err}</p> : <p className="m-0 text-[0.6875rem] text-muted-foreground">Do YouTube serve vídeo ou playlist; do Spotify, playlist ou álbum.</p>}
    </form>
  );
}
