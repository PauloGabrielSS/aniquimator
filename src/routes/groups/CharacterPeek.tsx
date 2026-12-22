import * as React from "react";
import { Lock } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useTranslate } from "@/translation/translate";
import { openSpotify, SPOTIFY_OUTSIDE, SpotifyIcon, useSpotify, YoutubeIcon } from "@/components/shell/SpotifyPlayer";
// @ts-ignore módulo em JS
import { savedSpotify } from "@/libs/spotify";
// @ts-ignore módulo em JS
import { savedYoutube } from "@/libs/youtube";

/**
 * O personagem de outro jogador, visto da mesa: retrato, quem é e as playlists dele
 * (`music` do resumo do grupo, server/src/groups.js). A ficha completa continua só para o dono e o mestre.
 */
export default function CharacterPeek({ character, ownerName, onClose }: { character: any | null; ownerName?: string; onClose: () => void }) {
  const playing = useSpotify();
  const { t } = useTranslate();
  const c = character;
  const spotify = c ? savedSpotify(c.music?.spotify) : null;
  const youtube = c ? savedYoutube(c.music?.youtube) : null;
  const classes = (c?.classes || []).map((k: any) => (k.lvl ? `${t(k.name)} ${k.lvl}` : t(k.name || ""))).filter(Boolean).join(", ");
  const facts = [c?.info?.identity, c?.lvl ? `Nível ${c.lvl}` : "", classes].filter(Boolean);
  return (
    <Dialog open={!!c} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="tw sm:max-w-sm">
        {c && (
          <>
            <DialogHeader className="items-center text-center">
              <Avatar className="size-20 rounded-2xl">
                {c.info?.imgurl && <AvatarImage src={c.info.imgurl} alt="" className="object-cover" />}
                <AvatarFallback className="rounded-2xl text-2xl font-semibold">{(c.name || "?").slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <DialogTitle className="mt-2">{c.name || "Sem nome"}</DialogTitle>
              <DialogDescription>{ownerName ? `de ${ownerName}` : "Personagem da mesa"}</DialogDescription>
            </DialogHeader>
            {facts.length > 0 && <p className="m-0 text-center text-sm text-muted-foreground">{facts.join(" · ")}</p>}
            <div className="rounded-xl border p-3">
              <p className="m-0 mb-2 text-sm font-medium">Música do personagem</p>
              {spotify || youtube ? (
                <div className="flex flex-wrap gap-2">
                  {spotify && (
                    <Button
                      variant="outline"
                      aria-pressed={playing?.id === spotify.id}
                      onClick={() => openSpotify(playing?.id === spotify.id ? null : spotify)}
                      title={SPOTIFY_OUTSIDE ? "Abrir a playlist no navegador" : "Abrir ou fechar o player desta playlist"}
                    >
                      <SpotifyIcon /> {playing?.id === spotify.id ? "Fechar" : "Spotify"}
                    </Button>
                  )}
                  {youtube && (
                    <Button
                      variant="outline"
                      aria-pressed={playing?.id === youtube.id}
                      onClick={() => openSpotify(playing?.id === youtube.id ? null : { provider: "youtube", ...youtube })}
                      title="Abrir ou fechar o player do YouTube"
                    >
                      <YoutubeIcon /> {playing?.id === youtube.id ? "Fechar" : "YouTube"}
                    </Button>
                  )}
                </div>
              ) : (
                <p className="m-0 text-xs text-muted-foreground">Este personagem ainda não tem playlist. O dono escolhe em Informações, na ficha.</p>
              )}
            </div>
            <p className="m-0 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Lock className="size-3.5" /> Só o dono e o mestre abrem a ficha completa.
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
