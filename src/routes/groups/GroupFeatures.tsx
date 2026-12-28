import * as React from "react";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/shell/toast";
import InfoTip, { HelpText } from "@/components/shell/InfoTip";
import { FEATURE_HELP } from "@/libs/groupHelp";
import { updateGroup } from "@local-db/groups";

// As mesmas chaves de server/src/features.js. "statuses" é o ajuste antigo (hideStatuses).
const SECTIONS: { title: string; hint: string; items: [string, string, string][] }[] = [
  {
    title: "O que os jogadores veem dos outros",
    hint: "Cada um sempre vê os próprios personagens por inteiro.",
    items: [
      ["showVitals", "PV, PM e PI", "As barras aparecem nos cards dos personagens."],
      ["statuses", "Ícones de status", "Condições e efeitos (feitiços, símbolos, danças...) nos cards."],
      ["showLevels", "Nível", "O nível do personagem. O nível de cada classe continua só com você e o dono."],
      ["showClasses", "Classes", "Os nomes das classes de cada personagem."],
      ["showProfile", "Identidade e dados pessoais", "Identidade, idade, altura e peso."],
      ["showEffects", "Lista de efeitos da mesa", "O quadro “Efeitos ativos na mesa”. Desligado, cada um vê só os que fez ou recebeu."],
      ["showPresence", "Quem está online", "A bolinha de presença, o “visto por último” e quem está com a ficha aberta."],
      ["npcCategories", "Categorias dos NPCs", "As categorias que você cria na aba NPCs são só suas. Ligado, os jogadores veem os NPCs mostrados separados por elas, com o nome da categoria."],
      ["bondsShared", "Laços de todos no céu da mesa", "Os Laços são privados: cada um vê só os seus e você vê todos. Ligado, os jogadores também veem os Laços dos outros no céu, em Mundo."],
    ],
  },
  {
    title: "O que os jogadores podem fazer",
    hint: "Você, como mestre, continua podendo tudo.",
    items: [
      ["tableChat", "Chat da mesa", "A conversa com todos."],
      ["privateChat", "Conversas entre jogadores", "Mensagens particulares. Falar com você sempre é permitido."],
      ["applyEffects", "Aplicar efeitos em aliados", "Enviar feitiços, habilidades, danças e símbolos para a ficha dos outros."],
      ["giveItems", "Dar itens", "Oferecer equipamentos e itens a outro personagem."],
      ["giveZenit", "Transferir zênites", "Mandar dinheiro para outro personagem."],
      ["discordRolls", "Rolagens no Discord", "As rolagens das fichas vão para o canal ligado à mesa."],
      ["groupChecks", "Chamar teste em grupo", "Um jogador lidera e os outros apoiam, cada um no próprio aparelho."],
      ["journal", "Ver o diário da campanha", "Mundo, lugares, personagens e sessões. O que você marcar como segredo nunca aparece."],
      ["journalWrite", "Escrever no diário", "Cada um muda só as próprias anotações; você pode mudar todas."],
      ["partyChest", "Baú do grupo", "Inventário e zênites comuns, com registro de quem guardou e quem pegou o quê."],
      ["polls", "Enquetes", "Perguntas rápidas para a mesa votar, criadas por você ou pelos jogadores."],
      ["safetyTools", "Carta X e linhas e véus", "Ferramentas de segurança para todos, você inclusive: tocar a carta X sem se identificar e combinar o que fica de fora."],
      ["tableRolls", "Rolagens na mesa", "As rolagens das fichas aparecem para todos na Mesa (personagem oculto só para o dono e você)."],
    ],
  },
];

const OFF_BY_DEFAULT = ["showVitals", "npcCategories", "bondsShared", "partyChest", "polls", "safetyTools", "tableRolls"];

/** O mestre escolhe o que aparece e o que pode ser feito no grupo. Salva na hora. */
export default function GroupFeatures({ group }: { group: any }) {
  const [busy, setBusy] = React.useState<string | null>(null);
  const valueOf = (key: string) => (key === "statuses" ? !group.hideStatuses : (group.features?.[key] ?? !OFF_BY_DEFAULT.includes(key)));
  const set = async (key: string, label: string, v: boolean) => {
    setBusy(key);
    try {
      const saved: any = await updateGroup(group.id, (key === "statuses" ? { hideStatuses: !v } : { features: { [key]: v } }) as any);
      if (key !== "statuses" && saved?.features?.[key] !== v) throw new Error("O servidor ainda está atualizando. Tente de novo em um minuto.");
      toast.success(`${label}: ${v ? "ligado" : "desligado"}`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="space-y-5">
      {SECTIONS.map((s) => (
        <section key={s.title} className="space-y-1">
          <h3 className="text-sm font-semibold">{s.title}</h3>
          <p className="text-xs text-muted-foreground">{s.hint}</p>
          <div className="divide-y rounded-xl border">
            {s.items.map(([key, label, hint]) => (
              <div key={key} className="flex items-center pr-3">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 pl-3">
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-sm font-medium">{key === "discordRolls" && <DiscordIcon />} {label}</span>
                  <span className="block text-xs text-muted-foreground">{hint}</span>
                </span>
                <Switch checked={valueOf(key)} disabled={busy === key} onCheckedChange={(v: boolean) => set(key, label, v)} aria-label={label} />
              </label>
              <InfoTip label={label} className="ml-1"><HelpText {...(FEATURE_HELP as any)[key]} /></InfoTip>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
