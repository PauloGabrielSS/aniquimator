import * as React from "react";
import { useNavigate } from "react-router-dom";
import { desktop } from "@/lib/desktop";
import { useDesktopState } from "@/lib/useDesktopState";
import { setSfxOn, useSfxOn } from "@/lib/sfx";
import { TAB_TYPES, tabPath, useCharTabs } from "@/libs/charTabs";
import { IMPORT_FILE, SHEET_FILE, importFiles, importSheet, reportImport } from "@/lib/importFile";
import { recentRolls, subscribeRolls } from "@/lib/rollFeed";
import { liveKey, useBattle, useLiveBattles } from "@/local-db/battles";
import { useGroups } from "@/local-db/groups";
import { HEALTH } from "@/libs/liveBattle";
import { toast } from "@/components/shell/toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

// Coisas do app para Windows que só a janela principal faz (versão 1.0.6 em diante):
// lista de recentes no ícone, sons pela bandeja, arquivos .aniq, backup numa
// pasta, "O que há de novo" e a fonte para o OBS.

/** Abas abertas viram a lista "Abertos recentemente" do ícone na barra de tarefas. */
function RecentList() {
  const tabs = useCharTabs() as { type: keyof typeof TAB_TYPES; id: string; name?: string; section?: string }[];
  const key = tabs.map((t) => `${t.type}:${t.id}:${t.name}`).join("|");
  React.useEffect(() => {
    desktop?.setRecent?.(tabs.slice(0, 8).map((t) => ({ title: `${t.name || TAB_TYPES[t.type]?.label || "Aba"} · ${TAB_TYPES[t.type]?.label || ""}`, route: tabPath(t) }))).catch(() => {});
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** "Sons do site" no menu da bandeja: os dois lados ficam iguais. */
function SfxSync() {
  const on = useSfxOn();
  React.useEffect(() => {
    desktop?.setSfx?.(on).catch(() => {});
  }, [on]);
  React.useEffect(() => desktop?.onSfx?.((v) => setSfxOn(!!v)), []);
  return null;
}

/** Arquivo aberto com dois cliques ou arrastado para a janela: importa a ficha ou o NPC. */
function FileOpen() {
  const navigate = useNavigate();
  const run = React.useCallback(
    async (text: string) => {
      try {
        const r = await importSheet(text);
        const to = r.kind === "pc" ? `/pc-gallery/${r.id}` : `/npc-gallery/${r.id}`;
        toast.success(`${r.name} importado`, { action: { label: "Abrir", run: () => navigate(to) } });
      } catch (e) {
        toast.error((e as Error).message || "Não foi possível importar o arquivo.");
      }
    },
    [navigate]
  );
  React.useEffect(() => {
    const take = async () => {
      for (let i = 0; i < 5; i++) {
        const f = await desktop?.takeFile?.().catch(() => null);
        if (!f) break;
        await run(f.text);
      }
    };
    take();
    return desktop?.onFileReady?.(take);
  }, [run]);
  React.useEffect(() => {
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types || []).includes("Files");
    // Sem isto, soltar um arquivo faria a janela tentar abri-lo. Áreas de soltar do site tratam antes.
    const over = (e: DragEvent) => {
      if (e.defaultPrevented || !hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    };
    const drop = (e: DragEvent) => {
      if (e.defaultPrevented || !hasFiles(e)) return;
      e.preventDefault();
      const files = Array.from(e.dataTransfer?.files || []).filter((x) => IMPORT_FILE.test(x.name));
      if (!files.length) return toast.error("Solte arquivos .aniq, .json ou .zip de ficha ou NPC.");
      if (files.length === 1 && SHEET_FILE.test(files[0].name)) {
        if (files[0].size > 5_000_000) return toast.error("Arquivo grande demais para uma ficha.");
        files[0].text().then(run);
        return;
      }
      importFiles(files).then((res) => reportImport(res));
    };
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, [run]);
  return null;
}

/** Backup numa pasta do PC: uma vez por dia, enquanto o app estiver aberto. */
function FolderBackup() {
  const [state] = useDesktopState();
  const dir = state?.backup?.dir || "";
  const last = state?.backup?.last || 0;
  React.useEffect(() => {
    if (!dir || !desktop?.saveBackup) return undefined;
    let busy = false;
    const due = () => Date.now() - last > 20 * 60 * 60 * 1000;
    const tick = async () => {
      if (busy || !due() || !navigator.onLine) return;
      busy = true;
      try {
        const { buildBackup } = await import("@/local-db/backup");
        const { bytes } = await buildBackup();
        await desktop!.saveBackup!(bytes);
      } catch {
        /* tenta de novo na próxima hora */
      } finally {
        busy = false;
      }
    };
    const first = setTimeout(tick, 60_000); // não pesa na abertura
    const every = setInterval(tick, 60 * 60 * 1000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [dir, last]);
  return null;
}

/** Depois de atualizar o app, mostra o que mudou (textos em public/desktop.json). */
function WhatsNew() {
  const [notes, setNotes] = React.useState<string[] | null>(null);
  const v = desktop?.version || "";
  React.useEffect(() => {
    if (!v) return;
    let seen: string | null = null;
    try {
      seen = localStorage.getItem("aniq.desktop.seen");
      localStorage.setItem("aniq.desktop.seen", v);
    } catch {
      return;
    }
    if (seen === v) return; // sem anotação (quem veio da 1.0.5 ou instalou agora): mostra uma vez
    fetch("/desktop.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        const list = cfg?.notes?.[v];
        if (Array.isArray(list) && list.length) setNotes(list.map(String));
      })
      .catch(() => {});
  }, [v]);
  return (
    <Dialog open={!!notes} onOpenChange={(o) => !o && setNotes(null)}>
      <DialogContent className="tw max-w-md">
        <DialogHeader>
          <DialogTitle>O que há de novo no app ({v})</DialogTitle>
          <DialogDescription>O Aniquimator para Windows acabou de se atualizar.</DialogDescription>
        </DialogHeader>
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-sm">
          {(notes || []).map((n) => <li key={n}>{n}</li>)}
        </ul>
        <Button className="self-end" onClick={() => setNotes(null)}>Entendi</Button>
      </DialogContent>
    </Dialog>
  );
}

/** Fonte para o OBS: últimas rolagens e o combate aberto, mandados para o app. */
function ObsFeed() {
  const rolls = React.useSyncExternalStore(subscribeRolls, recentRolls);
  const battles = useLiveBattles() as { groupId: string; encounterId?: string }[];
  const gid = battles[0]?.groupId || null;
  const { battle } = useBattle(battles[0] ? liveKey(battles[0]) : null) as { battle: any };
  const { groups } = useGroups() as { groups: any[] };
  React.useEffect(() => {
    let out = null;
    if (battle) {
      const g = groups.find((x) => x.id === gid);
      const names = new Map<string, string>((g?.characters || []).map((c: any) => [c.id, c.name]));
      const t = battle.turn || {};
      const list = [
        ...(battle.party || []).filter((m: any) => names.has(m.id)).map((m: any) => ({ name: names.get(m.id), side: "pc", hp: m.state?.v?.hp ? `${m.state.v.hp[0]}/${m.state.v.hp[1]} PV` : "", active: t.pc === m.id, acted: !!m.acted })),
        ...(battle.npcs || []).map((n: any) => ({ name: n.name, side: "npc", hp: n.hp ? `${n.hp[0]}/${n.hp[1]} PV` : "", state: HEALTH[n.state as keyof typeof HEALTH] || "", active: t.npc === n.key, acted: n.turns?.length ? n.turns.every(Boolean) : false })),
      ];
      const who = t.pc ? names.get(t.pc) : t.npc ? battle.npcs?.find((n: any) => n.key === t.npc)?.name : "";
      out = { title: battle.title, round: battle.round, turn: battle.init ? "Teste de Iniciativa!" : who ? `Vez de ${who}` : "", list };
    }
    desktop?.setOverlay?.({ rolls, battle: out }).catch(() => {});
  }, [rolls, battle, groups, gid]);
  return null;
}

export default function DesktopExtras() {
  const [state] = useDesktopState();
  if (!desktop?.takeFile) return null; // app 1.0.5 ou mais velho
  return (
    <>
      <RecentList />
      <SfxSync />
      <FileOpen />
      <FolderBackup />
      <WhatsNew />
      {state?.settings.obs && <ObsFeed />}
    </>
  );
}
