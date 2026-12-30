// O motor dos Piratas da Banheira: uma conta que dá o mesmo resultado na sala e em todo aparelho. Entra o que cada um apertou; sai o mar no passo seguinte.
import { acaso, cos, DIRS, DT, DX, DZ, FACIL, FOGO, GRADE, JOGA, MELHORA, Q, q, SEG, sen } from "./conta.js?v=02de06fb7f";
import { MARES } from "./mares.js?v=02de06fb7f";

export const R = 1.15, RPORTO = 6, ALCANCE = 9.6, BALA = 15, VIDA = 10, RECARGA = 50, CAVA = 30, BAU = 5, PREMIO = 10, VOLTA = 3 * SEG, PROTEGE = 3 * SEG, PRESENTE = 8 * SEG, ABRIGO = 5 * SEG, FECHA = 80 * SEG;
const TTL = Math.round((ALCANCE / BALA) * SEG), CANTO = 8, MAXIT = 120, RCUBO = 1.5;
/** Quanto guardar, ao todo, para ganhar cada melhoria. */
export const LIMITES = [6, 15, 28, 45, 66, 92, 122, 156, 195], NIVEL = 3;
export const TESOURO = 0, FROTAS = 1, POLVO = 2;
export const canhoes = (j) => 2 + j.nv[1], vidaDe = (j) => VIDA + 3 * j.nv[2];
/** Quantas melhorias esperam a escolha. */
export const pendentes = (j) => { let k = 0; while (k < LIMITES.length && j.banco >= LIMITES[k]) k++; return k - j.nv[0] - j.nv[1] - j.nv[2]; };
/** Carga pesa: até 28% mais devagar. Casco melhor aguenta mais. */
export const veloz = (j) => 5.4 * (1 + 0.1 * j.nv[0]) * (1 - Math.min(0.28, j.carga / (110 + 40 * j.nv[2])));
export const amigos = (w, a, b) => a === b || w.cfg.modo === POLVO || (w.cfg.modo === FROTAS && w.cfg.lados[a] === w.cfg.lados[b]);

/** O que não muda durante a partida: tamanho, ilhas e portos. */
function lugares(cfg) {
  const mar = MARES[cfg.mar], n = cfg.n, W = 28 + 2.3 * n, H = Math.round(W * 0.62), meio = cfg.modo === POLVO, frotas = cfg.modo === FROTAS;
  const ilhas = mar.ilhas.map(([x, z, r]) => ({ x: q(x * W), z: q(z * H), r })).filter((o) => !meio || o.x * o.x + o.z * o.z > (13 + o.r) * (13 + o.r));
  const portos = [{ x: -(W - 4), z: 0, lado: frotas ? 0 : -1 }, { x: W - 4, z: 0, lado: frotas ? 1 : -1 }]; if (n > 8 && !frotas) portos.push({ x: q(-W * 0.3), z: -(H - 4), lado: -1 }, { x: q(W * 0.3), z: H - 4, lado: -1 });
  for (const o of ilhas) for (const p of portos) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.sqrt(dx * dx + dz * dz), m = RPORTO + o.r + 3; if (d < m) { o.x = q(o.x + (dx / d) * (m - d)); o.z = q(o.z + (dz / d) * (m - d)); } }
  const faixas = (mar.faixas ?? []).map(([a, b, c, d]) => ({ ax: a * W, az: b * H, bx: c * W, bz: d * H }));
  return { mar, W, H, ilhas, portos, faixas, cubos: mar.cubos ?? [], chuva: mar.chuva ? [0, 1] : [], quer: Math.round(8 + 2.4 * n), ritmo: Math.round(5 + 96 / n) };
}
/** Tira um ponto de fora da banheira (quinas redondas). `P` guarda o resultado. */
const P = { x: 0, z: 0, bateu: false };
export function dentro(M, x, z, r) {
  const X = M.W - r, Z = M.H - r, cx = M.W - CANTO, cz = M.H - CANTO, ax = x < 0 ? -x : x, az = z < 0 ? -z : z; P.bateu = false;
  if (ax > cx && az > cz) { const dx = ax - cx, dz = az - cz, d = Math.sqrt(dx * dx + dz * dz), m = CANTO - r; if (d > m) { P.bateu = true; const a = cx + (dx / d) * m, b = cz + (dz / d) * m; x = x < 0 ? -a : a; z = z < 0 ? -b : b; } }
  else { if (ax > X) { x = x < 0 ? -X : X; P.bateu = true; } if (az > Z) { z = z < 0 ? -Z : Z; P.bateu = true; } }
  P.x = x; P.z = z; return P;
}

