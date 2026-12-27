// As fases do labirinto: 24 plantas nossas, cada uma com a sua regra, em 8 temas, e as 15 fases da aventura.
// Só se escreve um quarto da planta (7x7, com o eixo do meio); o resto vem por espelho ou por giro, e por isso toda saída é igual.
// Letras: . chão (pode ter bloco)  _ chão sem bloco  # pilar  + bloco sempre  = bloco duro (2 vezes)  > < ^ v esteira  ~ gelo  P portal
//         m lama  M moita  J jato  S mola  w maré  1 2 3 4 seta (cima, direita, baixo, esquerda)  c chão que cai  T trilho  D E portas que se revezam  O buraco
export const TEMAS = [["jardim", "🌻 Jardim"], ["cozinha", "🍪 Cozinha"], ["praia", "🏖️ Praia"], ["neve", "⛄ Neve"], ["espaco", "🚀 Espaço"], ["mar", "🐙 Fundo do mar"], ["fabrica", "⚙️ Fábrica"], ["castelo", "🏰 Castelo"]];
const NORMAL = [".......", ".#.#.#.", ".......", ".#.#.#.", ".......", ".#.#.#.", "......."];
export const FASES = [
  { nome: "Quintal", tema: 0, dica: "Sem surpresa: quebre, pegue e fuja.", q: NORMAL },
  { nome: "Horta Molhada", tema: 0, dica: "Na lama todo mundo anda devagar.", q: [".......", ".#.#.#.", "..mm.m.", ".#m#.#.", "....mm.", ".#.#m#m", "..m..mm"] },
  { nome: "Esconde na Moita", tema: 0, dica: "Quem entra na moita some da vista dos outros.", q: [".......", ".#.#.#.", "..MM...", ".#M#.#M", "....M.M", ".#.#.#.", "...MM.M"] },
  { nome: "Esteira de Biscoito", tema: 1, dica: "A esteira leva gente e leva bomba.", giro: true, dobra: 4, q: [".......", ".#.#.#.", "..>>>>>", ".#^#.#.", "..^....", ".#^#.#.", "......."] },
  { nome: "Forno Ligado", tema: 1, dica: "A boca do forno brilha antes de soltar calor.", q: [".......", ".#.#.#.", "..J...J", ".#.#.#.", "....J..", ".#.#.#.", "..J...J"] },
  { nome: "Pula Gelatina", tema: 1, dica: "Pise na gelatina e pule por cima de tudo.", q: [".......", ".#.#.#.", "..S....", ".#.#.#.", "......S", ".#.#.#.", "....S._"] },
  { nome: "Maré Cheia", tema: 2, dica: "Quando a água sobe, ela apaga as bombas.", q: [".......", ".#...#.", "...#...", "..#.w.w", "....w#w", ".#.w#ww", "...wwww"] },
  { nome: "Setas na Areia", tema: 2, dica: "Todos chutam. A seta vira a bomba chutada.", giro: true, ini: { chute: 1 }, q: [".......", ".#.#.#.", "..2...2", ".#.#.#.", "....2..", ".#.#.#.", "......."] },
  { nome: "Castelo de Areia", tema: 2, dica: "Quase toda parede quebra, mas a dura pede duas.", q: [".......", ".=.=.=.", ".......", ".=.#.=.", ".......", ".=.=.#.", "......+"] },
  { nome: "Lago Gelado", tema: 3, dica: "No gelo você escorrega até sair ou bater.", q: [".......", ".#.#.#.", "..~~~~~", ".#~#~~~", "..~~#~~", ".#~~~~~", "..~~~~#"] },
  { nome: "Nevasca", tema: 3, dica: "Os blocos de neve voltam. Olhe a sombra.", neva: 100, q: [".......", ".#..#..", "...#...", "..#..#.", ".#..#..", "...#...", "......#"] },
  { nome: "Pista de Trenó", tema: 3, dica: "Todos chutam, e há corredores de gelo.", ini: { chute: 1 }, q: [".......", ".#.#.#.", "....~..", ".#.#~#.", "..~~~~~", ".#.#~#.", "....~.~"] },
  { nome: "Portais", tema: 4, dica: "Cada portal leva ao portal do outro lado.", q: [".......", ".#.#.#.", "......P", ".#.#.#.", "....P..", ".#.#.#.", "..P...."] },
  { nome: "Chuva de Meteoros", tema: 4, dica: "Meteoro de confete! Saia de perto da sombra.", meteoro: 90, q: [".......", "..#..#.", ".#...#.", "...#...", ".......", ".##..#.", "......."] },
  { nome: "Chão de Vidro", tema: 4, dica: "O vidro racha: na terceira passada, cai.", q: [".......", ".#.#.#.", "..ccccc", ".#c#c#c", "..ccccc", ".#c#c#c", "..ccccc"] },
  { nome: "Correnteza", tema: 5, dica: "A corrente muda de lado de tempos em tempos.", giro: true, dobra: 4, inverte: 200, q: [".......", ".#.#.#.", ".......", ".#.>>>>", "...^#..", ".#.^..#", "......."] },
  { nome: "Fundo Escuro", tema: 5, dica: "Só dá para ver perto de você e das bombas.", escuro: true, q: [".......", ".#.#.#.", "...#...", ".#...##", "...#...", ".#.#.#.", "......."] },
  { nome: "Redemoinho", tema: 5, dica: "De vez em quando todos trocam de lugar.", roda: 300, q: [".......", ".#.#.#.", ".......", ".#.#.#.", "....___", ".#.#_#_", "....___"] },
  { nome: "Olha o Trem", tema: 6, dica: "A luz piscou? Saia do trilho!", q: [".......", ".#.#.#.", ".......", ".#.#.#.", "TTTTTTT", ".#.#.#.", "......."] },
  { nome: "Portas Malucas", tema: 6, dica: "As portas azuis e vermelhas se revezam.", q: [".......", ".#.#.#.", "..D.E.D", ".#.#.#.", "..E.D.E", ".#.#.#.", "..D.E.."] },
  { nome: "Controle Remoto", tema: 6, dica: "Todos têm controle: você escolhe a hora.", ini: { ctrl: 1 }, q: [".......", ".#.#...", "....#..", ".#.#..#", "..#....", "......#", "...#.#."] },
  { nome: "Masmorra", tema: 7, dica: "Está escuro, e há dois portais.", escuro: true, q: [".......", ".#.#.#.", "...#...", ".###.#.", ".......", ".#.#.#.", "..P...#"] },
  { nome: "Quatro Salas", tema: 7, dica: "Pavio curto: a bomba estoura mais cedo.", pavio: 34, q: [".......", ".#.#.#.", "......#", ".#.#..#", ".......", ".#.#.#.", "..##..#"] },
  { nome: "Ponte que Cai", tema: 7, dica: "As pontes caem depois de três passadas.", dobra: 4, q: [".......", ".#.#.#.", ".......", ".#.OOcO", "...O...", ".#.c.#.", "...O..#"] },
];
// Monstrinhos: 0 Molenga, 1 Ligeirinho, 2 Curioso, 3 Fantasminha, 4 Comilão, 5 Grudado (vira dois). Chefões: 10 Gelatinão, 11 Polvão, 12 Rei da Massa.
export const MONSTROS = { 0: "Molenga", 1: "Ligeirinho", 2: "Curioso", 3: "Fantasminha", 4: "Comilão", 5: "Grudado", 10: "Gelatinão", 11: "Polvão", 12: "Rei da Massa" };
export const AVENTURA = [
  { f: 0, m: [0, 0, 0] }, { f: 1, m: [0, 0, 1, 1] }, { f: 3, m: [0, 0, 2, 1] }, { f: 5, m: [5, 5, 0, 0] }, { f: 0, m: [10], chefe: true },
  { f: 6, m: [2, 2, 0, 0, 1] }, { f: 9, m: [4, 0, 0, 1, 1] }, { f: 12, m: [3, 3, 0, 0, 0] }, { f: 18, m: [5, 5, 2, 1, 1] }, { f: 6, m: [11], chefe: true },
  { f: 15, m: [4, 4, 2, 2, 1] }, { f: 13, m: [3, 3, 5, 5, 0] }, { f: 16, m: [3, 2, 2, 1, 1, 0] }, { f: 23, m: [5, 5, 4, 3, 2, 1] }, { f: 21, m: [12], chefe: true },
];
const ARENA = [".......", ".#.....", "...#...", "..#..__", ".....__", "...____", "...____"];

