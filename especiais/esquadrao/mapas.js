// Os mapas, desenhados com letras: cada letra é um quadrado de 2 metros. O programa vira isso em caixas (para bater, enxergar e desenhar).
//  #  parede      .  chão       1 2 3  chão mais alto (metros)     > < ^ v  escada que sobe 1 m para aquele lado
//  c  caixote de 1 m (dá para subir)   d  caixote de 2 m   b  barril   m  mureta deitada   |  mureta em pé   p  árvore ou coluna
//  n  porta (vão com viga em cima)     =  janela (parede baixa e viga)    A B  onde se planta a bomba     E  onde nasce quem ataca    D  quem defende
import { Terreno } from "./fisica.js?v=4dcc2e86f7";
export const C = 2, MURO = 4, VAO = 2.7;

export const MAPAS = [
  { nome: "Feira da Vila", emoji: "🏘️", diz: "Três ruas, sol e barracas", tema: "feira", chao: [
    "##################################",
    "#........#......DDDD......#111111#",
    "#.AAAAA..n....DDDDDD.....>n1BBBB1#",
    "#.AAAAA..#................#1BBBB1#",
    "#.AAcAA..#...c......c.....#1BcBB1#",
    "#....d...#................#11^^11#",
    "#c.......#####n##..##n#####..d..c#",
    "#........#......#..#......#......#",
    "####nn####..c...n..n...c..###nn###",
    "#........#......#..#......#......#",
    "#..b.....#..##..#..#..##..#...b..#",
    "#........n..##..n..n..##..n......#",
    "#..##....#......#..#......#..cc..#",
    "#..##....####n###..###n####..cc..#",
    "#........#................#......#",
    "#....c...#....c..pp..c....#......#",
    "#........n................n...d..#",
    "##..######................####..##",
    "#........#####..####..#####......#",
    "#..c.........#..#..#..#..........#",
    "#............n........n.......b..#",
    "#.....##.....#..#..#..#....##....#",
    "#.....##.....####..####....##....#",
    "#............n..EEEE..n..........#",
    "#..c.........#..EEEE..#.......c..#",
    "##################################"] },
  { nome: "Porto Gelado", emoji: "❄️", diz: "Contêineres e uma torre no meio", tema: "porto", chao: [
    "##################################",
    "#........d....#......c.....#.....#",
    "#..dd....d....n..AAAAA.....n.....#",
    "#..dd....#....#..AAAAA..d..#..c..#",
    "#........#....#..AAcAA..d..#.....#",
    "####nn####..d.#............###n###",
    "#........#....##n######n####.....#",
    "#........n....#..............n...#",
    "#EE...c..#....#...c......cD..#...#",
    "#EE......#....n..........DD..n...#",
    "#EEE.....##n###....22222.DD..#...#",
    "#EEE.....#....#..>>22222<<D..#...#",
    "#EEE..c..n....n..>>22222<<D..n...#",
    "#EEE.....#....#..>>22222<<D..#...#",
    "#EEE.....##n###....22222.DD..#...#",
    "#EE......#....n..........DD..n...#",
    "#EE...c..#....#...c......cD..#...#",
    "#........n....#..............n...#",
    "####nn####..d.##n######n####.....#",
    "#........#....#............###n###",
    "#..dd....#....#..d..BBBBB..#..c..#",
    "#..dd....d....n..d..BBcBB..#.....#",
    "#........d....#.....BBBBB..n.....#",
    "#........d....#..c.........#.....#",
    "##################################"] },
  { nome: "Sítio do Morro", emoji: "🌻", diz: "Campo aberto, árvores e celeiro", tema: "sitio", chao: [
    "##################################",
    "#......p...DDDDDD......#..p......#",
    "#.##n#####.DDDDDD......#.........#",
    "#.#AAAA..#.............#1111111..#",
    "#.#AAAA..n......m......>1BBBB11..#",
    "#.nAAcA..#..p.......p..>1BBBB11..#",
    "#.#......#..............1BBcB11<.#",
    "#.###n####....c...c.....11^^111..#",
    "#....c.......p......p.......dc...#",
    "#.p.......####..##..###........p.#",
    "#......##..................c.....#",
    "####..###...c....==....c...##..###",
    "#......#.......#....#.......#....#",
    "#..c...n.......####.#.......n..c.#",
    "#......#...c...#....#...c...#....#",
    "####..###......n....n.....####..##",
    "#........##....##nn##....##......#",
    "#..##....dd..........dd.......##.#",
    "#......c....p..........p...c.....#",
    "#.p..........d.####.d..........p.#",
    "#...d.....c..............c....d..#",
    "#...d.....c...p......p...c....d..#",
    "#.............EEEEEE.............#",
    "#....p........EEEEEE.........p...#",
    "##################################"] },
  { nome: "Fábrica de Doces", emoji: "🍭", diz: "Salas, corredores e mirantes", tema: "doces", chao: [
    "##################################",
    "#.......#....DDDDDDD.....#.......#",
    "#.AAAAA.n....DDDDDDD.....n..BBBB.#",
    "#.AAAAA.#................#..BBBB.#",
    "#.AAcAA.##n####....####n##.cBBBB.#",
    "#.......#.....#....#.....#..BBBB.#",
    "#.c...c.#..c..n....n..c..#.......#",
    "#2222...#.....#....#.....#..c..c.#",
    "#2222<<.n.....##nn##.....n.......#",
    "#2222...#..b..#.cc.#..b..#..>>222#",
    "###..####.....#....#.....#....222#",
    "#.......n.....n....n.....####..###",
    "#..c....#.....#....#.....n.......#",
    "#.......####n##.pp.##n####...c...#",
    "#....d..#................#.....c.#",
    "##nn#####..c...mmmm...c..#.......#",
    "#.......#................###nn####",
    "#.......#...d........d...#.......#",
    "#..c....n................n....c..#",
    "#.......#................#.......#",
    "#....c..#####nn####nn#####..c....#",
    "#.......n................n.......#",
    "#.......#...EEEEEEEEEE...#.......#",
    "#.......#...EEEEEEEEEE...#.......#",
    "##################################"] },
  { nome: "Templo da Mata", emoji: "🌴", diz: "Ruínas, pirâmide e neblina", tema: "templo", chao: [
    "##################################",
    "#.......AAAA..p..#...............#",
    "#..c....AAAA.....n...............#",
    "#..cc...AcAA.....#.DDDpD.........#",
    "#.......AAAA.....#.DDDDD.........#",
    "#.........1111...#.DDDDD....c....#",
    "#........>1111<..#...............#",
    "#..p......1111...##n#####....#####",
    "#................................#",
    "####n#####..p..........p..##n#...#",
    "#........#....111111......#..#...#",
    "#..c.....#...>122221<.....#..n...#",
    "#........n...>122221<.....n..#.c.#",
    "#..#..c..n...>122221<.....n..#...#",
    "#..#.....#....111111......#..#...#",
    "#..#n#####.............p..#####n##",
    "#................................#",
    "#####....#####n##...1111...BBBB..#",
    "#...............#..>1111<..BBcB..#",
    "#....c.......c..#...1111...BBBB..#",
    "#...............#..........BBBB..#",
    "#..EEEEE...p....#.....cc......p..#",
    "#..EEEEE........n................#",
    "#..EEEEE........#.....p..........#",
    "##################################"] },
  { nome: "Quintal", emoji: "🎯", diz: "Para treinar a mira", tema: "sitio", treino: true, chao: [
    "######################",
    "#DDDDDDDDDDDDDDDDDDDD#",
    "#DDDDDDDDDDDDDDDDDDDD#",
    "#....c.......c.......#",
    "#..111....m.....222..#",
    "#..111..........222..#",
    "#..^^^....p.....^^^..#",
    "#...............^^^..#",
    "#.......c....c.......#",
    "#..mm............mm..#",
    "#....................#",
    "#.....b..p...p..b....#",
    "#....................#",
    "#AA...mm.....mm....BB#",
    "#AA................BB#",
    "#......EEEEEEEE......#",
    "#......EEEEEEEE......#",
    "######################"] },
];
export const COM_BOMBA = 5; // os cinco primeiros valem para todos os modos