// ---------- o que anda sozinho: só depende do passo ----------
export const vento = (w, p = w.passo) => { const a = acaso(w.cfg.semente, 1) * 6.283 + p / 1500 + 0.8 * sen(p / 700); return [cos(a), sen(a)]; };
export const pato = (w, p = w.passo) => { const a = p / 330; return { x: w.M.W * 0.7 * cos(a), z: w.M.H * 0.32 * sen(a * 2), r: 2.3 }; };
export const chuva = (w, k, p = w.passo) => { const a = p / 420 + k * 3.1416 + acaso(w.cfg.semente, 5) * 6; return { x: w.M.W * 0.66 * cos(a), z: w.M.H * 0.66 * sen(a * 1.6 + k), r: w.M.mar.chuva }; };
export const cubo = (w, k, p = w.passo) => { const c = w.M.cubos[k], a = p / 260 + k * 1.7; return { x: c[0] * w.M.W + 2.4 * cos(a), z: c[1] * w.M.H + 2 * sen(a), r: RCUBO }; };
export const farol = (w, p = w.passo) => { const a = p / 110, o = w.M.ilhas[w.M.mar.farol] ?? { x: 0, z: 0 }; return { x: o.x, z: o.z, hx: cos(a), hz: sen(a) }; };
export const naLuz = (w, x, z) => { if (w.M.mar.farol === undefined) return false; const f = farol(w), dx = x - f.x, dz = z - f.z, d = Math.sqrt(dx * dx + dz * dz); return dx * f.hx + dz * f.hz > 0.95 * d; };
export const TENTACULOS = 6, RCABECA = 3.3;
export const tentaculo = (k, p) => { const a = (k * 6.283185) / TENTACULOS + p / 500, r = 8 + 0.8 * sen(p / 90 + k * 2); return { x: r * cos(a), z: r * sen(a), r: 1 }; };
export const naFaixa = (M, x, z) => { for (const f of M.faixas) { const dx = f.bx - f.ax, dz = f.bz - f.az, t = Math.max(0, Math.min(1, ((x - f.ax) * dx + (z - f.az) * dz) / (dx * dx + dz * dz))), a = x - f.ax - dx * t, b = z - f.az - dz * t; if (a * a + b * b < 5.3) return true; } return false; };
export const noPorto = (w, i, x = w.j[i].x, z = w.j[i].z) => { for (const [k, o] of w.M.portos.entries()) { if (o.lado >= 0 && o.lado !== w.cfg.lados[i]) continue; const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz < RPORTO * RPORTO) return k; } return -1; };
/** No porto a espuma não pega. No mata-mata o abrigo dura 5 segundos (fora do porto ele se refaz), e depois de 80 segundos os portos fecham: não protegem nem consertam. Ninguém ganha escondido. */
export const fechou = (w) => w.cfg.renasce === false && w.passo >= FECHA;
export const abrigado = (w, i) => noPorto(w, i) >= 0 && w.j[i].abr <= ABRIGO && !fechou(w);
/** No mata-mata, sobrou um lado só: a partida está ganha, e espuma perdida não afunda mais ninguém. */
export const sobrou = (w) => w.cfg.renasce === false && new Set(w.cfg.lados.filter((_, i) => w.j[i].vivo)).size < 2;

