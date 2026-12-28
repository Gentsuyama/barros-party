// Os cinco mapas, em retângulos de casas: salas, corredores (o que sobra é parede), muros que tapam a vista e móveis baixos que só barram o passo.
// As portas, os postos das tarefas, os alçapões e os painéis são achados por conta, sempre iguais. testes/tripulacao.test.ts confere que dá para chegar a tudo.
export const TAREFAS = ["fios", "ordem", "memoria", "lixo", "regar", "janela", "valvula", "alavanca", "pesca", "quebra", "pares", "contar", "cores", "bolhas", "sintonia", "caixas", "labirinto", "panqueca", "separar", "diferente", "estrelas", "parafuso", "balanca", "codigo"];

/** s: [nome, x, y, largura, altura, cor do chão, tarefas, corte dos cantos]. Móveis e muros: [x, y, largura, altura]. mesa: a sala da reunião. tuneis: grupos de salas ligadas. */
export const MAPAS = [
  { nome: "Nave Pipoca", emoji: "🚀", diz: "No espaço, com dois motores", fora: "#141036", parede: "#8d86c9", via: "#5a5794", W: 46, H: 30, mesa: 1,
    ar: ["Vazou o ar!", "Fechem as duas saídas de ar", "🫧"], luz: 6, arEm: [3, 8], radio: [0, 7],
    s: [["Cabine", 37, 12, 7, 6, "#6f8fd6", "estrelas codigo", 2], ["Refeitório", 18, 11, 10, 8, "#d9a25f", "panqueca lixo pares", 2], ["Motores", 2, 11, 7, 8, "#b86a5c", "valvula alavanca bolhas", 1], ["Horta", 12, 2, 8, 6, "#6fae62", "regar contar lixo2", 1], ["Dormitório", 23, 2, 8, 6, "#a47cc4", "quebra diferente janela", 1], ["Laboratório", 34, 3, 7, 6, "#5fb5b0", "cores memoria balanca", 2], ["Oficina", 12, 22, 8, 6, "#c98b4e", "fios parafuso labirinto", 1], ["Depósito", 23, 22, 8, 6, "#9a8f7c", "caixas separar ordem", 1], ["Enfermaria", 34, 21, 7, 6, "#e08fa5", "pesca sintonia", 2]],
    v: [[9, 14, 9, 2], [28, 14, 9, 2], [20, 4, 3, 2], [31, 4, 3, 2], [20, 24, 3, 2], [31, 24, 3, 2], [15, 8, 2, 6], [15, 16, 2, 6], [25, 8, 2, 3], [25, 19, 2, 3], [34, 9, 2, 5], [34, 16, 2, 5], [4, 4, 8, 2], [4, 6, 2, 5], [4, 19, 2, 7], [4, 24, 8, 2]],
    muros: [], moveis: [[4, 14, 2, 2], [15, 4, 2, 1], [26, 4, 2, 1], [15, 25, 2, 1], [26, 25, 2, 1], [37, 5, 1, 2]], tuneis: [[2, 3, 6], [0, 5, 8], [4, 7]] },
  { nome: "Submarino Bolacha", emoji: "🐟", diz: "Comprido, com dois andares", fora: "#06334d", parede: "#d6b04c", via: "#3d7d92", W: 48, H: 25, mesa: 2,
    ar: ["Está entrando água!", "Fechem os dois registros", "🌊"], luz: 0, arEm: [4, 7], radio: [3, 8],
    s: [["Máquinas", 2, 9, 8, 6, "#b86a5c", "valvula fios parafuso", 2], ["Cozinha", 13, 8, 7, 5, "#d9a25f", "panqueca lixo contar", 1], ["Comando", 23, 8, 9, 6, "#6f8fd6", "codigo alavanca ordem", 2], ["Sonar", 35, 8, 7, 5, "#5fb58a", "sintonia memoria", 2], ["Bombas", 6, 18, 8, 5, "#8f86c4", "bolhas balanca caixas", 1], ["Beliches", 17, 18, 8, 5, "#a47cc4", "quebra diferente pares", 1], ["Aquário", 28, 18, 8, 5, "#4fa8c9", "pesca janela cores", 1], ["Doca", 39, 18, 7, 5, "#9a8f7c", "separar labirinto", 2], ["Torre", 20, 1, 8, 5, "#c98b4e", "estrelas regar", 2]],
    v: [[10, 11, 3, 2], [20, 10, 3, 2], [32, 10, 3, 2], [26, 6, 2, 2], [11, 15, 31, 2], [16, 13, 2, 2], [27, 14, 2, 1], [38, 13, 2, 2], [20, 17, 2, 1], [31, 17, 2, 1], [40, 17, 2, 1], [11, 17, 2, 1], [6, 15, 2, 3], [14, 20, 3, 2], [25, 20, 3, 2], [36, 20, 3, 2], [28, 3, 10, 2], [36, 5, 2, 3], [15, 3, 5, 2], [15, 5, 2, 3]],
    muros: [], moveis: [[5, 11, 2, 2], [16, 10, 2, 1], [20, 20, 2, 1], [31, 20, 2, 1]], tuneis: [[0, 4, 1], [8, 3], [5, 6, 7]] },
  { nome: "Base Picolé", emoji: "❄️", diz: "Cabanas em volta de um pátio de neve", fora: "#3f6f9e", parede: "#f0f7ff", via: "#a9cbe6", W: 46, H: 32, mesa: 0,
    ar: ["O aquecedor parou!", "Acendam os dois fornos", "🥶"], luz: 6, arEm: [1, 7], radio: [3, 10],
    s: [["Pátio", 14, 10, 18, 12, "#dcecf8", "caixas lixo", 3], ["Cozinha", 3, 3, 8, 6, "#d9a25f", "panqueca contar pares", 1], ["Estufa", 15, 2, 8, 5, "#6fae62", "regar cores", 1], ["Rádio", 27, 2, 8, 5, "#6f8fd6", "sintonia codigo", 1], ["Garagem", 37, 4, 7, 7, "#b86a5c", "parafuso alavanca", 1], ["Dormitório", 2, 13, 8, 7, "#a47cc4", "quebra diferente", 1], ["Gerador", 37, 15, 7, 6, "#c98b4e", "fios valvula ordem", 1], ["Laboratório", 4, 24, 8, 6, "#5fb5b0", "memoria balanca bolhas", 1], ["Iglu", 17, 26, 7, 5, "#9fd0ee", "pesca janela", 2], ["Canil", 28, 26, 7, 5, "#b99a6b", "separar labirinto", 1], ["Mirante", 38, 25, 6, 5, "#7f86c9", "estrelas", 1]],
    v: [[11, 4, 4, 2], [23, 4, 4, 2], [35, 5, 2, 2], [5, 9, 2, 4], [6, 20, 2, 4], [12, 27, 5, 2], [24, 28, 4, 2], [35, 27, 3, 2], [40, 21, 2, 4], [40, 11, 2, 4], [18, 7, 2, 3], [29, 7, 2, 3], [10, 15, 4, 2], [32, 17, 5, 2], [20, 22, 2, 4], [29, 22, 2, 4]],
    muros: [[17, 12, 2, 2], [27, 13, 2, 1], [17, 18, 2, 1], [27, 18, 2, 2]], moveis: [[6, 6, 2, 1], [40, 7, 1, 2], [5, 16, 2, 2], [40, 18, 2, 1], [7, 27, 2, 1]], tuneis: [[1, 5, 7], [2, 3, 4], [6, 10], [8, 9]] },
  { nome: "Castelo Bolota", emoji: "🏰", diz: "Quatro torres e um salão", fora: "#2f4a2f", parede: "#b9b2a6", via: "#8a6f5a", W: 44, H: 32, mesa: 0,
    ar: ["As tochas mágicas vão apagar!", "Alimentem os dois caldeirões", "🔥"], luz: 5, arEm: [1, 10], radio: [2, 9],
    s: [["Salão", 17, 11, 10, 9, "#b5524f", "pares lixo", 1], ["Torre do Mago", 2, 2, 7, 6, "#8f6fc9", "cores memoria", 2], ["Torre do Sino", 35, 2, 7, 6, "#6f8fd6", "ordem sintonia", 2], ["Biblioteca", 12, 2, 8, 6, "#a8744a", "codigo quebra diferente", 0], ["Cozinha", 24, 2, 8, 6, "#d9a25f", "panqueca separar contar", 0], ["Armaduras", 2, 12, 7, 8, "#8a93a6", "parafuso fios janela", 0], ["Tesouro", 35, 12, 7, 8, "#d8b23f", "balanca labirinto", 0], ["Estábulo", 12, 24, 8, 6, "#b99a6b", "caixas alavanca", 0], ["Jardim", 24, 24, 8, 6, "#6fae62", "regar pesca", 0], ["Masmorra", 2, 24, 7, 6, "#75708c", "valvula bolhas", 2], ["Mirante", 35, 24, 7, 6, "#5fb5b0", "estrelas", 2]],
    v: [[9, 4, 3, 2], [20, 4, 4, 2], [32, 4, 3, 2], [4, 8, 2, 4], [38, 8, 2, 4], [4, 20, 2, 4], [38, 20, 2, 4], [9, 26, 3, 2], [20, 26, 4, 2], [32, 26, 3, 2], [9, 15, 8, 2], [27, 15, 8, 2], [18, 8, 2, 3], [25, 8, 2, 3], [18, 20, 2, 4], [25, 20, 2, 4]],
    muros: [[19, 13, 1, 1], [24, 13, 1, 1], [19, 17, 1, 1], [24, 17, 1, 1]], moveis: [[15, 4, 2, 1], [27, 5, 2, 1], [5, 15, 1, 2], [38, 15, 1, 2], [15, 27, 2, 1], [27, 26, 2, 2]], tuneis: [[1, 5, 9], [2, 6, 10], [3, 7], [4, 8]] },
  { nome: "Navio Rabanada", emoji: "⛵", diz: "Um convés com mastro no meio", fora: "#1b6d8c", parede: "#8a5530", via: "#b98a55", W: 50, H: 24, mesa: 0,
    ar: ["Abriu um furo no casco!", "Tapem os dois furos", "🌊"], luz: 6, arEm: [4, 8], radio: [1, 5],
    s: [["Convés", 17, 7, 14, 8, "#cf9f63", "alavanca janela lixo", 0], ["Proa", 41, 8, 7, 6, "#6f8fd6", "estrelas pesca", 2], ["Timão", 2, 8, 7, 6, "#b86a5c", "valvula ordem", 2], ["Capitão", 11, 1, 8, 4, "#a8445a", "codigo quebra contar", 0], ["Mapas", 22, 1, 8, 4, "#5fb58a", "labirinto sintonia diferente", 0], ["Papagaios", 33, 1, 8, 4, "#7fb54f", "cores memoria regar", 0], ["Porão", 11, 18, 8, 4, "#8f86a4", "caixas fios bolhas", 0], ["Cozinha", 22, 18, 8, 4, "#e0b04f", "panqueca separar pares", 0], ["Barris", 33, 18, 8, 4, "#9a7c5c", "parafuso balanca", 0]],
    v: [[9, 10, 8, 2], [31, 10, 10, 2], [12, 5, 2, 5], [25, 5, 2, 2], [36, 5, 2, 5], [36, 12, 2, 6], [12, 12, 2, 6], [25, 15, 2, 3], [19, 2, 3, 2], [30, 2, 3, 2], [19, 19, 3, 2], [30, 19, 3, 2], [4, 2, 7, 2], [4, 4, 2, 4], [4, 14, 2, 6], [4, 19, 7, 2], [41, 2, 4, 2], [43, 4, 2, 4], [43, 14, 2, 6], [41, 19, 4, 2]],
    muros: [[20, 10, 2, 2]], moveis: [[27, 8, 1, 1], [27, 13, 1, 1]], tuneis: [[2, 3, 6], [1, 5, 8], [4, 7]] },
];

