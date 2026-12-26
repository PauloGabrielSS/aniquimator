import { useState } from "react";
import { toast } from "@/components/shell/toast";

/**
 * Lê um ou vários arquivos JSON escolhidos num <input type="file" multiple>.
 * Cada objeto vai para `onUpload`; um arquivo com uma lista ([...]) entrega cada item.
 * No fim, avisa quantos entraram e quais arquivos não deu para ler.
 */
function useUploadJSON(onUpload: (data: any) => void) {
  const [error, setError] = useState<string | null>(null);

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const files = Array.from(input.files || []);
    input.value = "";
    if (!files.length) return;
    const bad: string[] = [];
    let ok = 0;
    for (const file of files) {
      try {
        const data = JSON.parse(await file.text());
        for (const item of Array.isArray(data) ? data : [data]) {
          onUpload(item);
          ok++;
        }
      } catch {
        bad.push(file.name);
      }
    }
    setError(bad.length ? `Não deu para ler: ${bad.join(", ")}` : null);
    if (bad.length) toast.error(`Não deu para ler ${bad.length === 1 ? "o arquivo" : "os arquivos"} ${bad.join(", ")}.`);
    else if (files.length > 1 || ok > 1) toast.success(`${ok} ${ok === 1 ? "item lido" : "itens lidos"} de ${files.length} ${files.length === 1 ? "arquivo" : "arquivos"}.`);
  }

  return { handleFileUpload, error };
}

export default useUploadJSON;
