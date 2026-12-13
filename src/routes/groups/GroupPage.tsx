import * as React from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import {
  Check,
  Copy,
  Crown,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Trash2,
  UserMinus,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import Layout from "@/components/Layout";
import PageHeader, { EmptyState } from "@/components/shell/PageHeader";
import CharacterCard, { type CharacterLike } from "@/components/shell/CharacterCard";
import { initials } from "@/components/shell/AccountMenu";
import { toast } from "@/components/shell/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { firestore, auth } from "@/firebase";
import { collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useAuthState } from "@local-db/hooks-auth";
import {
  GROUPS_AVAILABLE,
  cancelInvite,
  deleteGroup,
  formatCode,
  inviteByEmail,
  inviteLink,
  regenerateInviteCode,
  removeMember,
  updateGroup,
  useGroup,
} from "@local-db/groups";
import { useGroupTheme } from "@/ThemeContext";
import GroupForm, { type GroupFields } from "./GroupForm";

type Character = CharacterLike & { groups?: string[] };

function useCopy() {
  const [copied, setCopied] = React.useState<string | null>(null);
  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      window.prompt("Copie:", text);
    }
  };
  return { copied, copy };
}

/** Diálogo para colocar/tirar personagens seus do grupo. */
function ShareDialog({
  open,
  onOpenChange,
  groupId,
  mine,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  groupId: string;
  mine: Character[];
}) {
  const toggle = async (c: Character) => {
    const current = Array.isArray(c.groups) ? c.groups : [];
    const inGroup = current.includes(groupId);
    const groups = inGroup ? current.filter((g) => g !== groupId) : [...current, groupId];
    try {
      await updateDoc(doc(firestore, "player-personal", c.id), { groups });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Seus personagens neste grupo</DialogTitle>
          <DialogDescription>
            Marque quem participa desta mesa. Os outros membros poderão ver a ficha, mas só você edita.
          </DialogDescription>
        </DialogHeader>
        <div className="-mx-2 max-h-[55vh] space-y-1 overflow-y-auto px-2">
          {!mine.length && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Você ainda não tem personagens. Crie um em Personagens.
            </p>
          )}
          {mine.map((c) => {
            const on = (c.groups || []).includes(groupId);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggle(c)}
                aria-pressed={on}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                  on ? "border-primary/40 bg-accent" : "hover:bg-muted"
                )}
              >
                <Avatar className="size-9 rounded-lg">
                  {c.info?.imgurl && <AvatarImage src={c.info.imgurl} alt="" className="object-cover" />}
                  <AvatarFallback className="rounded-lg text-xs font-semibold">{initials(c.name)}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{c.name || "Sem nome"}</span>
                  <span className="block text-xs text-muted-foreground">Nível {c.lvl ?? 5}</span>
                </span>
                <span
                  className={cn(
                    "grid size-5 place-items-center rounded-md border transition-colors",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border"
                  )}
                >
                  {on && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Pronto</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function GroupPage() {
  const { groupId = "" } = useParams();
  const navigate = useNavigate();
  const [user] = useAuthState(auth) as [{ uid: string } | null, boolean];
  const { group, loaded, error, reload } = useGroup(groupId);
  useGroupTheme(group?.theme);
  const { copied, copy } = useCopy();

  const groupQuery = React.useMemo(
    () => query(collection(firestore, "player-personal"), where("groups", "array-contains", groupId)),
    [groupId]
  );
  const mineQuery = React.useMemo(
    () => (user ? query(collection(firestore, "player-personal"), where("uid", "==", user.uid)) : null),
    [user]
  );
  const [characters = [], charsLoading] = useCollectionData(groupQuery) as [Character[] | undefined, boolean];
  const [mine = []] = useCollectionData(mineQuery) as [Character[] | undefined, boolean];

  const [sharing, setSharing] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [inviting, setInviting] = React.useState(false);
  const [fields, setFields] = React.useState<GroupFields | null>(null);
  const [confirm, setConfirm] = React.useState<null | { title: string; text: string; action: () => Promise<void> }>(null);

  React.useEffect(() => {
    if (group) setFields({ name: group.name, description: group.description, theme: (group.theme as GroupFields["theme"]) || null });
  }, [group?.id, group?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!GROUPS_AVAILABLE) return <Navigate to="/groups" replace />;

  if (!loaded) {
    return (
      <Layout>
        <div className="tw space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-5 w-96 max-w-full" />
          <div className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-36 rounded-2xl" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  if (!group) {
    return (
      <Layout>
        <EmptyState
          icon={UsersRound}
          title={error ? "Não foi possível carregar o grupo" : "Grupo não encontrado"}
          description={error || "Talvez você tenha saído dele, ou o mestre o excluiu."}
          action={
            <Button variant="outline" onClick={() => (error ? reload() : navigate("/groups"))}>
              {error ? "Tentar de novo" : "Ver meus grupos"}
            </Button>
          }
        />
      </Layout>
    );
  }

  const memberName = (uid?: string) => group.members.find((m) => m.uid === uid)?.name;
  const myCount = characters.filter((c) => c.uid === user?.uid).length;
  const sorted = [...characters].sort((a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR"));

  const openCharacter = (c: Character) =>
    navigate(`/pc-gallery/${c.id}`, { state: { from: `/groups/${group.id}` } });

  const ask = (title: string, text: string, action: () => Promise<void>) => setConfirm({ title, text, action });

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setInviting(true);
    try {
      const status = await inviteByEmail(group.id, email.trim());
      const msg = {
        added: "Pessoa adicionada ao grupo",
        "already-member": "Essa pessoa já está no grupo",
        invited: "Convite guardado: entra no grupo ao fazer login com esse e-mail",
        "already-invited": "Esse e-mail já estava convidado",
      }[status as string] || "Pronto";
      toast.success(msg);
      setEmail("");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setInviting(false);
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fields) return;
    try {
      await updateGroup(group.id, fields);
      toast.success("Grupo atualizado");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <Layout>
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-1.5">
            {group.isOwner ? <Crown className="size-3.5" /> : <UsersRound className="size-3.5" />}
            {group.isOwner ? "Você é o mestre" : "Grupo"}
          </span>
        }
        title={group.name}
        description={group.description || undefined}
        actions={
          <Button onClick={() => setSharing(true)}>
            <Plus /> {myCount ? `Meus personagens (${myCount})` : "Adicionar personagem"}
          </Button>
        }
      />

      <Tabs defaultValue="characters" className="tw">
        <TabsList>
          <TabsTrigger value="characters">
            Personagens <span className="ml-1 text-muted-foreground">{characters.length}</span>
          </TabsTrigger>
          <TabsTrigger value="members">
            Membros <span className="ml-1 text-muted-foreground">{group.members.length}</span>
          </TabsTrigger>
          {group.isOwner && <TabsTrigger value="settings">Ajustes</TabsTrigger>}
        </TabsList>

        <TabsContent value="characters" className="pt-4">
          {charsLoading && !characters.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-36 rounded-2xl" />
              ))}
            </div>
          ) : !characters.length ? (
            <EmptyState
              icon={UserRound}
              title="Nenhum personagem no grupo ainda"
              description="Cada jogador adiciona os próprios personagens. As fichas ficam visíveis para toda a mesa."
              action={
                <Button onClick={() => setSharing(true)}>
                  <Plus /> Adicionar personagem
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {sorted.map((c, i) => (
                  <CharacterCard
                    key={c.id}
                    index={i}
                    character={c}
                    ownerName={c.uid === user?.uid ? "você" : memberName(c.uid)}
                    readOnly={c.uid !== user?.uid}
                    onOpen={() => openCharacter(c)}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </TabsContent>

        <TabsContent value="members" className="space-y-6 pt-4">
          <div className="divide-y rounded-2xl border bg-card">
            {group.members.map((m) => {
              const isMe = m.uid === user?.uid;
              const count = characters.filter((c) => c.uid === m.uid).length;
              return (
                <div key={m.uid} className="flex items-center gap-3 px-4 py-3">
                  <Avatar className="size-9">
                    {m.picture && <AvatarImage src={m.picture} alt="" />}
                    <AvatarFallback className="text-xs font-semibold">{initials(m.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {m.name} {isMe && <span className="text-muted-foreground">(você)</span>}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {m.email ? `${m.email} · ` : ""}
                      {count} personagem{count === 1 ? "" : "s"}
                    </p>
                  </div>
                  {m.role === "master" ? (
                    <Badge variant="secondary" className="gap-1">
                      <Crown className="size-3" /> Mestre
                    </Badge>
                  ) : group.isOwner ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remover ${m.name}`}
                      onClick={() =>
                        ask(
                          `Remover ${m.name}?`,
                          "Os personagens dessa pessoa saem do grupo. Ela pode voltar com um novo convite.",
                          () => removeMember(group.id, m.uid)
                        )
                      }
                    >
                      <UserMinus />
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>

          {group.isOwner && (
            <div className="grid gap-4 md:grid-cols-2">
              <section className="space-y-3 rounded-2xl border bg-card p-4">
                <div>
                  <h2 className="text-sm font-semibold">Link de convite</h2>
                  <p className="text-xs text-muted-foreground">
                    Quem abrir o link (ou digitar o código) e fizer login entra como jogador.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-lg bg-muted px-3 py-2 text-center font-mono text-base tracking-[0.2em]">
                    {formatCode(group.inviteCode || "")}
                  </code>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Copiar código"
                    onClick={() => copy(formatCode(group.inviteCode || ""), "code")}
                  >
                    {copied === "code" ? <Check /> : <Copy />}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => copy(inviteLink(group.inviteCode || ""), "link")}>
                    {copied === "link" ? <Check /> : <Copy />} Copiar link
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      ask(
                        "Gerar um código novo?",
                        "O link e o código atuais deixam de funcionar. Quem já está no grupo continua nele.",
                        async () => {
                          await regenerateInviteCode(group.id);
                          toast.success("Novo código gerado");
                        }
                      )
                    }
                  >
                    <RefreshCw /> Novo código
                  </Button>
                </div>
              </section>

              <section className="space-y-3 rounded-2xl border bg-card p-4">
                <div>
                  <h2 className="text-sm font-semibold">Adicionar por e-mail</h2>
                  <p className="text-xs text-muted-foreground">
                    Se a pessoa já tem conta, entra na hora. Se não, entra ao fazer o primeiro login com esse e-mail.
                  </p>
                </div>
                <form onSubmit={sendInvite} className="flex gap-2">
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jogador@email.com"
                  />
                  <Button type="submit" disabled={inviting || !email.trim()}>
                    <Mail /> Adicionar
                  </Button>
                </form>
                {group.invites.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">Aguardando primeiro login</p>
                    {group.invites.map((e) => (
                      <div key={e} className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-1.5 text-sm">
                        <span className="truncate">{e}</span>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Cancelar convite de ${e}`}
                          onClick={() => cancelInvite(group.id, e).catch((err) => toast.error(err.message))}
                        >
                          <X />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {!group.isOwner && (
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() =>
                ask("Sair do grupo?", "Seus personagens saem do grupo e você deixa de ver os dos outros.", async () => {
                  await removeMember(group.id, user!.uid, { self: true });
                  navigate("/groups");
                })
              }
            >
              <LogOut /> Sair do grupo
            </Button>
          )}
        </TabsContent>

        {group.isOwner && fields && (
          <TabsContent value="settings" className="pt-4">
            <form onSubmit={saveSettings} className="max-w-xl space-y-5 rounded-2xl border bg-card p-5">
              <GroupForm value={fields} onChange={setFields} />
              <div className="flex justify-end">
                <Button type="submit">Salvar</Button>
              </div>
              <Separator />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Excluir grupo</p>
                  <p className="text-xs text-muted-foreground">As fichas continuam com os donos; só saem do grupo.</p>
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() =>
                    ask(`Excluir “${group.name}”?`, "Todos saem do grupo. Isso não pode ser desfeito.", async () => {
                      await deleteGroup(group.id);
                      navigate("/groups");
                    })
                  }
                >
                  <Trash2 /> Excluir
                </Button>
              </div>
            </form>
          </TabsContent>
        )}
      </Tabs>

      <ShareDialog open={sharing} onOpenChange={setSharing} groupId={group.id} mine={mine} />

      <AlertDialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.text}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                const c = confirm;
                setConfirm(null);
                try {
                  await c?.action();
                } catch (err) {
                  toast.error((err as Error).message);
                }
              }}
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