const feitos = [];
/** O mapa pronto para as contas. chao: 0 parede, 1 livre, 2 móvel baixo. */
export function montarMapa(k) {
  if (feitos[k]) return feitos[k];
  const M = MAPAS[k], { W, H } = M, chao = new Uint8Array(W * H), sala = new Int8Array(W * H).fill(-1), c = (x, y) => y * W + x;
  const pinta = ([x, y, w, h], v, s) => { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) { chao[c(a, b)] = v; if (s !== undefined) sala[c(a, b)] = s; } };
  M.v.forEach((r) => pinta(r, 1));
  const vias = chao.slice();
  M.s.forEach(([, x, y, w, h, , , corte], i) => { pinta([x, y, w, h], 1, i); for (let b = 0; b < corte; b++) for (let a = 0; a < corte - b; a++) for (const [p, q] of [[x + a, y + b], [x + w - 1 - a, y + b], [x + a, y + h - 1 - b], [x + w - 1 - a, y + h - 1 - b]]) { chao[c(p, q)] = 0; sala[c(p, q)] = -1; } });
  M.muros.forEach((r) => pinta(r, 0, -1));
  const [, mx, my, mw, mh] = M.s[M.mesa], mesa = { x: mx + mw / 2, y: my + mh / 2 }; if (chao[c(Math.floor(mesa.x), Math.floor(mesa.y))] === 0) mesa.x += 3;
  const mesaR = [Math.floor(mesa.x - 1), Math.floor(mesa.y - 0.5), 2, 1]; mesa.x = mesaR[0] + 1; mesa.y = mesaR[1] + 0.5;
  M.moveis.forEach((r) => pinta(r, 2)); pinta(mesaR, 2);
  // Porta: a casa de corredor que encosta numa casa de sala.
  const portas = M.s.map((_, i) => { const l = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (vias[c(x, y)] && sala[c(x, y)] < 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => sala[c(x + a, y + b)] === i)) l.push(c(x, y)); return l; });
  const usados = [], perto = (x, y) => Math.min(9, ...usados.map(([a, b]) => Math.hypot(a - x, b - y)));
  /** O melhor canto livre da sala: encostado na parede (de preferência a de cima, que aparece de frente), longe das portas e dos outros postos. */
  const lugar = (i, cima = 1) => { let melhor = null, nota = -99; const [, x0, y0, w, h] = M.s[i];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { if (chao[c(x, y)] !== 1) continue; const par = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([a, b]) => chao[c(x + a, y + b)] === 0); if (!par.some(Boolean)) continue;
      const d = Math.min(9, ...portas[i].map((q) => Math.hypot((q % W) - x, Math.floor(q / W) - y))); const n = Math.min(perto(x, y), 4) * 1.5 + Math.min(d, 3) + (par[0] ? cima : 0) - (x * 7 + y * 3) % 5 * 0.01; if (perto(x, y) > 1.3 && d > 1.1 && n > nota) { nota = n; melhor = [x, y]; } }
    usados.push(melhor); return { x: melhor[0] + 0.5, y: melhor[1] + 0.5, sala: i }; };
  const paineis = { luz: [lugar(M.luz, 2)], ar: M.arEm.map((i) => lugar(i, 2)), radio: M.radio.map((i) => lugar(i, 2)) };
  const postos = []; M.s.forEach(([, , , , , , t], i) => t.split(" ").forEach((n) => { const k2 = TAREFAS.indexOf(n.replace(/\d$/, "")); postos.push({ ...lugar(i, 2), k: k2 }); }));
  const tuneis = []; M.tuneis.forEach((g, q) => { const base = tuneis.length; g.forEach((i, r) => tuneis.push({ ...lugar(i, -1), g: q, viz: g.map((_, z) => base + z).filter((z) => z !== base + r) })); });
  const T = { k, M, W, H, chao, sala, portas, postos, tuneis, paineis, mesa, campos: new Map(), nasce: [] };
  for (let n = 0, r = 2; n < 16 && r < 5; r += 0.5) for (let a = 0; a < 12 && n < 16; a++) { const x = mesa.x + Math.cos((a * Math.PI) / 6 + r) * r * 1.15, y = mesa.y + Math.sin((a * Math.PI) / 6 + r) * r; if (livre(T, null, x, y) && T.nasce.every((p) => Math.hypot(p.x - x, p.y - y) > 0.8)) { T.nasce.push({ x, y }); n++; } }
  return (feitos[k] = T);
}

