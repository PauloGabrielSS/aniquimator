import { useMemo } from "react";
import { addDoc, collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { removeDocs } from "@/lib/undoRemove";
import { toast } from "@/components/shell/toast";
import { auth, firestore } from "../firebase";

/** Guarda na conta do mestre (só ele vê): jornadas, masmorras e roteiros de sessão. */
export default function useGmDocs() {
  const [user] = useAuthState(auth);
  const q = useMemo(() => (user ? query(collection(firestore, "gm-tools"), where("uid", "==", user.uid)) : null), [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  const [docs, loading] = useCollectionData(q, { idField: "id" });
  const run = (p) => p.catch((e) => toast.error(e.message || "Não foi possível salvar"));
  return {
    uid: user?.uid,
    docs: docs || [],
    loading,
    add: (data) => run(addDoc(collection(firestore, "gm-tools"), { uid: user.uid, createdAt: Date.now(), ...data })),
    update: (id, patch) => run(updateDoc(doc(firestore, "gm-tools", id), patch)),
    remove: (id, label) => run(removeDocs(doc(firestore, "gm-tools", id), label || "registro")),
  };
}
