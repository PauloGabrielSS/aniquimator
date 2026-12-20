import * as React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Plus, Ticket, UsersRound, Crown, ChevronRight } from "lucide-react";
import Layout from "@/components/Layout";
import PageHeader, { EmptyState } from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "@/components/shell/toast";
import { initials } from "@/components/shell/AccountMenu";
import { GROUPS_AVAILABLE, createGroup, useGroups } from "@local-db/groups";
import { memberStatus } from "@local-db/presence";
import { CLOUD_AVAILABLE, setGuestMode } from "@local-db/config";
import { getPalette } from "@/theme/palettes";
import { mix } from "@/theme/build";
import { useRole } from "@/lib/role";
import GroupForm, { type GroupFields } from "./GroupForm";

type Group = ReturnType<typeof useGroups>["groups"][number];

function GroupCard({ group, index }: { group: Group; index: number }) {
  const navigate = useNavigate();
  const base = group.theme ? getPalette(group.theme).base : null;
  return (
    <motion.button
      type="button"
      onClick={() => navigate(`/groups/${group.id}`)}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.154, delay: Math.min(index, 8) * 0.028 }}
      whileHover={{ y: -2 }}
      className="group relative flex w-full flex-col overflow-hidden rounded-2xl border bg-card text-left text-card-foreground outline-none transition-shadow hover:shadow-[0_8px_30px_-14px_rgb(0_0_0/0.3)] focus-visible:ring-2 focus-visible:ring-ring"
    >
      {group.image ? (
        <img src={group.image} alt="" className="aspect-[5/1] w-full object-cover" />
      ) : (
        <div
          className="h-16 w-full"
          style={{
            background: base
              ? `linear-gradient(120deg, ${base}, ${mix(base, "#ffffff", 0.35)})`
              : "var(--muted)",
          }}
        />
      )}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          {(group as any).avatar && <img src={(group as any).avatar} alt="" className="size-11 shrink-0 rounded-xl border object-cover" />}
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold">{group.name}</h3>
            <p className="mt-0.5 line-clamp-2 min-h-[2.5em] text-sm text-muted-foreground">
              {group.description || "Sem descrição."}
            </p>
          </div>
          <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </div>
        <div className="mt-auto flex items-center justify-between">
          <div className="flex -space-x-2">
            {group.members.slice(0, 5).map((m) => (
              <Avatar key={m.uid} className="size-7 border-2 border-card">
                {m.picture && <AvatarImage src={m.picture} alt="" />}
                <AvatarFallback className="text-[10px] font-semibold">{initials(m.name)}</AvatarFallback>
              </Avatar>
            ))}
            {group.members.length > 5 && (
              <span className="grid size-7 place-items-center rounded-full border-2 border-card bg-muted text-[10px] font-medium">
                +{group.members.length - 5}
              </span>
            )}
          </div>
          <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400" title="Online agora">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            {group.members.filter((m: any) => memberStatus(m) === "online").length} online
            {group.members.some((m: any) => memberStatus(m) === "away") && (
              <span className="text-amber-600 dark:text-amber-400">
                · {group.members.filter((m: any) => memberStatus(m) === "away").length} ausente(s)
              </span>
            )}
          </span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            {group.isOwner ? (
              <>
                <Crown className="size-3.5" /> Mestre
              </>
            ) : (
              "Jogador"
            )}
          </span>
        </div>
      </div>
    </motion.button>
  );
}

