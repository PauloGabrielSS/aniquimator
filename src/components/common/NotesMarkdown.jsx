import React, { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";
import remarkGfm from "remark-gfm"; // GitHub-flavored markdown
import rehypeRaw from "rehype-raw"; // Raw HTML
import remarkParse from "remark-parse"; // Parse nested markdown
import rehypeReact from "rehype-react"; // To render HTML as React components
import remarkCustomCallouts from "../../utility/remarkCustomCallouts";
import remarkDirective from "remark-directive";

import { TypeIcon } from "../types";
import {
  D4Icon,
  D6Icon,
  D8Icon,
  D10Icon,
  D12Icon,
  D20Icon,
  Martial,
  MeleeIcon,
  DistanceIcon,
  SpellIcon,
  OffensiveSpellIcon,
} from "../icons";

/**
 * NotesMarkdown Component
 */
const NotesMarkdown = ({ children, ...props }) => {
  // Preprocess custom blocks: {{type ...}} and icons [ICON:type] and [ICON:dice]
  const processedMarkdown = useMemo(() => {
    if (!children) return "";

    // Handle callout blocks
    const calloutRegex =
      /\{\{(primary|secondary|ternary|quaternary|warning|info|success|danger)\n([\s\S]*?)\n?\}\}/g;

    // Replace custom block syntax with HTML div elements with the class `callout-{type}`
    let intermediate = children.replace(calloutRegex, (_, type, content) => {
      // Check if the content contains nested callouts or tables
      if (content.includes("{{") || content.includes("<table")) {
        // If a nested callout or table is found, don't render it
        return `:::callout-${type}\nContent not supported\n:::`;
      }
      return `:::callout-${type}\n${content.trim()}\n:::`;
    });

    // Handle type icons with [ICON:type] syntax
    const typeIconRegex =
      /\[ICON:(physical|wind|bolt|dark|earth|fire|ice|light|poison)\]/g;
    intermediate = intermediate.replace(
      typeIconRegex,
      (_, type) => `<span class="type-icon" data-type="${type}"></span>`
    );

    // Handle dice icons with [ICON:d4], [ICON:d6], etc. syntax
    const diceIconRegex = /\[ICON:(d4|d6|d8|d10|d12|d20)\]/gi;
    intermediate = intermediate.replace(
      diceIconRegex,
      (_, dice) =>
        `<span class="dice-icon" data-dice="${dice.toLowerCase()}"></span>`
    );

    // Handle other icons with [ICON:...] "melee", "ranged", "magic", "spell", "martial"
    const otherIconRegex = /\[ICON:(melee|ranged|magic|spell|martial)\]/gi;
    intermediate = intermediate.replace(
      otherIconRegex,
      (_, icon) =>
        `<span class="other-icon" data-icon="${icon.toLowerCase()}"></span>`
    );

    // Return the processed markdown, including HTML for custom blocks and icons
    return intermediate;
  }, [children]);

  return (
    <ReactMarkdown
      {...props}
      remarkPlugins={[remarkDirective, remarkGfm, remarkParse, remarkCustomCallouts]}
      rehypePlugins={[rehypeRaw, rehypeReact]}
      components={COMPONENTS}
    >
      {processedMarkdown}
    </ReactMarkdown>
  );
};

const HEAD = "font-['Antonio',sans-serif] uppercase";
const CALLOUT = {
  primary: "bg-primary text-primary-foreground",
  secondary: "bg-muted text-foreground",
  ternary: "bg-[var(--brand-soft)] text-foreground",
  quaternary: "bg-accent text-accent-foreground",
  warning: "bg-amber-600 text-white",
  info: "bg-sky-700 text-white",
  success: "bg-emerald-700 text-white",
  danger: "bg-destructive text-white",
};
const DICE = { d4: D4Icon, d6: D6Icon, d8: D8Icon, d10: D10Icon, d12: D12Icon, d20: D20Icon };
const OTHER = { melee: MeleeIcon, ranged: DistanceIcon, magic: SpellIcon, spell: OffensiveSpellIcon, martial: Martial };
const inlineIcon = "mx-0.5 inline-flex align-text-bottom";

// Fora do componente: um objeto novo a cada render faria o ReactMarkdown remontar tudo.
const COMPONENTS = {
  p: (props) => <p className="my-1.5 ml-4 font-['PT_Sans_Narrow',sans-serif] text-base leading-relaxed" {...props} />,
  h1: ({ children, ...props }) => (
    <div className="my-6 flex items-center gap-4" {...props}>
      <span className="h-px flex-1 bg-border" />
      <h1 className={cn(HEAD, "text-center text-3xl font-bold")}>{children}</h1>
      <span className="h-px flex-1 bg-border" />
    </div>
  ),
  h2: (props) => <h2 className={cn(HEAD, "mb-4 bg-gradient-to-r from-primary to-[var(--brand)] py-2 pl-4 text-[1.3em] font-normal text-primary-foreground")} {...props} />,
  h3: (props) => <h3 className={cn(HEAD, "mt-4 mb-2 border-b-2 border-primary bg-[var(--brand-soft)] py-2 pl-4 text-[1.1em] font-normal")} {...props} />,
  h4: (props) => <h4 className={cn(HEAD, "mt-4 bg-[var(--brand-soft)] py-2 pl-4 text-base font-normal")} {...props} />,
  h5: (props) => <h5 className={cn(HEAD, "mt-4 bg-primary py-2 pl-4 text-[0.9em] font-normal text-primary-foreground")} {...props} />,
  strong: (props) => <strong className="font-semibold" {...props} />,
  em: (props) => <em className="italic text-muted-foreground" {...props} />,
  ol: ({ children, start = 1, ordered, ...props }) => {
    let itemIndex = start - 1;
    return (
      <ol className="my-2 list-none pl-6 font-['PT_Sans_Narrow',sans-serif]" {...props}>
        {React.Children.map(children, (child) => (React.isValidElement(child) ? React.cloneElement(child, { ordered: true, index: itemIndex++ }) : child))}
      </ol>
    );
  },
  ul: ({ children, ...props }) => (
    <ul className="my-2 list-none pl-6 font-['PT_Sans_Narrow',sans-serif]" {...props}>
      {React.Children.map(children, (child) => (React.isValidElement(child) ? React.cloneElement(child, { ordered: false }) : child))}
    </ul>
  ),
  li: ({ ordered, index, inline, children, ...props }) => (
    <li className="relative mb-2 pl-6" {...props}>
      <span className="absolute left-0 min-w-6 pr-1 text-right font-semibold" aria-hidden>{ordered ? `${index + 1}.` : "⬩"}</span>
      {children}
    </li>
  ),
  table: (props) => (
    <div className="mb-4 overflow-x-auto">
      <table className="w-full border-collapse font-['PT_Sans_Narrow',sans-serif]" {...props} />
    </div>
  ),
  th: (props) => <th className="border-b border-primary bg-muted px-3 py-2 text-left" {...props} />,
  td: (props) => <td className="border-b px-3 py-2" {...props} />,
  a: (props) => <a className="font-bold text-primary underline" target="_blank" rel="noreferrer noopener" {...props} />,
  blockquote: (props) => <blockquote className="my-4 border-l-4 bg-muted/50 px-4 py-2 italic text-muted-foreground" {...props} />,
  code: ({ inline, children, ...props }) =>
    inline ? <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.875em] text-primary" {...props}>{children}</code> : <code {...props}>{children}</code>,
  pre: (props) => <pre className="my-4 overflow-x-auto rounded-lg bg-muted p-4 font-mono text-sm" {...props} />,
  span: ({ ...props }) => {
    if (props.className === "type-icon" && props["data-type"]) {
      return <span className={inlineIcon}><TypeIcon type={props["data-type"]} /></span>;
    }
    if (props.className === "dice-icon" && props["data-dice"]) {
      const Icon = DICE[props["data-dice"].toLowerCase()];
      return Icon ? <span className={inlineIcon}><Icon /></span> : null;
    }
    if (props.className === "other-icon" && props["data-icon"]) {
      const Icon = OTHER[props["data-icon"].toLowerCase()];
      return Icon ? <span className={inlineIcon}><Icon /></span> : null;
    }
    return <span {...props} />;
  },
  div: ({ className, children, ...props }) => {
    if (className?.startsWith("callout-")) {
      const type = className.split("-")[1];
      return <div className={cn("my-4 block py-2 leading-relaxed", CALLOUT[type] || CALLOUT.info)}>{children}</div>;
    }
    return <div className={className} {...props}>{children}</div>;
  },
};

// O react-markdown 7 passa `node`, `level`, `ordered` etc. para os componentes: não vão para o HTML.
for (const [k, C] of Object.entries(COMPONENTS)) {
  COMPONENTS[k] = ({ node, level, isHeader, sourcePosition, depth, checked, ...rest }) => {
    if (k !== "li" && k !== "code" && k !== "ol") { delete rest.ordered; delete rest.index; delete rest.inline; }
    return C(rest);
  };
}

export default NotesMarkdown;
