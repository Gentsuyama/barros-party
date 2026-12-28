// 47. Sorteio de Palavras: uma palavra por time, na tela principal ou só no celular de quem o anfitrião escolher. A turma inventa a brincadeira.
import { ferramenta } from "./diversos.js?v=2917761bb5";

export const jogo = ferramenta({
  numero: 47, nome: "Sorteio de Palavras", emoji: "🎲", quem: "Quem vê?",
  ondes: [
    { v: "tela", rotulo: "Na tela principal", emoji: "📺" },
    { v: "um", rotulo: "Tudo no celular de uma pessoa", emoji: "📱" },
    { v: "cada", rotulo: "Uma pessoa de cada time", emoji: "👥" },
  ],
});