export function JoinByCodeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const navigate = useNavigate();
  const [code, setCode] = React.useState("");
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    // Aceita o link inteiro colado
    const fromLink = code.match(/join\/([A-Za-z0-9-]+)/)?.[1];
    const finalCode = fromLink ? fromLink.toUpperCase().replace(/[^A-Z0-9]/g, "") : clean;
    if (finalCode.length !== 8) {
      toast.error("O código tem 8 letras/números, como ABCD-EF23.");
      return;
    }
    onOpenChange(false);
    navigate(`/join/${finalCode}`);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-sm">
        <form onSubmit={go} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Entrar com código</DialogTitle>
            <DialogDescription>Peça ao mestre o código ou o link da mesa.</DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ABCD-EF23"
            className="text-center font-mono text-lg tracking-[0.2em] uppercase"
          />
          <DialogFooter>
            <Button type="submit" className="w-full sm:w-auto">
              Continuar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Groups() {
  const navigate = useNavigate();
  const { groups, loaded, error, reload } = useGroups();
  const role = useRole();
  // Com os dois tipos de grupo, separa; o do modo atual vem primeiro.
  const split: [string, Group[]][] = [["Você é o mestre", groups.filter((g) => g.isOwner)], ["Você joga", groups.filter((g) => !g.isOwner)]];
  const sections = (role === "master" ? split : split.reverse()).filter(([, list]) => list.length);
  const [creating, setCreating] = React.useState(false);
  const [joining, setJoining] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [fields, setFields] = React.useState<GroupFields>({ name: "", description: "", theme: null });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fields.name.trim()) return toast.error("Dê um nome à mesa.");
    setBusy(true);
    try {
      const g = await createGroup(fields);
      setCreating(false);
      setFields({ name: "", description: "", theme: null });
      toast.success("Mesa criada");
      navigate(`/groups/${g.id}`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!GROUPS_AVAILABLE) {
    return (
      <Layout>
        <PageHeader title="Mesas" />
        <EmptyState
          icon={UsersRound}
          title="Mesas precisam de conta"
          description="Sem conta, tudo fica só no seu navegador. Para dividir personagens com a mesa, entre com uma conta: as fichas passam a ficar na nuvem."
          action={
            CLOUD_AVAILABLE ? (
              <Button onClick={() => setGuestMode(false)}>Entrar ou criar conta</Button>
            ) : undefined
          }
        />
      </Layout>
    );
  }

  return (
    <Layout>
      <PageHeader
        title="Mesas"
        description="Os personagens colocados em uma mesa aparecem para todos os participantes. Só o dono e o mestre podem editar cada ficha."
        actions={
          <>
            <Button variant="outline" onClick={() => setJoining(true)}>
              <Ticket /> Entrar com código
            </Button>
            <Button onClick={() => setCreating(true)}>
              <Plus /> Criar mesa
            </Button>
          </>
        }
      />

      <div className="tw">
        {!loaded && !error && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-44 rounded-2xl" />
            ))}
          </div>
        )}
        {error && (
          <EmptyState
            icon={UsersRound}
            title="Não foi possível carregar as mesas"
            description={error}
            action={<Button variant="outline" onClick={reload}>Tentar de novo</Button>}
          />
        )}
        {loaded && !groups.length && (
          <EmptyState
            icon={UsersRound}
            title="Você ainda não está em nenhuma mesa"
            description="Crie a sua mesa ou entre com o código que o mestre passou."
            action={
              <Button onClick={() => setCreating(true)}>
                <Plus /> Criar mesa
              </Button>
            }
          />
        )}
        {loaded && groups.length > 0 && (
          <div className="space-y-8">
            {sections.map(([title, list]) => (
              <section key={title} className="flex flex-col gap-3">
                {sections.length > 1 && <h2 className="m-0 text-base font-semibold">{title}</h2>}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((g, i) => (
                    <GroupCard key={g.id} group={g} index={i} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="tw sm:max-w-md">
          <form onSubmit={submit} className="space-y-5">
            <DialogHeader>
              <DialogTitle>Nova mesa</DialogTitle>
              <DialogDescription>Você será o mestre. Depois é só convidar a mesa.</DialogDescription>
            </DialogHeader>
            <GroupForm value={fields} onChange={setFields} autoFocus />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setCreating(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                Criar mesa
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <JoinByCodeDialog open={joining} onOpenChange={setJoining} />
    </Layout>
  );
}
