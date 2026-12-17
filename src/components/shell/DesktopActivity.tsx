import * as React from "react";
import { useLocation } from "react-router-dom";
import { desktop } from "@/lib/desktop";
import { useDesktopState } from "@/lib/useDesktopState";
import { tabFromPath, useCharTabs } from "@/libs/charTabs";
import { activityFor } from "@/libs/desktopActivity";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

/** Dentro do app: conta ao Discord onde a pessoa está e avisa da atualização pronta. */
export default function DesktopActivity() {
  const { pathname } = useLocation();
  const tabs = useCharTabs() as { key: string; name?: string }[];
  const [state] = useDesktopState();
  const [hidden, setHidden] = React.useState(false);
  const showName = state?.settings.discordName ?? false;
  const tab = tabFromPath(pathname);
  const name = tab ? tabs.find((t) => t.key === tab.key)?.name || "" : "";
  const { details, state: line } = activityFor(pathname, showName ? name : "");
  React.useEffect(() => {
    if (state) desktop?.setActivity({ details, state: line });
  }, [!state, details, line]); // eslint-disable-line react-hooks/exhaustive-deps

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