export const RAIO = 0.3;
/** Cabe um boneco aqui? `fech`: casas de porta fechada (Set) ou null. */
export function livre(T, fech, x, y, r = RAIO) {
  for (let b = Math.floor(y - r); b <= Math.floor(y + r); b++) for (let a = Math.floor(x - r); a <= Math.floor(x + r); a++) {
    const c = b * T.W + a; if (a >= 0 && b >= 0 && a < T.W && b < T.H && T.chao[c] === 1 && !fech?.has(c)) continue;
    const dx = x - Math.max(a, Math.min(a + 1, x)), dy = y - Math.max(b, Math.min(b + 1, y)); if (dx * dx + dy * dy < r * r - 1e-9) return false;
  }
  return true;
}
/** Anda, escorregando nas paredes. Fantasma só não sai do mapa. Devolve [x, y]. */
export function mover(T, fech, x, y, dx, dy, fantasma) {
  if (fantasma) return [Math.max(1, Math.min(T.W - 1, x + dx)), Math.max(1, Math.min(T.H - 1, y + dy))];
  if (fech?.size && !livre(T, fech, x, y)) fech = null; // a porta fechou em cima: dá para sair
  const l = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(l / 0.12)); dx /= n; dy /= n;
  for (let i = 0; i < n; i++) {
    if (livre(T, fech, x + dx, y + dy)) { x += dx; y += dy; continue; }
    if (dx && livre(T, fech, x + dx, y)) { x += dx; continue; } if (dy && livre(T, fech, x, y + dy)) { y += dy; continue; }
    // Quina: um empurrãozinho para o lado que abre.
    const q = 0.06, lado = Math.abs(dx) > Math.abs(dy) ? [[0, q], [0, -q]] : [[q, 0], [-q, 0]]; const ok = lado.find(([a, b]) => livre(T, fech, x + a, y + b) && livre(T, fech, x + a * 5 + dx, y + b * 5 + dy)); if (!ok) break; x += ok[0]; y += ok[1];
  }
  return [x, y];
}
/** Quanto a vista alcança nesta direção, até `max`. */
export function raio(T, fech, x, y, dx, dy, max) {
  let a = Math.floor(x), b = Math.floor(y), d = 0; const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ix = dx ? Math.abs(1 / dx) : 1e9, iy = dy ? Math.abs(1 / dy) : 1e9; let tx = dx ? (dx > 0 ? a + 1 - x : x - a) * ix : 1e9, ty = dy ? (dy > 0 ? b + 1 - y : y - b) * iy : 1e9;
  for (;;) { if (tx < ty) { d = tx; tx += ix; a += sx; } else { d = ty; ty += iy; b += sy; } if (d >= max) return max; const c = b * T.W + a; if (a < 0 || b < 0 || a >= T.W || b >= T.H || T.chao[c] === 0 || fech?.has(c)) return d; }
}
/** A pessoa em A vê a pessoa em B? Basta aparecer um lado do corpo. */
export function ve(T, fech, ax, ay, bx, by, alcance) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy); if (d > alcance) return false; if (d < 0.5) return true;
  const nx = (-dy / d) * 0.28, ny = (dx / d) * 0.28;
  for (const k of [0, 1, -1]) { const ex = dx + nx * k, ey = dy + ny * k, l = Math.hypot(ex, ey); if (raio(T, fech, ax, ay, ex / l, ey / l, l) >= l - 1e-6) return true; }
  return false;
}
/** Linha reta sem parede no meio, com uma folga pequena: serve para conferir o passo que o aparelho diz que deu. */
export function reto(T, fech, x, y, a, b, r = 0.1) { const l = Math.hypot(a - x, b - y), n = Math.ceil(l / 0.15); for (let i = 1; i <= n; i++) if (!livre(T, fech, x + ((a - x) * i) / n, y + ((b - y) * i) / n, r)) return false; return true; }

