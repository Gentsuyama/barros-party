// Quem pode entrar na turma. hp: quanta geleca aguenta; d: quanto suja; rec: passos entre um lance e outro; alc: até onde joga; v: velocidade da geleca; r: tamanho dela.
export const BALDINHO = 0, LANCADOR = 1, ESCUDO = 2, LIGEIRO = 3, DOUTORA = 4, GELECAO = 5, GOSMINHA = 6;
export const TIPOS = [
  { nome: "Baldinho", emoji: "🪣", frase: "Joga geleca sem parar.", hp: 30, d: 6, rec: 17, alc: 235, v: 15, r: 8 },
  { nome: "Lançador", emoji: "🎯", frase: "Joga longe e por cima dos muros.", hp: 26, d: 13, rec: 32, alc: 340, v: 15, r: 11, estouro: 44 },
  { nome: "Escudo", emoji: "🛡️", frase: "Vai na frente e aguenta mais.", hp: 62, d: 4, rec: 22, alc: 200, v: 14, r: 8 },
  { nome: "Ligeiro", emoji: "👟", frase: "A turma toda corre mais.", hp: 27, d: 4.5, rec: 11, alc: 215, v: 17, r: 6 },
  { nome: "Doutora", emoji: "💗", frase: "Limpa a geleca dos amigos.", hp: 30, d: 5, rec: 22, alc: 215, v: 14, r: 7 },
  { nome: "Gelecão", emoji: "👾", frase: "O chefão.", hp: 1, d: 9, rec: 9999, alc: 0, v: 9, r: 13 },
  { nome: "Gosminha", emoji: "🫧", frase: "Filhote do chefão.", hp: 18, d: 4, rec: 26, alc: 150, v: 11, r: 7 },
];
