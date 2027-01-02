import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { desktop, isWindows } from "@/lib/desktop";
import { ChevronDown, MonitorDown, ArrowRight, Plus, UsersRound } from "lucide-react";
import Layout from "../components/Layout";
import { navFor } from "../components/shell/nav";
import RoleSwitch from "../components/shell/RoleSwitch";
import { useRole } from "@/lib/role";
import { Button } from "../components/ui/button";
import { getCurrentUser } from "@local-db/auth";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { getPalette } from "../theme/palettes";
import { useTranslate } from "../translation/translate";
import powered_by_fu from "./powered_by_fu.png";
import { SOUND_CREDITS } from "@/lib/sfx";

const DESCRIPTIONS: Record<string, string> = {
  "/pc-gallery": "Fichas dos personagens jogadores",
  "/groups": "Mesas com os personagens de todos",
  "/npc-gallery": "Inimigos, chefes e companheiros",
  "/npc-compedium": "Regras dos livros e NPC's publicados",
  "/combat-sim": "PV, PM, turnos e relógios",
  "/gm": "Roteiros, viagem, masmorras e recompensas",
  "/generate": "Itens raros, rituais e projetos",
  "/roller": "Rolagens compartilhadas",
};

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

function GroupsStrip() {
  const { groups, loaded } = useGroups();
  const navigate = useNavigate();
  if (!loaded) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">Suas mesas</h2>
        <Link to="/groups" className="text-xs font-medium text-muted-foreground hover:text-foreground">
          Ver todas
        </Link>
      </div>
      {groups.length ? (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {groups.slice(0, 8).map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => navigate(`/groups/${g.id}`)}
              className="flex min-w-[200px] items-center gap-3 rounded-xl border bg-card px-3 py-2.5 text-left transition-colors hover:bg-muted"
            >
              {(g as any).avatar ? (
                <img src={(g as any).avatar} alt="" className="size-9 shrink-0 rounded-lg border object-cover" />
              ) : g.image ? (
                <span
                  aria-hidden
                  className="block shrink-0 rounded-lg border bg-muted bg-contain bg-center bg-no-repeat"
                  style={{ width: 48, height: 32, minWidth: 48, backgroundImage: `url("${g.image}")` }}
                />
              ) : (
                <span
                  className="size-8 shrink-0 rounded-lg"
                  style={{ background: g.theme ? getPalette(g.theme).base : "var(--muted)" }}
                />
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{g.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {g.members.length} participante{g.members.length === 1 ? "" : "s"}
                </span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3">
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <UsersRound className="size-4" /> Crie uma mesa e convide os jogadores para ver os personagens de todos.
          </span>
          <Button size="sm" variant="outline" onClick={() => navigate("/groups")}>
            <Plus /> Criar ou entrar
          </Button>
        </div>
      )}
    </section>
  );
}

export default function Home() {
  const { t } = useTranslate();
  const role = useRole();
  const { main, more } = navFor(role);
  const [showMore, setShowMore] = React.useState(false);
  const user = getCurrentUser() as { displayName?: string } | null;
  const firstName = (user?.displayName || "").split(/[\s@]/)[0];

  return (
    <Layout>
      <div className="tw space-y-10">
        <motion.header
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.21, ease: "easeOut" }}
          className="space-y-2 pt-2"
        >
          <p className="text-sm text-muted-foreground">
            {greeting()}
            {firstName ? `, ${firstName}` : ""}.
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            O que vamos jogar hoje?
          </h1>
        </motion.header>

        {GROUPS_AVAILABLE && <GroupsStrip />}

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">Ferramentas</h2>
            <RoleSwitch />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[...main, ...(showMore ? more : [])].map((item, i) => (
              <motion.div
                key={item.to}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.154, delay: 0.035 + i * 0.025 }}
              >
                <Link
                  to={item.to}
                  state={{ from: "/" }}
                  className="group flex items-center gap-4 rounded-2xl border bg-card p-4 text-card-foreground outline-none transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_30px_-16px_rgb(0_0_0/0.3)] focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] dark:text-primary">
                    <item.icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{item.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {DESCRIPTIONS[item.to]}
                    </span>
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                </Link>
              </motion.div>
            ))}
          </div>
          <Button size="sm" variant="ghost" aria-expanded={showMore} onClick={() => setShowMore(!showMore)}>
            <ChevronDown className={showMore ? "rotate-180 transition-transform" : "transition-transform"} /> {showMore ? "Mostrar menos" : `Mais: ${more.map((x) => x.label).join(", ")}`}
          </Button>
        </section>

        {isWindows && !desktop && (
          <Link to="/download" className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4 text-card-foreground outline-none transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><MonitorDown className="size-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Aniquimator para Windows</span>
              <span className="block text-xs text-muted-foreground">Janela própria, atualização automática e status no Discord.</span>
            </span>
            <span className="text-sm font-semibold text-primary">Baixar</span>
          </Link>
        )}

        {/* Avisos exigidos pela licença de terceiros da Fabula Ultima */}
        <footer className="flex flex-col items-start gap-6 border-t pt-8 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center">
          <div className="flex-1 space-y-2">
            <p>
              O Aniquimator é uma ferramenta de fãs, não oficial, e não é afiliado à Need Games nem à
              Rooster Games. Usa regras de Fabula Ultima sob a{" "}
              <a
                className="underline underline-offset-2 hover:text-foreground"
                href="https://need.games/wp-content/uploads/2024/06/Fabula-Ultima-Third-Party-Tabletop-License-1.0.pdf"
                target="_blank"
                rel="noreferrer"
              >
                Fabula Ultima Third Party Tabletop License 1.0
              </a>
              . Para jogar, você precisa do livro básico de Fabula Ultima.
            </p>
            <p>
              Fabula Ultima é um RPG criado por Emanuele Galletto e publicado pela Need Games. Fabula
              Ultima é © Need Games e Rooster Games.
            </p>
            <p>
              {t("Monster Icons are taken from:")}{" "}
              <a className="underline underline-offset-2 hover:text-foreground" href="http://www.akashics.moe/" target="_blank" rel="noreferrer">
                akashics.moe
              </a>
            </p>
            <p>
              Ícones de classes, habilidades, feitiços e Arcanos:{" "}
              <a className="underline underline-offset-2 hover:text-foreground" href="https://game-icons.net" target="_blank" rel="noreferrer">
                game-icons.net
              </a>{" "}
              (Lorc, Delapouite, Aussiesim, Cathelineau, Sbed, Zeromancer, Skoll, Faithtoken, DarkZaitzev e Zajkonur), sob licença{" "}
              <a className="underline underline-offset-2 hover:text-foreground" href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">
                CC BY 3.0
              </a>
              . Ícones das condições:{" "}
              <a className="underline underline-offset-2 hover:text-foreground" href="https://phosphoricons.com" target="_blank" rel="noreferrer">
                Phosphor Icons
              </a>{" "}
              (MIT) e{" "}
              <a className="underline underline-offset-2 hover:text-foreground" href="https://www.figma.com/community/file/1166831539721848736" target="_blank" rel="noreferrer">
                Solar
              </a>{" "}
              (480 Design,{" "}
              <a className="underline underline-offset-2 hover:text-foreground" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                CC BY 4.0
              </a>
              ).
            </p>
            <p>
              Efeitos sonoros do Pixabay:{" "}
              {SOUND_CREDITS.map((c, i) => (
                <React.Fragment key={c.name}>
                  {i > 0 && (i === SOUND_CREDITS.length - 1 ? " e " : ", ")}
                  {c.url ? (
                    <a className="underline underline-offset-2 hover:text-foreground" href={c.url} target="_blank" rel="noreferrer">
                      {c.name}
                    </a>
                  ) : (
                    c.name
                  )}
                </React.Fragment>
              ))}
              .
            </p>
            <p className="flex flex-wrap gap-x-3 gap-y-1">
              <Link to="/books" className="underline underline-offset-2 hover:text-foreground">
                Livros de referência
              </Link>
              <a className="underline underline-offset-2 hover:text-foreground" href="/privacidade.html">
                Política de Privacidade
              </a>
              <a className="underline underline-offset-2 hover:text-foreground" href="/termos.html">
                Termos de Uso
              </a>
            </p>
          </div>
          <a href="https://need.games/fabula-ultima/" target="_blank" rel="noreferrer" className="shrink-0 opacity-80 transition-opacity hover:opacity-100">
            <img src={powered_by_fu} alt="Powered by Fabula Ultima" className="h-auto w-36" />
          </a>
        </footer>
      </div>
    </Layout>
  );
}
