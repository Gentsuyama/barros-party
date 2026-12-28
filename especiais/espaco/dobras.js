// As dobraduras, da mais simples à mais caprichada. Cada derrubada sobe uma; cair desce uma.
// hp: quanto aguenta (cada bolinha tira 2; no Fácil, 1). vel: por segundo. rec: passos entre um tiro e outro. bolas: quantas por tiro.
export const DOBRAS = [
  { nome: "Aviãozinho", hp: 30, vel: 11, rec: 10, bolas: 1 },
  { nome: "Dardo", hp: 31, vel: 11.6, rec: 9, bolas: 1 },
  { nome: "Andorinha", hp: 33, vel: 12, rec: 8, bolas: 1 },
  { nome: "Borboleta", hp: 35, vel: 11.8, rec: 15, bolas: 2 },
  { nome: "Tsuru", hp: 38, vel: 12.2, rec: 14, bolas: 2 },
  { nome: "Dragão", hp: 42, vel: 12.6, rec: 19, bolas: 3 },
];
export const TOPO = DOBRAS.length - 1;
export const CEUS = [{ nome: "Manhã de recortes" }, { nome: "Pôr do sol" }, { nome: "Noite de papel" }];
