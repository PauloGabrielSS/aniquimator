// Tela mostrada quando algo quebra. Os dados já salvos não são afetados.
import React, { Component } from "react";
import { Copy, Home, RotateCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isStaleChunkError, reloadForNewBuild } from "./pwa/staleBuild";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorList: [], copied: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    if (isStaleChunkError(error) && reloadForNewBuild()) return;
    console.error("Erro capturado:", error, errorInfo);
    this.setState((prev) => ({ errorList: [...prev.errorList, { error, errorInfo }] }));
  }

  details() {
    return this.state.errorList
      .map(({ error }, i) => `Erro ${i + 1}: ${error?.message}\n${error?.stack || ""}`)
      .join("\n\n");
  }

  copyDetails = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.href}\n\n${this.details()}`);
      this.setState({ copied: true });
    } catch (e) {
      /* sem acesso à área de transferência */
    }
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="tw mx-auto flex min-h-[60vh] max-w-2xl flex-col justify-center gap-4 px-4 py-10">
        <span className="grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive"><TriangleAlert className="size-6" /></span>
        <div>
          <h1 className="m-0 text-2xl font-bold tracking-tight">Algo deu errado nesta tela.</h1>
          <p className="mb-0 mt-2 text-sm leading-relaxed text-muted-foreground">
            Suas fichas salvas não foram afetadas. Volte para o início ou recarregue a página. Se o problema continuar, copie os detalhes e mande para quem cuida do Aniquimator.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => (window.location.href = "/#/")}><Home /> Voltar ao início</Button>
          <Button variant="outline" onClick={() => window.location.reload()}><RotateCw /> Recarregar</Button>
          <Button variant="outline" onClick={this.copyDetails}><Copy /> {this.state.copied ? "Copiado" : "Copiar detalhes"}</Button>
        </div>
        <details className="rounded-xl border bg-card">
          <summary className="cursor-pointer px-4 py-2.5 text-sm font-medium text-muted-foreground">Detalhes técnicos</summary>
          <pre className="m-0 max-h-96 overflow-auto whitespace-pre-wrap border-t px-4 py-3 text-xs">{this.details()}</pre>
        </details>
      </div>
    );
  }
}

export default ErrorBoundary;
