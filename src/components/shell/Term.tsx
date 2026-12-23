import * as React from "react";
import { BookOpen } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { glossaryEntry, sourceOf, splitTerms } from "@/libs/glossary";

/**
 * Termo de regra com explicação: abre ao passar o mouse e no toque (celular).
 * Fica dentro de textos e rótulos; não é um botão, para caber até dentro de um.
 */
export function Term({ k, children }: { k: string; children: React.ReactNode }) {
  const g = glossaryEntry(k);
  const [open, setOpen] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>();
  if (!g) return <>{children}</>;
  const hover = (v: boolean) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(v), v ? 350 : 150);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          role="button"
          tabIndex={0}
          aria-label={`${g.term}: explicação`}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            setOpen((o) => !o);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              setOpen((o) => !o);
            }
          }}
          onPointerEnter={(e) => e.pointerType === "mouse" && hover(true)}
          onPointerLeave={(e) => e.pointerType === "mouse" && hover(false)}
          className="aq-term cursor-help rounded-sm underline decoration-primary/50 decoration-dotted underline-offset-[3px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {children}
        </span>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        collisionPadding={12}
        onPointerEnter={() => hover(true)}
        onPointerLeave={() => hover(false)}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="tw flex w-72 max-w-[calc(100vw-1.5rem)] flex-col gap-1.5 p-3 text-sm"
      >
        <p className="m-0 font-semibold">{g.term}</p>
        <p className="m-0 text-muted-foreground">{g.text}</p>
        <p className="m-0 flex items-center gap-1 text-xs text-muted-foreground/80">
          <BookOpen className="size-3.5" /> {sourceOf(g)}
        </p>
      </PopoverContent>
    </Popover>
  );
}

/** Troca, nos textos de um bloco, os termos do glossário por <Term>. Uma vez por termo. */
export function withTerms(children: React.ReactNode, seen: Set<string> = new Set()): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (typeof child === "string") {
      const parts = splitTerms(child, seen);
      return parts.map((p, i) => (typeof p === "string" ? p : <Term key={i} k={p.key}>{p.text}</Term>));
    }
    if (React.isValidElement(child) && (child.props as any)?.children && typeof child.type === "string" && !["a", "code", "pre"].includes(child.type)) {
      return React.cloneElement(child as React.ReactElement<any>, undefined, withTerms((child.props as any).children, seen));
    }
    return child;
  });
}

/** Componentes para o ReactMarkdown marcarem os termos em parágrafos e itens de lista. */
export function termComponents() {
  const wrap = (Tag: "p" | "li") =>
    function Wrapped({ node: _n, ordered: _o, checked: _c, index: _i, children, ...rest }: any) {
      return <Tag {...rest}>{withTerms(children)}</Tag>;
    };
  return { p: wrap("p"), li: wrap("li") };
}
