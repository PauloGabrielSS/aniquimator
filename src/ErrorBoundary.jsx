// Tela mostrada quando algo quebra. Os dados já salvos não são afetados.
import React, { Component } from "react";
import { Button, Container, Typography, Box, Stack } from "@mui/material";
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
      <Container sx={{ py: 4 }}>
        <Typography variant="h4" gutterBottom color="error">
          Algo deu errado nesta tela.
        </Typography>
        <Typography variant="body1" sx={{ mb: 2 }}>
          Suas fichas salvas não foram afetadas. Volte para o início ou recarregue a página. Se
          o problema continuar, copie os detalhes abaixo e mande para quem cuida do Aniquimator.
        </Typography>
        <Stack direction="row" spacing={1} sx={{ mb: 3 }}>
          <Button variant="contained" onClick={() => (window.location.href = "/#/")}>
            Voltar ao início
          </Button>
          <Button variant="outlined" onClick={() => window.location.reload()}>
            Recarregar
          </Button>
          <Button variant="outlined" onClick={this.copyDetails}>
            {this.state.copied ? "Copiado!" : "Copiar detalhes"}
          </Button>
        </Stack>
        <Box
          component="pre"
          sx={{
            p: 2,
            borderRadius: 1,
            bgcolor: "background.paper",
            boxShadow: 1,
            whiteSpace: "pre-wrap",
            fontSize: 12,
            maxHeight: 400,
            overflow: "auto",
          }}
        >
          {this.details()}
        </Box>
      </Container>
    );
  }
}

export default ErrorBoundary;
