import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import EditPlayerSettings from "../informations/EditPlayerSettings";
import EditPlayerAppearance from "../informations/EditPlayerAppearance";
import CharLookEditor from "../informations/CharLookEditor";
import { discordGroupsOf, useGroups } from "@/local-db/groups";

/**
 * Configurações da ficha (menu "⋯"). Ficam na própria ficha e valem em qualquer
 * aparelho. As de `sheetPrefs` só são gravadas quando ligadas (o padrão não ocupa espaço).
 */
const PREFS = [
  {
    key: "lockShape",
    invert: true, // ligado = pode editar (o campo guarda o contrário)
    title: "Editar classes e feitiços",
    hint: "Desligado, somem os botões que mudam a forma das classes e dos feitiços: renomear, editar benefícios e habilidades, variantes, tipos de feitiço, editar feitiços e remover classe. Subir de nível, escolher habilidades e lançar continuam.",
  },
  {
    key: "noCrisisFx",
    invert: true,
    title: "Efeito de crise",
    hint: "A borda vermelha na tela e o selo \"Em crise\" que flutua embaixo. Desligado, a crise aparece só nos números e no retrato.",
  },
  {
    key: "noBattleIsland",
    invert: true,
    title: "Aviso de combate",
    hint: "A ilha que flutua embaixo com a rodada, de quem é a vez e o atalho para o combate da mesa. Desligada, a sua vez aparece só no topo da aba principal.",
  },
  {
    key: "noQuickBar",
    invert: true,
    title: "Barra rápida ao rolar",
    hint: "A faixa com PV, PM e PI que aparece embaixo das abas quando você desce a página.",
  },
  {
    key: "plainTerms",
    invert: true,
    title: "Termos do glossário sublinhados",
    hint: "Nos textos de habilidades e feitiços, termos como Crise e Precisão ficam sublinhados. Desligado, o sublinhado some, mas passar o mouse continua explicando.",
  },
  {
    key: "hideEmpty",
    title: "Esconder cards vazios",
    hint: "Cards sem nada (laços, classes, pontos especiais) e avisos como \"Sem descrição\" somem da ficha. Para preencher, use as abas de edição.",
  },
];

function Row({ id, title, hint, checked, onChange, disabled, first }) {
  return (
    <div className={cn("flex items-start gap-3 px-4 py-3", !first && "border-t")}>
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-sm font-medium">{title}</span>
        <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{hint}</span>
      </label>
      <Switch id={id} aria-label={title} className="mt-0.5" checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </div>
  );
}

export default function SheetSettings({ open, onOpenChange, player, setPlayer }) {
  const [tab, setTab] = useState("geral");
  const prefs = player?.sheetPrefs || {};
  const set = (key, value) =>
    setPlayer((p) => {
      const next = { ...(p.sheetPrefs || {}), [key]: value };
      Object.keys(next).forEach((k) => !next[k] && delete next[k]);
      return { ...p, sheetPrefs: next };
    });
  const inTable = (player?.groups || []).length > 0;
  const { groups } = useGroups();
  const discord = discordGroupsOf(groups || [], player || {}).length > 0;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw flex max-h-[min(88dvh,820px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="px-5 pb-3 pt-5">
          <DialogTitle>Configurações da ficha</DialogTitle>
          <DialogDescription>Valem só para {player?.name || "esta ficha"}, em qualquer aparelho.</DialogDescription>
          <div className="mt-2 flex w-fit rounded-lg bg-muted p-0.5" role="tablist" aria-label="Seções">
            {[["geral", "Geral"], ["aparencia", "Aparência"]].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn("rounded-md px-3 py-1 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", tab === id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {label}
              </button>
            ))}
          </div>
        </DialogHeader>
        <div className="aq-scroll-fade min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          {tab === "geral" ? (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border">
                {PREFS.map((o, i) => (
                  <Row
                    key={o.key}
                    first={i === 0}
                    id={`sheet-pref-${o.key}`}
                    title={o.title}
                    hint={o.hint}
                    checked={o.invert ? !prefs[o.key] : !!prefs[o.key]}
                    onChange={(v) => set(o.key, o.invert ? !v : v)}
                  />
                ))}
                {discord && (
                  <Row
                    id="sheet-pref-discord"
                    title="Rolagens no Discord"
                    hint="As rolagens desta ficha vão para o canal do Discord da mesa. Desligado, ficam só no site."
                    checked={player.discordRolls !== false}
                    onChange={(v) => setPlayer((p) => ({ ...p, discordRolls: v }))}
                  />
                )}
                {inTable && (
                  <>
                    <Row
                      id="sheet-pref-mood"
                      title="Mostrar o humor à mesa"
                      hint="O balão de emoção no retrato (Empolgado, Pensativo…) aparece para todos da mesa."
                      checked={!prefs.hideMood}
                      onChange={(v) => set("hideMood", !v)}
                    />
                    <Row
                      id="sheet-pref-music"
                      title="Mostrar a música à mesa"
                      hint="A playlist do personagem aparece para quem toca no card dele na mesa."
                      checked={!prefs.hideMusic}
                      onChange={(v) => set("hideMusic", !v)}
                    />
                  </>
                )}
                {inTable && (
                  <Row
                    id="sheet-pref-hidden"
                    title="Esconder da mesa"
                    hint="Só você e o mestre veem este personagem na mesa e no combate. O mestre também pode mudar isto."
                    checked={!!player.groupHidden}
                    onChange={(v) => setPlayer((p) => ({ ...p, groupHidden: v }))}
                  />
                )}
              </div>
              <div className="overflow-hidden rounded-xl border">
                <EditPlayerSettings player={player} setPlayer={setPlayer} isEditMode />
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="overflow-hidden rounded-xl border">
                <Row
                  first
                  id="sheet-pref-luxo"
                  title="Edição de luxo (beta)"
                  hint="Visual em teste: a ficha como um livro de capa gravada, na cor da paleta. A aba Principal está completa; as outras têm só os cabeçalhos. Vale para quem abrir esta ficha."
                  checked={!!prefs.luxo}
                  onChange={(v) => set("luxo", v)}
                />
              </div>
              <EditPlayerAppearance player={player} setPlayer={setPlayer} isEditMode bare />
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">Identidade na mesa: moldura do retrato e estilo dos dados</p>
                <CharLookEditor player={player} setPlayer={setPlayer} />
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
