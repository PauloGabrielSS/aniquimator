// `onChange(rótulo, (encontro) => mudança)`: a mudança é calculada na hora de gravar, com o encontro mais novo.
// As cenas do mapa. Clicar numa cena abre para o mestre ver e preparar; "Pôr em foco" é o que muda a tela da mesa.
// Com rótulo null, a mudança não entra no Desfazer. `compact` é o seletor da HUD; sem ele, a lista do painel Campo.
import React, { useState } from "react";
import { Check, ChevronDown, Eye, EyeOff, Layers, Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { appConfirm, appPrompt } from "@/components/shell/appDialog";
import { cn } from "@/lib/utils";
import { MAX_SCENES, addScene, listScenes, removeScene, renameScene, switchScene } from "@/libs/scenes";

export default function SceneBar({ enc, onChange, onManage, compact = false }) {
  const list = listScenes(enc);
  const active = list.find((s) => s.active);
  const [name, setName] = useState(null); // { id, text } em edição
  const see = (id) => id !== active.id && onChange(null, (e) => switchScene(e, id));
  const focus = (id) => onChange("Pôr a cena em foco", () => ({ focus: id }));
  const add = async () => {
    const text = await appPrompt({ title: "Nova cena", text: "Ela começa vazia e só você vê, até pôr em foco.", ok: "Criar" }, `Cena ${Math.max(...list.map((s) => s.n)) + 1}`, "Nome da cena");
    if (text != null) onChange("Nova cena", (e) => addScene(e, text));
  };
  const full = list.length >= MAX_SCENES;
  if (compact)
    return (
      <div className="pointer-events-auto flex max-w-full flex-wrap items-center gap-1.5">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" title="Trocar a cena" data-preparing={active.focus ? undefined : ""} className="pointer-events-auto inline-flex min-h-8 max-w-56 items-center gap-1.5 rounded-lg border bg-background/90 px-2.5 text-xs font-semibold shadow-lg outline-none backdrop-blur-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
            {active.focus ? <Layers className="size-4 shrink-0" /> : <EyeOff className="size-4 shrink-0 text-amber-600 dark:text-amber-300" />} <span className="truncate">{active.name}{!active.focus && <span className="font-normal text-muted-foreground"> · só você vê</span>}</span> <ChevronDown className="size-3.5 shrink-0" />
          </button>
        </DropdownMenuTrigger>
        {/* O foco fica com a janela que o item abre, não volta para o botão. */}
        <DropdownMenuContent align="start" className="tw w-60" onCloseAutoFocus={(e) => e.preventDefault()}>
          <DropdownMenuLabel>Cenas</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={active.id} onValueChange={see}>
            {list.map((s) => <DropdownMenuRadioItem key={s.id} value={s.id}><span className="min-w-0 flex-1 truncate">{s.name}</span>{s.focus && <span className="inline-flex shrink-0 items-center gap-1 text-[0.6875rem] text-muted-foreground"><Eye className="size-3" /> em foco</span>}</DropdownMenuRadioItem>)}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={full} onSelect={() => setTimeout(add, 0)}><Plus /> Nova cena</DropdownMenuItem>
          {onManage && <DropdownMenuItem onSelect={onManage}><Settings2 /> Imagem e opções do mapa</DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>
      {!active.focus && (
        <button type="button" onClick={() => focus(active.id)} title={`A mesa está vendo ${list.find((s) => s.focus)?.name}`} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground shadow-lg outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring">
          <Eye className="size-4" /> Pôr em foco
        </button>
      )}
      </div>
    );
  const saveName = () => {
    if (name?.text.trim() && name.text.trim() !== list.find((s) => s.id === name.id)?.name) onChange("Nome da cena", (e) => renameScene(e, name.id, name.text));
    setName(null);
  };
  return (
    <section aria-label="Cenas" className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <h3 className="m-0 flex-1 text-xs font-semibold text-muted-foreground">Cenas ({list.length} de {MAX_SCENES})</h3>
        <Button size="sm" variant="outline" disabled={full} onClick={add}><Plus /> Nova cena</Button>
      </div>
      <ul className="m-0 flex list-none flex-col divide-y rounded-xl border p-0">
        {list.map((s) => (
          <li key={s.id} className={cn("flex min-h-11 items-center gap-1 pl-1 pr-1", s.active && "bg-primary/10")}>
            {name?.id === s.id ? (
              <Input autoFocus value={name.text} maxLength={40} aria-label="Nome da cena" onChange={(e) => setName({ id: s.id, text: e.target.value })} onBlur={saveName} onKeyDown={(e) => (e.key === "Enter" ? saveName() : e.key === "Escape" && (e.stopPropagation(), setName(null)))} className="h-9 flex-1" />
            ) : (
              <button type="button" aria-pressed={s.active} onClick={() => see(s.id)} className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Check className={cn("size-4 shrink-0 text-primary", !s.active && "opacity-0")} />
                <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                {s.focus && <span className="inline-flex shrink-0 items-center gap-1 text-[0.6875rem] font-medium text-emerald-700 dark:text-emerald-300"><Eye className="size-3" /> A mesa vê</span>}
              </button>
            )}
            {!s.focus && <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => focus(s.id)} aria-label={`Pôr ${s.name} em foco`}>Pôr em foco</Button>}
            <Button size="icon-sm" variant="ghost" aria-label={`Mudar o nome de ${s.name}`} title="Mudar o nome" onClick={() => setName({ id: s.id, text: s.name })}><Pencil /></Button>
            <Button size="icon-sm" variant="ghost" disabled={list.length < 2} aria-label={`Excluir ${s.name}`} title="Excluir a cena" onClick={async () => (await appConfirm({ title: `Excluir ${s.name}?`, text: "A imagem e as posições dos tokens desta cena somem.", ok: "Excluir", danger: true })) && onChange("Excluir a cena", (e) => removeScene(e, s.id))}><Trash2 /></Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
