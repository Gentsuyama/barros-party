// Os monstrinhos de doce: corpo com ossos, que anda com o pé preso no chão. Os movimentos já vêm calculados em corpo.js; aqui se escolhe o quadro de cada um.
import * as T from "../../comum/tres/three.min.js?v=4ee0696329";
import { CLIPES, CORPO, LEVE, POSES, QUADROS } from "./corpo.js?v=4ee0696329";
import { MONSTROS } from "./dados.js?v=4ee0696329";
import { clarear, Massa } from "./massa.js?v=4ee0696329";

const abre = (t, Tipo) => { const s = atob(t), b = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) b[k] = s.charCodeAt(k); return new Tipo(b.buffer); };
let poses = null; export const quadros = () => (poses ??= Float32Array.from(abre(POSES, Int16Array), (v) => v / 8192));
const RECEITA = { biscoito: 0, jujuba: 1, chocolate: 2, bengala: 3, marsh: 4, caramelo: 5 }, B = "#ffffff", fina = { a: 9, b: 7 };
/** O que cada um leva na cabeça (0,0,0 é o meio da cabeça, raio 0,24, olhando para -z). */
const ENFEITE = {
  1: (m) => m.em({ y: 0.24 }).bola(0, 0.06, 0, 0.08, "#ffd23d", { ry: 0.1, ...fina }).em({ x: 0.13, y: 0.32, rz: -0.9 }).bola(0, 0, 0, 0.05, "#ffe88a", { ry: 0.1, ...fina }).em({ x: -0.13, y: 0.32, rz: 0.9 }).bola(0, 0, 0, 0.05, "#ffe88a", { ry: 0.1, ...fina }).em(),
  2: (m) => { m.bola(0, 0.27, 0, 0.09, "#e2304a", fina); return m.em({ x: 0.05, y: 0.4, rz: -0.3 }).rolo(0, 0, 0, 0.012, 0.18, "#4a8f3c", { eixo: "y", a: 6 }).em(); },
  3: (m, c) => { for (const s of [-1, 1]) m.bola(s * 0.17, 0.2, 0, 0.1, c, fina).bola(s * 0.17, 0.2, -0.05, 0.06, clarear(c, 1.4), fina); return m; },
  4: (m) => { for (const [x, y, z, r] of [[0, 0.95, 0, 0.42], [0.3, 0.85, 0.05, 0.28], [-0.3, 0.85, 0.05, 0.28], [0.1, 1.2, 0, 0.27], [-0.15, 1.12, 0.1, 0.24]]) m.bola(x, y, z, r, x > 0.2 ? "#ffc4dc" : "#ff9fc6", { a: 12, b: 9 }); return m.rolo(0, 0.4, 0, 0.012, 0.5, "#fff6ea", { eixo: "y", a: 5 }); },
  5: (m) => m.rolo(0, -0.09, -0.27, 0.06, 0.16, "#7a3d12", { a: 10, r2: 0.05, oco: 1 }).bola(0, 0.23, 0, 0.13, "#7a3d12", { ry: 0.06, ...fina }),
  6: (m) => { m.bola(0, 0.07, 0.02, 0.285, "#4a2412", { ry: 0.23, a: 14, b: 9 }).rolo(0, 0.05, 0, 0.3, 0.05, "#6b3519", { eixo: "y", a: 16 }); for (let k = 0; k < 5; k++) m.bola(Math.cos(k * 1.26) * 0.2, 0.2, Math.sin(k * 1.26) * 0.2, 0.035, "#ffd23d", { a: 6, b: 5 }); return m; },
  7: (m) => m.bola(0, 0.26, 0, 0.13, "#ff9ff0", fina).bola(0.12, 0.2, 0.02, 0.08, "#a87bff", fina).bola(-0.12, 0.2, 0.02, 0.08, "#4aa8ff", fina),
  9: (m) => m.caixa(0, 0.27, 0, 0.34, 0.13, 0.26, B).caixa(0, 0.28, -0.135, 0.13, 0.04, 0.02, "#26b36a").caixa(0, 0.28, -0.135, 0.04, 0.13, 0.02, "#26b36a"),
  10: (m) => m.caixa(-0.045, -0.19, -0.23, 0.08, 0.13, 0.04, B).caixa(0.045, -0.19, -0.23, 0.08, 0.13, 0.04, B).bola(0.18, 0.2, 0, 0.08, "#8f6b52", fina).bola(-0.18, 0.2, 0, 0.08, "#8f6b52", fina),
  11: (m) => m.rolo(0, 0.03, 0, 0.252, 0.13, "#232846", { eixo: "y", a: 18 }).bola(-0.075, 0.03, -0.235, 0.06, B, { rz: 0.03, ...fina }).bola(0.075, 0.03, -0.235, 0.06, B, { rz: 0.03, ...fina }).bola(-0.07, 0.03, -0.262, 0.03, "#111", { rz: 0.012, ...fina }).bola(0.07, 0.03, -0.262, 0.03, "#111", { rz: 0.012, ...fina }).bola(0.1, -0.5, 0.26, 0.24, "#d9b36a", fina),
  12: (m) => { for (let k = 0; k < 4; k++) m.bola(0, 0.2 + k * 0.085, 0, 0.17 - k * 0.042, k % 2 ? "#ffffff" : "#ffeaf3", { ry: 0.075, a: 12, b: 7 }); return m; },
  13: (m) => m.bola(0, 0.09, 0, 0.275, "#ffd23d", { ry: 0.2, a: 14, b: 8 }).rolo(0, 0.17, -0.25, 0.06, 0.07, "#fff6c9", { a: 10 }),
  14: (m) => m.rolo(0, 0.25, 0, 0.07, 0.08, "#4b5263", { eixo: "y", a: 9 }).em({ x: 0.04, y: 0.36, rz: -0.35 }).rolo(0, 0, 0, 0.014, 0.18, "#fff3da", { eixo: "y", a: 6 }).em().bola(0.08, 0.47, 0, 0.055, "#ffb52e", fina).bola(0.08, 0.47, 0, 0.035, "#fff6c9", fina),
  15: (m) => m.rolo(0, -0.82, -0.36, 0.23, 0.28, "#ff5a4f", { eixo: "y", a: 14 }).rolo(0, -0.67, -0.36, 0.24, 0.035, B, { eixo: "y", a: 14 }).rolo(0, 0.2, 0, 0.17, 0.1, "#ffd23d", { eixo: "y", a: 12, r2: 0.13 }),
  16: (m, c) => { m.rolo(0, 0.55, 0, 0.018, 0.75, "#6b3519", { eixo: "y", a: 6 }); for (let k = 0; k < 8; k++) m.em({ ry: k * 0.785, y: 0.86 }).bola(0, 0, -0.36, 0.2, k % 2 ? "#fff6ea" : c, { ry: 0.11, rz: 0.42, ...fina }).em(); return m.bola(0, 1, 0, 0.05, "#ffd23d", fina); },
};
const RAIZ = [0, 1.84, 0.02], CORES = ["#ff5a8f", "#ffd23d", "#4aa8ff", "#8fe05a", "#ffffff"];

