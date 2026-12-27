// Notas em Markdown: HTML de outra pessoa não pode rodar código nem cobrir a página.
import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import NotesMarkdown from "@/components/common/NotesMarkdown";

const html = (md) => renderToStaticMarkup(<NotesMarkdown>{md}</NotesMarkdown>);

describe("rehypeSafeHtml nas notas", () => {
  it("tira scripts, iframes, eventos, style e links javascript:", () => {
    const out = html(`a <img src=x onerror="alert(1)"> <a href="javascript:alert(2)">x</a> <script>alert(3)</script><iframe src="https://mal"></iframe><div style="position:fixed">c</div>`);
    expect(out).not.toMatch(/onerror|javascript:|<script|<iframe|style="position/i);
  });
  it("mantém Markdown, ícones, destaques e detalhes", () => {
    const out = html("**forte** [ICON:fire]\n\n{{warning\nCuidado\n}}\n\n<details><summary>Mais</summary>texto</details>\n\n[site](https://exemplo.com)");
    expect(out).toContain("<strong");
    expect(out).toContain("<svg");
    expect(out).toContain("bg-amber-600");
    expect(out).toContain("<details><summary>Mais</summary>");
    expect(out).toMatch(/href="https:\/\/exemplo.com"/);
  });
});
