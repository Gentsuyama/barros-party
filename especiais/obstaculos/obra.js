// A obra: um cursor que anda pela pista e vai pondo peças, checkpoints e o caminho que os robôs seguem. u = direita, v = para a frente, em metros.
import { aprontar, BATE, CHAO, DISCO, NADA, ZONA } from "./motor.js?v=2917761bb5";

export const TAU = Math.PI * 2;
/** Sorteio com semente, só para desenhar o percurso: o mesmo percurso sai sempre igual, em qualquer aparelho. */
export function sorteio(s) { s = (s * 2654435761) >>> 0 || 1; const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.int = (a, b) => a + Math.floor(f() * (b - a + 1)); f.um = (l) => l[Math.floor(f() * l.length)]; f.mistura = (l) => { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const j = f.int(0, i); [r[i], r[j]] = [r[j], r[i]]; } return r; }; return f; }

export class Obra {
  constructor(semente) { this.pecas = []; this.rota = []; this.cps = []; this.segredos = []; this.seq = []; this.placas = []; this.x = 0; this.y = 0; this.z = 0; this.a = 0; this.larg = 9; this.s = sorteio(semente); this.mem = null; this.arena = null; }
  /** Do lugar local para o mundo. */
  w(u, v) { const c = Math.cos(this.a), s = Math.sin(this.a); return [this.x + u * c + v * s, this.z + u * s - v * c]; }
  /** Só a direção. */
  d(u, v) { const c = Math.cos(this.a), s = Math.sin(this.a); return [u * c + v * s, u * s - v * c]; }
  mov(m) { if (!m) return undefined; const r = { ...m, f: m.f ?? 0 }; if (m.vu !== undefined || m.vv !== undefined || m.vy !== undefined) { const [x, z] = this.d(m.vu ?? 0, m.vv ?? 0); r.dx = x; r.dz = z; r.dy = m.vy ?? 0; delete r.vu; delete r.vv; delete r.vy; } if (m.pu !== undefined) { const [x, z] = this.d(m.pu, m.pv ?? 0); r.px = x; r.pz = z; delete r.pu; delete r.pv; } return r; }
  peca(o) { o.i = this.pecas.length; o.muda = !!(o.cai || o.sec || o.porta || o.espuma || o.trava || o.mem !== undefined); this.pecas.push(o); return o; }
  /** Piso de caixa: (u, v) é o meio, w a largura, l o comprimento, y a altura do lado de cima. */
  chao(u, v, w, l, o = {}) { const [x, z] = this.w(u, v), { y = 0, h = 0.8, ga = 0, m, su = 0, sv = 0, ...r } = o; return this.peca({ k: CHAO, x, y: this.y + y, z, a: this.a + ga, hw: w / 2, hl: l / 2, h, su, sv, m: this.mov(m), vis: "bloco", cor: "a", ...r }); }
  disco(u, v, r, o = {}) { const [x, z] = this.w(u, v), { y = 0, h = 0.8, m, su = 0, sv = 0, ...q } = o; return this.peca({ k: DISCO, x, y: this.y + y, z, a: this.a, r, h, su, sv, m: this.mov(m), vis: "disco", cor: "b", ...q }); }
  /** Parede em pé no chão, com `alt` de altura. */
  muro(u, v, w, l, alt = 2.4, o = {}) { const { y = 0, ...r } = o; return this.chao(u, v, w, l, { y: y + alt, h: alt, vis: "muro", cor: "c", liso: 1, parede: 1, ...r }); }
  /** O que bate: um rolinho entre dois pontos locais (ou uma bola, se for um ponto só). */
  bate(u, y, v, R, o = {}) { const [x, z] = this.w(u, v), { de = [0, 0, 0], ate = de, m, ...r } = o, [ax, az] = this.d(de[0], de[2]), [bx, bz] = this.d(ate[0], ate[2]); return this.peca({ k: BATE, x, y: this.y + y, z, a: this.a, ax, ay: de[1], az, bx, by: ate[1], bz, R, m: this.mov(m), vis: "bola", cor: "p", ...r }); }
  zona(u, v, w, l, h, o = {}) { const [x, z] = this.w(u, v), { y = 0, vento, m, ...r } = o, [vx, vz] = vento ? this.d(vento[0], vento[2]) : [0, 0]; return this.peca({ k: ZONA, x, y: this.y + y, z, a: this.a, hw: w / 2, hl: l / 2, h, su: 0, sv: 0, vx, vy: vento ? vento[1] : 0, vz, m: this.mov(m), vis: "zona", ...r }); }
  enfeite(u, y, v, o) { const [x, z] = this.w(u, v), { m, ...r } = o; return this.peca({ k: NADA, x, y: this.y + y, z, a: this.a, su: 0, sv: 0, m: this.mov(m), ...r }); }
  /** Um ponto do caminho. l: quanto dá para sair para os lados. */
  r(u, v, o = {}) { const [x, z] = this.w(u, v), { l = 1, y = 0, ...q } = o; this.rota.push({ x, y: this.y + y, z, l, a: this.a, ...q }); }
  anda(l, dy = 0) { [this.x, this.z] = this.w(0, l); this.y += dy; }
  /** Um descanso com checkpoint: quem cai volta para cá. */
  descanso(l = 4, w = this.larg, o = {}) { this.chao(0, l / 2, w, l, { cor: "d", ...o }); this.r(0, l * 0.4, { l: w / 2 - 1.2 }); this.cps.push({ x: this.w(0, l * 0.45)[0], y: this.y, z: this.w(0, l * 0.45)[1], a: this.a, w: w - 1.6, ri: this.rota.length - 1 }); this.anda(l); }
  /** Uma curva de 90 graus: lado 1 = direita, -1 = esquerda. */
  vira(lado) { const w = this.larg; this.chao(0, w / 2, w, w, { cor: "d" }); this.r(0, w / 2, { l: 1.4 }); this.cps.push({ x: this.w(0, w / 2)[0], y: this.y, z: this.w(0, w / 2)[1], a: this.a + (lado * Math.PI) / 2, w: w - 2, ri: this.rota.length - 1 }); [this.x, this.z] = this.w((lado * w) / 2, w / 2); this.a += (lado * Math.PI) / 2; }
}

