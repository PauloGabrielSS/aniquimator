// Regras do app sem Electron (dá para testar com node): argumentos da linha
// de comando, lista de recentes, atalhos, backups e a fonte para o OBS.
const path = require("node:path");
const { cleanRoute } = require("./notify.cjs");

/** Atalhos que a pessoa pode escolher para os dados rápidos (lista fechada: nada de texto livre). */
const SHORTCUTS = ["CommandOrControl+Shift+D", "CommandOrControl+Alt+D", "Alt+Shift+D", "CommandOrControl+Shift+F9"];

/** "--abrir=/rota" vindo da lista de atalhos do ícone. */
function routeFromArgs(argv) {
  const a = (argv || []).find((x) => typeof x === "string" && x.startsWith("--abrir="));
  return a ? cleanRoute(a.slice("--abrir=".length)) : "";
}

/** Arquivo aberto com dois cliques ou arrastado para o ícone: .aniq (ou .json). */
function fileFromArgs(argv) {
  return (argv || []).slice(1).find((x) => typeof x === "string" && !x.startsWith("-") && /\.(aniq|json)$/i.test(x) && path.isAbsolute(x)) || "";
}

/** Recentes que o site manda: { title, route }, no máximo 8, sem repetir. */
function cleanRecent(list) {
  const out = [];
  for (const r of Array.isArray(list) ? list : []) {
    const route = cleanRoute(r?.route);
    const title = String(r?.title ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (route && title && !out.some((o) => o.route === route)) out.push({ title, route });
    if (out.length >= 8) break;
  }
  return out;
}

/** Lista de atalhos do ícone na barra de tarefas (botão direito). */
function jumpList(recent, exe) {
  const task = (title, args, description) => ({ type: "task", title, description, program: exe, args, iconPath: exe, iconIndex: 0 });
  const lists = [
    {
      type: "tasks",
      items: [task("Mini-janela", "--mini", "PV, condições e combate por cima das outras janelas"), task("Dados rápidos", "--dados", "Rolar um teste sem abrir a ficha")],
    },
  ];
  if (recent.length) lists.push({ type: "custom", name: "Abertos recentemente", items: recent.map((r) => task(r.title, `--abrir=${r.route}`, `Abrir ${r.title}`)) });
  return lists;
}

/** Nomes de backup do app, do mais novo para o mais velho. */
const BACKUP_RE = /^aniquimator-backup-\d{4}-\d{2}-\d{2}(-\d+)?\.sqlite$/;
function oldBackups(names, keep = 14) {
  return names.filter((n) => BACKUP_RE.test(n)).sort().reverse().slice(keep);
}

/** A fonte do OBS só atende quem a chamou pelo endereço local (protege contra páginas que se passam por ele). */
function localHost(host, port) {
  return host === `127.0.0.1:${port}` || host === `localhost:${port}`;
}

module.exports = { SHORTCUTS, routeFromArgs, fileFromArgs, cleanRecent, jumpList, oldBackups, localHost, BACKUP_RE };