// ---------- começar ----------
export function criar(cfg) {
  const M = lugares(cfg), w = { cfg, M, passo: 0, j: [], it: [], b: [], il: M.ilhas.map(() => 0), gelo: M.cubos.map(() => 3), p: null, fim: 0, ev: [] };
  for (let i = 0; i < cfg.n; i++) { w.j.push({ x: 0, z: 0, hx: 1, hz: 0, v: 0, px: 0, pz: 0, c: 0, solto: 999, hp: VIDA, rec: 0, pede: 0, vivo: 1, volta: 0, prot: PROTEGE, carga: 0, banco: 0, nv: [0, 0, 0], dano: -999, por: -1, cav: 0, facil: cfg.facil[i] ? 1 : 0, af: 0, caiu: 0, maior: 0, tiros: 0, certo: 0, saiu: 0, abr: 0 }); atracar(w, i, i); }
  if (cfg.modo === POLVO) { const m = Math.round(58 * cfg.n + 30); w.p = { hp: m, max: m, aberta: 0, ate: 0, volta: 0, t: Array(TENTACULOS).fill(forcaT(cfg.n)), cor: 4 + cfg.n, al: [], prox: 6 * SEG }; }
  for (let k = 0; k < M.quer * 0.8; k++) brota(w, k + 5000, true); w.ev = []; return w;
}
export const forcaT = (n) => 5 + Math.round(n * 0.9);
function atracar(w, i, vez) {
  const j = w.j[i], ps = w.M.portos, meu = ps.map((_, k) => k).filter((k) => ps[k].lado < 0 || ps[k].lado === w.cfg.lados[i]), k = meu[vez % meu.length], o = ps[k], fila = Math.floor(vez / meu.length), de = ((fila % 5) - 2) * 2.1, lado = Math.abs(o.z) > Math.abs(o.x) || ps.length > 2 && k > 1;
  const s = lado ? (o.z < 0 ? 1 : -1) : o.x < 0 ? 1 : -1; j.x = q(lado ? o.x + de : o.x + s * (2 - 2.4 * (Math.floor(fila / 5) % 2))); j.z = q(lado ? o.z + s * 2 : o.z + de); j.hx = lado ? 0 : s; j.hz = lado ? s : 0; j.v = j.px = j.pz = 0;
}

// ---------- tesouro ----------
function livre(w, x, z, r) { const M = w.M; dentro(M, x, z, r); if (P.bateu) return false; for (const o of M.ilhas) { const dx = x - o.x, dz = z - o.z, m = o.r + r; if (dx * dx + dz * dz < m * m) return false; } for (const o of M.portos) { const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz < 64) return false; } return !w.p || x * x + z * z > 30; }
function brota(w, k, inicio) {
  const s = w.cfg.semente, M = w.M;
  for (let t = 0; t < 4; t++) {
    const a = acaso(s, k, t, 1), b = acaso(s, k, t, 2), sorte = acaso(s, k, t, 3); let x = (a * 2 - 1) * (M.W - 2), z = (b * 2 - 1) * (M.H - 2), v = sorte < 0.68 ? 1 : sorte < 0.94 ? 3 : 6;
    if (!inicio && t < 2) { if (M.chuva.length && a < 0.6) { const c = chuva(w, k % 2); x = c.x + (b * 2 - 1) * c.r; z = c.z + (acaso(s, k, t, 4) * 2 - 1) * c.r; } else if (w.cfg.mar === 0 && a < 0.55 && !w.p) { const c = pato(w, w.passo - 40); x = c.x; z = c.z; } }
    if (M.mar.ralo && a < 0.45) { x = (b * 2 - 1) * 11; z = (acaso(s, k, t, 4) * 2 - 1) * 11; }
    if (livre(w, x, z, 1.4)) { w.it.push({ x: q(x), z: q(z), v, p: w.passo, d: 0 }); return; }
  }
}
/** O baú que quem saiu joga: `c` é a casa da grade. */
export function lugarDoBau(w, c) { const x = q(((c % GRADE + 0.5) / GRADE * 2 - 1) * w.M.W), z = q(((Math.floor(c / GRADE) + 0.5) / GRADE * 2 - 1) * w.M.H); return w.it.length < MAXIT && livre(w, x, z, 1.4) ? { x, z } : null; }
function jogarBau(w, i, c) { const j = w.j[i], o = j.saiu && w.passo >= j.volta ? lugarDoBau(w, c) : null; if (!o) return; j.volta = w.passo + PRESENTE; w.it.push({ ...o, v: 6, p: w.passo, d: 1 }); w.ev.push({ t: "joga", i, ...o }); }
/** Espalha `total` em volta de um lugar, em até 7 pedaços. */
function espalhar(w, x, z, total, k) {
  const n = Math.min(7, total, Math.max(1, MAXIT - w.it.length)); let resta = total;
  for (let i = 0; i < n; i++) { const v = Math.ceil(resta / (n - i)), a = acaso(w.cfg.semente, w.passo, i, k) * 1.1 + (i * 6.283) / n, r = 1.7 + 1.9 * acaso(w.cfg.semente, w.passo, i, k + 50); resta -= v; let X = x + cos(a) * r, Z = z + sen(a) * r; for (const o of w.M.ilhas) { const dx = X - o.x, dz = Z - o.z, d = Math.sqrt(dx * dx + dz * dz) || 1, m = o.r + 1; if (d < m) { X = o.x + (dx / d) * m; Z = o.z + (dz / d) * m; } } dentro(w.M, X, Z, 1); w.it.push({ x: q(P.x), z: q(P.z), v, p: w.passo, d: 1 }); }
}

