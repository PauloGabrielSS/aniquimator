import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Map as MapIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { auth, firestore } from "@/firebase";
import { addDoc, collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { publishBattle } from "@local-db/battles";
import { battleSnapshot } from "@/libs/liveBattle";
import { placeAll } from "@/libs/scenes";

// O cenário da mesa: um encontro com `scenario` (e `calm` enquanto não há luta) que fica sempre aberto. O mestre
// prepara as cenas nele e inicia os combates ali dentro; ao encerrar, a tela volta a ser o cenário. Um por mesa.

/** O cenário desta mesa (aberto ou não), para o mestre. */
export function useScenario(groupId: string) {
  const [user] = useAuthState(auth) as any;
  const mine = React.useMemo(() => (user ? query(collection(firestore, "encounters"), where("uid", "==", user.uid)) : null), [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  const [encs] = useCollectionData(mine, { idField: "id" }) as any;
  return (encs || []).find((e: any) => e.scenario && (e.live?.groupId || e.liveDefaults?.groupId) === groupId) || null;
}

const liveOf = (enc: any, groupId: string) => ({ ...(enc.liveDefaults || {}), groupId, title: enc.liveDefaults?.title || enc.name || "Cenário" });

/** Documento de um cenário novo, já com os personagens da mesa no mapa. */
export function newScenario({ uid, groupId, name, url, characters }: { uid: string; groupId: string; name: string; url: string; characters: any[] }) {
  const now = new Date().toISOString();
  const party = characters.filter((c) => !c.groupHidden).map((c) => ({ id: c.id, groupId, acted: false }));
  const enc = {
    uid, name, scenario: true, calm: true, round: 1, private: true, createdAt: now, updatedAt: now, clocks: [], notes: [], party, selectedNPCs: [],
    fieldMode: "board",
    board: { shown: true, bg: url ? "url" : "none", ...(url && { url }), pins: placeAll([], party.map((m) => ({ key: `pc:${m.id}`, side: "pc" }))) },
    liveDefaults: { title: name, showHp: false, showConds: true, groupId },
  };
  return { ...enc, live: liveOf(enc, groupId) };
}

const okUrl = (u: string) => /^https:\/\/\S+$/i.test(u);

/** Cria o cenário (nome e, se quiser, a imagem), abre para a mesa e entra nele. */
export function ScenarioDialog({ group, characters, open, onClose }: { group: any; characters: any[]; open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [user] = useAuthState(auth) as any;
  const [name, setName] = React.useState("");
  const [url, setUrl] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (open) (setName(""), setUrl(""), setBusy(false));
  }, [open]);
  const link = url.trim();
  const bad = !!link && !okUrl(link);
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || bad) return;
    setBusy(true);
    try {
      const enc = newScenario({ uid: user.uid, groupId: group.id, name: name.trim() || "Cenário", url: link, characters });
      const ref: any = await addDoc(collection(firestore, "encounters"), enc);
      await publishBattle(group.id, ref.id, battleSnapshot(enc, [], enc.live), true);
      onClose();
      navigate(`/combat-sim/${ref.id}`, { state: { from: `/groups/${group.id}` } });
    } catch (err) {
      toast.error((err as Error).message || "Não deu para abrir o cenário");
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw sm:max-w-md">
        <form onSubmit={create} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Criar o cenário da mesa</DialogTitle>
            <DialogDescription>Ele fica sempre aberto: os jogadores entram e andam pelo mapa, e os combates começam ali dentro. Os personagens da mesa já entram nele.</DialogDescription>
          </DialogHeader>
          <label className="block space-y-1 text-sm font-medium">Nome
            <Input autoFocus value={name} maxLength={80} placeholder="Ex.: Vila de Altária" onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block space-y-1 text-sm font-medium">Imagem do mapa <span className="font-normal text-muted-foreground">(opcional, dá para pôr depois)</span>
            <Input value={url} maxLength={600} placeholder="https://… (link de uma imagem)" aria-invalid={bad} onChange={(e) => setUrl(e.target.value)} />
            {bad && <span role="alert" className="block text-xs font-normal text-destructive">Use um link que comece com https://.</span>}
          </label>
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={busy || bad}><MapIcon /> {busy ? "Abrindo…" : "Criar e entrar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Abre de novo para a mesa um cenário que estava fechado. Os NPCs vão quando a tela dele abre. */
export async function reopenScenario(enc: any, groupId: string) {
  const live = liveOf(enc, groupId);
  await publishBattle(groupId, enc.id, battleSnapshot({ ...enc, calm: true, turn: null }, [], live), true);
  await updateDoc(doc(firestore, "encounters", enc.id), { live, calm: true, turn: null });
}
