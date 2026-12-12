import React from "react";
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Divider,
  Grid,
  Link,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";
import PersonIcon from "@mui/icons-material/Person";
import PetsIcon from "@mui/icons-material/Pets";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import SportsMartialArtsIcon from "@mui/icons-material/SportsMartialArts";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import CasinoIcon from "@mui/icons-material/Casino";
import Layout from "../components/Layout";
import { useTranslate } from "../translation/translate";
import powered_by_fu from "./powered_by_fu.png";

type Tool = {
  title: string;
  description: string;
  link: string;
  icon: React.ElementType;
};

const tools: Tool[] = [
  {
    title: "Personagens",
    description: "Crie e acompanhe as fichas dos personagens jogadores.",
    link: "/pc-gallery",
    icon: PersonIcon,
  },
  {
    title: "Adversários",
    description: "Monte inimigos, chefes e companheiros com cálculo automático.",
    link: "/npc-gallery",
    icon: PetsIcon,
  },
  {
    title: "Compêndio",
    description: "Encontre adversários publicados pelo grupo.",
    link: "/npc-compedium",
    icon: MenuBookIcon,
  },
  {
    title: "Combate",
    description: "Conduza encontros com PV, PM, turnos, relógios e registro.",
    link: "/combat-sim",
    icon: SportsMartialArtsIcon,
  },
  {
    title: "Itens, rituais e projetos",
    description: "Gere equipamentos raros, rituais e projetos.",
    link: "/generate",
    icon: AutoFixHighIcon,
  },
  {
    title: "Dados",
    description: "Role dados e compartilhe as rolagens da mesa.",
    link: "/roller",
    icon: CasinoIcon,
  },
];

function Home() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { t } = useTranslate();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down("md"));
  const accent = theme.palette.secondary.main;

  return (
    <Layout>
      <Box sx={{ textAlign: "center", mt: 2, mb: 4 }}>
        <img
          src="/aniquimator-emblem.svg"
          alt=""
          style={{ width: isSmallScreen ? 72 : 96 }}
        />
        <Typography variant="h3" component="h1" sx={{ fontWeight: "bold", mt: 1 }}>
          Aniquimator
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          A mesa do grupo para Fabula Ultima — fichas, adversários e combates, salvos a cada alteração.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Grid item xs={12} sm={6} md={4} key={tool.link}>
              <Card
                elevation={3}
                sx={{
                  height: "100%",
                  borderTop: `4px solid ${accent}`,
                  transition: "transform 0.2s",
                  "&:hover": { transform: "translateY(-4px)" },
                }}
              >
                <CardActionArea
                  sx={{ height: "100%", alignItems: "flex-start" }}
                  onClick={() => navigate(tool.link, { state: { from: "/" } })}
                >
                  <CardContent>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1 }}>
                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: "12px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          bgcolor: "primary.main",
                          color: "primary.contrastText",
                        }}
                      >
                        <Icon />
                      </Box>
                      <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                        {tool.title}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {tool.description}
                    </Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      <Divider sx={{ my: 5 }} />

      {/* Avisos exigidos pela licença de terceiros da Fabula Ultima */}
      <Box
        sx={{
          display: "flex",
          flexDirection: isSmallScreen ? "column" : "row",
          alignItems: "center",
          gap: 3,
          mb: 5,
        }}
      >
        <Box sx={{ flex: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            O Aniquimator é uma ferramenta de fãs, não oficial, e não é afiliado à Need Games
            nem à Rooster Games. Usa regras de Fabula Ultima sob a{" "}
            <Link
              href="https://need.games/wp-content/uploads/2024/06/Fabula-Ultima-Third-Party-Tabletop-License-1.0.pdf"
              target="_blank"
              rel="noreferrer"
              underline="hover"
            >
              Fabula Ultima Third Party Tabletop License 1.0
            </Link>
            . Para jogar, você precisa do livro básico de Fabula Ultima.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Fabula Ultima é um RPG criado por Emanuele Galletto e publicado pela Need Games.
            Fabula Ultima é © Need Games e Rooster Games.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t("Monster Icons are taken from:")}{" "}
            <Link href="http://www.akashics.moe/" target="_blank" rel="noreferrer" underline="hover">
              akashics.moe
            </Link>
          </Typography>
        </Box>
        <Link href="https://need.games/fabula-ultima/" target="_blank" rel="noreferrer">
          <img src={powered_by_fu} alt="Powered by Fabula Ultima" style={{ maxWidth: 160, height: "auto" }} />
        </Link>
      </Box>
    </Layout>
  );
}

export default Home;
