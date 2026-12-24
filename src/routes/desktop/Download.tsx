import * as React from "react";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { Download, RefreshCw, ShieldCheck } from "lucide-react";
import Layout from "@/components/Layout";
import PageHeader from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/button";
import { desktop, isWindows } from "@/lib/desktop";

const REPO = "PauloGabrielSS/aniquimator";
const FILE = "Aniquimator-Setup.exe";
const DIRECT = `https://github.com/${REPO}/releases/latest/download/${FILE}`;

interface Release {
  version: string;
  size: number;
  date: string;
  sha256: string;
  page: string;
}

/** undefined = carregando, null = nenhuma versão publicada, "offline" = GitHub não respondeu. */
function useRelease() {
  const [r, setR] = React.useState<Release | null | undefined | "offline">(undefined);
  React.useEffect(() => {
    let on = true;
    fetch(`https://api.github.com/repos/${REPO}/releases/latest`)
      .then(async (res) => {
        if (res.status === 404) return null;
        if (!res.ok) return "offline" as const;
        const d = await res.json();
        const a = (d.assets || []).find((x: { name: string }) => x.name === FILE);
        return a ? { version: String(d.tag_name).replace(/^v/, ""), size: a.size, date: d.published_at, sha256: String(a.digest || "").replace("sha256:", ""), page: d.html_url } : null;
      })
      .catch(() => "offline" as const)
      .then((v) => on && setR(v));
    return () => {
      on = false;
    };
  }, []);
  return r;
}

/** Releases do beta em Tauri (repositório separado, para não misturar com as atualizações deste app). */
const BETA = "https://github.com/PauloGabrielSS/aniquimator-beta/releases/latest";

const PERKS: [React.ElementType, string, string][] = [
  [RefreshCw, "Sempre atualizado", "Versões novas baixam sozinhas e entram na próxima vez que você abrir."],
  [DiscordIcon, "Status no Discord", "Mostra aos amigos o que você está fazendo. Dá para desligar nas configurações."],
  [ShieldCheck, "Sem pedir administrador", "Instala só na sua conta do Windows. Desinstalar não apaga as suas fichas."],
];

export default function DownloadPage() {
  const r = useRelease();
  const info = r && r !== "offline" ? r : null;
  return (
    <Layout>
      <div className="tw">
        <PageHeader title="Aniquimator para Windows" description="O mesmo Aniquimator, com as mesmas fichas e a mesma conta, numa janela própria." />
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="flex flex-col items-stretch gap-4 rounded-2xl border bg-card p-5 text-card-foreground">
            {desktop ? (
              <p className="m-0 text-sm">Você já está no aplicativo, versão {desktop.version}.</p>
            ) : r === null ? (
              <p className="m-0 text-sm">A primeira versão está sendo preparada. Volte daqui a pouco.</p>
            ) : (
              <>
                <Button asChild size="lg" className="h-12 w-full text-base sm:w-auto sm:self-start">
                  <a href={DIRECT}><Download className="size-5" /> Baixar para Windows</a>
                </Button>
                <p className="m-0 text-sm text-muted-foreground" role="status">
                  {info ? `Versão ${info.version} · ${Math.round(info.size / 1048576)} MB · ${new Date(info.date).toLocaleDateString("pt-BR")} · ` : ""}Windows 10 ou 11, 64 bits
                </p>
                {!isWindows && <p className="m-0 text-sm">Este aparelho não parece ser um PC com Windows. Abra esta página no computador para instalar.</p>}
              </>
            )}
            <ul className="m-0 flex flex-col gap-3 border-t pt-4">
              {PERKS.map(([Icon, title, text]) => (
                <li key={title} className="flex gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary"><Icon className="size-4" /></span>
                  <span className="text-sm"><b className="block">{title}</b><span className="text-muted-foreground">{text}</span></span>
                </li>
              ))}
            </ul>
            {!desktop && (
              <p className="m-0 border-t pt-4 text-sm text-muted-foreground">
                <b className="text-foreground">Versão de teste:</b> um app novo, bem menor e mais leve, que instala ao lado deste e usa a mesma conta. Pode ter problemas.{" "}
                <a href={BETA} target="_blank" rel="noreferrer" className="underline underline-offset-2">Baixar o beta no GitHub</a>
              </p>
            )}
          </section>
          <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5 text-sm text-card-foreground">
            <h2 className="m-0 text-base font-semibold">O Windows pode mostrar um aviso</h2>
            <p className="m-0 text-muted-foreground">
              O instalador ainda não tem assinatura digital paga, então o Windows diz que o editor é desconhecido. Isso não quer dizer que encontrou um vírus.
            </p>
            <ol className="m-0 list-decimal space-y-1 pl-5">
              <li>Toque em <b>Mais informações</b>.</li>
              <li>Confira se o arquivo se chama <b>{FILE}</b>.</li>
              <li>Toque em <b>Executar assim mesmo</b>.</li>
            </ol>
            <p className="m-0 text-muted-foreground">Baixe só por esta página. O código é aberto, e o instalador é montado pelo próprio GitHub.</p>
            {info && (
              <p className="m-0 text-muted-foreground">
                {info.sha256 && <>Código de conferência (SHA-256): <code className="break-all text-xs text-foreground">{info.sha256}</code>. </>}
                <a href={info.page} target="_blank" rel="noreferrer" className="underline underline-offset-2">Ver no GitHub</a>
              </p>
            )}
          </section>
        </div>
      </div>
    </Layout>
  );
}
