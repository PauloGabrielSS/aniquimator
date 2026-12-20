import * as React from "react";
import { useLocation } from "react-router-dom";
import { desktop } from "@/lib/desktop";
import { useDesktopState } from "@/lib/useDesktopState";
import { api } from "@/local-db/session";
import { API_URL, CLOUD } from "@/local-db/config";
import { tabFromPath, useCharTabs } from "@/libs/charTabs";
import { useGroups } from "@/local-db/groups";
import { activityFor } from "@/libs/desktopActivity";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

/**
 * Endereço público da foto do personagem, porque o Discord não aceita imagem
 * embutida. Sem conta a foto só existe neste aparelho, então não há endereço.
 */
function usePhotoUrl(id: string, img: string) {
  const [found, setFound] = React.useState({ key: "", url: "" });
  const direct = /^https:\/\//.test(img);
  const key = id && img && !direct ? `${id}:${img}` : "";
  React.useEffect(() => {
    if (!key || !CLOUD) return undefined;
    let alive = true;
    // Espera o salvamento automático, para não pegar a foto anterior.
    const timer = setTimeout(() => {
      api("GET", `/api/photo/${encodeURIComponent(id)}`).then(
        ({ url }: { url: string | null }) => alive && setFound({ key, url: url?.startsWith("/") ? API_URL + url : url || "" }),
        () => {} // sem resposta: fica só a logo
      );
    }, 2500);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [key, id]);
  if (direct) return id ? img : "";
  return key && found.key === key ? found.url : "";
}

/** Dentro do app: conta ao Discord onde a pessoa está e avisa da atualização pronta. */
export default function DesktopActivity() {
  const { pathname } = useLocation();
  const tabs = useCharTabs() as { key: string; name?: string; img?: string }[];
  const [state] = useDesktopState();
  const [hidden, setHidden] = React.useState(false);
  const showName = state?.settings.discordName ?? false;
  const tab = tabFromPath(pathname);
  const current = tab ? tabs.find((t) => t.key === tab.key) : undefined;
  const name = current?.name || "";
  // Personagens e mesas: a foto de um NPC pode ser surpresa do mestre.
  const withPhoto = !!state?.settings.discord && showName && tab?.type === "pc";
  const photo = usePhotoUrl(withPhoto ? tab.id : "", (withPhoto && current?.img) || "");
  // A mesa já tem endereço público. O banner serve se não houver imagem de perfil.
  const { groups } = useGroups() as { groups: { id: string; avatar?: string; image?: string }[] };
  const table = state?.settings.discord && showName && tab?.type === "group" ? groups.find((g) => g.id === tab.id) : undefined;
  const face = table?.avatar || table?.image || "";
  const image = photo || (/^https:\/\//.test(face) ? face : "");
  const { details, state: line } = activityFor(pathname, showName ? name : "");
  React.useEffect(() => {
    if (state) desktop?.setActivity({ details, state: line, image, imageText: image ? name : "" });
  }, [!state, details, line, image, name]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state?.update.status !== "ready" || hidden) return null;
  return (
    <div data-slot="desktop-update" role="status" className="tw fixed bottom-4 left-4 z-[1200] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border bg-popover p-3 pl-4 text-sm text-popover-foreground shadow-[0_12px_40px_-12px_rgb(0_0_0/0.35)]">
      <p className="m-0">
        <b className="block">Versão {state.update.version} pronta</b>
        <span className="text-muted-foreground">Ela entra quando você fechar o app.</span>
      </p>
      <Button size="sm" onClick={() => desktop?.installUpdate()}>Reiniciar agora</Button>
      <Button size="icon-sm" variant="ghost" aria-label="Fechar aviso" onClick={() => setHidden(true)}><X /></Button>
    </div>
  );
}
