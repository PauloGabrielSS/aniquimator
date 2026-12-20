import React from "react";
import { Link } from "react-router-dom";
import { BookOpenText, FlaskConical } from "lucide-react";
import Layout from "../../components/Layout";
import PageHeader from "@/components/shell/PageHeader";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../translation/translate";
import classList from "../../libs/classes";
import arcana from "../../libs/arcana";
import heroicSkills from "../../libs/heroicSkills";
import quirks from "../../libs/quirks";
import rareItems from "../../libs/rareItems";
import { SKILL_VARIANTS, OPTIONAL_RULES } from "../../libs/playtest";

// Livros consultados para os dados do site. As contagens saem dos próprios catálogos.
const BOOKS = [
  { id: "core", title: "Livro Básico", en: "Core Rulebook", uses: ["Regras gerais, feitiços e rituais", "Equipamento, projetos e oportunidades", "Criação de NPCs e dificuldade de encontros"] },
  { id: "high", title: "Atlas: Alta Fantasia", en: "High Fantasy Atlas", uses: ["Danças, símbolos e versos", "Poderes Zero"] },
  { id: "techno", title: "Atlas: Techno Fantasia", en: "Techno Fantasy Atlas", uses: ["Dons psíquicos, terioformas e veículos", "Tecnosferas"] },
  { id: "natural", title: "Atlas: Fantasia Natural", en: "Natural Fantasy Atlas", uses: ["Magissementes, culinária e invocações", "Atividades de acampamento e materiais"] },
  { id: "codex", title: "Codex Extra", note: "Só na edição brasileira", uses: ["Cartas mágicas, constelações e transformações"] },
  { id: "gm", title: "Guia do Mestre", note: "Edição brasileira", uses: ["Perigos, descobertas e masmorras da página Preparação"] },
  { id: "playtest", title: "Fabula Ultima Playtest Materials", en: "Versão de 1º de outubro de 2026", note: "Em inglês; regras ainda em teste", playtest: true, uses: [`${SKILL_VARIANTS.length} variantes de habilidades de classe`, `${OPTIONAL_RULES.length} regras opcionais, na aba Mestre`] },
];

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export default function BooksPage() {
  const { t } = useTranslate();
  return (
    <Layout>
      <div className="tw">
        <PageHeader title="Livros de referência" description="De onde vêm as regras do Aniquimator. Os textos são resumos próprios, com a página indicada: para a regra completa, consulte o livro." />
        <ul className="m-0 grid grid-cols-1 gap-3 p-0 md:grid-cols-2">
          {BOOKS.map((b) => {
            const classes = classList.filter((c) => c.name !== "Blank Class" && (c.book === b.id || (b.playtest && c.book === "rework"))).map((c) => t(c.name)).sort((x, y) => x.localeCompare(y, "pt-BR"));
            const from = (list) => list.filter((x) => x.book === b.id).length;
            const counts = [
              [from(heroicSkills), "poder heroico", "poderes heroicos"],
              [from(arcana), "Arcano", "Arcanos"],
              [from(rareItems), "item raro", "itens raros"],
              [quirks.filter((q) => q.at?.[b.id]).length, "peculiaridade", "peculiaridades"],
            ].filter(([n]) => n);
            const Icon = b.playtest ? FlaskConical : BookOpenText;
            return (
              <li key={b.id} className="flex list-none gap-3.5 rounded-2xl border bg-card p-4 text-card-foreground">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", b.playtest ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-primary/10 text-primary")}><Icon className="size-5" /></span>
                <div className="min-w-0 flex-1 text-sm">
                  <h2 className="m-0 break-words text-base font-semibold leading-tight">{b.title}</h2>
                  {(b.en || b.note) && <p className="m-0 text-xs text-muted-foreground">{[b.en, b.note].filter(Boolean).join(" · ")}</p>}
                  {classes.length > 0 && <p className="m-0 mt-2"><b className="font-semibold">{plural(classes.length, "classe", "classes")}:</b> {classes.join(", ")}.</p>}
                  <ul className="m-0 mt-1.5 list-disc pl-4 text-muted-foreground">
                    {counts.length > 0 && <li>{counts.map(([n, one, many]) => plural(n, one, many)).join(", ")}</li>}
                    {b.uses.map((u) => <li key={u}>{u}</li>)}
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-5 space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p className="m-0">Quando a edição em inglês e a brasileira divergem, o site segue a inglesa. O Codex Extra existe só em português. Algumas peculiaridades saíram em mais de um livro e contam em cada um.</p>
          <p className="m-0">Fabula Ultima é um RPG de Emanuele Galletto, © Need Games e Rooster Games. Edição brasileira: Jambô Editora. O Aniquimator é uma ferramenta de fãs, não oficial. <Link to="/" className="underline underline-offset-2 hover:text-foreground">Ver licença e créditos</Link></p>
        </div>
      </div>
    </Layout>
  );
}
