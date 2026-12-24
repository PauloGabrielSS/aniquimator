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
export default function ImagePicker({ value, onChange, preset = "portrait", className, compact = false }) {
  const cfg = PRESETS[preset] || PRESETS.portrait;
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [over, setOver] = useState(false);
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