/** Distância de cada casa até (x, y), a pé. Guardada, porque os destinos se repetem. */
export function campo(T, x, y) {
  const { W, chao } = T; let alvo = Math.floor(y) * W + Math.floor(x); const pronto = T.campos.get(alvo); if (pronto) return pronto;
  const d = new Uint16Array(W * T.H).fill(65535), fila = [alvo]; d[alvo] = 0;
  for (let i = 0; i < fila.length; i++) { const c = fila[i]; for (const q of [c + 1, c - 1, c + W, c - W]) if (d[q] === 65535 && chao[q] === 1) { d[q] = d[c] + 1; fila.push(q); } }
  T.campos.set(alvo, d); return d;
}
/** O próximo ponto do caminho a pé até (tx, ty): o mais longe que dá para ir em linha reta. */
export function rumo(T, x, y, tx, ty, max = 6) {
  if (Math.hypot(tx - x, ty - y) < max && reto(T, null, x, y, tx, ty, RAIO)) return [tx, ty];
  const d = campo(T, tx, ty), { W } = T; let c = Math.floor(y) * W + Math.floor(x), melhor = [Math.floor(x) + 0.5, Math.floor(y) + 0.5];
  for (let i = 0; i < max; i++) { let n = c; for (const q of [c + 1, c - 1, c + W, c - W]) if (d[q] < d[n]) n = q; if (n === c) break; c = n; const p = [(c % W) + 0.5, Math.floor(c / W) + 0.5]; if (i && !reto(T, null, x, y, p[0], p[1], RAIO)) break; melhor = p; }
  return melhor;
}
export const salaEm = (T, x, y) => T.sala[Math.floor(y) * T.W + Math.floor(x)] ?? -1;
