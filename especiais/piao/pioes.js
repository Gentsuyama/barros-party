// Os 12 piões. Os números são os da conta (motor.js); as barrinhas de 1 a 5 da tela saem deles. Todos são de graça e a escolha é livre.
// peso: empurra mais e voa menos. gasto: giro que perde por segundo. ader: aderência, freia sozinho. forca: velocidade do impulso cheio. r: tamanho.
export const PIOES = [
  { nome: "Carrapeta", emoji: "🟡", frase: "Bom em tudo.", peso: 1.07, gasto: 2.4, ader: 1.2, forca: 8.75, r: 0.52 },
  { nome: "Jabuticaba", emoji: "🫐", frase: "Pequena e ligeira.", peso: 0.9, gasto: 2.3, ader: 1.3, forca: 9.65, r: 0.46 },
  { nome: "Abacaxi", emoji: "🍍", frase: "Pesado e firme.", peso: 1.14, gasto: 2.55, ader: 1.35, forca: 8.2, r: 0.56 },
  { nome: "Casquinha", emoji: "🍦", frase: "Escorrega longe com peso.", peso: 1.17, gasto: 2.3, ader: 0.95, forca: 8.85, r: 0.52 },
  { nome: "Cebola", emoji: "🧅", frase: "Gira por muito tempo.", peso: 1.04, gasto: 1.8, ader: 1.2, forca: 8.35, r: 0.52 },
  { nome: "Pitanga", emoji: "🍒", frase: "A mais veloz.", peso: 0.9, gasto: 2.4, ader: 1.15, forca: 10.2, r: 0.46 },
  { nome: "Coco", emoji: "🥥", frase: "Pesado: bate forte, anda pouco.", peso: 1.2, gasto: 2.35, ader: 1.3, forca: 7.85, r: 0.57 },
  { nome: "Cenoura", emoji: "🥕", frase: "Para onde você quer.", peso: 0.89, gasto: 2.3, ader: 1.6, forca: 9.25, r: 0.48 },
  { nome: "Sininho", emoji: "🔔", frase: "Quase não perde giro.", peso: 0.97, gasto: 1.7, ader: 1.3, forca: 8.7, r: 0.5 },
  { nome: "Foguetinho", emoji: "🚀", frase: "Arranca, mas cansa.", peso: 0.95, gasto: 2.8, ader: 1.25, forca: 9.95, r: 0.5 },
  { nome: "Moranga", emoji: "🎃", frase: "A maior de todas.", peso: 1.25, gasto: 2.7, ader: 1.25, forca: 7.9, r: 0.62 },
  { nome: "Cogumelo", emoji: "🍄", frase: "Difícil de tirar do lugar.", peso: 0.97, gasto: 2.3, ader: 1.65, forca: 8.35, r: 0.55 },
];
/** As barrinhas: força do impulso, peso, tempo de giro e aderência, de 1 a 5. */
export const BARRAS = ["Impulso", "Peso", "Giro", "Aderência"];
const faixa = (k, vira) => { const v = PIOES.map((p) => p[k]), a = Math.min(...v), b = Math.max(...v); return (p) => { const f = (p[k] - a) / (b - a); return 1 + Math.round((vira ? 1 - f : f) * 4); }; };
const F = [faixa("forca"), faixa("peso"), faixa("gasto", true), faixa("ader")];
export const barras = (k) => F.map((f) => f(PIOES[k]));
