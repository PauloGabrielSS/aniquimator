import React, { useState } from "react";
import { StatefulButton } from "@/components/ui/fx-buttons";
import { Copy, Dices, FlaskConical, Hammer, Lock, LockOpen, Sparkles, Swords, WandSparkles } from "lucide-react";
import Layout from "../../components/Layout";
import PageHeader from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { SectionCard } from "../../components/player/informations/EditPlayerBasics";
import { Labeled } from "../../components/player/playerSheet/PlayerMagicForms";
import { OptionGrid, RITUAL_AREAS, RITUAL_POWERS, RitualClock, ritualNumbers } from "../../components/player/playerSheet/PlayerRituals";
import { Segmented, Toggle } from "../../components/player/equipment/GearEditor";
import { Stepper } from "../../components/npc/forms/NpcBasicsForm";
import { selectCls } from "../../components/gm/MaterialGenerator";
import ItemLab, { useCreations } from "../../components/generator/ItemLab";
import { IDEA_ATTRS, IDEA_SPECIES, IDEA_STATUS, IDEA_TYPES, ideaText, randomThen, randomWhen } from "../../libs/qualityIdeas";
import { AREAS, POWERS, USES, dailyProgress, projectCost, projectNeed, tierValue } from "../../libs/projects";

const copy = (text) => navigator.clipboard.writeText(text).catch((e) => (toast.error("Não foi possível copiar"), Promise.reject(e)));