export class Doces {
  constructor(cena) {
    this.cena = cena; const g = (this.g = cena.guarda), F = quadros(), t = g(new T.DataTexture(F, 123, QUADROS, T.RGBAFormat, T.FloatType)); t.needsUpdate = true; this.F = F; const mat = cena.luz.doce(t);
    this.malhas = [CORPO, LEVE].map(([p, o, i], k) => { const G = g(new T.InstancedBufferGeometry()), P = abre(p, Int16Array), O = abre(o, Uint8Array), n = P.length / 6, a = new Float32Array(n * 3), b = new Float32Array(n * 3), c = new Float32Array(n * 4), d = new Float32Array(n * 4), max = k ? 130 : 26; for (let v = 0; v < n; v++) { for (let q = 0; q < 3; q++) { a[v * 3 + q] = P[v * 6 + q] / 8192; b[v * 3 + q] = P[v * 6 + 3 + q] / 8192; } for (let q = 0; q < 4; q++) { c[v * 4 + q] = O[v * 8 + q]; d[v * 4 + q] = O[v * 8 + 4 + q] / 255; } }
      G.setAttribute("position", new T.BufferAttribute(a, 3)); G.setAttribute("normal", new T.BufferAttribute(b, 3)); G.setAttribute("aOsso", new T.BufferAttribute(c, 4)); G.setAttribute("aPeso", new T.BufferAttribute(d, 4)); G.setIndex(new T.BufferAttribute(abre(i, Uint16Array), 1)); const at = {}; for (const [nome, q] of [["iA", 4], ["iB", 4], ["iC", 4], ["iD", 3]]) { at[nome] = new T.InstancedBufferAttribute(new Float32Array(max * q), q); at[nome].setUsage(T.DynamicDrawUsage); G.setAttribute(nome, at[nome]); }
      G.instanceCount = 0; const m = new T.Mesh(G, mat); m.frustumCulled = false; cena.s.add(m); cena.luz.faz(m, "doce"); return { m, G, at, n: 0, max }; });
    this.enf = new Map(); this.anda = new Map(); this.caem = []; this.m4 = new T.Matrix4(); this.v = new T.Vector3(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.s = new T.Vector3(); this.cores = MONSTROS.map((M) => new T.Color(M.cor));
    const mm = new Massa(); mm.rolo(0, 0, 0, 0.075, 0.13, B, { eixo: "y", a: 10 }); this.marsh = cena.luz.faz(cena.inst(g(mm.geo()), g(cena.luz.massa({ claro: 0.12 })), 170, true), "massa"); this.voam = [];
  }
  /** Quadro de um clipe: [a, b, mistura]. */
  quadro(c, f, laco = true) { const C = CLIPES[c], x = laco ? (f - Math.floor(f)) * C.n : Math.min(C.n - 1.001, Math.max(0, f * (C.n - 1))), a = Math.floor(x); return [C.i + a, C.i + (laco ? (a + 1) % C.n : Math.min(C.n - 1, a + 1)), x - a]; }
  /** Onde está o meio da cabeça naquele quadro, no mundo. */
  cabeca(q, x, y, z, giro, e) { const F = this.F, o = [0, 0, 0]; for (let k = 0; k < 3; k++) for (const [f, w] of [[q[0], 1 - q[2]], [q[1], q[2]]]) { const b = f * 492 + 48 + k * 4; o[k] += w * (F[b] * RAIZ[0] + F[b + 1] * RAIZ[1] + F[b + 2] * RAIZ[2] + F[b + 3]); } const s = Math.sin(giro), c = Math.cos(giro); return [x + (c * o[0] + s * o[2]) * e, y + o[1] * e, z + (c * o[2] - s * o[0]) * e]; }
  poe(t, x, y, z, yaw, q, sem, cab, dor) {
    const M = MONSTROS[t], cam = this.cena.cam.position, perto = Math.hypot(x - cam.x, z - cam.z) < (this.cena.luz.qual ? 5 : 15); let L = this.malhas[perto ? 0 : 1]; if (L.n >= L.max) L = this.malhas[1]; if (L.n >= L.max) return; const i = L.n++, c = this.cores[t], A = L.at;
    A.iA.setXYZW(i, x, y, z, yaw + Math.PI); A.iB.setXYZW(i, M.e, q[0], q[1], q[2]); A.iC.setXYZW(i, RECEITA[M.doce], sem, cab, dor); A.iD.setXYZ(i, c.r, c.g, c.b);
  }
  enfeita(t, c, yaw, e, bal) { const f = ENFEITE[t]; if (!f) return; let b = this.enf.get(t); if (!b) { const m = new Massa(); f(m, MONSTROS[t].cor); b = { m: this.cena.luz.faz(this.cena.inst(this.g(m.geo()), this.cena.liso, 90), "massa"), q: 0 }; this.enf.set(t, b); } if (b.q >= 90) return; this.e.set(bal, yaw, 0, "YXZ"); this.m4.compose(this.v.set(...c), this.q.setFromEuler(this.e), this.s.setScalar(e)); b.m.setMatrixAt(b.q++, this.m4); }
  comeca() { for (const L of this.malhas) L.n = 0; for (const b of this.enf.values()) b.q = 0; this.vez = (this.vez ?? 0) + 1; }
  /** Um monstrinho de pé. Devolve a altura do topo da cabeça. */
  um(m, em) {
    const M = MONSTROS[m.t]; let a = this.anda.get(m.n); if (!a) { a = { f: (m.n * 0.37) % 1, x: m.x, z: m.z, v: M.vel, em, golpe: 0, dor: m.dor }; this.anda.set(m.n, a); } a.vez = this.vez; a.t = m.t; a.yaw = m.yaw; const d = Math.hypot(m.x - a.x, m.z - a.z), dt = Math.max(1, em - a.em); a.x = m.x; a.z = m.z; a.em = em;
    if (d < 1.5) a.v += ((d / dt) * 1000 - a.v) * Math.min(1, dt / 160); const corre = (a.corre = a.v / M.e > (a.corre ? 2.2 : 2.7)), C = CLIPES[corre ? "corre" : "anda"]; if (d < 1.5) a.f += d / (C.passo * M.e); a.golpe = m.morde ? a.golpe + dt / 1050 : 0;
    const q = m.morde ? this.quadro("golpe", a.golpe) : this.quadro(corre ? "corre" : "anda", M.voa ? em * 0.0004 + m.n : a.f), nasce = Math.min(1, (em - m.nasceu) / 400); let y = (nasce - 1) * 1.7 * M.e; if (M.voa) y += 0.75 + Math.sin(em * 0.002 + m.n) * 0.14; if (M.pula && !m.tonto && !m.morde) y += Math.abs(Math.sin(em * 0.0045 + m.n)) * 0.55; if (m.fundo) y = -1.62 * M.e + 0.32;
    const dor = Math.max(0, 1 - (em - (m.dor ?? -9999)) / 220); if (m.dor !== a.dor) { a.dor = m.dor; this.cena.espalha(m.x, 1.1 * M.e + y, m.z, CORES, 4, 2.2, 0.035, 500); } if (m.fundo && Math.random() < 0.12) this.cena.espalha(m.x, 0.1, m.z, ["#e8eef8", "#b9a48f"], 1, 1.6, 0.1, 420);
    const bal = m.tonto ? Math.sin(em * 0.02 + m.n) * 0.25 : 0; this.poe(m.t, m.x, y, m.z, m.yaw + bal, q, (m.n * 0.618) % 1, 1, dor); const c = this.cabeca(q, m.x, y, m.z, m.yaw + bal + Math.PI, M.e); a.cab = c; a.y = y; a.q = q; if (!m.fundo || m.t === 13) this.enfeita(m.t, c, m.yaw + bal, M.e * 1.36, -dor * 0.3); return c[1] + 0.42 * M.e;
  }
  /** Estourou: a cabeça vira marshmallow, o corpo tomba e derrete. */
  estoura(t, x, z, n, mais) {
    const M = MONSTROS[t], a = this.anda.get(n), c = a?.cab ?? [x, 1.5 * M.e, z], k = mais ? 22 : 13; if (a) { this.caem.push({ t, x: a.x, z: a.z, y: a.y, yaw: a.yaw, em: performance.now(), sem: (n * 0.618) % 1 }); if (this.caem.length > 24) this.caem.shift(); this.anda.delete(n); }
    this.pedacos(c, k, M.e, mais ? 1.35 : 1); this.cena.espalha(...c, CORES, 8, 3, 0.04, 700);
  }
  pedacos(c, n, e, forca = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, f = (0.8 + Math.random() * 2) * forca; if (this.voam.length >= 170) this.voam.shift(); this.voam.push({ x: c[0] + Math.cos(a) * 0.1, y: Math.max(0.1, c[1]), z: c[2] + Math.sin(a) * 0.1, vx: Math.cos(a) * f, vy: 1.6 + Math.random() * 3 * forca, vz: Math.sin(a) * f, r: Math.random() * 6, g: (Math.random() - 0.5) * 14, k: (0.7 + Math.random() * 0.8) * Math.max(0.7, e), c: ["#ffffff", "#ffd9e8", "#fff6ea", "#ffb8d2"][i % 4], t: 0, v: 2200 + Math.random() * 1200 }); } }
  acaba(em, dt) {
    this.caem = this.caem.filter((b) => em - b.em < 2150); for (const b of this.caem) { const t = em - b.em, de = Math.max(0, (t - 1150) / 1000), y = Math.max(0, b.y - (t / 1000) ** 2 * 5); this.poe(b.t, b.x, b.y > 0 ? y : 0, b.z, b.yaw, this.quadro("cai", t / 1250, false), b.sem, 0, -Math.min(0.999, de)); }
    const s = Math.min(0.05, dt / 1000), c = new T.Color(); let n = 0; this.voam = this.voam.filter((p) => (p.t += dt) < p.v); for (const p of this.voam) { p.vy -= 9.8 * s; p.x += p.vx * s; p.y += p.vy * s; p.z += p.vz * s; const ch = 0.06 * p.k; if (p.y < ch) { p.y = ch; p.vy = Math.abs(p.vy) < 0.6 ? 0 : -p.vy * 0.48; p.vx *= 0.7; p.vz *= 0.7; p.g *= 0.6; } p.r += p.g * s; const am = p.y <= ch + 0.01 ? 0.85 : 1, k = p.k * Math.min(1, (p.v - p.t) / 350); this.e.set(p.r, p.r * 0.7, 1.2); this.m4.compose(this.v.set(p.x, p.y, p.z), this.q.setFromEuler(this.e), this.s.set(k, k * am, k)); this.marsh.setMatrixAt(n, this.m4); this.marsh.setColorAt(n++, c.set(p.c)); }
    this.marsh.count = n; this.marsh.visible = n > 0; this.marsh.instanceMatrix.needsUpdate = true; this.marsh.instanceColor.needsUpdate = true;
    for (const L of this.malhas) { L.G.instanceCount = L.n; L.m.visible = L.n > 0; for (const a of Object.values(L.at)) a.needsUpdate = true; } for (const b of this.enf.values()) { b.m.count = b.q; b.m.visible = b.q > 0; b.m.instanceMatrix.needsUpdate = true; } for (const [n2, a] of this.anda) if (this.vez - a.vez > 120) this.anda.delete(n2);
  }
}