const ANDA = /[.123ABDE]/, prontos = new Map();
/** Tipos de caixa, só para o desenho: 0 parede, 1 piso alto, 2 degrau, 3 caixote, 4 barril, 5 árvore, 6 mureta, 7 viga, 8 chão. */
export function montar(k) {
  if (prontos.has(k)) return prontos.get(k);
  const m = MAPAS[k], g = m.chao, H = g.length, W = g[0].length, base = g.map((l) => [...l].map((ch) => (/[123]/.test(ch) ? +ch : /[.DE]/.test(ch) ? 0 : null)));
  // Letra que não diz a altura (caixote, porta, lugar da bomba) fica na altura do vizinho.
  for (let muda = true; muda;) { muda = false; for (let r = 1; r < H - 1; r++) for (let c = 1; c < W - 1; c++) if (base[r][c] === null && !/[#<>^v]/.test(g[r][c])) { const viz = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([a, b]) => (/[AB]/.test(g[r][c]) && !/[AB123.]/.test(g[r + a][c + b]) ? null : base[r + a][c + b])).filter((x) => x !== null); if (viz.length) { base[r][c] = /[AB]/.test(g[r][c]) ? Math.max(...viz) : viz[0]; muda = true; } } }
  const caixas = [], poe = (x0, y0, z0, x1, y1, z1, t, so = 0) => caixas.push([x0, y0, z0, x1, y1, z1, so, t]);
  poe(0, -1, 0, W * C, 0, H * C, 8);
  // Paredes e pisos altos iguais, lado a lado, viram uma caixa só.
  const junta = (serve, y0, y1, t) => {
    const f = g.map((l, r) => [...l].map((_, c) => serve(r, c)));
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (f[r][c]) {
      let w = 1, h = 1; while (c + w < W && f[r][c + w]) w++; const fila = (q) => { for (let i = 0; i < w; i++) if (!f[q][c + i]) return false; return true; }; while (r + h < H && fila(r + h)) h++;
      for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) f[r + a][c + b] = false; poe(c * C, y0, r * C, (c + w) * C, y1, (r + h) * C, t);
    }
  };
  junta((r, c) => g[r][c] === "#", 0, MURO, 0);
  for (const h of [1, 2, 3]) junta((r, c) => g[r][c] !== "#" && base[r][c] === h, 0, h, 1);
  const zonas = g.map((l) => [...l].map((ch) => (ch === "A" ? 1 : ch === "B" ? 2 : 0))), nasce = [[], []], sitios = [[], []];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const ch = g[r][c], x = c * C, z = r * C, b = base[r][c] ?? 0, mx = x + 1, mz = z + 1;
    if (ch === "c") { poe(x + 0.1, b, z + 0.1, x + 1.9, b + 1, z + 1.9, 3); for (const s of [1, 2]) if ([[0, 1], [1, 0], [0, -1], [-1, 0]].filter(([a, q]) => zonas[r + a][c + q] === s).length > 1) sitios[s - 1].push([mx, b, mz, 1]); }
    else if (ch === "d") poe(x + 0.1, b, z + 0.1, x + 1.9, b + 2, z + 1.9, 3);
    else if (ch === "b") poe(mx - 0.45, b, mz - 0.45, mx + 0.45, b + 1.15, mz + 0.45, 4);
    else if (ch === "p") poe(mx - 0.45, b, mz - 0.45, mx + 0.45, b + MURO, mz + 0.45, 5);
    else if (ch === "m") poe(x, b, mz - 0.35, x + 2, b + 1.05, mz + 0.35, 6);
    else if (ch === "|") poe(mx - 0.35, b, z, mx + 0.35, b + 1.05, z + 2, 6);
    else if (ch === "n") poe(x, b + VAO, z, x + 2, MURO, z + 2, 7);
    else if (ch === "=") { poe(x, b, z + 0.5, x + 2, b + 1.05, z + 1.5, 6); poe(x, b + 2.4, z + 0.5, x + 2, MURO, z + 1.5, 7); }
    else if (/[<>^v]/.test(ch)) {
      const [dr, dc] = { ">": [0, -1], "<": [0, 1], "^": [1, 0], v: [-1, 0] }[ch]; let h = 0; for (let q = 1; ; q++) { const o = g[r + dr * q][c + dc * q]; if (o === ch) { h++; continue; } h += base[r + dr * q][c + dc * q] ?? 0; break; }
      for (let q = 0; q < 4; q++) { const t = h + (q + 1) * 0.25, i = q * 0.5, y0 = q || h ? Math.max(0, t - 0.25 - h) && 0 : 0; if (ch === ">") poe(x + i, y0, z, x + i + 0.5, t, z + 2, 2); else if (ch === "<") poe(x + 1.5 - i, y0, z, x + 2 - i, t, z + 2, 2); else if (ch === "^") poe(x, y0, z + 1.5 - i, x + 2, t, z + 2 - i, 2); else poe(x, y0, z + i, x + 2, t, z + i + 0.5, 2); }
    } else if (ch === "E" || ch === "D") nasce[ch === "E" ? 0 : 1].push([mx, b, mz]);
    else if (zonas[r][c]) sitios[zonas[r][c] - 1].push([mx, b, mz, 0]);
  }
  const centro = sitios.map((l) => { const n = l.length || 1; return [l.reduce((t, p) => t + p[0], 0) / n, l[0]?.[1] ?? 0, l.reduce((t, p) => t + p[2], 0) / n]; });
  const r = { k, nome: m.nome, tema: m.tema, larg: W * C, fundo: H * C, caixas, nasce, sitios: sitios.map((l) => l.filter((p) => !p[3]).map((p) => p.slice(0, 3))), centro, base,
    /** 1 = lugar A, 2 = lugar B, 0 = nenhum. */
    zona(x, z) { const l = zonas[Math.floor(z / C)]; if (!l) return 0; const v = l[Math.floor(x / C)]; if (v) return v; return 0; } };
  r.T = new Terreno(caixas, r.larg, r.fundo); prontos.set(k, r); return r;
}
/** O que está errado no desenho de um mapa (para os testes). */
export function conferirMapa(k) { const g = MAPAS[k].chao, W = g[0].length, e = []; g.forEach((l, r) => { if (l.length !== W) e.push(`linha ${r} tem ${l.length} letras, e não ${W}`); if (l[0] !== "#" || l.at(-1) !== "#") e.push(`linha ${r} está aberta na beirada`); const ruim = l.replace(/[#.123<>^vcdbpm|n=ABED]/g, ""); if (ruim) e.push(`linha ${r}: letra ${ruim}`); }); void ANDA; return e; }
