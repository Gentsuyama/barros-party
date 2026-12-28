// O motor do Cerca Tudo: passos fixos e só contas com inteiros. A sala e cada aparelho rodam ESTE arquivo e chegam ao mesmo mapa,
// então pela rede só passam as viradas ("no passo 812 a Ana foi para a direção 16"), nunca o mapa. Sem relógio, sem Math.random, sem tela.
export const PASSO = 50, U = 256, DIRS = 64; // ms por passo; pedacinhos por casa; direções numa volta inteira
const VX = Array.from({ length: DIRS }, (_, i) => Math.round(Math.cos((i * 2 * Math.PI) / DIRS) * 1024)), VY = Array.from({ length: DIRS }, (_, i) => Math.round(Math.sin((i * 2 * Math.PI) / DIRS) * 1024));
export const VEL = { normal: 110, facil: 80 }, GIRO = 7; // pedacinhos por passo (110 = 8,6 casas por segundo); quanto dá para virar por passo
const RAIO = 3, TOQUE = 300, PEGA = 400, FRIO = 16 * U, NOVATO = 10; // terreno de quem nasce; encostar de frente; alcançar um bônus; até onde vai o gelo; o pedaço do próprio rastro que ainda está debaixo do boneco
export const PRESENTE = 160; // quem saiu do mata-mata joga um bônus no mapa a cada 8 segundos
export const ESPERA = 36, PROTEGE = 50, BONUS = ["rapido", "escudo", "gelo"], DURA_BONUS = [100, 140, 50];

/** `lados[i]`: o lado (dono do terreno) de cada um. Cada um por si: 0, 1, 2... Em equipe, todos da equipe têm o mesmo. `resta`: quanto do terreno fica com quem é cortado, em %. `renasce: false` é o mata-mata: cortou, saiu, e o terreno some. */
export function criar({ n, lados, facil = false, bonus = true, resta = 50, equipes = false, renasce = true, semente = 1, lugares }) {
  const v = { n, lados, facil, bonus, resta, equipes, renasce, passo: 0, rng: semente >>> 0, prox: 100, itens: [], ev: [], dono: new Uint8Array(n * n), rastro: new Uint16Array(n * n), area: Array(Math.max(...lados) + 1).fill(0), p: [] };
  for (const [i, [cx, cy]] of lugares.entries()) {
    v.p.push({ x: cx * U + U / 2, y: cy * U + U / 2, dir: virado(n, cx, cy), quer: -1, vivo: true, volta: 0, prot: PROTEGE, rapido: 0, escudo: 0, gelo: 0, cortes: 0, caiu: 0, maior: 0, ganho: 0, saiu: 0, trilha: [] });
    disco(v, i, cx, cy, true);
  }
  return v;
}
const virado = (n, cx, cy) => { const dx = n / 2 - cx, dy = n / 2 - cy; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 32) : dy > 0 ? 16 : 48; };
function sorte(v, ate) { // mulberry32
  v.rng = (v.rng + 0x6d2b79f5) >>> 0;
  let t = v.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) % ate;
}
export const casa = (v, p) => (p.y >> 8) * v.n + (p.x >> 8);
function pintar(v, c, lado) { const d = v.dono[c]; if (d === lado + 1) return 0; if (d) v.area[d - 1]--; v.dono[c] = lado + 1; if (lado >= 0) v.area[lado]++; return 1; }
function disco(v, i, cx, cy, tudo) {
  for (let y = -RAIO; y <= RAIO; y++) for (let x = -RAIO; x <= RAIO; x++) {
    const a = cx + x, b = cy + y; if (x * x + y * y > RAIO * RAIO + 1 || a < 0 || b < 0 || a >= v.n || b >= v.n) continue;
    if (tudo || !v.dono[b * v.n + a]) pintar(v, b * v.n + a, v.lados[i]);
  }
}

