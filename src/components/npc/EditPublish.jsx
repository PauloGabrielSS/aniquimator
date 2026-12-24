import React from "react";
import { BookOpenCheck, ChevronDown, CheckCircle2, CircleAlert, CircleDashed, Globe2, ScrollText, Undo2, Upload, UserPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useTranslate, languageOptions } from "../../translation/translate";
import emaExample from "../../routes/npc-edit/emaExample.png";

/** Itens que o compêndio exige, com estado de cada um. */
function requirements(npc) {
  return [
    ["Nome", !!npc.name],
    ["Descrição", !!npc.description],
    ["Traços", !!npc.traits],
    ["Créditos (criado por)", !!npc.createdBy],
    ["Idioma", !!npc.language],
    ["Pelo menos um ataque", !!(npc.weaponattacks?.length || npc.attacks?.length)],
  ];
}

/** Publicar no Compêndio de NPCs: créditos, idioma, checklist e regras. */
export default function EditPublish({
  npc,
  setNpc,
  user,
  isModerator,
  checkedRules,
  rulesDialogOpen,
  handleDialogOpen,
  handleDialogClose,
  handleCheckboxChange,
  publish,
  unPublish,
  updatePublishLanguage,
  isUpdated,
}) {
  const { t } = useTranslate();
  // Recolhido ou não: lembrado neste aparelho.
  const [open, setOpenState] = React.useState(() => {
    try {
      return localStorage.getItem("aniq.publishOpen") !== "0";
    } catch {
      return true;
    }
  });
  const setOpen = (v) => {
    setOpenState(v);
    try {
      localStorage.setItem("aniq.publishOpen", v ? "1" : "0");
    } catch {
      /* só não lembra */
    }
  };
  const isOwner = !!user && user.uid === npc.uid;
  if (!isOwner && !isModerator) return null;
  const modOnly = !!user && isModerator && !isOwner;
  const reqs = requirements(npc);
  const missing = reqs.filter(([, ok]) => !ok);
  const ready = missing.length === 0;

  return (
    <section className="tw overflow-hidden rounded-2xl border bg-card">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn("flex w-full items-center gap-2.5 bg-primary/10 px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", open && "border-b")}>
        <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
          <BookOpenCheck className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-tight">Compêndio de NPCs</h3>
          <p className="text-xs text-muted-foreground">{npc.published ? "Publicado para a comunidade." : "Compartilhe seu NPC pronto com todos."}</p>
        </div>
        {npc.published && <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.625rem] font-bold uppercase text-emerald-800 dark:text-emerald-300">Publicado</span>}
        {!open && !npc.published && <span className="text-xs tabular-nums text-muted-foreground">{reqs.length - missing.length}/{reqs.length}</span>}
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open && <div className="space-y-3 p-4">
        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <UserPen className="size-3.5" /> Criado por
          </span>
          <Input value={npc.createdBy || ""} onChange={(e) => setNpc({ ...npc, createdBy: e.target.value })} disabled={modOnly} placeholder="Seu nome ou apelido" className="h-9" />
        </label>

        <label className="grid gap-1 text-xs font-medium text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Globe2 className="size-3.5" /> Idioma da publicação
          </span>
          <select
            value={npc.language || ""}
            onChange={(e) => setNpc({ ...npc, language: e.target.value })}
            disabled={!isOwner && !isModerator}
            className="h-9 w-full rounded-md border bg-background px-2 text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="">Escolha…</option>
            {languageOptions.map((o) => (
              <option key={o.code} value={o.code}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        {!npc.published && (
          <>
            <div className="rounded-xl border bg-muted/30 p-2.5">
              <p className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                Para publicar
                <span className={cn("tabular-nums", ready ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
                  {reqs.length - missing.length}/{reqs.length}
                </span>
              </p>
              <ul className="grid gap-1 text-xs">
                {reqs.map(([label, ok]) => (
                  <li key={label} className={cn("flex items-center gap-1.5", ok ? "text-foreground" : "text-muted-foreground")}>
                    {ok ? <CheckCircle2 className="size-3.5 text-emerald-500" /> : <CircleDashed className="size-3.5" />}
                    {label}
                  </li>
                ))}
              </ul>
            </div>

            <label className={cn("flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 text-xs", checkedRules && "border-primary/50 bg-primary/5")}>
              <input type="checkbox" checked={!!checkedRules} onChange={handleCheckboxChange} className="mt-0.5 size-4 accent-[var(--color-primary)]" />
              <span>
                Li e sigo as{" "}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    handleDialogOpen(e);
                  }}
                  className="font-semibold text-primary underline-offset-2 hover:underline"
                >
                  diretrizes de envio
                </button>
                .
              </span>
            </label>

            <Button className="w-full" disabled={!checkedRules || !ready || modOnly} onClick={publish}>
              <Upload /> Publicar no compêndio
            </Button>
            {!ready && (
              <p className="flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                <CircleAlert className="mt-px size-3.5 shrink-0" /> Falta: {missing.map(([l]) => l.toLowerCase()).join(", ")}.
              </p>
            )}
          </>
        )}

        {npc.published && (
          <div className="grid gap-2">
            <Button variant="outline" onClick={unPublish}>
              <Undo2 /> {modOnly ? "Despublicar (moderação)" : "Despublicar"}
            </Button>
            {isUpdated && npc.language && isModerator && (
              <Button variant="secondary" onClick={() => updatePublishLanguage(npc.language || "")}>
                Atualizar como moderador
              </Button>
            )}
          </div>
        )}
      </div>}

      <Dialog open={!!rulesDialogOpen} onOpenChange={(v) => !v && handleDialogClose()}>
        <DialogContent className="tw max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ScrollText className="size-5 text-primary" /> {t("submission_rule_title")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm leading-relaxed">
            <ol className="list-decimal space-y-2 pl-5">
              <li>
                <strong>{t("submission_rule_1")}</strong> {t("submission_rule_1_desc")}
                <ul className="mt-1 list-disc pl-5">
                  <li>
                    <strong>{t("submission_rule_2")}</strong> {t("submission_rule_2_desc")}
                  </li>
                </ul>
              </li>
              <li>
                <strong>{t("submission_rule_3")}</strong> {t("submission_rule_3_desc")}
              </li>
              <li>
                <strong>{t("submission_rule_4")}</strong> {t("submission_rule_4_desc")}
              </li>
            </ol>
            <p className="rounded-lg bg-muted/50 p-2.5">
              <strong>{t("submission_rule_note")}</strong> {t("submission_rule_note_desc")}
            </p>
            <p className="font-semibold">{t("submission_rule_deviation")}</p>
            <ul className="list-disc pl-5">
              <li>
                <strong>{t("submission_rule_bare_minimum")}</strong>
                <ul className="list-[circle] pl-5">
                  <li>{t("submission_rule_bare_minimum_types")}</li>
                  <li>{t("submission_rule_bare_minimum_example")}</li>
                </ul>
              </li>
            </ul>
            <p className="text-muted-foreground">{t("submission_rule_bare_minimum_caption")}</p>
            <img src={emaExample} alt="Exemplo de NPC" className="max-w-full rounded-lg border" />
            <a
              href="https://need.games/wp-content/uploads/2024/06/Fabula-Ultima-Third-Party-Tabletop-License-1.0.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-block text-primary underline-offset-2 hover:underline"
            >
              Fabula Ultima Third Party Tabletop License 1.0
            </a>
          </div>
          <DialogFooter>
            <Button onClick={handleDialogClose}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