const VIRA = { "^": ">", ">": "v", v: "<", "<": "^", 1: "2", 2: "3", 3: "4", 4: "1" }, HOR = { ">": "<", "<": ">", 2: "4", 4: "2" }, VER = { "^": "v", v: "^", 1: "3", 3: "1" };
const cresce = (t, d) => [...t.slice(0, d + 2), ...t.slice(d, d + 2), ...t.slice(d + 2)];
const prontos = new Map();
/** A planta inteira: { n, chao (uma letra por casa), base (a casa do quarto de onde cada uma veio, para os blocos saírem iguais dos quatro lados) }. */
export function planta(f, n, arena = false) {
  const chave = f + "/" + n + "/" + arena; let r = prontos.get(chave); if (r) return r;
  const F = FASES[f]; let q = (arena ? ARENA : F.q).map((l) => [...l]); const giro = F.giro && !arena;
  for (let k = 13; k < n; k += 4) q = cresce(q, F.dobra ?? 2).map((l) => cresce(l, F.dobra ?? 2));
  const meio = (n - 1) / 2, chao = [], base = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let a = x, b = y, voltas = 0;
    if (giro) { while (!(a <= meio && b < meio) && !(a === meio && b === meio)) { [a, b] = [b, n - 1 - a]; voltas++; } } else { a = Math.min(x, n - 1 - x); b = Math.min(y, n - 1 - y); }
    let l = q[b][a];
    if (giro) for (let k = 0; k < voltas; k++) l = VIRA[l] ?? l; else { if (a !== x) l = HOR[l] ?? l; if (b !== y) l = VER[l] ?? l; }
    chao.push(l); base.push(b * n + a);
  }
  prontos.set(chave, r = { n, chao, base }); return r;
}
/** De onde cada um sai: cantos, depois o meio dos lados. Casas da borda, sempre longe umas das outras. */
export function saidas(n, quantos) {
  const u = n - 1, m = u / 2, cantos = [[0, 0], [u, u], [u, 0], [0, u]];
  if (quantos <= 4) return cantos;
  if (quantos <= 6) return [...cantos, [0, m], [u, m]];
  if (quantos <= 8) return [...cantos, [0, m], [u, m], [m, 0], [m, u]];
  return [...cantos, [0, m], [u, m], [m - 2, 0], [m + 2, 0], [m - 2, u], [m + 2, u]];
}
export const tamanho = (quantos) => (quantos <= 6 ? 13 : 17);