/** Número em destaque dos resultados. */
function Big({ label, children, hint }) {
  return (
    <div className="min-w-0 rounded-xl border bg-background/60 px-3 py-2.5">
      <p className="m-0 text-xs text-muted-foreground">{label}</p>
      <p className="m-0 text-2xl font-bold tabular-nums leading-tight">{children}</p>
      {hint && <p className="m-0 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

const Choice = ({ title, items, value, onChange, sub }) => (
  <Labeled label={title}>
    <OptionGrid
      items={items}
      value={value}
      onChange={onChange}
      render={(x) => (
        <>
          <span className="text-sm font-bold">{x.label}</span>
          <span className="text-[0.6875rem] text-muted-foreground">{sub(x)}</span>
        </>
      )}
    />
    <p className="m-0 text-xs text-muted-foreground">Ex.: {items.find((x) => x.id === value).ex.replace(/\.$/, "").toLowerCase()}.</p>
  </Labeled>
);

function Rituals() {
  const [power, setPower] = useState("minor");
  const [area, setArea] = useState("individual");
  const [ingredient, setIngredient] = useState(false);
  const [itemDl, setItemDl] = useState(0);
  const [fast, setFast] = useState(false);
  const [filled, setFilled] = useState(0);
  const { pm, nd, clock } = ritualNumbers({ power, area, ingredient, itemDl, fast });
  const P = RITUAL_POWERS.find((x) => x.id === power);
  const A = RITUAL_AREAS.find((x) => x.id === area);
  const text = `Ritual · potência ${P.label.toLowerCase()}, área ${A.label.toLowerCase()}: ${pm} PM, ND ${nd}, relógio de ${clock} seções`;
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <SectionCard icon={WandSparkles} title="Ritual" subtitle="Livro Básico, p. 119">
        <div className="space-y-4">
          <Choice title="Potência" items={RITUAL_POWERS} value={power} onChange={setPower} sub={(x) => `${x.pm} PM · ND ${x.nd}`} />
          <Choice title="Área" items={RITUAL_AREAS} value={area} onChange={setArea} sub={(x) => `PM ×${x.mult}`} />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Toggle checked={ingredient} onChange={setIngredient} label="Ingrediente especial" hint="Metade do custo em PM" />
            <Toggle checked={fast} onChange={setFast} label="Ritual rápido" hint="Relógio com 2 seções a menos, mínimo 4" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5 text-sm">
            <span><span className="font-medium">Item relevante</span><span className="block text-xs text-muted-foreground">O mestre diz quanto ele reduz a ND</span></span>
            <Stepper className="w-32" value={itemDl} min={0} max={6} label="Redução da ND" onChange={setItemDl} />
          </div>
        </div>
      </SectionCard>
      <SectionCard icon={Sparkles} title="Resultado" className="lg:sticky lg:top-20" action={<StatefulButton size="sm" variant="ghost" onClick={() => copy(text)} busy={<><Copy /> Copiar</>} done="Copiado"><Copy /> Copiar</StatefulButton>}>
        <div className="space-y-3" role="status">
          <div className="grid grid-cols-2 gap-2">
            <Big label="Custo">{pm} PM</Big>
            <Big label="Dificuldade">ND {nd}</Big>
          </div>
          <div className="flex flex-col items-center gap-1 rounded-xl border bg-background/60 p-3">
            <RitualClock sections={clock} filled={Math.min(filled, clock)} onSet={setFilled} size={140} />
            <p className="m-0 text-center text-xs text-muted-foreground">Em conflito, o ritual vira um relógio de {clock} seções. Toque para preencher.</p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}

const asItems = (obj) => Object.entries(obj).map(([id, x]) => ({ id, label: x.name, ex: x.ex || x.can, ...x }));
const POWER_ITEMS = asItems(POWERS);
const AREA_ITEMS = asItems(AREAS);

function Projects() {
  const [power, setPower] = useState("minor");
  const [area, setArea] = useState("individual");
  const [use, setUse] = useState("consumable");
  const [flaw, setFlaw] = useState(false);
  const [lvl, setLvl] = useState(5);
  const [crew, setCrew] = useState({ pcs: 1, tinkerers: 1, visionary: 0, helpers: 0 });
  const set = (k) => (v) => setCrew((c) => ({ ...c, [k]: v }));
  const cost = projectCost({ power, area, use, flaw });
  const covered = Math.min(cost, crew.visionary * 100);
  const need = projectNeed(cost);
  const perDay = dailyProgress(crew);
  const days = perDay ? Math.ceil(need / perDay) : null;
  const P = POWERS[power];
  const text = `Projeto · potência ${P.name.toLowerCase()}, área ${AREAS[area].name.toLowerCase()}, ${USES[use].name.toLowerCase()}${flaw ? ", com falha terrível" : ""}: ${cost} z, ${need} de progresso${days ? `, ${days} dia${days === 1 ? "" : "s"}` : ""}`;
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-4">
        <SectionCard icon={Hammer} title="Invenção" subtitle="Livro Básico, p. 134">
          <div className="space-y-4">
            <Choice title="Potência" items={POWER_ITEMS} value={power} onChange={setPower} sub={(x) => `${x.cost} z`} />
            <Choice title="Área" items={AREA_ITEMS} value={area} onChange={setArea} sub={(x) => `×${x.mult}`} />
            <div className="flex flex-wrap items-end gap-3">
              <Labeled label="Uso"><Segmented value={use} onChange={setUse} options={Object.entries(USES).map(([k, x]) => [k, `${x.name} ×${x.mult}`])} /></Labeled>
              <div className="min-w-52 flex-1"><Toggle checked={flaw} onChange={setFlaw} label="Tem uma falha terrível" hint="Custa 25% a menos" /></div>
            </div>
          </div>
        </SectionCard>
        <SectionCard icon={FlaskConical} title="Quem trabalha nela" subtitle="Cada dia de trabalho soma progresso">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Labeled label="Personagens"><Stepper value={crew.pcs} min={0} max={8} label="Personagens" onChange={set("pcs")} /></Labeled>
            <Labeled label="Deles, Inventores"><Stepper value={Math.min(crew.tinkerers, crew.pcs)} min={0} max={crew.pcs} label="Inventores" onChange={set("tinkerers")} /></Labeled>
            <Labeled label="NP em Visionário"><Stepper value={crew.visionary} min={0} max={20} label="NP em Visionário" onChange={set("visionary")} /></Labeled>
            <Labeled label="Ajudantes"><Stepper value={crew.helpers} min={0} max={20} label="Ajudantes" onChange={set("helpers")} /></Labeled>
          </div>
        </SectionCard>
      </div>
      <SectionCard icon={Sparkles} title="Resultado" className="lg:sticky lg:top-20" action={<StatefulButton size="sm" variant="ghost" onClick={() => copy(text)} busy={<><Copy /> Copiar</>} done="Copiado"><Copy /> Copiar</StatefulButton>}>
        <div className="space-y-3" role="status">
          <div className="grid grid-cols-2 gap-2">
            <Big label="Custo" hint={covered ? `${covered} z cobertos por Visionário` : null}>{cost} z</Big>
            <Big label="Progresso">{need}</Big>
            <Big label="Por dia">{perDay}</Big>
            <Big label="Tempo">{days ? `${days} dia${days === 1 ? "" : "s"}` : "—"}</Big>
          </div>
          <div className="space-y-2 rounded-xl border bg-background/60 p-3 text-sm">
            <p className="m-0"><b>O que pode fazer:</b> {P.can}</p>
            <p className="m-0 text-muted-foreground">Ou proteger com {P.guard}.</p>
            {P.dmg && (
              <div className="flex flex-wrap items-center gap-2">
                <span>Dano ou cura: <b className="tabular-nums">{tierValue(P.dmg, lvl)}</b></span>
                <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">nível <Stepper className="w-28" value={lvl} min={5} max={50} label="Nível" onChange={setLvl} /></span>
              </div>
            )}
          </div>
          <p className="m-0 text-xs text-muted-foreground">Para gastar zênites e acompanhar os dias, crie o projeto na aba Equipamento da ficha.</p>
        </div>
      </SectionCard>
    </div>
  );
}

const ANY = "any";
function Pick({ label, value, onChange, options }) {
  return (
    <Labeled label={label}>
      <select aria-label={label} className={cn(selectCls, "w-full")} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value={ANY}>Qualquer</option>
        {options.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
      </select>
    </Labeled>
  );
}

function Qualities({ onUse }) {
  const [f, setF] = useState({ type: ANY, species: ANY, status: ANY, attr: ANY });
  const [idea, setIdea] = useState(() => ({ when: randomWhen(), then: randomThen() }));
  const [lock, setLock] = useState({ when: false, then: false });
  const [past, setPast] = useState([]);
  const roll = (filters = f) => {
    setPast((p) => [idea, ...p.filter((x) => ideaText(x) !== ideaText(idea))].slice(0, 8));
    setIdea({ when: lock.when ? idea.when : randomWhen(filters), then: lock.then ? idea.then : randomThen(filters) });
  };
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const part = (k, title) => (
    <div className={cn("flex items-start gap-2 rounded-xl border p-3 transition-colors", lock[k] && "border-primary/50 bg-primary/5")}>
      <div className="min-w-0 flex-1">
        <p className="m-0 text-xs text-muted-foreground">{title}</p>
        <p className="m-0 mt-0.5 text-base font-semibold leading-snug first-letter:uppercase">{idea[k]}</p>
      </div>
      <Button size="icon-sm" variant="ghost" aria-pressed={lock[k]} aria-label={lock[k] ? `Soltar ${title.toLowerCase()}` : `Manter ${title.toLowerCase()}`} title={lock[k] ? "Volta a sortear esta parte" : "Mantém esta parte no próximo sorteio"} onClick={() => setLock((l) => ({ ...l, [k]: !l[k] }))}>
        {lock[k] ? <Lock className="text-primary" /> : <LockOpen />}
      </Button>
    </div>
  );
  return (
    <div className="space-y-4">
      <SectionCard icon={Sparkles} title="Ideia de qualidade" subtitle="Uma condição e um efeito para o seu item raro">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Pick label="Tipo de dano" value={f.type} onChange={set("type")} options={IDEA_TYPES} />
            <Pick label="Espécie" value={f.species} onChange={set("species")} options={IDEA_SPECIES} />
            <Pick label="Condição sofrida" value={f.status} onChange={set("status")} options={IDEA_STATUS} />
            <Pick label="Atributo" value={f.attr} onChange={set("attr")} options={IDEA_ATTRS} />
          </div>
          <div className="space-y-2" role="status">
            {part("when", "Condição")}
            {part("then", "Efeito")}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button data-ripple onClick={() => roll()} disabled={lock.when && lock.then}><Dices className="size-4" /> Sortear</Button>
            <StatefulButton variant="outline" onClick={() => copy(ideaText(idea))} busy={<><Copy /> Copiar</>} done="Copiado"><Copy /> Copiar</StatefulButton>
            <span className="flex flex-wrap gap-2 sm:ml-auto">
              {[["weapon", "Criar arma"], ["armor", "Criar armadura"], ["accessory", "Criar acessório"]].map(([k, n]) => (
                <Button key={k} variant="ghost" size="sm" onClick={() => onUse({ what: k, quality: ideaText(idea) })}>{n}</Button>
              ))}
            </span>
          </div>
          <p className="m-0 text-xs text-muted-foreground">São ideias da comunidade, sem preço definido e nem sempre equilibradas: combine o custo com o mestre.</p>
        </div>
      </SectionCard>
      {past.length > 0 && (
        <SectionCard icon={Dices} title="Últimas sorteadas" subtitle="Toque para trazer de volta">
          <ul className="m-0 space-y-1.5">
            {past.map((x) => (
              <li key={ideaText(x)}>
                <button type="button" onClick={() => setIdea(x)} className="w-full rounded-xl border px-3 py-2 text-left text-sm transition-colors hover:border-primary hover:bg-primary/5">{ideaText(x)}</button>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </div>
  );
}

const TABS = [["gear", "Itens", Swords], ["quality", "Qualidades", Sparkles], ["ritual", "Rituais", WandSparkles], ["project", "Projetos", Hammer], ["arcana", "Arcanos", FlaskConical]];
const KEY = "aniq.generatorTab";

export default function Generator() {
  const [tab, setTabState] = useState(() => {
    try {
      const v = localStorage.getItem(KEY);
      return TABS.some((x) => x[0] === v) ? v : "gear";
    } catch {
      return "gear";
    }
  });
  const [seed, setSeed] = useState(null);
  const creations = useCreations();
  const setTab = (k) => {
    setTabState(k);
    try {
      localStorage.setItem(KEY, k);
    } catch {
      /* opcional */
    }
  };
  return (
    <Layout>
      <div className="tw">
        <PageHeader title="Gerador" description="Crie itens e Arcanos, sorteie qualidades e calcule rituais e projetos." />
        <div role="tablist" aria-label="Ferramentas do gerador" className="mb-4 grid grid-cols-3 gap-1.5 sm:flex">
          {TABS.map(([k, name, Icon]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn(
                "flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                tab === k ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
              )}
            >
              <Icon className="size-4 shrink-0" /> {name}
            </button>
          ))}
        </div>
        {tab === "gear" && <ItemLab key={seed ? "seed" : "gear"} creations={creations} seed={seed} onSeedUsed={() => setSeed(null)} />}
        {tab === "quality" && <Qualities onUse={(s) => { setSeed(s); setTab("gear"); }} />}
        {tab === "ritual" && <Rituals />}
        {tab === "project" && <Projects />}
        {tab === "arcana" && <ItemLab key="arcana" mode="arcana" creations={creations} />}
      </div>
    </Layout>
  );
}
