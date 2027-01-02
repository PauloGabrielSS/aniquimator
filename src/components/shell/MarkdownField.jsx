import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { withTerms } from "./Term";
import { useTextNumbers, withMath } from "./TextMath";
import { joinMath } from "@/libs/textMath";
import ReactMarkdown from "react-markdown";
import { Bold, Brackets, Eye, Heading1, Heading2, Heading3, Italic, Link2, List, ListOrdered, Minus, PenLine, Quote } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const TOOLS = [
  { id: "bold", icon: Bold, label: "Negrito", wrap: ["**", "**"], placeholder: "texto" },
  { id: "italic", icon: Italic, label: "Itálico", wrap: ["*", "*"], placeholder: "texto" },
  { id: "h1", icon: Heading1, label: "Título", prefix: "# ", replaces: /^#{1,6} / },
  { id: "h2", icon: Heading2, label: "Subtítulo", prefix: "## ", replaces: /^#{1,6} / },
  { id: "h3", icon: Heading3, label: "Título menor", prefix: "### ", replaces: /^#{1,6} / },
  { id: "list", icon: List, label: "Lista", prefix: "- " },
  { id: "olist", icon: ListOrdered, label: "Lista numerada", prefix: "1. " },
  { id: "quote", icon: Quote, label: "Citação", prefix: "> " },
  { id: "link", icon: Link2, label: "Link", wrap: ["[", "](https://)"], placeholder: "texto do link" },
  { id: "divider", icon: Minus, label: "Divisor", divider: true },
];
const BRACKET_TOOL = { id: "bracket", icon: Brackets, label: "Fórmula 【】 (ex.: 【AST + VON】)", wrap: ["【", "】"], placeholder: "AST + VON" };

/**
 * `terms`: marca termos de regra (Crise, Defesa, Lento…) com a explicação do glossário. Dentro de um `TextNumbers`
 * (habilidades e feitiços da ficha), as contas com NH, nível e afins viram botões que mostram o valor.
 */
export function Markdown({ children, className, components, terms = false }) {
  const numbers = useTextNumbers();
  const [solved, setSolved] = useState(false);
  const blocks = useMemo(() => {
    if (!terms && !numbers) return undefined;
    const wrap = (Tag) =>
      function Block({ node: _n, ordered: _o, checked: _c, index: _i, children: kids, ...rest }) {
        const done = numbers ? withMath(kids, numbers, solved, () => setSolved((v) => !v)) : kids;
        return <Tag {...rest}>{terms ? withTerms(done) : done}</Tag>;
      };
    return { p: wrap("p"), li: wrap("li") };
  }, [terms, numbers, solved]);
  return (
    <div
      className={cn(
        "text-sm leading-relaxed [&_h1,&_h2,&_h3,&_h4]:mt-3 [&_h1]:text-xl [&_h2]:text-lg [&_h3,&_h4]:text-base [&_hr]:my-3 [&_hr]:border-0 [&_hr]:border-t [&_hr]:border-solid [&_hr]:border-primary/40 [&_h1,&_h2,&_h3,&_h4]:font-semibold [&_blockquote]:border-l-2 [&_blockquote]:border-primary/50 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-muted-foreground [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:whitespace-pre-line [&_p+p]:mt-2 [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2",
        className
      )}
    >
      <ReactMarkdown components={blocks ? { ...blocks, ...components } : components}>{numbers ? joinMath(children) : children}</ReactMarkdown>
    </div>
  );
}

const UNDO_LIMIT = 200;
const UNDO_PAUSE = 600; // ms sem digitar que separam um passo do desfazer do outro

/**
 * Desfazer e refazer do campo. O do navegador se perde quando o texto muda por
 * um botão da barra, então o histórico é guardado aqui. Se o texto mudar por
 * fora (sincronização, por exemplo), o histórico zera para não apagar a mudança.
 */
function useUndo(text, onChange) {
  const history = useRef({ past: [], future: [], last: text, at: 0 });
  const current = () => {
    const h = history.current;
    if (h.last !== text) Object.assign(h, { past: [], future: [], last: text, at: 0 });
    return h;
  };
  const set = (next, typing = false, newWord = false) => {
    const h = current();
    const now = Date.now();
    if (!typing || newWord || !h.past.length || now - h.at > UNDO_PAUSE) h.past = [...h.past.slice(1 - UNDO_LIMIT), text];
    Object.assign(h, { future: [], last: next, at: typing ? now : 0 });
    onChange(next);
  };
  const step = (from, to) => {
    const h = current();
    if (!h[from].length) return null;
    const next = h[from].pop();
    h[to].push(text);
    Object.assign(h, { last: next, at: 0 });
    onChange(next);
    return next;
  };
  return { set, undo: () => step("past", "future"), redo: () => step("future", "past") };
}

/** Onde fica o cursor depois de desfazer: no fim do trecho que mudou. */
function changeEnd(before, after) {
  let same = 0;
  while (same < before.length && same < after.length && before[before.length - 1 - same] === after[after.length - 1 - same]) same++;
  return after.length - same;
}

/**
 * Caixa de texto longo: cresce com o conteúdo, tem atalhos de formatação
 * (negrito, itálico, títulos, lista, citação, divisor), desfazer (Ctrl+Z), contador e
 * pré-visualização.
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
  const history = useUndo(text, onChange);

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
      const found = text.indexOf("\n", b);
      const lineEnd = found < 0 ? text.length : found;
      if (tool.divider) {
        // Precisa de uma linha em branco antes: colado ao texto, "---" vira título.
        const before = text.slice(0, lineEnd).replace(/\n+$/, "");
        const head = `${before}${before ? "\n\n" : ""}---\n\n`;
        next = head + text.slice(lineEnd).replace(/^\n+/, "");
        selA = selB = head.length;
      } else {
        const prefixed = text
          .slice(lineStart, lineEnd)
          .split("\n")
          .map((l) => (l.startsWith(tool.prefix) ? l.slice(tool.prefix.length) : tool.prefix + (tool.replaces ? l.replace(tool.replaces, "") : l)))
          .join("\n");
        next = text.slice(0, lineStart) + prefixed + text.slice(lineEnd);
        selB = lineStart + prefixed.length;
        selA = a === b ? selB : lineStart;
      }
    }
    if (next.length > maxLength) return;
    history.set(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(selA, selB);
    });
  };

  const travel = (redo) => {
    const next = redo ? history.redo() : history.undo();
    if (next === null) return;
    const at = changeEnd(text, next);
    requestAnimationFrame(() => ref.current?.setSelectionRange(at, at));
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
        <div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 px-1.5 py-1">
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
            onChange={(e) => {
              const { value: next, selectionStart } = e.target;
              history.set(next, true, /\s/.test(next[selectionStart - 1] || ""));
            }}
            onKeyDown={(e) => {
              if (!(e.ctrlKey || e.metaKey)) return;
              const k = e.key.toLowerCase();
              if (k === "z" || k === "y") {
                e.preventDefault();
                travel(k === "y" || e.shiftKey);
              } else if (k === "b" || k === "i") {
                e.preventDefault();
                apply(TOOLS.find((t) => t.id === (k === "b" ? "bold" : "italic")));
              }
            }}
            className="block w-full resize-none bg-transparent px-3.5 py-3 font-[inherit] text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/60"
          />
        )}
        <div className="flex items-center justify-between border-t px-3 py-1 text-[0.6875rem] text-muted-foreground">
          <span>Aceita markdown · Ctrl+B / Ctrl+I / Ctrl+Z</span>
          <span className={cn("tabular-nums", text.length > maxLength * 0.9 && "text-amber-700 dark:text-amber-400")}>
            {text.length}/{maxLength}
          </span>
        </div>
      </div>
    </div>
  );
}
