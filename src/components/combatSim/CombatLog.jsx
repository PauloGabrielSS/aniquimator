import React, { useEffect, useRef } from "react";
import { format, isToday } from "date-fns";
import ReactMarkdown from "react-markdown";
import { ChevronDown, Copy, Crosshair, ScrollText, Skull, Sparkles, Sword, Trash2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { t } from "../../translation/translate";
import { TypeIcon } from "../player/stats/types";

const IC = "inline size-3.5 align-[-2px]";
const TypeMark = ({ type }) => <span className="inline-flex align-[-3px]"><TypeIcon type={type} /></span>;

// Marcas do texto que viram ícone ou destaque
const tagMap = {
  "{{physical-icon}}": (
    <TypeMark type={"physical"} />
  ),
  "{{wind-icon}}": <TypeMark type={"wind"} />,
  "{{bolt-icon}}": <TypeMark type={"bolt"} />,
  "{{dark-icon}}": <TypeMark type={"dark"} />,
  "{{earth-icon}}": (
    <TypeMark type={"earth"} />
  ),
  "{{fire-icon}}": <TypeMark type={"fire"} />,
  "{{ice-icon}}": <TypeMark type={"ice"} />,
  "{{light-icon}}": (
    <TypeMark type={"light"} />
  ),
  "{{poison-icon}}": (
    <TypeMark type={"poison"} />
  ),
  "{{ranged-icon}}": <Crosshair className={IC} />,
  "{{melee-icon}}": <Sword className={IC} />,
  "{{offensive-spell-icon}}": (
    <Zap className={IC} />
  ),
  "{{spell-icon}}": <Sparkles className={IC} />,
  "{{fainted-icon}}": <Skull className={IC} />,
  "{{crit-failure}}": <b className="text-rose-700 dark:text-rose-400">{t("Critical Failure")}</b>,
  "{{crit-success}}": <b className="text-emerald-700 dark:text-emerald-400">{t("Critical Success")}</b>,
};

const SpanMarkdown = ({ children, ...props }) => {
  return (
    <span
      style={{
        whiteSpace: "pre-line",
        display: "inline",
        margin: 0,
        padding: 0,
      }}
    >
      <ReactMarkdown
        {...props}
        components={{
          p: ({ ...props }) => <span {...props} />, // Render <p> as <span>
          strong: ({ ...props }) => (
            <strong style={{ fontWeight: "bold" }} {...props} />
          ),
          em: ({ ...props }) => (
            <em style={{ fontStyle: "italic" }} {...props} />
          ),
          span: ({ ...props }) => <span {...props} />,
        }}
      >
        {children}
      </ReactMarkdown>
    </span>
  );
};

function replaceTagsWithComponents(
  text,
  value1,
  value2,
  value3,
  value4,
  value5
) {
  if (value1 === "--isAttack--") {
    return t(text)
      .split(/(\{\{.*?\}\})/)
      .map((part) => {
        if (part === "{{npc-name}}") {
          return <b>{value2.npcName}</b>; // Return npcName wrapped in <b> tags
        }
        if (part === "{{attack-name}}") {
          return <b>{value2.attackName}</b>; // Return attackName wrapped in <b> tags
        }
        if (part === "{{dice1}}") {
          return <b>{value2.dice1}</b>;
        }
        if (part === "{{dice2}}") {
          return <b>{value2.dice2}</b>;
        }
        if (part === "{{prec}}") {
          return <b>{value2.prec}</b>;
        }
        if (part === "{{total-hit-score}}") {
          return <b>{value2.totalHitScore}</b>;
        }
        if (part === "{{hr}}") {
          return <b>{value2.hr}</b>; // Return hr wrapped in <b> tags
        }
        if (part === "{{extra-damage}}") {
          return <b>{value2.extraDamage}</b>; // Return extra damage wrapped in <b> tags
        }
        if (part === "{{damage}}") {
          return <b>{value2.damage}</b>; // Return damage wrapped in <b> tags
        }
        if (part === "{{attack-range-icon}}") {
          if (value2.range === "melee") {
            return <Sword className={IC} />;
          } else {
            return <Crosshair className={IC} />;
          }
        }
        if (part === "{{damage-type-icon}}") {
          return (
            <TypeMark
              type={value2.damageType}
             
            />
          );
        }
        if (part === "{{damage-type}}") {
          return <b>{t(value2.damageType)}</b>;
        }
        if (part === "{{effect}}") {
          return (
            <SpanMarkdown>
              {typeof value2.effect === "string" ? value2.effect : ""}
            </SpanMarkdown>
          );
        }

        // Return the part as it is if no match
        return part;
      });
  } else if (value1 === "--isSpell--") {
    return t(text)
      .split(/(\{\{.*?\}\})/)
      .map((part) => {
        if (part === "{{npc-name}}") {
          return <b>{value2.npcName}</b>; // Return npcName wrapped in <b> tags
        }
        if (part === "{{spell-name}}") {
          return <b>{value2.spellName}</b>;
        }
        if (part === "{{dice1}}") {
          return <b>{value2.dice1}</b>;
        }
        if (part === "{{dice2}}") {
          return <b>{value2.dice2}</b>;
        }
        if (part === "{{extra-magic}}") {
          return <b>{value2.extraMagic}</b>;
        }
        if (part === "{{total-hit-score}}") {
          return <b>{value2.totalHitScore}</b>;
        }
        if (part === "{{hr}}") {
          return <b>{value2.hr}</b>; // Return hr wrapped in <b> tags
        }
        if (part === "{{offensive-spell-icon}}") {
          return <Zap className={IC} />;
        }
        if (part === "{{targets}}") {
          return <b>{value2.targets}</b>;
        }
        if (part === "{{effect}}") {
          return (
            <SpanMarkdown>
              {typeof value2.effect === "string" ? value2.effect : ""}
            </SpanMarkdown>
          );
        }

        // Return the part as it is if no match
        return part;
      });
  } else if (value1 === "--isStandardRoll--") {
    return t(text)
      .split(/(\{\{.*?\}\})/)
      .map((part) => {
        if (part === "{{npc-name}}") {
          return <b>{value2.npcName}</b>; // Return npcName wrapped in <b> tags
        }
        if (part === "{{dice1}}") {
          return <b>{value2.dice1}</b>;
        }
        if (part === "{{dice2}}") {
          return <b>{value2.dice2}</b>;
        }
        if (part === "{{dice1-label}}") {
          return <b>{t(value2.dice1Label)}</b>;
        }
        if (part === "{{dice2-label}}") {
          return <b>{t(value2.dice2Label)}</b>;
        }
        if (part === "{{total-hit-score}}") {
          return <b>{value2.totalHitScore}</b>;
        }

        // Return the part as it is if no match
        return part;
      });
  } else if (value1 === "--isClock--") {
    return t(text)
      .split(/(\{\{.*?\}\})/)
      .map((part) => {
        // If the part matches the value placeholders, replace with actual values
        if (part === "{{name}}") {
          return <b>{value2.name}</b>; // Return value2 wrapped in <b> tags
        }
        if (part === "{{current}}") {
          return <b>{value2.current}</b>; // Return value2 wrapped in <b> tags
        }
        if (part === "{{max}}") {
          return <b>{value2.max}</b>; // Return value2 wrapped in <b> tags
        }

        // Return the part as it is if no match
        return part;
      });
  } else {
    // Use a regular expression to replace tags with the corresponding component
    return t(text)
      .split(/(\{\{.*?\}\})/)
      .map((part) => {
        // If the part matches the value placeholders, replace with actual values
        if (part === "{{value1}}") {
          return <b>{value1}</b>; // Return value1 wrapped in <b> tags
        }
        if (part === "{{value2}}") {
          return <b>{value2}</b>; // Return value2 wrapped in <b> tags
        }
        if (part === "{{value3}}") {
          return <b>{t(value3)}</b>; // Return translated value3 wrapped in <b> tags
        }
        if (part === "{{value4}}") {
          // if value4 is object and markdown is true, render it as a markdown component
          if (typeof value4 === "object" && value4.markdown) {
            return (
              <SpanMarkdown>
                {typeof value4.effect === "string" ? value4.effect : ""}
              </SpanMarkdown>
            );
          }

          return <b>{value4}</b>; // Return value4 wrapped in <b> tags
        }
        if (part === "{{value5}}") {
          return <b>{value5}</b>; // Return value5 wrapped in <b> tags
        }
        if (part === "{{attack-range-icon}}" && value2) {
          return <TypeMark type={value2} />;
        }

        if (part === "{{attack-type-icon}}" && value3) {
          return <TypeMark type={value3} />;
        }

        // Otherwise, check if it's a tag that maps to an icon or other component
        if (tagMap[part]) {
          return tagMap[part]; // Replace with the corresponding component if tag matches
        }

        // Return the part as it is if no match
        return part;
      });
  }
}

const getPlainTextLog = (text, value1, value2, value3, value4, value5) => {
  // Start with the original text template
  let plainText = t(text);

  // Handle special case for attack logs
  if (value1 === "--isAttack--") {
    // Replace attack tags with their text values
    plainText = plainText.replace(/\{\{npc-name\}\}/g, value2.npcName);
    plainText = plainText.replace(/\{\{attack-name\}\}/g, value2.attackName);
    plainText = plainText.replace(/\{\{dice1\}\}/g, value2.dice1);
    plainText = plainText.replace(/\{\{dice2\}\}/g, value2.dice2);
    plainText = plainText.replace(/\{\{prec\}\}/g, value2.prec);
    plainText = plainText.replace(
      /\{\{total-hit-score\}\}/g,
      value2.totalHitScore
    );
    plainText = plainText.replace(/\{\{hr\}\}/g, value2.hr);
    plainText = plainText.replace(
      /\{\{extra-damage\}\}/g,
      value2.extraDamage
    );
    plainText = plainText.replace(/\{\{damage\}\}/g, value2.damage);
    plainText = plainText.replace(
      /\{\{damage-type\}\}/g,
      t(value2.damageType)
    );

    // Replace icons with text descriptions
    plainText = plainText.replace(
      /\{\{attack-range-icon\}\}/g,
      value2.range === "melee" ? "" : ""
    );
    plainText = plainText.replace(/\{\{damage-type-icon\}\}/g, "");

    // Handle effect text
    plainText = plainText.replace(/\{\{effect\}\}/g, value2.effect);
  }
  // Handle special case for spell logs
  else if (value1 === "--isSpell--") {
    // Replace spell tags with their text values
    plainText = plainText.replace(/\{\{npc-name\}\}/g, value2.npcName);
    plainText = plainText.replace(/\{\{spell-name\}\}/g, value2.spellName);
    plainText = plainText.replace(/\{\{dice1\}\}/g, value2.dice1);
    plainText = plainText.replace(/\{\{dice2\}\}/g, value2.dice2);
    plainText = plainText.replace(/\{\{extra-magic\}\}/g, value2.extraMagic);
    plainText = plainText.replace(
      /\{\{total-hit-score\}\}/g,
      value2.totalHitScore
    );
    plainText = plainText.replace(/\{\{hr\}\}/g, value2.hr);
    plainText = plainText.replace(/\{\{targets\}\}/g, value2.targets);

    // Replace icons with text descriptions
    plainText = plainText.replace(/\{\{offensive-spell-icon\}\}/g, "");

    // Handle effect text
    plainText = plainText.replace(/\{\{effect\}\}/g, value2.effect);
  }
  // Handle special case for standard roll logs
  else if (value1 === "--isStandardRoll--") {
    plainText = plainText.replace(/\{\{npc-name\}\}/g, value2.npcName);
    plainText = plainText.replace(/\{\{dice1\}\}/g, value2.dice1);
    plainText = plainText.replace(/\{\{dice2\}\}/g, value2.dice2);
    plainText = plainText.replace(
      /\{\{dice1-label\}\}/g,
      t(value2.dice1Label)
    );
    plainText = plainText.replace(
      /\{\{dice2-label\}\}/g,
      t(value2.dice2Label)
    );
    plainText = plainText.replace(
      /\{\{total-hit-score\}\}/g,
      value2.totalHitScore
    );
  }
  // Handle special case for clock logs
  else if (value1 === "--isClock--") {
    plainText = plainText.replace(/\{\{name\}\}/g, value2.name);
    plainText = plainText.replace(/\{\{current\}\}/g, value2.current);
    plainText = plainText.replace(/\{\{max\}\}/g, value2.max);
  }
  // Handle general case for other logs
  else {
    // Replace value placeholders
    if (value1) plainText = plainText.replace(/\{\{value1\}\}/g, value1);
    if (value2) plainText = plainText.replace(/\{\{value2\}\}/g, value2);
    if (value3) plainText = plainText.replace(/\{\{value3\}\}/g, t(value3));

    // Handle value4 which might be an object with markdown
    if (value4) {
      if (typeof value4 === "object" && value4.markdown) {
        plainText = plainText.replace(/\{\{value4\}\}/g, value4.effect);
      } else {
        plainText = plainText.replace(/\{\{value4\}\}/g, value4);
      }
    }

    if (value5) plainText = plainText.replace(/\{\{value5\}\}/g, value5);

    // Replace icon tags with text descriptions
    if (value2)
      plainText = plainText.replace(
        /\{\{attack-range-icon\}\}/g,
        `[${value2}]`
      );
    if (value3)
      plainText = plainText.replace(
        /\{\{attack-type-icon\}\}/g,
        `[${t(value3)}]`
      );
  }

  // Replace other standard icon tags from tagMap with text equivalents
  plainText = plainText.replace(/\{\{physical-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{wind-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{bolt-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{dark-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{earth-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{fire-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{ice-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{light-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{poison-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{ranged-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{melee-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{offensive-spell-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{spell-icon\}\}/g, "");
  plainText = plainText.replace(/\{\{fainted-icon\}\}/g, "");
  plainText = plainText.replace(
    /\{\{crit-failure\}\}/g,
    t("Critical Failure")
  );
  plainText = plainText.replace(
    /\{\{crit-success\}\}/g,
    t("Critical Success")
  );

  // Replace any remaining markdown syntax or double asterisks with appropriate text formatting
  plainText = plainText.replace(/\*\*(.*?)\*\*/g, "$1"); // Bold formatting

  return plainText;
};


/** Registro do combate, do mais novo para o mais antigo. */
export default function CombatLog({ logs = [], open, onToggle, clearLogs, readOnly, bare }) {
  const box = useRef(null);
  const list = [...logs].sort((a, b) => b.timestamp - a.timestamp);
  useEffect(() => {
    if (open && box.current) box.current.scrollTop = 0;
  }, [open, logs.length]);
  const copy = (text) => navigator.clipboard?.writeText(text).then(() => toast.success("Copiado"), () => toast.error("Não foi possível copiar"));
  const args = (l) => [l.text, l.value1, l.value2, l.value3, l.value4, l.value5];
  const items = (
    <>
      {list.map((l, i) => (
        <li key={`${l.timestamp}-${i}`} className="group flex items-start gap-2 px-3 py-2 text-sm">
          <time className="w-11 shrink-0 pt-0.5 text-[0.6875rem] tabular-nums text-muted-foreground" title={format(l.timestamp, "dd/MM/yyyy HH:mm:ss")}>{format(l.timestamp, isToday(l.timestamp) ? "HH:mm" : "dd/MM")}</time>
          <p className="m-0 min-w-0 flex-1 break-words leading-snug">{replaceTagsWithComponents(...args(l)).map((part, k) => <span key={k}>{part}</span>)}</p>
          <button type="button" aria-label="Copiar esta linha" onClick={() => copy(getPlainTextLog(...args(l)))} className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground opacity-60 hover:bg-muted hover:text-foreground group-hover:opacity-100"><Copy className="size-3.5" /></button>
        </li>
      ))}
      {!list.length && <li className="px-3 py-5 text-center text-sm text-muted-foreground">Nada aconteceu ainda. Rolagens, dano e turnos aparecem aqui.</li>}
    </>
  );
  // Na lateral do combate: a lista ocupa o painel, do mais novo para o mais antigo.
  if (bare)
    return (
      <ol ref={box} aria-label="Registro de combate" className="tw m-0 min-h-0 flex-1 divide-y overflow-y-auto p-0">{items}</ol>
    );
  return (
    <section className="tw mt-2 shrink-0 overflow-hidden rounded-xl border bg-background/60" aria-label="Registro de combate">
      <div className="flex items-center gap-1 pr-1">
        <button type="button" aria-expanded={open} onClick={() => onToggle(!open)} className="flex min-h-10 min-w-0 flex-1 items-center gap-2 px-3 text-left text-sm font-semibold outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring">
          <ScrollText className="size-4 shrink-0 text-primary" /> Registro
          <span className="text-xs font-normal tabular-nums text-muted-foreground">{list.length}</span>
          {!open && list[0] && <span className="min-w-0 flex-1 truncate text-xs font-normal text-muted-foreground">{getPlainTextLog(...args(list[0]))}</span>}
          <ChevronDown className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform", !open && "rotate-180")} />
        </button>
        {open && list.length > 0 && !readOnly && <Button size="icon-sm" variant="ghost" aria-label="Limpar o registro" title="Limpar o registro" onClick={clearLogs}><Trash2 /></Button>}
      </div>
      {open && (
        <ol ref={box} className="m-0 max-h-56 min-h-20 resize-y divide-y overflow-y-auto border-t p-0">
          {items}
        </ol>
      )}
    </section>
  );
}
