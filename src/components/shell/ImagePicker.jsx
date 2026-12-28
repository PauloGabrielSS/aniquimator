import React, { useEffect, useRef, useState } from "react";
import { ImagePlus, Link2, LoaderCircle, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PRESETS, checkImageUrl, compressImage, dataUrlBytes, formatBytes } from "@/lib/compressImage";

/**
 * Escolher imagem por arquivo (clique, arrastar ou colar) ou por link.
 * Arquivos são reduzidos e comprimidos no navegador antes de salvar.
 */
export default function ImagePicker({ value, onChange, preset = "portrait", className, compact = false, minimal = false }) {
  const cfg = PRESETS[preset] || PRESETS.portrait;
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [over, setOver] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const isData = String(value || "").startsWith("data:");
  const uploaded = String(value || "").includes("/api/img/"); // enviada antes, servida pela API
  const wide = cfg.width / cfg.height > 3; // faixa: a prévia ocupa a largura toda

  useEffect(() => {
    if (!isData) setLink(uploaded ? "" : value || "");
  }, [value, isData, uploaded]);

  const fromFile = async (file) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const { dataUrl } = await compressImage(file, cfg);
      onChange(dataUrl);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const fromLink = async (e) => {
    e?.preventDefault();
    e?.stopPropagation(); // dentro de outro formulário (o da pasta), usar o link não pode enviá-lo
    const url = link.trim();
    if (!url) return;
    setBusy(true);
    setError("");
    const ok = await checkImageUrl(url);
    setBusy(false);
    if (!ok) return setError("Não foi possível abrir esse link como imagem. Confira se o endereço termina na imagem (ex.: .png, .jpg).");
    onChange(url);
  };

  const onPaste = (e) => {
    const file = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith("image/"));
    if (file) {
      e.preventDefault();
      fromFile(file);
    }
  };

  const status = isData ? `Imagem anexada e comprimida: ${formatBytes(dataUrlBytes(value))}.` : uploaded ? "Imagem enviada." : value ? "Imagem de um link." : "Clique, arraste ou cole uma imagem.";
  const fileInput = (
    <input
      ref={fileRef}
      type="file"
      accept="image/*"
      hidden
      onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        fromFile(f);
      }}
    />
  );
  // Versão enxuta: a imagem com os botões por cima (trocar, link, remover); o link abre só quando pedido.
  if (minimal)
    return (
      <div className={cn("tw space-y-2", className)} onPaste={onPaste}>
        <div className="group relative w-full max-w-44">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => (e.preventDefault(), setOver(true))}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => (e.preventDefault(), setOver(false), fromFile(e.dataTransfer.files?.[0]))}
            title={status}
            aria-label={value ? "Trocar a imagem" : "Escolher imagem do computador"}
            className={cn("relative grid w-full place-items-center overflow-hidden rounded-xl border-2 border-dashed bg-muted text-muted-foreground transition-colors hover:border-primary/60", value && "border-solid border-border", over && "border-primary bg-accent")}
            style={{ aspectRatio: `${cfg.width} / ${cfg.height}` }}
          >
            {value ? <img src={value} alt="" className={cn("absolute inset-0 size-full", cfg.whole ? "object-contain" : "object-cover")} /> : <span className="flex flex-col items-center gap-1 p-2 text-center text-[0.6875rem]"><ImagePlus className="size-5" />Clique, arraste ou cole</span>}
            {busy && <span className="absolute inset-0 grid place-items-center bg-background/70"><LoaderCircle className="size-5 animate-spin" /></span>}
          </button>
          <div className="absolute inset-x-1.5 bottom-1.5 flex justify-end gap-1 opacity-100 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100">
            {[
              [Upload, value ? "Trocar a imagem" : "Enviar imagem", () => fileRef.current?.click()],
              [Link2, "Usar um link", () => setLinkOpen((v) => !v)],
              ...(value ? [[Trash2, "Remover a imagem", () => onChange("")]] : []),
            ].map(([I, label, fn]) => (
              <button key={label} type="button" aria-label={label} title={label} onClick={fn} disabled={busy} className="grid size-8 place-items-center rounded-lg border bg-background/90 text-foreground shadow-sm backdrop-blur transition-transform active:scale-95 hover:bg-accent">
                <I className="size-4" />
              </button>
            ))}
          </div>
        </div>
        {linkOpen && (
          <form onSubmit={(e) => (fromLink(e), setLinkOpen(false))} className="flex max-w-44 gap-1">
            <Input autoFocus value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" aria-label="Link da imagem" className="h-8 min-w-0 flex-1 text-sm" />
            <Button type="submit" size="sm" disabled={busy || !link.trim()}>Usar</Button>
          </form>
        )}
        {error && <p className="max-w-44 text-xs font-medium text-destructive">{error}</p>}
        {fileInput}
      </div>
    );

  return (
    <div className={cn("tw @container space-y-3", className)} onPaste={onPaste}>
      <div className={cn("flex gap-4", compact ? "items-center" : wide ? "flex-col" : "flex-col @md:flex-row @md:items-start")}>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => (e.preventDefault(), setOver(true))}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            fromFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "relative grid shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-dashed bg-muted text-muted-foreground transition-colors hover:border-primary/60",
            over && "border-primary bg-accent",
            compact ? "w-20" : wide ? "w-full" : "w-36"
          )}
          style={{ aspectRatio: `${cfg.width} / ${cfg.height}` }}
          aria-label="Escolher imagem do computador"
        >
          {value ? (
            <img src={value} alt="" className={cn("absolute inset-0 size-full", cfg.whole ? "object-contain" : "object-cover")} />
          ) : (
            <span className="flex flex-col items-center gap-1 p-2 text-center text-[0.6875rem]">
              <ImagePlus className="size-5" />
              {!compact && "Clique, arraste ou cole"}
            </span>
          )}
          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-background/70">
              <LoaderCircle className="size-5 animate-spin" />
            </span>
          )}
        </button>

        <div className="w-full min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={busy}>
              <Upload /> Enviar imagem
            </Button>
            {value && (
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")} disabled={busy}>
                <Trash2 /> Remover
              </Button>
            )}
          </div>
          <form onSubmit={fromLink} className="flex flex-wrap gap-2">
            <div className="relative min-w-0 flex-1 basis-40">
              <Link2 className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={link} onChange={(e) => setLink(e.target.value)} placeholder="ou cole um link de imagem" className="h-8 pl-8 text-sm" />
            </div>
            <Button type="submit" variant="secondary" size="sm" disabled={busy || !link.trim() || link.trim() === value}>
              Usar link
            </Button>
          </form>
          <p className="text-xs text-muted-foreground">
            {isData
              ? `Imagem anexada e comprimida: ${formatBytes(dataUrlBytes(value))}.`
              : uploaded
              ? "Imagem enviada."
              : value
              ? "Usando imagem de um link (não ocupa espaço no banco)."
              : `Imagens enviadas são ${cfg.whole ? `reduzidas para até ${cfg.width} px, sem recorte,` : `reduzidas para ${cfg.width}×${cfg.height}`} e comprimidas (até ~${Math.round(cfg.maxBytes / 1024)} KB).`}
          </p>
          {error && <p className="text-xs font-medium text-destructive">{error}</p>}
        </div>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          fromFile(f);
        }}
      />
    </div>
  );
}