// ---------- canhões ----------
/** Quem está na mira de lado: devolve [lado (1 direita, -1 esquerda), avanço que acerta] ou null. `folga` estica a mira. */
export function naMira(w, i, folga = 0) {
  const j = w.j[i], nx = -j.hz, nz = j.hx; let bom = null, perto = 1e9;
  const olha = (x, z, vx, vz, larg) => { const dx = x - j.x, dz = z - j.z, d0 = dx * nx + dz * nz, d = d0 < 0 ? -d0 : d0; if (d > ALCANCE + 0.5 || d < 0.3) return; const t = Math.max(0, d - 0.7) / BALA, a = (dx + vx * t) * j.hx + (dz + vz * t) * j.hz - j.v * 0.4 * t; if ((a < 0 ? -a : a) < larg + folga && d < perto) { perto = d; bom = [d0 < 0 ? -1 : 1, a, d]; } };
  for (const [k, o] of w.j.entries()) if (o.vivo && !amigos(w, i, k) && o.prot <= w.passo && !abrigado(w, k)) olha(o.x, o.z, o.hx * o.v, o.hz * o.v, 1.2);
  if (w.p) { if (w.p.aberta) olha(0, 0, 0, 0, RCABECA); else for (let k = 0; k < TENTACULOS; k++) if (w.p.t[k] > 0) { const t = tentaculo(k, w.passo); olha(t.x, t.z, 0, 0, 1); } }
  for (let k = 0; k < w.gelo.length; k++) if (w.gelo[k] > 0 && !bom) { const c = cubo(w, k); olha(c.x, c.z, 0, 0, 1.2); }
  return bom;
}
function atirar(w, i, mira) {
  const j = w.j[i], n = canhoes(j); j.rec = w.passo + RECARGA; j.pede = 0; if (j.prot > w.passo) j.prot = w.passo;
  // No Fácil a espuma entorta um pouco para o alvo.
  const curva = j.facil && mira ? Math.max(-4, Math.min(4, (mira[1] / Math.max(2, mira[2])) * BALA * 0.8)) : 0;
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const a = (k - (n - 1) / 2) * 0.55, nx = -j.hz * s, nz = j.hx * s, f = j.v * 0.4 + a * 0.5 + (mira && mira[0] === s ? curva : 0); w.b.push({ x: q(j.x + j.hx * a + nx * 0.7), z: q(j.z + j.hz * a + nz * 0.7), vx: q(nx * BALA + j.hx * f), vz: q(nz * BALA + j.hz * f), t: TTL, i }); j.tiros++; }
  w.ev.push({ t: "tiro", i });
}
function afundar(w, i, por) {
  const j = w.j[i], mata = w.cfg.renasce === false, perde = mata ? j.carga : Math.ceil(j.carga * (j.facil ? 0.35 : 0.7)); j.vivo = 0; j.volta = w.passo + (mata ? 2 * SEG : VOLTA); if (mata) j.saiu = w.passo; // no mata-mata não volta: `volta` passa a ser quando ele pode jogar o próximo baú
  j.caiu++; j.hp = 0; j.cav = 0; j.v = 0; j.pede = 0;
  if (por >= 0) { const g = w.j[por]; g.af++; if (g.vivo) g.hp = Math.min(vidaDe(g), g.hp + 4); } w.ev.push({ t: "afundou", i, por, n: perde, x: j.x, z: j.z }); j.carga -= perde; espalhar(w, j.x, j.z, perde + PREMIO, i); // mesmo de porão vazio, o naufrágio deixa um prêmio boiando
  if (w.p && --w.p.cor <= 0) { w.p.cor = 0; w.fim = 4; }
}
/** Cada bola que acerta também leva até três moedas do porão para o de quem atirou. */
function ferir(w, i, d, por) { const j = w.j[i]; if (sobrou(w)) return; if (por >= 0 && j.carga > 0) { const r = Math.min(3, j.carga); j.carga -= r; w.j[por].carga += r; } j.hp -= j.facil ? d / 2 : d; j.dano = w.passo; if (por >= 0) j.por = por; if (j.hp <= 0) afundar(w, i, por); }

