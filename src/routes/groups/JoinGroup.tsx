import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { Ticket, UsersRound } from "lucide-react";
import Layout from "@/components/Layout";
import { EmptyState } from "@/components/shell/PageHeader";
import { toast } from "@/components/shell/toast";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GROUPS_AVAILABLE, formatCode, joinGroup, previewInvite } from "@local-db/groups";
import { getPalette } from "@/theme/palettes";
import { mix } from "@/theme/build";
import { useGroupTheme } from "@/ThemeContext";

type Preview = {
  group: { id: string; name: string; description: string; theme: string | null; ownerName: string; members: number };
  member: boolean;
};

export default function JoinGroup() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const [state, setState] = React.useState<{ data?: Preview; error?: string }>({});
  const [busy, setBusy] = React.useState(false);
  useGroupTheme(state.data?.group.theme);

  React.useEffect(() => {
    if (!GROUPS_AVAILABLE) return;
    previewInvite(code)
      .then((data: Preview) => setState({ data }))
      .catch((e: Error) => setState({ error: e.message }));
  }, [code]);

  const join = async () => {
    setBusy(true);
    try {
      const g = await joinGroup(code);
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
          title={GROUPS_AVAILABLE ? "Convite inválido" : "Grupos precisam de login"}
          description={state.error || "Abra este link no site com login."}
          action={<Button variant="outline" onClick={() => navigate("/groups")}>Ver meus grupos</Button>}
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
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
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
                  Você já está neste grupo — abrir
                </Button>
              ) : (
                <Button className="w-full" size="lg" disabled={busy} onClick={join}>
                  Entrar no grupo
                </Button>
              )}
              <p className="text-xs text-muted-foreground">
                Ao entrar, você vê os personagens da mesa. Só o dono e o mestre podem editar cada ficha.
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </Layout>
  );
}
