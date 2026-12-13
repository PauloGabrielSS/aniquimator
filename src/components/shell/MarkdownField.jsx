import React, { useLayoutEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Bold, Brackets, Eye, Italic, List, PenLine, Quote } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const TOOLS = [
  { id: "bold", icon: Bold, label: "Negrito", wrap: ["**", "**"], placeholder: "texto" },
  { id: "italic", icon: Italic, label: "Itálico", wrap: ["*", "*"], placeholder: "texto" },
  { id: "list", icon: List, label: "Lista", prefix: "- " },
  { id: "quote", icon: Quote, label: "Citação", prefix: "> " },
];
const BRACKET_TOOL = { id: "bracket", icon: Brackets, label: "Fórmula 【】", wrap: ["【", "】"], placeholder: "AST + VON" };

export function Markdown({ children, className }) {
  return (
    <div
      className={cn(
        "text-sm leading-relaxed [&_blockquote]:border-l-2 [&_blockquote]:border-primary/50 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-muted-foreground [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-2 [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:pl-5",
        className
      )}
    >
      <ReactMarkdown>{children}</ReactMarkdown>
    </div>
  );
}

/**
 * Caixa de texto longo: cresce com o conteúdo, tem atalhos de formatação
 * (negrito, itálico, lista, citação), contador e pré-visualização.
 * Fora do modo de edição mostra o texto já formatado.
 */
export default function MarkdownField({
  label,
  value,
  onChange,
  readOnly,
  placeholder,
  maxLength = 5000,
  minRows = 3,
  emptyText = "Nada escrito ainda.",
  className,
  brackets = false,
}) {
  const tools = brackets ? [...TOOLS, BRACKET_TOOL] : TOOLS;
  const ref = useRef(null);
  const [preview, setPreview] = useState(false);
  const text = value || "";

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 520)}px`;
  }, [text, preview, readOnly]);

  const apply = (tool) => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    let next;
    let selA;
    let selB;
    if (tool.wrap) {
      const inner = text.slice(a, b) || tool.placeholder;
      next = text.slice(0, a) + tool.wrap[0] + inner + tool.wrap[1] + text.slice(b);
      selA = a + tool.wrap[0].length;
      selB = selA + inner.length;
    } else {
      const lineStart = text.lastIndexOf("\n", a - 1) + 1;
      const block = text.slice(lineStart, b);
      const prefixed = block
        .split("\n")
        .map((l) => (l.startsWith(tool.prefix) ? l.slice(tool.prefix.length) : tool.prefix + l))
        .join("\n");
      next = text.slice(0, lineStart) + prefixed + text.slice(b);
      selA = lineStart;
      selB = lineStart + prefixed.length;
    }
    if (next.length > maxLength) return;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(selA, selB);
    });
  };

  if (readOnly) {
    return (
      <div className={cn("space-y-1.5", className)}>
        {label && <p className="text-xs font-medium text-muted-foreground">{label}</p>}
        <div className="rounded-xl border bg-background/40 px-3.5 py-3">
          {text.trim() ? <Markdown>{text}</Markdown> : <p className="text-sm text-muted-foreground/70">{emptyText}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      {label && <p className="text-xs font-medium text-muted-foreground">{label}</p>}
      <div className="overflow-hidden rounded-xl border bg-background transition-shadow focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/25">
        <div className="flex items-center gap-0.5 border-b bg-muted/40 px-1.5 py-1">
          {tools.map((tool) => (
            <Tooltip key={tool.id}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={tool.label}
                  disabled={preview}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => apply(tool)}
                  className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground disabled:pointer-events-none disabled:opacity-35"
                >
                  <tool.icon className="size-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>{tool.label}</TooltipContent>
            </Tooltip>
          ))}
          <div className="ml-auto flex rounded-lg bg-background/70 p-0.5 text-xs font-medium">
            {[
              { on: false, icon: PenLine, label: "Escrever" },
              { on: true, icon: Eye, label: "Visualizar" },
            ].map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => setPreview(m.on)}
                aria-pressed={preview === m.on}
                className={cn(
                  "flex items-center gap-1 rounded-md px-2 py-1 transition-colors",
                  preview === m.on ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <m.icon className="size-3" />
                <span className="hidden sm:inline">{m.label}</span>
              </button>
            ))}
          </div>
        </div>
        {preview ? (
          <div className="min-h-[5.5rem] px-3.5 py-3">
            {text.trim() ? <Markdown>{text}</Markdown> : <p className="text-sm text-muted-foreground/70">{emptyText}</p>}
          </div>
        ) : (
          <textarea
            ref={ref}
            value={text}
            rows={minRows}
            maxLength={maxLength}
            placeholder={placeholder}
            aria-label={label}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (!(e.ctrlKey || e.metaKey)) return;
              const k = e.key.toLowerCase();
              if (k === "b" || k === "i") {
                e.preventDefault();
                apply(TOOLS.find((t) => t.id === (k === "b" ? "bold" : "italic")));
              }
            }}
            className="block w-full resize-none bg-transparent px-3.5 py-3 font-[inherit] text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/60"
          />
        )}
        <div className="flex items-center justify-between border-t px-3 py-1 text-[11px] text-muted-foreground">
          <span>Aceita **negrito**, *itálico* e listas · Ctrl+B / Ctrl+I</span>
          <span className={cn("tabular-nums", text.length > maxLength * 0.9 && "text-amber-600 dark:text-amber-400")}>
            {text.length}/{maxLength}
          </span>
        </div>
      </div>
    </div>
  );
}
