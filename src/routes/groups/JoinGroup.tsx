import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, Hourglass, KeyRound, Ticket, UsersRound } from "lucide-react";
import Layout from "@/components/Layout";
import { EmptyState } from "@/components/shell/PageHeader";
import { toast } from "@/components/shell/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CLOUD_AVAILABLE, setGuestMode } from "@local-db/config";
import { keepInvite } from "@/lib/pendingInvite";
import { GROUPS_AVAILABLE, cancelRequest, formatCode, joinGroup, previewInvite, useGroups } from "@local-db/groups";
import { getPalette } from "@/theme/palettes";
import { mix } from "@/theme/build";
import { useGroupTheme } from "@/ThemeContext";
import { SPRING } from "@/lib/motion";

type Preview = {
  group: { id: string; name: string; description: string; theme: string | null; ownerName: string; members: number; join?: "link" | "password" | "approval" };
  member: boolean;
  asked?: "pending" | "denied" | null;
};

export default function JoinGroup() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const [state, setState] = React.useState<{ data?: Preview; error?: string }>({});
  const [busy, setBusy] = React.useState(false);
  const [pass, setPass] = React.useState("");
  useGroupTheme(state.data?.group.theme);

  React.useEffect(() => {
    if (!GROUPS_AVAILABLE) return;
    previewInvite(code)
      .then((data: Preview) => setState({ data }))
      .catch((e: Error) => setState({ error: e.message }));
  }, [code]);

  // O mestre aprovou com esta página aberta.
  const { groups } = useGroups() as { groups: { id: string; name: string }[] };
  const asked = state.data?.asked;
  const mine = asked === "pending" && groups.find((g) => g.id === state.data?.group.id);
  React.useEffect(() => {
    if (!mine) return;
    toast.success(`Você entrou em ${mine.name}`);
    navigate(`/groups/${mine.id}`, { replace: true });
  }, [mine, navigate]);
  const setAsked = (asked: Preview["asked"]) => setState((s) => (s.data ? { data: { ...s.data, asked } } : s));
  const giveUp = async () => {
    setBusy(true);
    await cancelRequest(code).then(() => setAsked(null), (e: Error) => toast.error(e.message));
    setBusy(false);
  };

  const join = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    try {
      const g = await joinGroup(code, pass || undefined);
      if (!g) {
        setAsked("pending");
        setBusy(false);
        return;
      }
      toast.success(`Você entrou em ${g.name}`);
      navigate(`/groups/${g.id}`, { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(false);
    }
  };

  if (!GROUPS_AVAILABLE || state.error) {
    return (
      <Layout>
        <EmptyState
          icon={Ticket}
          title={GROUPS_AVAILABLE ? "Convite inválido" : "Para entrar na mesa, use uma conta"}
          description={state.error || "Você está usando o site sem conta. Entre ou crie uma (é grátis): depois disso, este convite abre sozinho. As fichas que você já tem neste aparelho podem ir para a conta."}
          action={
            !GROUPS_AVAILABLE && CLOUD_AVAILABLE ? (
              <Button onClick={() => (keepInvite(code), setGuestMode(false))}>Entrar ou criar conta</Button>
            ) : (
              <Button variant="outline" className="aq-arrow" onClick={() => navigate("/groups")}>Ver minhas mesas <ArrowRight /></Button>
            )
          }
        />
      </Layout>
    );
  }

  const g = state.data?.group;
  const base = g?.theme ? getPalette(g.theme).base : null;

  return (
    <Layout>
      <div className="tw mx-auto max-w-md pt-6">
        {!g ? (
          <Skeleton className="h-72 rounded-3xl" />
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...SPRING }}
            className="overflow-hidden rounded-3xl border bg-card text-card-foreground shadow-[0_12px_40px_-20px_rgb(0_0_0/0.35)]"
          >
            <div
              className="h-24"
              style={{
                background: base
                  ? `linear-gradient(120deg, ${base}, ${mix(base, "#ffffff", 0.4)})`
                  : "var(--muted)",
              }}
            />
            <div className="space-y-4 p-6 text-center">
              <p className="text-xs font-medium text-muted-foreground">Convite de {g.ownerName}</p>
              <h1 className="text-2xl font-semibold tracking-tight">{g.name}</h1>
              {g.description && <p className="text-sm text-muted-foreground">{g.description}</p>}
              <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <UsersRound className="size-3.5" /> {g.members} participante{g.members === 1 ? "" : "s"} ·{" "}
                <span className="font-mono">{formatCode(code.toUpperCase().replace(/[^A-Z0-9]/g, ""))}</span>
              </p>
              {state.data?.member ? (
                <Button className="w-full" onClick={() => navigate(`/groups/${g.id}`)}>
                  Você já está nesta mesa — abrir
                </Button>
              ) : asked === "pending" ? (
                <div className="space-y-3 rounded-2xl bg-muted/60 p-4">
                  <p className="m-0 flex items-center justify-center gap-2 text-sm font-semibold"><Hourglass className="size-4 text-primary" /> Pedido enviado</p>
                  <p className="m-0 text-sm text-muted-foreground">Você entra assim que {g.ownerName} aprovar. Pode sair desta página.</p>
                  <Button variant="ghost" size="sm" disabled={busy} onClick={giveUp}>Desistir do pedido</Button>
                </div>
              ) : asked === "denied" ? (
                <p className="m-0 rounded-2xl bg-muted/60 p-4 text-sm">{g.ownerName} recusou o seu pedido. Fale com quem mestra para entrar.</p>
              ) : g.join === "password" ? (
                <form onSubmit={join} className="space-y-3 text-left">
                  <label className="block space-y-1 text-sm font-medium">Senha da mesa<Input type="password" autoComplete="off" autoFocus value={pass} maxLength={64} placeholder="Quem mandou o link sabe" onChange={(e) => setPass(e.target.value)} /></label>
                  <Button type="submit" className="w-full" size="lg" disabled={busy || !pass.trim()}><KeyRound /> {busy ? "Entrando…" : "Entrar na mesa"}</Button>
                </form>
              ) : (
                <Button className="w-full" size="lg" disabled={busy} onClick={() => join()}>
                  {g.join === "approval" ? "Pedir para entrar" : "Entrar na mesa"}
                </Button>
              )}
              <p className="text-xs text-muted-foreground">
                {g.join === "approval" && !asked ? "O mestre recebe o seu nome e e-mail e decide. " : ""}Ao entrar, você vê os personagens da mesa. Só o dono e o mestre podem editar cada ficha.
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </Layout>
  );
}