/** As casas que passam a ser do lado: o terreno, o rastro e tudo que ficou preso dentro. Enche de água por fora, a partir da borda; o que a água não alcança está cercado. */
let agua = new Uint8Array(0), fila = new Int32Array(0);
export function cercar(dono, n, lado, trilha) {
  if (agua.length < n * n) { agua = new Uint8Array(n * n); fila = new Int32Array(n * n); }
  let x0 = n, y0 = n, x1 = -1, y1 = -1; const meu = lado + 1;
  for (let y = 0, c = 0; y < n; y++) for (let x = 0; x < n; x++, c++) { if (dono[c] === meu) { agua[c] = 2; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } else agua[c] = 0; }
  for (const c of trilha) { const x = c % n, y = (c / n) | 0; agua[c] = 2; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  let f = 0; // fora do retângulo é tudo água: ela entra por qualquer casa livre do contorno dele
  const molha = (c) => { if (!agua[c]) { agua[c] = 1; fila[f++] = c; } };
  for (let x = x0; x <= x1; x++) { molha(y0 * n + x); molha(y1 * n + x); }
  for (let y = y0; y <= y1; y++) { molha(y * n + x0); molha(y * n + x1); }
  while (f) { const c = fila[--f], x = c % n, y = (c / n) | 0; if (x > x0) molha(c - 1); if (x < x1) molha(c + 1); if (y > y0) molha(c - n); if (y < y1) molha(c + n); }
  const r = [];
  for (let y = y0; y <= y1; y++) for (let x = x0, c = y * n + x0; x <= x1; x++, c++) if (agua[c] !== 1) r.push(c);
  return r;
}

/** O terreno derrete de fora para dentro até sobrar `alvo` casas: o miolo é o último a sumir. */
function derreter(v, lado, alvo) {
  const n = v.n, meu = lado + 1, d = v.dono;
  while (v.area[lado] > alvo) {
    const beira = [];
    for (let c = 0; c < d.length; c++) if (d[c] === meu) { const x = c % n; if (x === 0 || x === n - 1 || c < n || c >= n * n - n || d[c - 1] !== meu || d[c + 1] !== meu || d[c - n] !== meu || d[c + n] !== meu) beira.push(c); }
    for (const c of beira) { if (v.area[lado] <= alvo) break; pintar(v, c, -1); }
  }
}
function largar(v, i) { const p = v.p[i], fora = ~(1 << i); for (const c of p.trilha) v.rastro[c] &= fora; p.trilha = []; }
function cair(v, i) {
  const p = v.p[i];
  largar(v, i);
  p.vivo = false; p.volta = v.passo + ESPERA; p.quer = -1; p.rapido = p.escudo = p.gelo = 0; p.caiu++;
  if (!v.renasce) { p.saiu = v.passo; p.volta = v.passo + 40; } // `volta` passa a ser quando ele pode jogar o próximo bônus
  if (!v.equipes) derreter(v, v.lados[i], Math.floor((v.area[v.lados[i]] * (v.renasce ? v.resta : 0)) / 100));
}
/** Volta no canto mais livre: dentro do que sobrou do terreno, ou num lugar vazio, sempre longe dos rivais. */
function nascer(v, i) {
  const p = v.p[i], lado = v.lados[i], n = v.n, tem = v.area[lado] > 0; let melhor = -1, nota = -1;
  for (let k = 0; k < 60; k++) {
    let c = -1;
    if (tem) { let q = sorte(v, v.area[lado]); for (c = 0; ; c++) if (v.dono[c] === lado + 1 && q-- === 0) break; }
    else c = (RAIO + sorte(v, n - 2 * RAIO)) * n + RAIO + sorte(v, n - 2 * RAIO);
    const x = c % n, y = (c / n) | 0; let d = 900;
    for (const [j, q] of v.p.entries()) if (q.vivo && v.lados[j] !== lado) d = Math.min(d, ((q.x >> 8) - x) ** 2 + ((q.y >> 8) - y) ** 2);
    if (!tem && v.dono[c]) d >>= 2; // prefere chão de ninguém
    if (v.rastro[c]) d = 0;
    if (d > nota) { nota = d; melhor = c; }
  }
  const x = melhor % n, y = (melhor / n) | 0;
  Object.assign(p, { x: x * U + U / 2, y: y * U + U / 2, dir: virado(n, x, y), vivo: true, prot: v.passo + PROTEGE });
  disco(v, i, x, y, !tem);
  v.ev.push({ t: "volta", i });
}

/** Quem já saiu escolhe uma casa do mapa e joga ali um bônus ao acaso. */
function presente(v, i, c) {
  const p = v.p[i]; if (!p.saiu || !v.bonus || v.passo < p.volta || v.itens.length >= 12 || c >= v.n * v.n || v.itens.some((x) => x.c === c)) return;
  p.volta = v.passo + PRESENTE; v.itens.push({ t: sorte(v, 3), c }); v.ev.push({ t: "presente", i, c });
}

/** Anda um boneco e devolve as casas em que ele entrou (0, 1 ou 2: nunca pula na diagonal, para o rastro não ter furo). */
export function mover(v, p) {
  let falta = (p.quer - p.dir) & (DIRS - 1); if (falta > DIRS / 2) falta -= DIRS;
  p.dir = (p.dir + Math.max(-GIRO, Math.min(GIRO, falta))) & (DIRS - 1);
  let vel = v.facil ? VEL.facil : VEL.normal; const s = v.passo;
  if (s < p.rapido) vel = (vel * 7) / 5 | 0; if (s < p.gelo) vel = (vel * 2) / 5 | 0;
  let dx = Math.trunc((VX[p.dir] * vel) / 1024), dy = Math.trunc((VY[p.dir] * vel) / 1024);
  const min = U / 2, max = v.n * U - U / 2, foraX = p.x + dx < min || p.x + dx > max, foraY = p.y + dy < min || p.y + dy > max;
  // Parede não corta nem prende: o boneco escorrega por ela, na velocidade de sempre.
  if (foraX && !foraY) { dx = 0; dy = (dy || (p.y < max / 2 ? 1 : -1)) > 0 ? vel : -vel; } else if (foraY && !foraX) { dy = 0; dx = (dx || (p.x < max / 2 ? 1 : -1)) > 0 ? vel : -vel; }
  const x = Math.max(min, Math.min(max, p.x + dx)), y = Math.max(min, Math.min(max, p.y + dy)), n = v.n;
  const ax = p.x >> 8, ay = p.y >> 8, bx = x >> 8, by = y >> 8, r = [];
  if (ax !== bx && ay !== by) { // cruzou uma quina: qual lado ele passou primeiro?
    const tx = Math.abs((bx > ax ? bx * U : ax * U) - p.x) * Math.abs(y - p.y), ty = Math.abs((by > ay ? by * U : ay * U) - p.y) * Math.abs(x - p.x);
    r.push(tx <= ty ? ay * n + bx : by * n + ax);
  }
  if (ax !== bx || ay !== by) r.push(by * n + bx);
  p.x = x; p.y = y;
  return r;
}

/**
 * Um passo do jogo. `viradas`: [[quem, direção], ...] deste passo. O que aconteceu fica em `v.ev`.
 * `so`: previsão no aparelho. Todos andam, mas só o próprio boneco (`so`) fecha área, e ninguém é cortado: corte só vale quando a sala confirma.
 */
export function andar(v, viradas = [], so = null) {
  v.passo++; v.ev = [];
  const { p, lados, rastro, dono } = v, s = v.passo, prever = so !== null, entrou = [], fechou = [], vitimas = new Map();
  for (const [i, d] of viradas) if (d < DIRS) p[i].quer = d; else presente(v, i, d - DIRS);
  for (const [i, q] of p.entries()) if (!q.vivo && !q.saiu && s >= q.volta && !prever) nascer(v, i);
  // 1. Todos andam e deixam rastro. Pisou no próprio terreno com rastro: fechou.
  for (const [i, q] of p.entries()) {
    entrou.push([]);
    if (!q.vivo || q.quer < 0) continue;
    const bit = 1 << i;
    for (const c of entrou[i] = mover(v, q)) {
      if (dono[c] === lados[i] + 1) { if (q.trilha.length && (!prever || i === so)) { fechou.push({ i, trilha: q.trilha, casas: null }); largar(v, i); vitimas.delete(i); } continue; }
      if (rastro[c] & bit) { if (!v.facil && q.trilha.indexOf(c) < q.trilha.length - NOVATO && s >= q.escudo && s >= q.prot) vitimas.set(i, new Set([i])); continue; }
      rastro[c] |= bit; q.trilha.push(c);
    }
  }
  const corta = (quem, j) => { if (s < p[j].prot || s < p[j].escudo) return; if (!vitimas.has(j)) vitimas.set(j, new Set()); vitimas.get(j).add(quem); };
  if (prever) vitimas.clear();
  else {
    // 2. Quem pisou num rastro alheio corta. Quem fechou neste mesmo passo já não tem rastro: está salvo.
    for (const [i, cs] of entrou.entries()) if (s >= p[i].prot) for (const c of cs) for (let m = rastro[c], j = 0; m; m >>= 1, j++) if (m & 1 && lados[j] !== lados[i]) corta(i, j);
    // 3. De frente: cai quem está fora de casa. Em chão de ninguém, os dois.
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
      const a = p[i], b = p[j];
      if (!a.vivo || !b.vivo || lados[i] === lados[j] || s < a.prot || s < b.prot || (a.x - b.x) ** 2 + (a.y - b.y) ** 2 >= TOQUE * TOQUE) continue;
      if (a.trilha.length) corta(j, i); if (b.trilha.length) corta(i, j);
    }
  }
  // 4. Pinta. Dois no mesmo passo: as contas saem do mapa de antes, e a área menor pinta por último (fica com o pedaço disputado).
  for (const f of fechou) f.casas = cercar(dono, v.n, lados[f.i], f.trilha);
  for (const f of fechou.sort((a, b) => b.casas.length - a.casas.length || a.i - b.i)) {
    let n = 0; for (const c of f.casas) n += pintar(v, c, lados[f.i]);
    const q = p[f.i]; q.ganho += n; if (n > q.maior) q.maior = n;
    v.ev.push({ t: "fecha", i: f.i, n });
  }
  if (prever) return v;
  // 5. Quem ficou sem nenhuma casa foi cercado: conta como corte de quem fechou.
  for (const [j, q] of p.entries()) if (q.vivo && !v.area[lados[j]] && !vitimas.has(j)) vitimas.set(j, new Set(fechou.filter((f) => lados[f.i] !== lados[j]).map((f) => f.i)));
  for (const [j, quem] of vitimas) { if (!p[j].vivo) continue; for (const i of quem) if (i !== j) p[i].cortes++; cair(v, j); v.ev.push({ t: "corta", j, quem: [...quem] }); }
  // 6. Bônus.
  if (v.bonus) {
    if (s >= v.prox) { v.prox = s + 120; if (v.itens.length < Math.max(2, p.length >> 2)) { const c = sorte(v, v.n * v.n); if (!v.itens.some((x) => x.c === c)) v.itens.push({ t: sorte(v, 3), c }); } }
    v.itens = v.itens.filter((it) => {
      const x = (it.c % v.n) * U + U / 2, y = ((it.c / v.n) | 0) * U + U / 2, i = p.findIndex((q) => q.vivo && (q.x - x) ** 2 + (q.y - y) ** 2 < PEGA * PEGA);
      if (i < 0) return true;
      const ate = s + DURA_BONUS[it.t];
      if (it.t === 2) { for (const [j, q] of p.entries()) if (lados[j] !== lados[i] && q.vivo && s >= q.prot && (q.x - x) ** 2 + (q.y - y) ** 2 < FRIO * FRIO) q.gelo = ate; } else p[i][BONUS[it.t]] = ate;
      v.ev.push({ t: "bonus", i, b: it.t });
      return false;
    });
  }
  return v;
}