/** Fecha a conta: distâncias do caminho e o mapa de quem está perto de quem. */
export function terminar(k, extra) {
  const R = k.rota; let s = 0; for (const [i, p] of R.entries()) { if (i) s += Math.hypot(p.x - R[i - 1].x, p.y - R[i - 1].y, p.z - R[i - 1].z); p.s = s; } for (const c of k.cps) c.s = R[c.ri]?.s ?? 0;
  const LADO = 4, casas = new Map(), nada = [], P = { pecas: k.pecas, rota: R, cps: k.cps, segredos: k.segredos, seq: k.seq, placas: k.placas, mem: k.mem, arena: k.arena, gangs: k.pecas.filter((p) => p.gang), trechos: k.trechos, comprimento: s, ...extra };
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of k.pecas) {
    if (k.arena?.acel && p.m && p.m.t !== "acaba") p.acel = k.arena.acel; aprontar(p); if (p.k === NADA) continue;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; const junta = (x, z, r) => { a0 = Math.min(a0, x - r); a1 = Math.max(a1, x + r); b0 = Math.min(b0, z - r); b1 = Math.max(b1, z + r); }, r = p.k === BATE ? p.R : p.k === DISCO ? p.r : 0, o = new Float64Array(8);
    const m = p.m, ts = !m ? [0] : Array.from({ length: 96 }, (_, i) => ("lanca" === m.t ? (m.P * (i / 95) * (m.T / m.P) * 0.999 - m.f * m.P + m.P * 40) : m.t === "acaba" ? 0 : m.t === "passeia" ? i * 23.7 : (i / 96) * (m.T ?? TAU / Math.abs(m.w || 1)) + 600)); // por onde ela passa
    for (const t of ts) { pose2(p, t, o); if (p.k === BATE) { junta(o[1], o[3], r); junta(o[4], o[6], r); } else if (p.k === DISCO) junta(o[1], o[3], r); else for (const q of [-1, 1]) for (const w of [-1, 1]) junta(o[1] + q * p.hw * o[4] + w * p.hl * o[5], o[3] + q * p.hw * o[5] - w * p.hl * o[4], 0); }
    if (m?.t === "passeia") { a0 = p.x - m.A - r; a1 = p.x + m.A + r; b0 = p.z - m.B - r; b1 = p.z + m.B + r; }
    if (p.k !== ZONA && !p.longe) { x0 = Math.min(x0, a0); x1 = Math.max(x1, a1); z0 = Math.min(z0, b0); z1 = Math.max(z1, b1); if (p.k !== BATE) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } }
    const f = 0.95; for (let i = Math.floor((a0 - f) / LADO); i <= Math.floor((a1 + f) / LADO); i++) for (let j = Math.floor((b0 - f) / LADO); j <= Math.floor((b1 + f) / LADO); j++) { const c = (i + 512) * 1024 + j + 512; let l = casas.get(c); if (!l) casas.set(c, (l = [])); l.push(p); }
  }
  P.caixa = { x0, x1, y0, y1, z0, z1 };
  P.perto = (x, z) => casas.get((Math.floor(x / LADO) + 512) * 1024 + Math.floor(z / LADO) + 512) ?? nada;
  if (k.arena) P.fundoDe = () => k.arena.fundo; else P.fundoDe = (c) => { const i = c.ri; let y = 1e9; for (let n = Math.max(0, i - 1); n < Math.min(R.length, i + 3); n++) y = Math.min(y, R[n].y); return y - 4; };
  return P;
}
import { pose as pose2 } from "./motor.js?v=2917761bb5";
