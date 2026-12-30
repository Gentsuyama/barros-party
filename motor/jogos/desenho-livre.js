// 49. Desenho Livre: um desenhista, ou um por time, desenha no celular e tudo aparece ao vivo na tela principal.
import { ferramenta } from "./diversos.js?v=4ee0696329";

export const jogo = ferramenta({
  numero: 49, nome: "Desenho Livre", emoji: "🎨", quem: "Quem desenha?", acerta: true, desenha: true,
  ondes: [
    { v: "cada", rotulo: "Uma pessoa de cada time desenha", emoji: "👥" },
    { v: "um", rotulo: "Só uma pessoa desenha", emoji: "✏️" },
  ],
});
