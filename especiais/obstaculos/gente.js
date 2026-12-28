// Os bonecos de massinha: corpo, dois braços, dois pés e o enfeite de cada um (os mesmos 16 do resto do jogo). Tudo em poucas malhas repetidas.
import * as T from "../../comum/tres/three.min.js?v=76cacd76d3";
import { corDe } from "../../comum/h.js?v=76cacd76d3";
import { chaoEm } from "./cena.js?v=76cacd76d3";
import { CHEGOU, CIPO, FORA, MERGULHO, NORMAL, TOMBO } from "./motor.js?v=76cacd76d3";
import { COISAS, rgb } from "./formas.js?v=76cacd76d3";

const PI = Math.PI, m1 = new T.Matrix4(), m2 = new T.Matrix4(), m3 = new T.Matrix4(), E = new T.Euler(0, 0, 0, "YXZ"), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), ZERO = new T.Matrix4().makeScale(0, 0, 0), b1 = { t: 1 };
const W = "#ffffff";
/** Rosto para -z. A cor do corpo vem de cada exemplar (t: 1). */
function corpo(m) {
  m.to(0, 0.1, 0, [[0, 0], [0.26, 0.01], [0.39, 0.12], [0.43, 0.34], [0.42, 0.62], [0.36, 0.88], [0.23, 1.07], [0.1, 1.135], [0, 1.15]], W, { n: 18, ...b1 }); m.do(0, 0.34, -0.33, 0.2, "#fff8ee", { n: 10, rx: -PI / 2, sy: 0.35, t: 0 });
  for (const s of [-1, 1]) { m.bo(s * 0.165, 0.86, -0.32, 0.145, W, { m: 6, n: 11 }); m.bo(s * 0.15, 0.865, -0.435, 0.075, "#23273d", { m: 5, n: 9 }); m.bo(s * 0.15 + 0.03, 0.9, -0.495, 0.024, W, { m: 3, n: 6, l: 0.8 }); m.tu([[s * 0.09, 1.02, -0.32], [s * 0.24, 1.035, -0.28]], 0.027, "#5a3f3a", { n: 5 }); m.bo(s * 0.29, 0.68, -0.29, 0.055, "#ff8f9a", { m: 4, n: 7, sz: 0.4 }); }
  m.bo(0, 0.655, -0.375, 0.095, "#7a2a35", { m: 5, n: 10, sx: 1.25, sy: 0.75, sz: 0.55 }); m.bo(0, 0.625, -0.4, 0.05, "#ff7a86", { m: 4, n: 7, sz: 0.6 });
}
const membro = (m) => m.bo(0, 0, 0, 1, W, { m: 6, n: 10, ...b1 });
const an = (m, R, y, r, c) => m.an(0, y, 0, R, r, c, { rx: PI / 2, n: 20 });
const ENFEITE = [
  (m) => { for (const s of [-1, 1]) m.an(s * 0.17, 0.86, -0.43, 0.165, 0.028, "#2f3350", { n: 16, k: 5 }); m.bo(0, 0.87, -0.46, 0.035, "#2f3350", { m: 3, n: 6 }); m.bo(0, 1.28, 0, 0.09, "#f0b92e", { sy: 1.5, m: 4, n: 7 }); m.bo(0.08, 1.3, -0.05, 0.07, "#f0b92e", { m: 4, n: 7 }); },
  (m) => { m.do(0, 0.99, 0, 0.345, "#e2483d", { n: 16, sy: 0.85 }); m.cx(0, 0.98, 0.36, 0.46, 0.06, 0.38, "#c23a31", { b: 0.03 }); m.bo(0, 1.29, 0, 0.05, "#fff0d8", { m: 3, n: 6 }); },
  (m) => { for (const s of [-1, 1]) m.co(s * 0.05, 1.24, 0, 0.17, 0.3, "#ff7fb0", { rz: s * PI / 2 + PI, n: 9 }); m.bo(0, 1.24, 0, 0.085, "#ff5a98", { m: 4, n: 7 }); },
  (m) => { for (let i = 0; i < 9; i++) { const a = PI + (i / 8) * PI; m.bo(Math.cos(a) * 0.3, 0.52 + Math.sin(a) * 0.12, -0.26 - (1 - Math.abs(Math.cos(a))) * 0.16, 0.125, "#f4f1ec", { m: 4, n: 7 }); } for (const s of [-1, 1]) m.bo(s * 0.1, 0.735, -0.43, 0.085, "#ffffff", { sx: 1.5, m: 4, n: 7 }); },
  (m) => { m.ci(0, 1.1, 0, 0.27, 0.12, "#f5b92e", { n: 14 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI; m.co(Math.cos(a) * 0.24, 1.2, Math.sin(a) * 0.24, 0.075, 0.2, "#f5b92e", { n: 6 }); m.bo(Math.cos(a) * 0.24, 1.4, Math.sin(a) * 0.24, 0.035, "#ffe58a", { m: 3, n: 5 }); } m.bo(0, 1.16, -0.27, 0.05, "#e2483d", { m: 4, n: 6 }); },
  (m) => { m.an(0, 0.88, 0, 0.42, 0.045, "#e2483d", { arco: PI, n: 14 }); for (const s of [-1, 1]) m.ci(s * 0.38, 0.86, 0, 0.15, 0.12, "#2f3350", { rz: s * -PI / 2, n: 12 }); },
  (m) => { m.g(0.2, 1.17, -0.14, { rx: -0.5, rz: -0.4 }, () => { for (let i = 0; i < 6; i++) m.g(0, 0, 0, { rz: (i * PI) / 3 }, () => m.bo(0, 0.12, 0, 0.075, "#fff3e6", { sz: 0.5, m: 4, n: 7 })); m.bo(0, 0, -0.03, 0.07, "#ffb52e", { m: 4, n: 7 }); }); m.bo(0.3, 1.02, 0, 0.1, "#5fae4a", { sy: 0.4, m: 4, n: 7 }); },
  (m) => { m.do(0, 0.98, 0, 0.36, "#8a4fc0", { n: 16, sy: 1 }); m.an(0, 1, 0, 0.345, 0.07, "#a06ad8", { rx: PI / 2, n: 18 }); m.bo(0, 1.39, 0, 0.11, "#c79af0", { m: 5, n: 8 }); },
  (m) => { m.bo(-0.165, 0.87, -0.435, 0.15, "#2f3350", { sz: 0.45, m: 5, n: 10 }); m.an(0, 0.95, 0, 0.365, 0.024, "#2f3350", { rx: PI / 2 + 0.24, rz: 0.12, n: 20, k: 4 }); },
  (m) => { m.ci(0, 1.08, 0, 0.29, 0.2, "#ffffff", { n: 14 }); for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; m.bo(Math.cos(a) * 0.2, 1.38, Math.sin(a) * 0.2, 0.18, "#ffffff", { m: 5, n: 8 }); } m.bo(0, 1.46, 0, 0.2, "#ffffff", { m: 5, n: 8 }); },
  (m) => { m.do(0, 0.96, 0.03, 0.365, "#9a5a34", { n: 16, sy: 0.75 }); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) m.bo(s * (0.4 + i * 0.03), 0.84 - i * 0.15, 0, 0.095 - i * 0.008, "#9a5a34", { m: 4, n: 7 }); m.bo(s * 0.47, 0.44, 0, 0.05, "#ff5a5f", { m: 4, n: 6 }); } },
  (m) => { m.bo(0, 1.32, 0, 0.055, "#ffd23d", { m: 4, n: 7, l: 0.4 }); m.ci(0, 1.16, 0, 0.022, 0.16, "#5a3f8a", { n: 5 }); },
  (m) => { for (const s of [-1, 1]) { m.bo(s * 0.1, 0.735, -0.44, 0.075, "#4a5578", { sx: 1.7, m: 4, n: 8, rz: s * -0.2 }); m.bo(s * 0.23, 0.75, -0.4, 0.05, "#4a5578", { m: 4, n: 7 }); } },
  (m) => { an(m, 0.4, 0.5, 0.095, "#8a5cd8"); m.cx(0.24, 0.12, -0.39, 0.17, 0.36, 0.09, "#8a5cd8", { b: 0.04 }); },
  (m, t) => { for (const s of [-1, 1]) { m.co(s * 0.22, 1.04, 0, 0.13, 0.27, W, { n: 7, rz: s * -0.3, t: 1 }); m.co(s * 0.22, 1.06, -0.05, 0.075, 0.18, "#ff9fae", { n: 6, rz: s * -0.3 }); } void t; },
  (m) => { m.co(0, 1.12, 0, 0.2, 0.46, "#ff7fae", { n: 12 }); for (let i = 0; i < 3; i++) an(m, 0.17 - i * 0.045, 1.2 + i * 0.11, 0.024, ["#ffd23d", "#5ed3b8", "#ffd23d"][i]); m.bo(0, 1.58, 0, 0.065, "#ff5a4f", { m: 4, n: 7 }); },
];
const PES = [[-0.19, 0.1, 0], [0.19, 0.1, 0]], BRACOS = [[-0.43, 0.5, 0], [0.43, 0.5, 0]];