// ---------- um passo ----------
export function andar(w, entradas) {
  w.ev = []; if (w.fim) return; const { M, cfg, j: js } = w, p = ++w.passo, n = js.length;
  if (entradas) for (const [i, c] of entradas) { const j = js[i]; if (!j) continue; if (c >= JOGA) jogarBau(w, i, c - JOGA); else if (c >= FACIL) j.facil = c - FACIL; else if (c >= MELHORA) { const k = c - MELHORA; if (j.nv[k] < NIVEL && pendentes(j) > 0) { j.nv[k]++; if (k === 2 && j.vivo) j.hp += 3; w.ev.push({ t: "melhora", i, k }); } } else { if (c & FOGO && !(j.c & FOGO)) j.pede = 12; j.c = c; } }
  const [vx, vz] = vento(w), bicho = cfg.mar === 0 && !w.p ? pato(w) : null, luz = M.mar.farol !== undefined;
  for (let i = 0; i < n; i++) {
    const j = js[i];
    if (!j.vivo) { if (!j.saiu && p >= j.volta) { j.vivo = 1; j.hp = vidaDe(j); j.prot = p + PROTEGE; j.solto = 999; atracar(w, i, i + j.caiu); w.ev.push({ t: "volta", i }); } else continue; }
    const d = j.c & 63; let alvo = 0;
    if (d) { // vira o leme aos poucos
      j.solto = 0; const tx = DX[d], tz = DZ[d], cr = j.hx * tz - j.hz * tx, dt = j.hx * tx + j.hz * tz, g = 0.074 * (1 + 0.1 * j.nv[0]);
      if (dt > 1 - g * g * 0.5) { j.hx = tx; j.hz = tz; } else { const s = cr >= 0 ? g : -g, c = 1 - g * g * 0.5, x = j.hx * c - j.hz * s, z = j.hx * s + j.hz * c, l = Math.sqrt(x * x + z * z); j.hx = x / l; j.hz = z / l; }
      alvo = veloz(j) * (dt < 0 ? 0.6 : 1);
    } else { if (j.solto < 999) j.solto++; if (j.solto < 75) alvo = veloz(j) * 0.55; } // soltou o dedo: segue um pouco e para
    alvo *= 1 + 0.14 * (j.hx * vx + j.hz * vz); if (M.faixas.length && naFaixa(M, j.x, j.z)) alvo *= 1.42;
    j.v += (alvo - j.v) * (alvo > j.v ? 0.07 : 0.05); j.px *= 0.9; j.pz *= 0.9;
    if (M.mar.ralo) { const r = Math.sqrt(j.x * j.x + j.z * j.z), k = M.mar.ralo; if (r < k && r > 0.5) { const f = (1 - r / k) * 0.36; j.px += ((-j.x - j.z * 1.1) / r) * f; j.pz += ((-j.z + j.x * 1.1) / r) * f; } }
    for (const k of M.chuva) { const c = chuva(w, k), dx = j.x - c.x, dz = j.z - c.z, r = Math.sqrt(dx * dx + dz * dz); if (r < c.r && r > 0.1) { j.px += (dx / r) * 0.22; j.pz += (dz / r) * 0.22; } }
    j.x += (j.hx * j.v + j.px) * DT; j.z += (j.hz * j.v + j.pz) * DT;
  }
  // trombadas: ilhas, gelo, pato, polvo, uns nos outros e a borda
  const sai = (j, o, r) => { const dx = j.x - o.x, dz = j.z - o.z, m = r + o.r, d2 = dx * dx + dz * dz; if (d2 >= m * m) return; const d = Math.sqrt(d2) || 1, nx = d2 ? dx / d : 1, nz = d2 ? dz / d : 0, f = j.hx * nx + j.hz * nz; j.x = o.x + nx * m; j.z = o.z + nz * m; if (f < 0) j.v *= 1 + f * 0.09; };
  for (let i = 0; i < n; i++) { const j = js[i]; if (!j.vivo) continue; for (let k = i + 1; k < n; k++) { const o = js[k]; if (!o.vivo) continue; const dx = o.x - j.x, dz = o.z - j.z, d2 = dx * dx + dz * dz; if (d2 >= 4 * R * R) continue; const d = Math.sqrt(d2) || 1, nx = d2 ? dx / d : 1, nz = d2 ? dz / d : 0, e = (2 * R - d) * 0.5; j.x -= nx * e; j.z -= nz * e; o.x += nx * e; o.z += nz * e; } }
  for (let i = 0; i < n; i++) {
    const j = js[i]; if (!j.vivo) continue;
    for (const o of M.ilhas) sai(j, o, R); for (let k = 0; k < w.gelo.length; k++) if (w.gelo[k] > 0) sai(j, cubo(w, k), R); if (bicho) sai(j, bicho, R);
    if (w.p) { sai(j, { x: 0, z: 0, r: RCABECA }, R); if (!w.p.aberta) for (let k = 0; k < TENTACULOS; k++) if (w.p.t[k] > 0) sai(j, tentaculo(k, p), R); }
    dentro(M, j.x, j.z, R); if (P.bateu) { j.x = P.x; j.z = P.z; }
    j.x = q(j.x); j.z = q(j.z); j.hx = q(j.hx); j.hz = q(j.hz); j.v = q(j.v); j.px = q(j.px); j.pz = q(j.pz);
  }
  // pegar, cavar, guardar, consertar e atirar (a vez de começar roda: ninguém leva vantagem na lista)
  for (let v = 0; v < n; v++) {
    const i = (v + p) % n, j = js[i]; if (!j.vivo) continue; const porto = noPorto(w, i); if (cfg.renasce === false) j.abr = porto >= 0 ? j.abr + 1 : Math.max(0, j.abr - 1);
    for (let k = 0; k < w.it.length; k++) { const o = w.it[k], dx = o.x - j.x, dz = o.z - j.z; if (dx * dx + dz * dz < 3.6 && p - o.p > (o.d ? 14 : 0)) { const dobro = luz && naLuz(w, o.x, o.z), val = o.v * (dobro ? 2 : 1); j.carga += val; w.ev.push({ t: "pega", i, v: val, dobro, x: o.x, z: o.z }); w.it[k] = w.it[w.it.length - 1]; w.it.pop(); k--; } }
    let cava = -1; for (let k = 0; k < M.ilhas.length; k++) if (w.il[k] <= p) { const o = M.ilhas[k], dx = o.x - j.x, dz = o.z - j.z, m = o.r + 3; if (dx * dx + dz * dz < m * m) cava = k; }
    if (cava < 0) j.cav = 0; else if (++j.cav >= CAVA) { const val = BAU * (luz && naLuz(w, j.x, j.z) ? 2 : 1); j.carga += val; j.cav = 0; w.il[cava] = p + 26 * SEG; w.ev.push({ t: "cavou", i, k: cava, v: val }); }
    if (porto >= 0 && j.carga > 0) { const c = j.carga; j.banco += c; j.carga = 0; if (c > j.maior) j.maior = c; w.ev.push({ t: "guarda", i, n: c, k: porto }); }
    const cheio = vidaDe(j); if (j.hp < cheio && !fechou(w) && (porto >= 0 && j.abr <= ABRIGO ? p % 8 === 0 : p - j.dano > 6 * SEG && p % 40 === 0)) j.hp = Math.min(cheio, j.hp + 1);
    if (j.pede > 0) j.pede--; if (p >= j.rec && porto < 0) { if (j.facil) { const m = naMira(w, i, 0.7); if (m || j.c & FOGO || j.pede > 0) atirar(w, i, m); } else if (j.c & FOGO || j.pede > 0) atirar(w, i, null); }
  }
  // as bolas de espuma
  for (let k = 0; k < w.b.length; k++) {
    const b = w.b[k]; b.x = q(b.x + b.vx * DT); b.z = q(b.z + b.vz * DT); let some = --b.t <= 0; const perto = (o, r) => { const dx = b.x - o.x, dz = b.z - o.z; return dx * dx + dz * dz < r * r; };
    if (!some) for (const o of M.ilhas) if (perto(o, o.r * 0.9)) some = true;
    if (!some) for (let i = 0; i < n; i++) { const j = js[i]; if (!j.vivo || amigos(w, b.i, i)) continue; const dx = b.x - j.x, dz = b.z - j.z, a = dx * j.hx + dz * j.hz, l = dx * j.hz - dz * j.hx; if (a * a > 2.9 || l * l > 0.8) continue; some = true; if (j.prot > p || abrigado(w, i)) break; js[b.i].certo++; w.ev.push({ t: "acerto", i, por: b.i, x: b.x, z: b.z }); ferir(w, i, 1, b.i); break; }
    if (!some) for (let g = 0; g < w.gelo.length; g++) if (w.gelo[g] > 0) { const c = cubo(w, g); if (!perto(c, 1.7)) continue; some = true; w.gelo[g]--; w.ev.push({ t: "gelo", x: c.x, z: c.z, i: b.i, n: w.gelo[g] }); if (w.gelo[g] === 0) { w.gelo[g] = -(20 * SEG); espalhar(w, c.x, c.z, 8, g + 20); } break; }
    if (!some && w.p) some = bolaNoPolvo(w, b, perto);
    if (some) { w.b[k] = w.b[w.b.length - 1]; w.b.pop(); k--; }
  }
  for (let g = 0; g < w.gelo.length; g++) if (w.gelo[g] < 0 && ++w.gelo[g] === 0) w.gelo[g] = 3;
  if (w.p && !w.fim) polvo(w); if (p % M.ritmo === 0 && w.it.length < M.quer) brota(w, p, false);
  if (cfg.dura && p >= cfg.dura && !w.fim) w.fim = 1; if (cfg.meta && !w.fim && cfg.renasce !== false && cfg.modo !== POLVO) { if (cfg.modo === FROTAS ? somas(w).some((s) => s >= cfg.meta) : js.some((j) => j.banco >= cfg.meta)) w.fim = 2; }
  if (w.fim) w.ev.push({ t: "fim" });
}
export const somas = (w) => [0, 1].map((t) => w.j.reduce((s, j, i) => s + (w.cfg.lados[i] === t ? j.banco : 0), 0));

