// Os canhões dos Tanques de Massinha: só dados. Cada um nasce de outro (`pai`) quando o tanque chega ao `nivel`: é a árvore que a pessoa sobe jogando.
// canos: [giro (256 = volta inteira), quanto sai do meio, comprimento, largura, vez]. `vezes`: de quantas em quantas salvas cada cano repete (alternados).
// tiro: t tipo, d dano, v velocidade por passo, r raio, dura passos no ar, h quantas coisas atravessa, esp espalha, q quicadas, div em quantas se parte, emp empurrão.
export const BOLA = 0, GRUDE = 1, BOLHA = 2, AJUDA = 3, QUICA = 4, CACO = 5;
const c = (nome, pai, nivel, rec, frase, canos, tiro, mais = {}) => ({ nome, pai, nivel, rec, frase, canos, vezes: 1, hp: 1, vel: 1, corpo: 1, visao: 1, recuo: 0.4, n: 0, dist: 260, ...mais, tiro: { t: BOLA, d: 11, v: 17, r: 9, dura: 28, h: 1, esp: 3, q: 0, div: 0, emp: 0, ...tiro } });
const volta = (n, comp, larg) => Array.from({ length: n }, (_, i) => [Math.round((i * 256) / n), 0, comp, larg, 0]);
export const N1 = 3, N2 = 7, N3 = 13; // os níveis em que se escolhe
export const CANHOES = [
  c("Bolinha", -1, 1, 10, "Um cano só. Todo mundo começa assim.", [[0, 0, 46, 20, 0]], {}),
  // nível 3
  c("Dupla", 0, N1, 10, "Dois canos lado a lado.", [[0, -12, 46, 18, 0], [0, 12, 46, 18, 0]], { d: 11, r: 8 }, { hp: 1.2 }),
  c("Luneta", 0, N1, 14, "Cano comprido: acerta de longe.", [[0, 0, 60, 18, 0]], { d: 22.5, v: 24, dura: 27, r: 8, esp: 1 }, { visao: 1.15, dist: 420, hp: 0.9 }),
  c("Bolhas", 0, N1, 14, "Bolhas grandes que seguram tiros.", [[0, 0, 40, 32, 0]], { t: BOLHA, d: 17.5, v: 17, r: 18, dura: 46, h: 3 }, { hp: 1, dist: 210 }),
  // nível 7
  c("Leque", 1, N2, 12, "Três tiros abertos.", [[-14, -5, 43, 17, 0], [14, 5, 43, 17, 0], [0, 0, 48, 18, 0]], { d: 14, r: 8 }, { dist: 200, hp: 1.45 }),
  c("Vaivém", 1, N2, 9, "Atira para a frente e para trás.", [[0, 0, 46, 20, 0], [128, 0, 46, 20, 0]], { d: 22.5 }, { vel: 1.05, recuo: 0, hp: 1.3 }),
  c("Chuvisco", 1, N2, 4, "Muitos tirinhos espalhados.", [[0, 0, 44, 28, 0]], { d: 13.5, r: 7, esp: 13, dura: 24 }, { dist: 220, hp: 1.4 }),
  c("Lança", 2, N2, 20, "Um tiro forte que vai muito longe.", [[0, 0, 70, 20, 0]], { d: 30, v: 29, dura: 28, r: 9, h: 2, esp: 0 }, { visao: 1.28, dist: 520, recuo: 1, hp: 0.9 }),
  c("Grude", 2, N2, 14, "Solta bolotas que ficam no chão.", [[0, 0, 40, 26, 0]], { t: GRUDE, d: 29.5, v: 19, r: 14, dura: 240, h: 2, esp: 6 }, { hp: 1.3, n: 12, dist: 200 }),
  c("Pula-pula", 2, N2, 11, "O tiro bate na parede e volta.", [[0, 0, 50, 20, 0]], { t: QUICA, d: 17, v: 20, r: 10, dura: 50, q: 4, h: 2 }, { dist: 300, hp: 1.2 }),
  c("Bolhão", 3, N2, 22, "Uma bolha enorme e lenta.", [[0, 0, 42, 42, 0]], { t: BOLHA, d: 23.5, v: 18, r: 29, dura: 52, h: 5 }, { hp: 1.2, dist: 220, recuo: 1 }),
  c("Abelhinhas", 3, N2, 20, "Ajudantes que vão aonde você mira.", [[-64, 0, 32, 24, 0], [64, 0, 32, 24, 0]], { t: AJUDA, d: 9.5, v: 13, r: 10, dura: 500, h: 3 }, { n: 6, dist: 330, hp: 0.9 }),
  c("Rolo", 3, N2, 20, "Sem cano: corra e trombe em tudo.", [], {}, { hp: 2.35, vel: 1.22, corpo: 3.5, dist: 0 }),
  // nível 13
  c("Lequão", 4, N3, 13, "Cinco tiros abertos de uma vez.", [[-28, -8, 38, 16, 0], [28, 8, 38, 16, 0], [-14, -4, 43, 16, 0], [14, 4, 43, 16, 0], [0, 0, 48, 18, 0]], { d: 14.5, r: 8 }, { dist: 180, hp: 1.35 }),
  c("Garfo", 4, N3, 9, "Três canos juntos, bem na frente.", [[0, -16, 42, 15, 0], [0, 16, 42, 15, 0], [0, 0, 50, 16, 0]], { d: 8.5, r: 7.5, v: 19 }, { dist: 270, hp: 1.15 }),
  c("Estrela", 5, N3, 11, "Oito canos: atira para todo lado.", volta(8, 42, 16), { d: 12, r: 8 }, { recuo: 0, hp: 1.3, dist: 150 }),
  c("Foguetinho", 5, N3, 8, "Os tiros de trás empurram você.", [[0, 0, 46, 18, 0], [104, 4, 40, 17, 0], [152, -4, 40, 17, 0]], { d: 20, r: 8 }, { recuo: 1.5, vel: 1.08, dist: 230, hp: 1.35 }),
  c("Tempestade", 6, N3, 3, "Uma chuva de tirinhos.", [[0, 0, 42, 34, 0]], { d: 13, r: 7, esp: 16, dura: 24 }, { dist: 210, hp: 1.3 }),
  c("Batedeira", 6, N3, 4, "Dois canos que se revezam, sem parar.", [[0, -13, 48, 18, 0], [0, 13, 48, 18, 1]], { d: 14, r: 8, esp: 5 }, { vezes: 2, dist: 260, hp: 1.2 }),
  c("Espeto", 7, N3, 24, "Atravessa uma fila inteira.", [[0, 0, 80, 18, 0]], { d: 32, v: 33, dura: 28, r: 9, h: 5, esp: 0 }, { visao: 1.4, dist: 560, recuo: 1.4, hp: 0.9 }),
  c("Coruja", 7, N3, 15, "Enxerga longe e não erra.", [[0, 0, 66, 24, 0]], { d: 34.5, v: 27, dura: 28, r: 10, esp: 0 }, { visao: 1.5, dist: 480, hp: 0.9 }),
  c("Castelo", 8, N3, 17, "Três bolotas de cada vez.", [[0, 0, 40, 22, 0], [85, 0, 40, 22, 0], [171, 0, 40, 22, 0]], { t: GRUDE, d: 23.5, v: 18, r: 14, dura: 280, h: 2, esp: 5 }, { hp: 1.2, n: 24, dist: 170 }),
  c("Bolotona", 8, N3, 26, "Uma bolota gigante no caminho.", [[0, 0, 42, 38, 0]], { t: GRUDE, d: 39.5, v: 22, r: 25, dura: 320, h: 5, esp: 3 }, { hp: 1.15, n: 9, dist: 220 }),
  c("Pipoca", 9, N3, 14, "O tiro estoura em quatro.", [[0, 0, 48, 26, 0]], { t: QUICA, d: 19.5, v: 19, r: 12, dura: 26, q: 2, div: 4 }, { dist: 330, hp: 0.95 }),
  c("Fliperama", 9, N3, 12, "Dois tiros que quicam sem parar.", [[-7, -8, 48, 18, 0], [7, 8, 48, 18, 0]], { t: QUICA, d: 11, v: 22, r: 9, dura: 64, q: 9, h: 2 }, { dist: 300, hp: 1.1 }),
  c("Bolha-mãe", 10, N3, 24, "Estoura em seis bolinhas.", [[0, 0, 44, 44, 0]], { t: BOLHA, d: 31, v: 18, r: 29, dura: 36, h: 4, div: 6 }, { hp: 1.2, dist: 230, recuo: 1 }),
  c("Sopro", 10, N3, 11, "Bolhas que empurram para longe.", [[0, 0, 38, 40, 0]], { t: BOLHA, d: 26.5, v: 19, r: 21, dura: 40, h: 3, emp: 11, esp: 7 }, { hp: 1.1, dist: 190 }),
  c("Enxame", 11, N3, 11, "Muitas abelhinhas ligeiras.", volta(4, 32, 22), { t: AJUDA, d: 3.5, v: 15, r: 9, dura: 500, h: 2 }, { n: 12, dist: 340, hp: 0.9 }),
  c("Guardiões", 11, N3, 28, "Quatro ajudantes bem fortes.", [[-64, 0, 34, 32, 0], [64, 0, 34, 32, 0]], { t: AJUDA, d: 14.5, v: 12, r: 16, dura: 700, h: 7 }, { n: 4, hp: 0.9, dist: 300 }),
  c("Trator", 12, N3, 20, "O mais forte de todos na trombada.", [], {}, { hp: 2.1, vel: 1.24, corpo: 5.7, dist: 0 }),
  c("Ouriço", 12, N3, 13, "Tromba e solta espinhos em volta.", volta(6, 34, 14), { d: 8.5, r: 7, dura: 13, v: 18 }, { hp: 2.1, vel: 1.2, corpo: 3.3, recuo: 0, dist: 0 }),
];
export const filhos = CANHOES.map((_, i) => CANHOES.flatMap((q, k) => (q.pai === i ? [k] : [])));
/** Até onde o tiro chega, contado do meio do tanque. */
export const ALCANCE = CANHOES.map((q) => { const { t, v, dura } = q.tiro; if (!q.canos.length) return 120; if (t === AJUDA) return 460; if (t === GRUDE) return 200; if (t === BOLHA) return Math.min(420, 30 + (v * (1 - 0.95 ** dura)) / 0.05); return Math.min(900, 30 + v * dura); });