export class Gente {
  /** gente: [{ nome, boneco }]; lados e cores: as equipes, se houver. */
  constructor(cena, gente) { this.cena = cena; this.gente = gente; this.e = gente.map((_, i) => ({ f: i, g: 0, amassa: 0, rola: 0, fase: i * 0.7, x: 0, y: 0, z: 0, inclina: 0, cor: rgb(corDe(gente[i].boneco)).map((v) => v / 255) })); }
  /** Põe as malhas na cena aberta (a cada percurso, a cena limpa tudo). */
  entrar(eu, times, corTimes) {
    const C = this.cena, n = this.gente.length; this.eu = eu; this.times = times; this.corpo = C.lote(C.malha(corpo), n, { cores: 1 }); this.membros = C.lote(C.malha(membro), n * 4, { cores: 1 }); this.somb = C.lote(C.malha((m) => m.ci(0, 0, 0, 0.42, 0.02, "#1a2040", { n: 18 })), n, { mat: C.sombra, sombra: false, recebe: false });
    this.enf = []; const tipos = new Map(); for (const [i, g] of this.gente.entries()) { const b = (g.boneco ?? 0) % 16; if (!tipos.has(b)) tipos.set(b, []); tipos.get(b).push(i); } for (const [b, l] of tipos) this.enf.push({ l, malha: C.lote(C.malha(ENFEITE[b]), l.length, { cores: 1 }) });
    this.anel = C.lote(C.malha((m) => m.an(0, 0, 0, 0.62, 0.055, W, { rx: PI / 2, n: 26, k: 4, t: 1, l: 0.6 })), n, { cores: 1, sombra: false, recebe: false }); this.seta = eu >= 0 ? C.lote(C.malha((m) => m.co(0, 0, 0, 0.2, 0.36, "#ffffff", { rx: PI, n: 4, l: 0.9 })), 1, { sombra: false, recebe: false }) : null;
    this.rabo = C.lote(C.malha(COISAS.rabo), n, {}); this.leva = C.lote(C.malha((m) => (COISAS[C.P.arena?.pegas?.[0]?.vis] ?? COISAS.ovo)(m)), n, {});
    for (const [i, e] of this.e.entries()) { C.pinta(this.corpo, i, corDe(this.gente[i].boneco)); for (let k = 0; k < 4; k++) C.pinta(this.membros, i * 4 + k, corDe(this.gente[i].boneco)); C.pinta(this.anel, i, times ? corTimes[times[i]] : "#ffffff"); e.rola = 0; e.amassa = 0; }
    for (const q of this.enf) q.l.forEach((i, k) => C.pinta(q.malha, k, corDe(this.gente[i].boneco)));
    const nb = C.P.arena?.bolas?.length ?? 0; this.bolas = nb ? C.lote(C.malha((m) => { m.bo(0, 0, 0, 1, "#fff6e0", { m: 9, n: 16 }); for (let i = 0; i < 10; i++) { const y = 1 - ((i + 0.5) / 10) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; m.bo(Math.cos(a) * r * 0.86, y * 0.86, Math.sin(a) * r * 0.86, 0.24, i % 2 ? "#ff6b5e" : "#5a7bea", { m: 5, n: 8 }); } }), nb, {}) : null; this.giros = Array.from({ length: nb }, () => ({ m: new T.Matrix4(), x: null, z: 0 }));
    this.sabao = C.lote(C.malha((m) => { m.ci(0, 0, 0, 1.45, 0.05, "#8fe0ff", { n: 22, l: 0.2 }); for (let i = 0; i < 9; i++) m.bo(Math.cos(i * 2.4) * (0.3 + (i % 4) * 0.32), 0.08, Math.sin(i * 2.4) * (0.3 + (i % 4) * 0.32), 0.12 + (i % 3) * 0.07, "#ffffff", { m: 4, n: 7, l: 0.3 }); }), 12, { sombra: false }); this.balao = C.lote(C.malha((m) => { m.bo(0, 0, 0, 0.62, "#4aa8ff", { m: 7, n: 12, sy: 1.15, l: 0.15 }); m.co(0, 0.62, 0, 0.16, 0.22, "#2f7fd8", { rx: PI, n: 7 }); }), 12, {}); this.mira = C.lote(C.malha((m) => m.an(0, 0, 0, 1.6, 0.09, "#ffffff", { rx: PI / 2, n: 24, k: 4, l: 0.6 })), 12, { sombra: false, recebe: false }); this.trotou = new Set();
    this.po = C.lote(C.malha((m) => m.bo(0, 0, 0, 1, W, { m: 4, n: 7, ...b1 })), 90, { cores: 1, sombra: false, recebe: false }); this.pos = Array.from({ length: 90 }, () => ({ v: 0 })); this.np = 0;
  }
  /** Bolinhas de massa que voam e somem. */
  solta(x, y, z, cor, n = 6, forca = 3, tam = 0.11) { for (let i = 0; i < n; i++) { const q = this.pos[this.np = (this.np + 1) % 90], a = Math.random() * 2 * PI, f = forca * (0.4 + Math.random() * 0.6); Object.assign(q, { x, y, z, vx: Math.cos(a) * f, vy: 1.5 + Math.random() * forca, vz: Math.sin(a) * f, v: 1, t: tam * (0.6 + Math.random() * 0.8) }); this.cena.pinta(this.po, this.np, cor); } }
  mostra(M, pos, t, dt, o = {}) {
    const C = this.cena;
    for (const [i, c] of M.c.entries()) {
      const e = this.e[i], q = pos[i]; if (c.st >= FORA && c.st !== CHEGOU) { e.some = Math.min(1, (e.some ?? 0) + dt * 4); } else e.some = 0;
      if (c.st > FORA && !o.podio) { if (c.st !== CHEGOU || !o.festa) { this.apaga(i); continue; } } if (e.some >= 1) { this.apaga(i); continue; }
      const vx = c.vx, vz = c.vz, v = Math.hypot(vx, vz), no = c.ch < 3; let dg = c.a - e.g; dg -= Math.round(dg / (2 * PI)) * 2 * PI; e.g += dg * Math.min(1, dt * 14); e.fase += Math.min(v, 9) * dt * 2.1; const pas = Math.sin(e.fase), correndo = Math.min(1, v / 5) * (no ? 1 : 0.3);
      const novo = `${c.st}${no ? 1 : 0}`; if (e.era !== novo) { if (no && e.era?.[1] === "0") e.amassa = -0.28; else if (!no && c.vy > 3) e.amassa = 0.24; if (c.st === TOMBO && e.era?.[0] !== "2") e.amassa = -0.35; e.era = novo; } e.amassa *= Math.exp(-dt * 7);
      let rx = -Math.min(0.32, v * 0.035) * (no ? 1 : 0.4), rz = -dg * 0.5 * correndo + pas * 0.07 * correndo, y = q.y + Math.abs(pas) * 0.1 * correndo, sy = 1 + e.amassa + (no ? Math.sin(t * 0.12 + i) * 0.015 : Math.max(-0.12, Math.min(0.18, c.vy * 0.018))), giro = -e.g, eixo = 0;
      const bra = [[0, 0, 0], [0, 0, 0]], pe = [[0, 0, 0], [0, 0, 0]]; for (const s of [0, 1]) { const w = (s ? 1 : -1) * pas * correndo; pe[s][2] = -w * 0.3; pe[s][1] = Math.max(0, w) * 0.22; bra[s][2] = w * 0.3; bra[s][1] = Math.abs(w) * 0.08; }
      if (!no && c.st === NORMAL) { for (const s of [0, 1]) { bra[s][1] = 0.34; bra[s][0] = s ? 0.05 : -0.05; pe[s][1] = -0.03; pe[s][2] = s ? 0.14 : -0.14; } }
      if (c.st === MERGULHO) { rx = -1.35; eixo = 0.35; y = q.y - (no ? 0.12 : 0); for (const s of [0, 1]) { bra[s][1] = 0.5; bra[s][0] = s ? -0.14 : 0.14; } sy = 1.08; }
      if (c.st === TOMBO) { e.rola += dt * (no ? Math.max(1.5, v * 1.6) : 9); const lev = Math.max(0, 1 - c.tm / 7); rx = c.tm < 8 ? -1.5 * (1 - lev) : no && v < 1 ? -1.5 : e.rola; eixo = 0.5; y = q.y - (no ? 0.14 * (1 - lev) : 0); for (const s of [0, 1]) { bra[s][0] = s ? 0.12 : -0.12; bra[s][1] = Math.sin(t * 0.9 + s * 3) * 0.2; pe[s][0] = s ? 0.1 : -0.1; } } else e.rola = 0;
      if (c.st === CIPO) { rx = Math.max(-0.7, Math.min(0.7, -v * 0.08)); for (const s of [0, 1]) { bra[s][1] = 0.62; bra[s][0] = s ? -0.3 : 0.3; pe[s][2] = Math.sin(t * 0.2 + s) * 0.12; } }
      if (c.seg >= 0) for (const s of [0, 1]) { bra[s][2] = -0.42; bra[s][0] = s ? -0.18 : 0.18; bra[s][1] = 0.1; } if (M.leva?.includes(i)) for (const s of [0, 1]) { bra[s][1] = 0.62; bra[s][0] = s ? -0.12 : 0.12; }
      if (c.st === CHEGOU || o.podio) { const k = Math.abs(Math.sin(t * 0.16 + i)); y += k * 0.45; giro += Math.sin(t * 0.08 + i) * 0.7; for (const s of [0, 1]) bra[s][1] = 0.4 + k * 0.15; } if (o.acena?.[i] > performance.now()) { bra[1][1] = 0.55 + Math.sin(t * 0.7) * 0.08; bra[1][0] = Math.sin(t * 0.7) * 0.12; }
      if (c.im > 0 && c.st !== TOMBO && c.st < FORA && Math.floor(t / 3) % 2) sy *= 0.94; const some = 1 - (e.some ?? 0), sx = (1 / Math.sqrt(Math.max(0.4, sy))) * some; E.set(rx, giro, rz); Q.setFromEuler(E); m1.compose(P.set(q.x, y + eixo, q.z), Q, S.set(sx, sy * some, sx)); if (eixo) m1.multiply(m2.makeTranslation(0, -eixo, 0));
      this.corpo.setMatrixAt(i, m1); for (const s of [0, 1]) { const a = PES[s], b = BRACOS[s]; m2.makeScale(0.15, 0.105, 0.2).setPosition(a[0] + pe[s][0], a[1] + pe[s][1], a[2] + pe[s][2] - 0.05); this.membros.setMatrixAt(i * 4 + s, m3.multiplyMatrices(m1, m2)); m2.makeScale(0.115, 0.165, 0.115).setPosition(b[0] + bra[s][0], b[1] + bra[s][1], b[2] + bra[s][2]); this.membros.setMatrixAt(i * 4 + 2 + s, m3.multiplyMatrices(m1, m2)); }
      e.m = (e.m ?? new T.Matrix4()).copy(m1); const ch = o.podio ? q.y : chaoEm(M, q.x, q.y, q.z, Math.floor(t)), h = q.y - ch, k = ch < -1e8 || h > 12 ? 0 : Math.max(0.35, 1 - h * 0.09) * some; this.somb.setMatrixAt(i, k ? m2.makeScale(k, 1, k).setPosition(q.x, ch + 0.035, q.z) : ZERO);
      const anel = this.times || i === this.eu || o.alvo === i; this.anel.setMatrixAt(i, anel && k ? m2.makeScale(o.alvo === i ? 1.35 : 1, 1, o.alvo === i ? 1.35 : 1).setPosition(q.x, ch + 0.07, q.z) : ZERO); if (i === this.eu && this.seta) { const p = o.perdido ? 1.5 : 0.8; this.seta.setMatrixAt(0, m2.makeRotationY(t * 0.08).multiply(m3.makeScale(p, p, p)).setPosition(q.x, q.y + 2 + Math.sin(t * 0.15) * 0.1, q.z)); this.seta.instanceMatrix.needsUpdate = true; }
      this.rabo.setMatrixAt(i, M.rabos?.includes(i) ? m3.copy(m1).multiply(m2.makeRotationX(Math.sin(t * 0.3) * 0.2).setPosition(0, 0.28, 0.36)) : ZERO); this.leva.setMatrixAt(i, M.leva?.includes(i) ? m2.makeRotationY(t * 0.05).multiply(m3.makeScale(1.3, 1.3, 1.3)).setPosition(q.x, q.y + 1.9, q.z) : ZERO);
      if (no && c.st === NORMAL && v > 5.5 && Math.random() < dt * 5) this.solta(q.x, q.y + 0.08, q.z, "#ffffff", 1, 0.7, 0.09);
    }
    for (const q of this.enf) { q.l.forEach((i, k) => q.malha.setMatrixAt(k, this.e[i].fora ? ZERO : this.e[i].m ?? ZERO)); q.malha.instanceMatrix.needsUpdate = true; }
    this.coisas(M, t); for (const [i, q] of this.pos.entries()) { if (q.v <= 0) { this.po.setMatrixAt(i, ZERO); continue; } q.v -= dt * 1.6; q.vy -= 11 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const k = q.t * Math.max(0, Math.min(1, q.v * 1.6)); this.po.setMatrixAt(i, m2.makeScale(k, k, k).setPosition(q.x, q.y, q.z)); }
    for (const l of [this.corpo, this.membros, this.somb, this.anel, this.rabo, this.leva, this.po]) l.instanceMatrix.needsUpdate = true; for (const e of this.e) e.fora = false; void C;
  }
  /** As bolas das equipes e os trotes: sabão no chão, balão caindo, sopro de vento. */
  coisas(M, t) {
    if (this.bolas) { for (const [i, q] of (M.bolas ?? []).entries()) { const g = this.giros[i]; if (!g) break; if (g.x !== null) { const dx = q[0] - g.x, dz = q[2] - g.z, l = Math.hypot(dx, dz); if (l > 0.001 && l < 2) g.m.premultiply(m2.makeRotationAxis(P.set(dz / l, 0, -dx / l), l / q[6])); } g.x = q[0]; g.z = q[2]; m1.makeScale(q[6], q[6], q[6]).premultiply(g.m); m1.elements[12] = q[0]; m1.elements[13] = q[1]; m1.elements[14] = q[2]; this.bolas.setMatrixAt(i, m1); } this.bolas.instanceMatrix.needsUpdate = true; }
    for (let i = 0; i < 12; i++) { const q = M.tr?.[i], e = q ? t - q[3] : 0; let s = 0, b = 0, m = 0; if (q) { if (q[0] === 0 && e < 150) s = Math.min(1, (e + 8) / 8, (150 - e) / 15); if (q[0] === 2 && e < 24) { b = 1; m = 1; } const c = `${q[3]},${q[1]}`; if (q[0] === 2 && e >= 24 && e < 40 && !this.trotou.has(c)) { this.trotou.add(c); this.solta(q[1], q[6] + 0.4, q[2], "#6fc0ff", 16, 5, 0.17); this.molhou = [q[1], q[2]]; } if (q[0] === 1 && e < 26 && Math.random() < 0.5) this.solta(q[1] - q[4] * 1.5 + (Math.random() - 0.5) * 2, q[6] + 0.3 + Math.random(), q[2] - q[5] * 1.5 + (Math.random() - 0.5) * 2, "#ffffff", 1, 1, 0.13); }
      this.sabao.setMatrixAt(i, s > 0 ? m2.makeScale(s, 1, s).setPosition(q[1], q[6] + 0.05, q[2]) : ZERO); this.balao.setMatrixAt(i, b ? m2.makeTranslation(q[1], q[6] + 0.6 + (24 - e) * 0.36, q[2]) : ZERO); this.mira.setMatrixAt(i, m ? m2.makeTranslation(q[1], q[6] + 0.1, q[2]) : ZERO); } for (const l of [this.sabao, this.balao, this.mira]) l.instanceMatrix.needsUpdate = true;
  }
  apaga(i) { if (i === this.eu && this.seta) { this.seta.setMatrixAt(0, ZERO); this.seta.instanceMatrix.needsUpdate = true; } for (const l of [this.corpo, this.somb, this.anel, this.rabo, this.leva]) l.setMatrixAt(i, ZERO); for (let k = 0; k < 4; k++) this.membros.setMatrixAt(i * 4 + k, ZERO); this.e[i].m?.copy(ZERO); }
}