// ---------- o polvo gigante ----------
function bolaNoPolvo(w, b, perto) {
  const o = w.p, p = w.passo; if (perto({ x: 0, z: 0 }, RCABECA)) { if (o.aberta) { o.hp--; w.j[b.i].certo++; w.ev.push({ t: "cabeca", x: b.x, z: b.z, i: b.i }); if (o.hp <= 0) { o.hp = 0; w.fim = 3; } } else w.ev.push({ t: "ricochete", x: b.x, z: b.z, i: b.i }); return true; }
  if (!o.aberta) for (let k = 0; k < TENTACULOS; k++) if (o.t[k] > 0) { const t = tentaculo(k, p); if (!perto(t, 1.35)) continue; o.t[k]--; w.j[b.i].certo++; w.ev.push({ t: "braco", x: b.x, z: b.z, i: b.i, n: o.t[k] }); if (!o.t[k]) { espalhar(w, t.x * 1.25, t.z * 1.25, 4, k + 70); if (o.t.every((v) => v <= 0)) { o.aberta = 1; o.ate = p + 12 * SEG; o.volta++; w.ev.push({ t: "abriu" }); } } return true; }
  return false;
}
function polvo(w) {
  const o = w.p, p = w.passo, n = w.j.length, s = w.cfg.semente; if (o.aberta && p >= o.ate) { o.aberta = 0; o.t = o.t.map(() => forcaT(n)); w.ev.push({ t: "fechou" }); }
  if (p >= o.prox && !o.aberta) {
    const quem = w.j.flatMap((j, i) => (j.vivo && j.prot <= p && noPorto(w, i) < 0 && j.x * j.x + j.z * j.z < 24 * 24 ? [i] : [])), k = Math.min(quem.length, 1 + Math.floor(n / 3) + Math.min(3, o.volta));
    for (let c = 0; c < k; c++) { const i = quem.splice(Math.floor(acaso(s, p, c, 9) * quem.length), 1)[0], j = w.j[i], f = acaso(s, p, c, 10) * 1.3; dentro(w.M, j.x + j.hx * j.v * f, j.z + j.hz * j.v * f, 1); o.al.push({ x: q(P.x), z: q(P.z), r: 3.25, t: p + 38 }); } o.prox = p + Math.max(45, 80 - 10 * o.volta);
  }
  for (let k = 0; k < o.al.length; k++) { const a = o.al[k]; if (a.t > p) continue; w.ev.push({ t: "tchum", x: a.x, z: a.z, r: a.r }); for (const [i, j] of w.j.entries()) { const dx = j.x - a.x, dz = j.z - a.z; if (j.vivo && j.prot <= p && noPorto(w, i) < 0 && dx * dx + dz * dz < a.r * a.r) { w.ev.push({ t: "acerto", i, por: -1, x: j.x, z: j.z }); ferir(w, i, 4, -1); } } o.al.splice(k--, 1); }
}

