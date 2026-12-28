// 48. Palavras Escondidas: a palavra só aparece no celular dos escolhidos; a tela principal mostra o tempo, quem acertou e o placar.
import { ferramenta } from "./diversos.js?v=2917761bb5";

export const jogo = ferramenta({
  numero: 48, nome: "Palavras Escondidas", emoji: "🤫", quem: "Quem vê?", acerta: true,
  ondes: [
    { v: "cada", rotulo: "Uma pessoa de cada time", emoji: "👥" },
    { v: "um", rotulo: "Tudo no celular de uma pessoa", emoji: "📱" },
  ],
});