export function clonar(v) { return { ...v, dono: v.dono.slice(), rastro: v.rastro.slice(), area: [...v.area], itens: [...v.itens], ev: [], p: v.p.map((q) => ({ ...q, trilha: q.trilha.slice() })) }; }

// ---------- a foto: o jogo inteiro num texto curto (para guardar, e para quem chega ou recarrega) ----------
const CAMPOS = ["x", "y", "dir", "quer", "vivo", "volta", "prot", "rapido", "escudo", "gelo", "cortes", "caiu", "maior", "ganho", "saiu"];
/** Casas seguidas do mesmo dono viram uma letra e quantas são: "A3kB2C". */
function apertar(m) { let r = ""; for (let i = 0; i < m.length;) { let j = i + 1; while (j < m.length && m[j] === m[i]) j++; r += String.fromCharCode(65 + m[i]) + (j - i > 1 ? (j - i).toString(36) : ""); i = j; } return r; }
/** O rastro anda de vizinha em vizinha: a primeira casa e depois r, l, d, u (quantas vezes seguidas). */
function apertarTrilha(t, n) {
  let r = "", antes = null, k = 0; const solta = () => { if (antes) r += antes + (k > 1 ? k : ""); antes = null; k = 0; };
  for (let i = 0; i < t.length; i++) { const d = i ? t[i] - t[i - 1] : 0, l = d === 1 ? "r" : d === -1 ? "l" : d === n ? "d" : d === -n ? "u" : null; if (!l) { solta(); r += "@" + t[i]; } else { if (l !== antes) solta(); antes = l; k++; } }
  solta(); return r;
}
export const tirarFoto = (v) => JSON.stringify([v.passo, v.rng, v.prox, v.itens.flatMap((x) => [x.t, x.c]), apertar(v.dono), v.p.map((q) => [...CAMPOS.map((k) => +q[k]), apertarTrilha(q.trilha, v.n)])]);
export function daFoto(cfg, foto) {
  const [passo, rng, prox, itens, mapa, ps] = JSON.parse(foto), { n, lados } = cfg;
  const v = { n, lados, facil: cfg.facil, bonus: cfg.bonus, resta: cfg.resta, equipes: cfg.equipes, renasce: cfg.renasce !== false, passo, rng, prox, itens: [], ev: [], dono: new Uint8Array(n * n), rastro: new Uint16Array(n * n), area: Array(Math.max(...lados) + 1).fill(0), p: [] };
  for (let i = 0; i < itens.length; i += 2) v.itens.push({ t: itens[i], c: itens[i + 1] });
  let c = 0; for (const [, l, k] of mapa.matchAll(/([A-Z])([0-9a-z]*)/g)) { const d = l.charCodeAt(0) - 65, q = k ? parseInt(k, 36) : 1; v.dono.fill(d, c, c + q); if (d) v.area[d - 1] += q; c += q; }
  for (const [i, a] of ps.entries()) {
    const q = Object.fromEntries(CAMPOS.map((k, j) => [k, +a[j] || 0])); q.vivo = !!q.vivo; q.trilha = [];
    for (const [, l, k] of a.at(-1).matchAll(/([@rldu])(\d*)/g)) if (l === "@") q.trilha.push(+k); else for (let z = +k || 1; z; z--) q.trilha.push(q.trilha.at(-1) + { r: 1, l: -1, d: n, u: -n }[l]);
    for (const t of q.trilha) v.rastro[t] |= 1 << i;
    v.p.push(q);
  }
  return v;
}
/** Um número que resume tudo: se o do aparelho difere do da sala, ele pede a foto de novo. */
export function resumo(v) {
  let h = v.passo ^ v.rng; const mais = (x) => { h = Math.imul(h ^ x, 0x01000193); };
  for (const d of v.dono) mais(d); for (const q of v.p) { mais(q.x); mais(q.y); mais(q.dir); mais(q.trilha.length); mais(+q.vivo); mais(q.volta); }
  return h >>> 0;
}
