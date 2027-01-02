import React, { createContext, useContext, useMemo } from "react";
import { cn } from "@/lib/utils";
import useDerived from "@/hooks/useDerived";
import { FEELINGS } from "@/libs/bondsGraph";
import { fold, splitMath } from "@/libs/textMath";
import { useTranslate } from "../../translation/translate";

/** Números da ficha para as contas dos textos; o `nh` é o da habilidade (ou do feitiço) que está sendo lida. */
const Numbers = createContext(null);
export const useTextNumbers = () => useContext(Numbers);

/** Tudo que um texto pode citar: nível, níveis das habilidades, dados atuais e Laços. */
export function usePlayerNumbers(player) {
  const { t } = useTranslate();
  const d = useDerived(player);
  return useMemo(() => {
    const skills = {};
    (player?.classes || []).forEach((c) => (c.skills || []).forEach((s) => Number(s.currentLvl) > 0 && (skills[fold(t(s.skillName))] = Number(s.currentLvl))));
    const bonds = (player?.info?.bonds || []).map((b) => FEELINGS.filter((f) => b?.[f.key] === true).length);
    return {
      level: Number(player?.lvl) || 0,
      skills,
      dice: { destreza: d?.attrs.DES.current, astucia: d?.attrs.AST.current, vigor: d?.attrs.VIG.current, vontade: d?.attrs.VON.current },
      bonds: bonds.length,
      strongest: Math.max(0, ...bonds),
    };
  }, [player, d, t]);
}

/** As contas dos textos aqui dentro podem ser clicadas. `numbers` vem de `usePlayerNumbers`. */
export const TextNumbers = ({ numbers, nh, children }) => {
  const value = useMemo(() => ({ ...numbers, nh }), [numbers, nh]);
  return <Numbers.Provider value={value}>{children}</Numbers.Provider>;
};

/** Uma conta: fechada, mostra a fórmula; clicada, a fórmula e o resultado. */
function Calc({ piece, open, onToggle }) {
  const result = piece.value ?? piece.text;
  const press = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onToggle();
  };
  return (
    <span
      role="button"
      tabIndex={0}
      data-calc
      aria-pressed={open}
      aria-label={`${piece.raw}: ${open ? `vale ${result}. Voltar à fórmula` : "mostrar o valor"}`}
      title={open ? "Clique para voltar à fórmula" : "Clique para ver o valor com os números da ficha"}
      onClick={press}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && press(e)}
      className={cn("cursor-pointer rounded-md border border-dashed px-1 py-px font-medium outline-none transition-colors [box-decoration-break:clone] focus-visible:ring-2 focus-visible:ring-ring", open ? "border-transparent bg-primary/20" : "border-primary/45 hover:bg-primary/10")}
    >
      {open ? (
        <>
          <span className="text-[0.85em] font-normal text-muted-foreground">{piece.raw} = </span>
          <b>{result}</b>
        </>
      ) : (
        piece.raw
      )}
    </span>
  );
}

/** Troca, nos textos de um bloco, as contas que a ficha sabe fazer. Um clique abre ou fecha todas do mesmo texto. */
export function withMath(children, numbers, open, onToggle) {
  return React.Children.map(children, (child) => {
    if (typeof child === "string") return splitMath(child, numbers).map((p, i) => (typeof p === "string" ? p : <Calc key={i} piece={p} open={open} onToggle={onToggle} />));
    if (React.isValidElement(child) && child.props?.children && typeof child.type === "string" && !["a", "code", "pre"].includes(child.type)) return React.cloneElement(child, undefined, withMath(child.props.children, numbers, open, onToggle));
    return child;
  });
}
