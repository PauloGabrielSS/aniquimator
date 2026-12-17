import { Braces, Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/shell/toast";
import useDownloadJSON from "../hooks/useDownloadJSON";

type Props = { name?: string; dataType: string; data?: any };

/** Exporta o item em JSON: baixa o arquivo ou copia o texto. */
export default function Export({ name = "", dataType, data = {} }: Props) {
  const [downloadJSON, copyToClipboard] = useDownloadJSON(name, { ...data, dataType });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" className="tw" aria-label="Exportar" title="Exportar">
          <Braces />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="tw">
        <DropdownMenuItem onSelect={() => downloadJSON()}>
          <Download /> Baixar arquivo JSON
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            copyToClipboard();
            toast.success("JSON copiado");
          }}
        >
          <Copy /> Copiar JSON
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
