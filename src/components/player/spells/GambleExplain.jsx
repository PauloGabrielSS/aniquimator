import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { ChevronDown, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";

/** Explicação da Aposta (texto do livro já traduzido no app), recolhível. */
export default function GambleExplain() {
  const { t } = useTranslate();
  const [open, setOpen] = useState(false);
  return (
    <div className="tw mb-2 rounded-xl border bg-purple-500/5">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold" aria-expanded={open}>
        <Info className="size-4 text-purple-500" /> Como funciona a Aposta
        <ChevronDown className={cn("ml-auto size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="border-t px-3 py-2.5 text-sm leading-relaxed text-muted-foreground [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5">
          <ReactMarkdown>{t("GambleSpell_desc")}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}
