// As ferramentas de pintar e os especiais. Só números: o motor usa, a tela mostra.
export const ATIRA = 1, MERGULHA = 2, PULA = 4, ESPECIAL = 8;
/**
 * tipo: jato (gotas em arco), rolo, pincel, balao (estoura onde cai), canudo (segura e solta), pipoca (esquenta e dispara), guarda (escudo na frente), disco (vai e volta)
 * cd: passos entre um uso e outro. custo: tinta (o tanque tem 1000). vel: metros por segundo da gota. reto: passos antes de cair. abre: quanto espalha.
 * n: gotas por vez. leque: abertura entre elas. r: tamanho da mancha. dano: de 100. anda: velocidade usando. pinga: mancha pelo caminho. esp: o especial dela.
 */
export const FERRAMENTAS = [
  { nome: "Esguicho", emoji: "🔫", diz: "Faz de tudo um pouco", tipo: "jato", cd: 3, custo: 15, vel: 20.5, reto: 5, abre: 30, n: 1, leque: 0, r: 0.83, dano: 22, anda: 0.8, pinga: 0.5, esp: 0 },
  { nome: "Chuveirinho", emoji: "🚿", diz: "Perto e largo: pinta depressa", tipo: "jato", cd: 2, custo: 8, vel: 16, reto: 3, abre: 95, n: 2, leque: 60, r: 0.85, dano: 19, anda: 0.88, pinga: 0.4, esp: 5 },
  { nome: "Rolo", emoji: "🧻", diz: "Segure e ande: faz uma faixa larga", tipo: "rolo", cd: 11, custo: 3.6, vel: 15, reto: 2, abre: 20, n: 5, leque: 62, r: 0.8, dano: 68, anda: 1.26, pinga: 0, esp: 1 },
  { nome: "Pincel", emoji: "🖌️", diz: "Corre enquanto pinta", tipo: "pincel", cd: 4, custo: 8, vel: 12, reto: 2, abre: 40, n: 3, leque: 70, r: 0.68, dano: 29, anda: 1.22, pinga: 0, esp: 4 },
  { nome: "Balde", emoji: "🪣", diz: "Joga longe, por cima dos blocos", tipo: "jato", cd: 10, custo: 29, vel: 14, reto: 2, abre: 30, n: 7, leque: 34, r: 1.22, dano: 75, anda: 0.96, pinga: 0, sobe: 0.32, varia: 0.5, esp: 6 },
  { nome: "Lança-balão", emoji: "🎈", diz: "Balões que estouram onde caem", tipo: "balao", cd: 12, custo: 56, vel: 14.5, reto: 1, abre: 14, n: 1, leque: 0, r: 2.25, dano: 62, anda: 0.8, pinga: 0, sobe: 0.36, esp: 2 },
  { nome: "Canudão", emoji: "🥤", diz: "Segure, mire e solte: vai muito longe", tipo: "canudo", cd: 5, custo: 115, vel: 60, reto: 12, abre: 0, n: 1, leque: 0, r: 1.05, dano: 110, anda: 0.55, pinga: 0.62, esp: 0 },
  { nome: "Pipoqueira", emoji: "🍿", diz: "Demora a esquentar, depois não para", tipo: "pipoca", cd: 1, custo: 9.5, vel: 20, reto: 6, abre: 50, n: 1, leque: 0, r: 0.72, dano: 12, anda: 0.52, pinga: 0.45, esp: 2 },
  { nome: "Guarda-chuva", emoji: "☂️", diz: "Protege quem está na frente", tipo: "guarda", cd: 12, custo: 48, vel: 16, reto: 3, abre: 34, n: 7, leque: 42, r: 0.82, dano: 17, anda: 0.7, pinga: 0, varia: 0.35, esp: 6 },
  { nome: "Regador", emoji: "🌧️", diz: "Rega de um lado para o outro sozinho", tipo: "jato", cd: 1, custo: 4.4, vel: 13.5, reto: 2, abre: 30, n: 1, leque: 0, r: 0.94, dano: 28, anda: 1, pinga: 0, sobe: 0.2, varia: 0.45, balanca: 210, esp: 3 },
  { nome: "Catavento", emoji: "🌀", diz: "Vai, pinta o caminho e volta para você", tipo: "disco", cd: 17, custo: 58, vel: 13, reto: 99, abre: 0, n: 1, leque: 0, r: 0.98, dano: 58, anda: 0.9, pinga: 0.6, esp: 4 },
  { nome: "Pistolinhas", emoji: "🤹", diz: "Duas de uma vez. Pule atirando para deslizar", tipo: "jato", cd: 2, custo: 5.6, vel: 18, reto: 4, abre: 34, n: 1, leque: 0, r: 0.84, dano: 25, anda: 0.94, pinga: 0.4, duplo: 1, desliza: 1, esp: 5 },
];
export const ESPECIAIS = [
  { nome: "Nuvem de tinta", emoji: "🌧️", diz: "Uma nuvem chove a sua cor lá na frente" },
  { nome: "Barrigada", emoji: "💦", diz: "Um mergulho que pinta tudo em volta" },
  { nome: "Bolha", emoji: "🫧", diz: "Você e quem está perto ficam protegidos" },
  { nome: "Bolão", emoji: "🎳", diz: "Uma bola gigante rola pintando" },
  { nome: "Festa de balões", emoji: "🎉", diz: "Balões voam para todo lado" },
  { nome: "Turbo", emoji: "⚡", diz: "Tinta sem fim e pés ligeiros" },
  { nome: "Chafariz", emoji: "⛲", diz: "Fica no lugar e pinta em volta" },
];
export const TANQUE = 1000, CHEIO = 1000; // tinta no tanque; carga do especial
/** Os sujinhos do modo "juntos": [vida, tamanho, velocidade, mancha]. O último é o Sujão. */
export const SUJINHOS = [{ nome: "Sujinho", hp: 60, r: 0.45, vel: 2.6, mancha: 0.75 }, { nome: "Ligeirinho", hp: 40, r: 0.38, vel: 4.6, mancha: 0.55 }, { nome: "Lameiro", hp: 220, r: 0.8, vel: 1.7, mancha: 1.35 }, { nome: "Sujão", hp: 1500, r: 1.5, vel: 1.4, mancha: 2.1 }];