// ---------- copiar, fotografar e conferir ----------
const NAV = ["x", "z", "hx", "hz", "v", "px", "pz"], INT = ["c", "solto", "hp", "rec", "pede", "vivo", "volta", "prot", "carga", "banco", "dano", "por", "cav", "facil", "af", "caiu", "maior", "tiros", "certo"], I = (v) => Math.round(v * Q);
export const clonar = (w) => ({ ...w, j: w.j.map((j) => ({ ...j, nv: [...j.nv] })), it: w.it.map((o) => ({ ...o })), b: w.b.map((o) => ({ ...o })), il: [...w.il], gelo: [...w.gelo], p: w.p && { ...w.p, t: [...w.p.t], al: w.p.al.map((a) => ({ ...a })) }, ev: [] });
export function tirarFoto(w) {
  return JSON.stringify([w.passo, w.fim, w.j.map((j) => [...NAV.map((k) => I(j[k])), ...INT.map((k) => j[k]), ...j.nv, j.saiu, j.abr]), w.it.flatMap((o) => [I(o.x), I(o.z), o.v, o.p, o.d]), w.b.flatMap((b) => [I(b.x), I(b.z), I(b.vx), I(b.vz), b.t, b.i]), w.il, w.gelo, w.p && [w.p.hp, w.p.max, w.p.aberta, w.p.ate, w.p.volta, w.p.cor, w.p.prox, w.p.t, w.p.al.flatMap((a) => [I(a.x), I(a.z), I(a.r), a.t])]]);
}
export function daFoto(cfg, foto) {
  const [passo, fim, js, it, b, il, gelo, o] = JSON.parse(foto), w = { cfg, M: lugares(cfg), passo, j: [], it: [], b: [], il, gelo, p: null, fim, ev: [] };
  for (const l of js) { // foto de antes do mata-mata não tinha os dois últimos (saiu, abr)
    const j = {}; NAV.forEach((k, i) => { j[k] = l[i] / Q; }); INT.forEach((k, i) => { j[k] = l[NAV.length + i]; }); const a = NAV.length + INT.length; j.nv = l.slice(a, a + 3); j.saiu = l[a + 3] ?? 0; j.abr = l[a + 4] ?? 0; w.j.push(j); }
  for (let i = 0; i < it.length; i += 5) w.it.push({ x: it[i] / Q, z: it[i + 1] / Q, v: it[i + 2], p: it[i + 3], d: it[i + 4] });
  for (let i = 0; i < b.length; i += 6) w.b.push({ x: b[i] / Q, z: b[i + 1] / Q, vx: b[i + 2] / Q, vz: b[i + 3] / Q, t: b[i + 4], i: b[i + 5] });
  if (o) { w.p = { hp: o[0], max: o[1], aberta: o[2], ate: o[3], volta: o[4], cor: o[5], prox: o[6], t: o[7], al: [] }; for (let i = 0; i < o[8].length; i += 4) w.p.al.push({ x: o[8][i] / Q, z: o[8][i + 1] / Q, r: o[8][i + 2] / Q, t: o[8][i + 3] }); }
  return w;
}
/** Um número que muda se qualquer coisa importante mudar. */
export function resumo(w) {
  let h = w.passo | 0; const m = (v) => { h = (Math.imul(h ^ v, 0x01000193) + 0x9e37) | 0; };
  for (const j of w.j) { m(I(j.x)); m(I(j.z)); m(I(j.hx)); m(I(j.v)); m(Math.round(j.hp * 2)); m(j.carga); m(j.banco); m(j.vivo); m(j.nv[0] * 16 + j.nv[1] * 4 + j.nv[2]); m(j.facil); } for (const o of w.it) { m(I(o.x)); m(o.v); } for (const b of w.b) { m(I(b.x)); m(I(b.z)); } for (const v of w.il) m(v); for (const v of w.gelo) m(v); if (w.p) { m(w.p.hp); m(w.p.cor); m(w.p.al.length); for (const v of w.p.t) m(v); }
  return h >>> 0;
}
/** Para onde aponta (dx, dz), em uma das 32 direções. Só para quem aperta, nunca dentro da conta. */
export const direcao = (dx, dz) => ((Math.round((Math.atan2(dx, -dz) * DIRS) / 6.283185307) + DIRS) % DIRS) + 1;
