import React from "react";
import ReactMarkdown from "react-markdown";

const INLINE = ["p", "strong", "em", "del", "code", "br"];
const components = { p: ({ children }) => <>{children} </> };

/** Negrito e itálico no meio de uma frase ou de um botão, sem criar parágrafos nem blocos. */
export default function InlineMd({ children, className }) {
  return (
    <span className={className}>
      <ReactMarkdown allowedElements={INLINE} unwrapDisallowed components={components}>{children || ""}</ReactMarkdown>
    </span>
  );
}
