import React, { useState } from "react";
import { Pause, Pencil, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { SpotifyIcon, YoutubeIcon, isYoutube, openSpotify, spotifyLink, useSpotify, youtubeLink } from "@/components/shell/SpotifyPlayer";
import { useMusicPreview } from "@local-db/musicPreview";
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

/** O tema na linha de etiquetas do card: serviço, título e tocar. Sem capa, que só carrega no editor. */
export function ThemeChip({ npc }) {
  const item = npcTheme(npc);
  const { title } = useMusicPreview(item);
  const playing = useSpotify();
  if (!item) return null;
  const on = playing?.id === item.id;
  const name = title || "Música tema";
  return (
    <button type="button" aria-pressed={on} aria-label={`${on ? "Fechar" : "Tocar"} o tema: ${name}`} title={`${on ? "Fechar" : "Tocar"}: ${name}`} onClick={() => openSpotify(on ? null : item)} className={cn("inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-lg border px-1.5 text-xs font-medium outline-none transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/15" : "bg-background/70 hover:bg-accent")}>
      <Brand item={item} />
      <span className="max-w-56 truncate">{name}</span>
      {on ? <Pause className="size-3.5 shrink-0" /> : <Play className="size-3.5 shrink-0" />}
    </button>
  );
}

const KIND = { video: "Vídeo", track: "Música", album: "Álbum", playlist: "Playlist" };
/** O tema escolhido, com capa e título. A capa fica inteira e sem nada por cima, como eles pedem, e leva à página da música. */
function ThemeCard({ npc, item, onEdit, onRemove }) {
  const { title, by, image } = useMusicPreview(item);
  const [broken, setBroken] = useState(null);
  const yt = isYoutube(item);
  const link = yt ? youtubeLink(item) : spotifyLink(item);
  const where = yt ? "YouTube" : "Spotify";
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-background p-2.5">
      {image && broken !== image && (
        <a href={link} target="_blank" rel="noopener noreferrer nofollow" title={`Abrir no ${where}`} className="shrink-0 rounded outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <img src={image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(image)} className={yt ? "block aspect-video w-32 rounded object-cover" : "block h-20 w-auto max-w-32 rounded object-contain"} />
        </a>
      )}
      <div className="min-w-0 flex-1 basis-40">
        <a href={link} target="_blank" rel="noopener noreferrer nofollow" className="line-clamp-2 break-words text-sm font-semibold hover:underline">{title || `${KIND[item.type]} do ${where}`}</a>
        <p className="m-0 mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><Brand item={item} /> {[KIND[item.type], by].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="flex items-center gap-1">
        <ThemeButton npc={npc} compact />
        <Button type="button" size="sm" variant="ghost" onClick={onEdit}><Pencil /> Trocar</Button>
        <Button type="button" size="icon-sm" variant="ghost" aria-label="Tirar a música" title="Tirar a música" className="text-muted-foreground hover:text-destructive" onClick={onRemove}><Trash2 /></Button>
      </div>
    </div>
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
  if (item && !editing) return <ThemeCard npc={npc} item={item} onEdit={() => setEditing(true)} onRemove={() => setNpc((p) => withTheme(p, ""))} />;
  return (
    <form onSubmit={save} className="space-y-1.5">
      <div className="flex gap-2">
        <Input value={url} inputMode="url" autoComplete="off" autoFocus={editing} maxLength={1000} onChange={(e) => (setUrl(e.target.value), setErr(""))} placeholder="Link do YouTube ou do Spotify" aria-label="Link da música tema" aria-invalid={!!err} className="h-10 min-w-0 flex-1" />
        <Button type="submit" className="h-10" disabled={!url.trim()}>Usar</Button>
        {editing && <Button type="button" variant="ghost" className="h-10" onClick={() => (setEditing(false), setUrl(""), setErr(""))}>Cancelar</Button>}
      </div>
      {err ? <p role="alert" className="m-0 text-xs text-destructive">{err}</p> : <p className="m-0 text-[0.6875rem] text-muted-foreground">Serve uma música só, uma playlist ou um álbum.</p>}
    </form>
  );
}
