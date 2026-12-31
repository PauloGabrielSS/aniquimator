import * as React from "react";
import { Lock } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { TiltPortrait } from "@/components/shell/CharacterCard";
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
  const [portrait, setPortrait] = React.useState(false);
  React.useEffect(() => setPortrait(false), [c?.id]);
  const avatar = c && (
    <Avatar className="size-20 rounded-2xl">
      {c.info?.imgurl && <AvatarImage src={c.info.imgurl} alt="" className="object-cover" />}
      <AvatarFallback className="rounded-2xl text-2xl font-semibold">{(c.name || "?").slice(0, 1).toUpperCase()}</AvatarFallback>
    </Avatar>
  );
  return (
    <Dialog open={!!c} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="tw sm:max-w-sm">
        {c && (
          <>
            <DialogHeader className="items-center text-center">
              {c.info?.imgurl ? (
                <button type="button" onClick={() => setPortrait(true)} aria-label={`Ampliar o retrato de ${c.name || "personagem"}`} title="Ampliar o retrato" className="cursor-zoom-in rounded-2xl outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring">
                  {avatar}
                </button>
              ) : avatar}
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
            {c.info?.imgurl && (
              <Dialog open={portrait} onOpenChange={setPortrait}>
                <DialogContent bottomSheet={false} className="tw max-w-[min(92vw,480px)] gap-3 border-0 bg-transparent p-0 shadow-none">
                  <TiltPortrait src={c.info.imgurl} alt={`Retrato de ${c.name || "personagem"}`}>
                    <div className="px-4 pb-4 pt-3">
                      <DialogTitle className="break-words text-base">{c.name || "Sem nome"}</DialogTitle>
                      <DialogDescription className="text-xs">{ownerName ? `de ${ownerName}` : "Personagem da mesa"}</DialogDescription>
                    </div>
                  </TiltPortrait>
                </DialogContent>
              </Dialog>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
