// O gelo em 3D. Só desenha: recebe o jogo do motor e mostra. Uma malha por peça de gelo; bonecos, bolas e marcas são cópias da mesma malha: 25 a 60 chamadas de desenho.
// O jeito de desenhar (cópias, figurinhas no chão, câmera) veio do Último de Pé (ultimo/cena.js).
import * as T from "../../comum/tres/three.min.js?v=2917761bb5";
import { corpo, extra, membro, rosto } from "../ultimo/temas.js?v=2917761bb5";
import { altura, AVISO, CORPO, encolhe, falta, firme, meio, O, planta, pose, raioDe, vento } from "./motor.js?v=2917761bb5";
import { ARENAS, H } from "./arenas.js?v=2917761bb5";
import { bonecoDeNeve, enfeites, TEMAS } from "./temas.js?v=2917761bb5";

/** Do bom para o fraco: nitidez, enfeites em volta, flocos e bolinhas no ar, rastro na neve. */
export const NIVEIS = [{ dpr: 2, volta: true, po: 90, floco: 50, rastro: true }, { dpr: 1.5, volta: true, po: 60, floco: 34, rastro: true }, { dpr: 1.1, volta: true, po: 36, floco: 18, rastro: true }, { dpr: 0.85, volta: false, po: 18, floco: 0, rastro: false }, { dpr: 0.65, volta: false, po: 0, floco: 0, rastro: false }];
const cor = (c) => new T.Color(c), cache = new Map(), tom = (c) => { let r = cache.get(c); if (!r) cache.set(c, r = cor(c)); return r; }, BRANCO = cor("#ffffff");

/** O contorno da peça nas contas dela: [x, z] e, nas fatias, a fila de fora e a de dentro. */
function contorno(q) {
  const r = [], a = q.a * 0.988, b = q.b * 0.988;
  if (q.f === 0) { const k = 0.28; for (const [sx, sz, g] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i < 4; i++) { const t = (g + i / 3) * (Math.PI / 2); r.push([sx * (a - k) + Math.cos(t) * k, sz * (b - k) + Math.sin(t) * k]); } }
  else if (q.f === 1) { const R = a / 0.8660254; for (let i = 0; i < 6; i++) for (const d of [-0.09, 0.09]) { const u = (i + 0.5) * (Math.PI / 3) + d; r.push([Math.cos(u) * R * 0.97, Math.sin(u) * R * 0.97]); } }
  else if (q.f === 2) for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2; r.push([Math.cos(t) * a, Math.sin(t) * a]); }
  else { const n = 8, m = Math.atan(q.h), d = (R) => m - 0.035 / R * 1.4; for (let i = 0; i <= n; i++) { const t = d(q.b) * (-1 + (2 * i) / n); r.push([Math.cos(t) * (q.b - 0.03), Math.sin(t) * (q.b - 0.03)]); } for (let i = n; i >= 0; i--) { const t = d(q.a) * (-1 + (2 * i) / n); r.push([Math.cos(t) * (q.a + 0.03), Math.sin(t) * (q.a + 0.03)]); } }
  return r;
}
function gelo(P, q, tema) {
  const fora = contorno(q), n = fora.length, pos = [], nor = [], tint = [], topo = tom(tema.piso[q.t % 2]), lado = tom(tema.lado), fundo = tom(tema.fundo), claro = topo.clone().lerp(BRANCO, 0.45);
  const N = fora.map((_, i) => { const a = fora[(i + n - 1) % n], b = fora[(i + 1) % n], x = b[1] - a[1], z = a[0] - b[0], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }), rec = (d) => fora.map(([x, z], i) => [x - N[i][0] * d, z - N[i][1] * d]), y = (x, z) => altura(P, q.x + x * q.c - z * q.s, q.z + x * q.s + z * q.c).y;
  const A = rec(0.14), B = fora, C = rec(0.34), ponto = (p, dy, m, c) => ({ p: [p[0], y(p[0], p[1]) + dy, p[1]], m, c });
  const tri = (a, b, c) => { const u = [0, 1, 2].map((k) => b.p[k] - a.p[k]), v = [0, 1, 2].map((k) => c.p[k] - a.p[k]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = w[0] * a.m[0] + w[1] * a.m[1] + w[2] * a.m[2]; for (const o of s >= 0 ? [a, b, c] : [a, c, b]) { pos.push(...o.p); nor.push(...o.m); tint.push(o.c.r, o.c.g, o.c.b); } };
  altura(P, q.x + (q.mx || 0) * q.c, q.z + (q.mx || 0) * q.s); const g = [H.gx * q.c + H.gz * q.s, H.gz * q.c - H.gx * q.s], l = Math.hypot(1, g[0], g[1]), U = [-g[0] / l, 1 / l, -g[1] / l];
  if (q.f === 3) { const m = n / 2; for (let i = 0; i < m - 1; i++) { const a = ponto(A[i], 0, U, claro), b = ponto(A[i + 1], 0, U, claro), c = ponto(A[n - 1 - i], 0, U, topo), d = ponto(A[n - 2 - i], 0, U, topo); tri(a, b, d); tri(a, d, c); } }
  else for (let i = 0; i < n; i++) tri(ponto([0, 0], 0, U, topo), ponto(A[i], 0, U, claro), ponto(A[(i + 1) % n], 0, U, claro));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, M = (k, h) => { const v = [N[k][0], h, N[k][1]], q2 = Math.hypot(...v); return v.map((e) => e / q2); }, faixa = (R, dy, S, ey, h1, h2, c1, c2) => { const a = ponto(R[i], dy, M(i, h1), c1), b = ponto(R[j], dy, M(j, h1), c1), c = ponto(S[i], ey, M(i, h2), c2), d = ponto(S[j], ey, M(j, h2), c2); tri(a, b, d); tri(a, d, c); }; faixa(A, 0, B, -0.12, 3, 0.8, BRANCO, claro); faixa(B, -0.12, B, -0.5, 0.2, 0, lado, lado); faixa(B, -0.5, C, -1.7, 0, -0.3, lado, fundo); }
  const r = new T.BufferGeometry(); r.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); r.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); r.setAttribute("color", new T.Float32BufferAttribute(tint, 3)); return r;
}
/** Bola de neve: redonda com calombos e manchinhas, para dar para ver que está rolando. */
function neve() { const g = new T.SphereGeometry(1, 20, 14), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.sin(x * 7 + z * 3) * Math.sin(y * 6 - x * 2) * Math.cos(z * 6 + y * 3), k = 1 + r * 0.05, t = r < -0.22 ? 0.74 : r > 0.3 ? 1.06 : 0.97; p.setXYZ(i, x * k, y * k, z * k); c.set([t * 0.97, t, t * 1.03], i * 3); } g.setAttribute("color", new T.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }

// ---------- as figurinhas no chão, numa folha só ----------
const CELULA = { sombra: 0, anel: 1, seta: 2, alvo: 3, racha: 4, rastro: 5, ponta: 6 };
function folha() {
  const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"), em = (k, f) => { x.save(); x.beginPath(); x.rect((k % 4) * 128, Math.floor(k / 4) * 128, 128, 128); x.clip(); x.translate((k % 4) * 128 + 64, Math.floor(k / 4) * 128 + 64); f(); x.restore(); }, mancha = (a, m) => { const g = x.createRadialGradient(0, 0, 6, 0, 0, 62); g.addColorStop(0, a); g.addColorStop(0.6, m); g.addColorStop(1, a.slice(0, 7) + "00"); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); };
  em(0, () => mancha("#0b1c40c0", "#0b1c4066")); em(5, () => mancha("#ffffffff", "#ffffffb0")); em(1, () => { x.beginPath(); x.arc(0, 0, 50, 0, 7); x.lineWidth = 11; x.strokeStyle = "#fff"; x.stroke(); });
  em(2, () => { x.beginPath(); for (const [a, b] of [[-40, -14], [4, -14], [4, -38], [46, 0], [4, 38], [4, 14], [-40, 14]]) x.lineTo(a, b); x.closePath(); x.lineJoin = "round"; x.lineWidth = 9; x.strokeStyle = "#24345f"; x.stroke(); x.fillStyle = "#fff"; x.fill(); });
  em(3, () => { for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(0, 0, 50, (i / 12) * 6.283, ((i + 1.03) / 12) * 6.283); x.lineWidth = 13; x.strokeStyle = i % 2 ? "#fff" : "#ff5a4f"; x.stroke(); } x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fillStyle = "#ff5a4f"; x.fill(); });
  em(4, () => { x.strokeStyle = "#23406e"; x.lineCap = x.lineJoin = "round"; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + r() * 0.5; let u = Math.cos(a) * 4, v = Math.sin(a) * 4; x.beginPath(); x.moveTo(u, v); for (let d = 0; d < 4; d++) { const b = a + (r() - 0.5) * 1.2; u += Math.cos(b) * 14; v += Math.sin(b) * 14; x.lineTo(u, v); if (d === 1) { x.lineTo(u + Math.cos(b + 1) * 11, v + Math.sin(b + 1) * 11); x.moveTo(u, v); } } x.lineWidth = 5; x.stroke(); } });
  em(6, () => { x.beginPath(); x.moveTo(-24, -44); x.lineTo(28, 0); x.lineTo(-24, 44); x.lineCap = x.lineJoin = "round"; x.lineWidth = 30; x.strokeStyle = "#24345f"; x.stroke(); x.lineWidth = 18; x.strokeStyle = "#fff"; x.stroke(); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function mar() { const g = new T.RingGeometry(0, 95, 48, 24), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), k = 1.15 - Math.min(0.42, r / 70) + (Math.round(r / 3.96) % 2 ? 0.07 : 0); c.set([k, k, k], i * 3); } g.setAttribute("color", new T.BufferAttribute(c, 3)); return g.rotateX(-Math.PI / 2); }

/** Muitas cópias da mesma malha: só o que foi posto neste quadro aparece. */
class Bando {
  constructor(geo, mat, max, ordem = 0) { this.m = new T.InstancedMesh(geo, mat, max); this.m.setColorAt(0, BRANCO); this.m.frustumCulled = false; this.m.renderOrder = ordem; this.a = this.m.instanceMatrix.array; this.c = this.m.instanceColor.array; this.max = max; this.n = 0; }
  zera() { this.n = 0; }
  poe(x, y, z, c, s, ex, ey, ez, cor3, tx = 0, tz = 0, k = 1) { if (this.n >= this.max) return -1; const i = this.n++, a = this.a, o = i * 16; a[o] = c * ex; a[o + 1] = (tx * c + tz * s) * ex; a[o + 2] = s * ex; a[o + 3] = 0; a[o + 4] = -tx * ey; a[o + 5] = ey; a[o + 6] = -tz * ey; a[o + 7] = 0; a[o + 8] = -s * ez; a[o + 9] = (tz * c - tx * s) * ez; a[o + 10] = c * ez; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; this.pinta(i, cor3, k); return i; }
  /** Rolando para a frente (fx, fz), já tendo rolado `g`. */
  rola(x, y, z, fx, fz, g, e, cor3) { if (this.n >= this.max) return; const i = this.n++, a = this.a, o = i * 16, c = Math.cos(g) * e, s = Math.sin(g) * e; a[o] = fz * e; a[o + 1] = 0; a[o + 2] = -fx * e; a[o + 3] = 0; a[o + 4] = fx * s; a[o + 5] = c; a[o + 6] = fz * s; a[o + 7] = 0; a[o + 8] = fx * c; a[o + 9] = -s; a[o + 10] = fz * c; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; this.pinta(i, cor3, 1); }
  pinta(i, c, k) { const q = i * 3; this.c[q] = c.r * k; this.c[q + 1] = c.g * k; this.c[q + 2] = c.b * k; }
  manda() { const { m, n } = this; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  solta() { this.m.geometry.dispose(); this.m.dispose(); }
}

export class Cena {
  constructor(tela, { palco = false, nivel = 0 } = {}) {
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: "high-performance" }); this.palco = palco; this.nivel = nivel; this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(46, 1, 0.5, 220); this.alvo = new T.Vector3(); this.dist = 14; this.pulou = true; this.treme = 0;
    this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 1.9); this.sol = new T.DirectionalLight(0xfff4e0, 1.9); this.sol.position.set(-6, 12, 7); this.cena.add(this.hemi, this.sol);
    this.mat = new T.MeshLambertMaterial({ vertexColors: true }); this.matAviso = new T.MeshLambertMaterial({ vertexColors: true }); this.fig = folha();
    this.matFig = new T.ShaderMaterial({ uniforms: { uF: { value: this.fig } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: "attribute vec2 cel; varying vec2 vU; varying vec3 vC; varying float vA; void main() { float k = floor(cel.x); vU = (vec2(mod(k, 4.), 3. - floor(k / 4.)) + mix(vec2(.02), vec2(.98), uv)) / 4.; vC = instanceColor; vA = cel.y; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }", fragmentShader: "uniform sampler2D uF; varying vec2 vU; varying vec3 vC; varying float vA; void main() { vec4 t = texture2D(uF, vU); if (t.a * vA < .02) discard; gl_FragColor = vec4(t.rgb * vC, t.a * vA); \n#include <colorspace_fragment>\n }" });
    const chato = new T.PlaneGeometry(1, 1); chato.rotateX(-Math.PI / 2); this.figs = this.bando(chato, this.matFig, 420, 5); this.cel = new T.InstancedBufferAttribute(new Float32Array(840), 2).setUsage(T.DynamicDrawUsage); chato.setAttribute("cel", this.cel);
    this.corpos = this.bando(corpo(), this.mat, 20); this.rostos = this.bando(rosto(), this.mat, 20); this.membros = this.bando(membro(), this.mat, 80); this.bolas = this.bando(neve(), this.mat, 160); this.po = this.bando(membro(), this.mat, 150); this.guardas = this.bando(bonecoDeNeve(), this.mat, 8);
    this.bandos = [this.figs, this.corpos, this.rostos, this.membros, this.bolas, this.po, this.guardas];
    const ceu = new T.SphereGeometry(100, 24, 12); ceu.setAttribute("color", new T.BufferAttribute(new Float32Array(ceu.attributes.position.count * 3), 3)); this.ceu = new T.Mesh(ceu, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, depthWrite: false })); this.ceu.renderOrder = -9; this.ceu.frustumCulled = false; this.cena.add(this.ceu);
    this.mar = new T.Mesh(mar(), new T.MeshLambertMaterial({ vertexColors: true })); this.mar.position.y = -4.6; this.cena.add(this.mar);
    this.flocos = Array.from({ length: 50 }, (_, i) => [Math.random() * 16 - 8, Math.random() * 9, Math.random() * 16 - 8, 0.6 + Math.random(), i]);
    this.pisos = []; this.gente = []; this.poeira = []; this.rastros = []; this.w = null; this.medir(tela.clientWidth || 300, tela.clientHeight || 300);
  }
  bando(g, m, max, ordem) { const b = new Bando(g, m, max, ordem); this.cena.add(b.m); return b; }
  medir(l, a) { this.larg = Math.max(2, l); this.alto = Math.max(2, a); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr)); this.r.setSize(this.larg, this.alto, false); this.cam.aspect = this.larg / this.alto; this.cam.updateProjectionMatrix(); this.pulou = true; }
  baixar() { if (this.nivel >= NIVEIS.length - 1) return false; this.nivel++; this.medir(this.larg, this.alto); if (this.volta) this.volta.visible = NIVEIS[this.nivel].volta; return true; }

  /** Quem joga: a cor e o boneco de cada um, e o nome de quem é pessoa. */
  turma(gente) {
    for (const g of this.gente) { this.cena.remove(g.extra); g.extra.geometry.dispose(); if (g.nome) { this.cena.remove(g.nome); g.nome.material.map.dispose(); g.nome.material.dispose(); } }
    this.gente = gente.map((g, i) => {
      const e = new T.Mesh(extra(g.boneco), this.mat); e.frustumCulled = false; e.matrixAutoUpdate = false; this.cena.add(e); let nome = null;
      if (g.nome) { const c = document.createElement("canvas"); let x = c.getContext("2d"); const f = "800 44px Baloo, sans-serif"; x.font = f; c.width = Math.ceil(x.measureText(g.nome).width) + 28; c.height = 62; x = c.getContext("2d"); x.font = f; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 11; x.strokeStyle = "#1c2850"; x.strokeText(g.nome, c.width / 2, 34); x.fillStyle = "#fff"; x.fillText(g.nome, c.width / 2, 34); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; nome = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); nome.razao = c.width / c.height; nome.renderOrder = 9; this.cena.add(nome); }
      const c3 = cor(g.cor); return { cor: c3, bola: BRANCO.clone().lerp(c3, 0.3), extra: e, nome, giro: 0, passo: i, y: 0, fx: 0, fz: 1, b: 0, rx: 0, rz: 0, incha: 0 };
    });
  }
  /** Monta uma arena nova. */
  arena(w) {
    this.w = w; const A = ARENAS[w.cfg.arena], P = planta(w.cfg), tema = TEMAS[A.tema]; this.A = A; for (const p of this.pisos) { this.cena.remove(p); p.geometry.dispose(); }
    this.pisos = P.p.map((q) => { const m = new T.Mesh(gelo(P, q, tema), this.mat); m.frustumCulled = true; this.cena.add(m); return m; }); this.foi = new Float64Array(P.n).fill(-1); this.estava = new Uint8Array(P.n).fill(1);
    if (this.volta) { this.cena.remove(this.volta); this.volta.geometry.dispose(); } this.volta = new T.Mesh(enfeites(A.tema, P.raio), this.mat); this.volta.frustumCulled = false; this.volta.visible = NIVEIS[this.nivel].volta; this.cena.add(this.volta);
    const [alto, perto] = tema.ceu.map(tom), p = this.ceu.geometry.attributes.position, c = this.ceu.geometry.attributes.color; for (let i = 0; i < p.count; i++) { const f = Math.max(0, Math.min(1, p.getY(i) / 70 + 0.25)); c.setXYZ(i, perto.r + (alto.r - perto.r) * f, perto.g + (alto.g - perto.g) * f, perto.b + (alto.b - perto.b) * f); } c.needsUpdate = true;
    this.hemi.color.set(tema.luz[0]); this.hemi.groundColor.set(tema.luz[1]); this.sol.color.set(tema.sol); this.mar.material.color.set(tema.mar); this.poeira = []; this.rastros = []; this.pulou = true; for (const g of this.gente) { g.y = 0; g.b = 0; }
  }
  decal(cel, x, y, z, ex, ez, c = 1, s = 0, cor3 = BRANCO, alfa = 1, tx = 0, tz = 0) { const i = this.figs.poe(x, y + 0.014, z, c, s, ex, 1, ez, cor3, tx, tz); if (i >= 0) { this.cel.array[i * 2] = cel; this.cel.array[i * 2 + 1] = alfa; } }
  estoura(x, y, z, cor3, n, forca = 3, tam = 1) { const max = NIVEIS[this.nivel].po; for (let i = 0; i < n && this.poeira.length < max; i++) { const a = Math.random() * 6.28, v = forca * (0.4 + Math.random() * 0.6); this.poeira.push({ x, y, z, vx: Math.cos(a) * v, vy: forca * (0.5 + Math.random() * 0.8), vz: Math.sin(a) * v, t: 0, d: 0.45 + Math.random() * 0.35, c: cor3, e: tam * (0.5 + Math.random() * 0.8) }); } }

  /** Um quadro. pos: onde cada um aparece; frac: entre um passo e outro; dt em segundos; eu: o meu número (-1 na TV). */
  quadro({ w, pos, frac, dt, tempo, eu, mostrando = false }) {
    if (!this.w || w.cfg !== this.w.cfg) this.arena(w); this.w = w; dt = Math.min(0.1, dt); for (const b of this.bandos) b.zera(); const t = w.t - 1 + frac;
    this.piso(w, t, tempo); this.marcas(w, tempo); this.bonecos(w, pos, dt, tempo, eu); this.voam(w, frac, tempo); this.ar(dt, tempo);
    this.cel.needsUpdate = true; for (const b of this.bandos) b.manda(); this.camera(w, pos, dt, eu, mostrando, tempo); this.r.render(this.cena, this.cam);
  }
  piso(w, t, tempo) {
    const { P } = w, pulso = 0.5 + 0.5 * Math.sin(tempo * 9); this.matAviso.color.setRGB(1, 0.62 + 0.3 * pulso, 0.52 + 0.34 * pulso);
    for (let k = 0; k < P.n; k++) {
      const m = this.pisos[k], q = P.p[k], ok = firme(P, k, w.t); if (ok !== !!this.estava[k]) { this.estava[k] = +ok; this.foi[k] = ok ? -1 : tempo; }
      if (!ok) { const f = tempo - this.foi[k]; m.visible = this.foi[k] >= 0 && f < 1; if (m.visible) { m.position.y = -7 * f * f; m.rotation.x = f * 0.3 * ((k % 3) - 1); } continue; }
      m.visible = true; m.rotation.x = 0; pose(q, t); const f = falta(P, k, w.t), avisa = f <= AVISO, s = avisa ? 0.03 + 0.04 * (1 - Math.max(0, f) / AVISO) : 0, e = encolhe(q, t); m.position.set(O.x + Math.sin(tempo * 43 + k) * s, (avisa ? -0.06 : 0) - (q.ponte ? 0.035 : 0), O.z + Math.cos(tempo * 39 + k * 2) * s); m.rotation.y = -Math.atan2(O.s, O.c); m.scale.set(e, 1, e); m.material = avisa ? this.matAviso : this.mat;
      if (avisa || q.enc && t > q.enc) { meio(P, k, t); const x = O.x, z = O.z, h = altura(P, x, z), l = Math.min(3.4, (q.f === 3 ? q.b - q.a : q.a * 2) * 0.9) * e; this.decal(CELULA.racha, x, h.y - (avisa ? 0.05 : 0), z, l, l, 1, 0, BRANCO, avisa ? 0.95 : 0.6, h.gx, h.gz); }
    }
    for (const s of P.postes) if (firme(P, s.k, w.t)) { const a = Math.atan2(-s.x, -s.z); this.guardas.poe(s.x, altura(P, s.x, s.z).y, s.z, Math.cos(a), -Math.sin(a), 1, 1, 1, BRANCO); this.decal(CELULA.sombra, s.x, 0, s.z, 2.1, 2.1); }
    if (P.A.alt) for (let i = 0; i < P.n; i++) { if (!firme(P, i, w.t)) continue; meio(P, i, t); const h = altura(P, O.x, O.z), l = Math.hypot(h.gx, h.gz), f = (tempo * 0.5 + (i % 3) / 3) % 1; if (l > 0.01) this.decal(CELULA.ponta, O.x - (h.gx / l) * (f - 0.5), altura(P, O.x - (h.gx / l) * (f - 0.5), O.z - (h.gz / l) * (f - 0.5)).y, O.z - (h.gz / l) * (f - 0.5), 0.8, 0.8, -h.gx / l, -h.gz / l, tom("#8fc4ee"), 0.5 * Math.sin(f * Math.PI), h.gx, h.gz);} // para que lado o gelo desce
    const V = vento(P, w.t); if (V) { const R = P.raio, ida = (tempo * (V.aviso ? 1.2 : 5)) % 2.6; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const u = i * 2.6 + ida, v = j * 2.6, x = V.x * u - V.z * v, z = V.z * u + V.x * v; if (x * x + z * z < R * R && this.temGelo(w, x, z)) this.decal(CELULA.seta, x, 0, z, 1.1, 1.1, V.x, V.z, tom("#5fb4ff"), V.aviso ? 0.3 + 0.35 * pulso : 0.85); } if (!V.aviso && Math.random() < 0.7 && this.poeira.length < NIVEIS[this.nivel].po) this.poeira.push({ x: (Math.random() * 2 - 1) * R - V.x * 4, y: 0.4 + Math.random() * 2, z: (Math.random() * 2 - 1) * R - V.z * 4, vx: V.x * 11, vy: 0, vz: V.z * 11, t: 0, d: 0.8, c: BRANCO, e: 0.9, g: 0 }); }
  }
  temGelo(w, x, z) { for (let k = 0; k < w.P.n; k++) if (firme(w.P, k, w.t)) { const q = w.P.p[k]; if (Math.abs(x - q.x) < q.a && Math.abs(z - q.z) < q.b) return true; } return false; }
  /** O rastro que cada bola deixa na neve. */
  marcas(w, tempo) { if (!NIVEIS[this.nivel].rastro) return; const R = this.rastros; while (R.length && (tempo - R[0].t > 2.2 || R.length > 170)) R.shift(); for (const r of R) { const h = altura(w.P, r.x, r.z); this.decal(CELULA.rastro, r.x, h.y - 0.004, r.z, r.r, r.r, 1, 0, r.c, 0.17 * (1 - (tempo - r.t) / 2.2), h.gx, h.gz); } }
  bonecos(w, pos, dt, tempo, eu) {
    const { P } = w, m = this.palco ? 1.2 : 1;
    for (const [i, g] of this.gente.entries()) {
      const j = w.j[i]; g.extra.visible = false; if (g.nome) g.nome.visible = false; if (!j) continue; const q = pos[i], k = Math.min(1, dt * 16); g.fx += (j.fx - g.fx) * k; g.fz += (j.fz - g.fz) * k; const l = Math.hypot(g.fx, g.fz) || 1, s = g.fx / l, c = g.fz / l, C3 = g.cor, R = (x, y, z) => [q.x + x * c + z * s, y, q.z - x * s + z * c]; // para a frente do boneco: (s, c)
      if (j.vivo === 0) { // virou nuvem de neve
        const base = 4.4; g.y += (base - g.y) * Math.min(1, dt * 2.5); const y = g.y + Math.sin(tempo * 1.8 + i) * 0.12, pronta = w.passo >= j.em && !w.fimEm; for (const [x, yy, z, e] of [[0, 0, 0, 0.5], [0.45, -0.08, 0, 0.34], [-0.45, -0.1, 0, 0.36], [0.12, 0.24, -0.08, 0.36]]) { const v = R(x, y + yy, z); this.bolas.poe(v[0], v[1], v[2], 1, 0, e, e * 0.82, e, BRANCO); } const v = R(0, y - 0.3, 0); this.bolas.poe(v[0], v[1], v[2], 1, 0, 0.42, 0.16, 0.42, C3); this.rostos.poe(...R(0, y - 0.7, 0.14), c, -s, 1.05, 1.05, 1.05, BRANCO);
        if (eu === i || this.palco) { const h = altura(P, q.x, q.z); this.decal(eu === i && pronta ? CELULA.alvo : CELULA.anel, q.x, h.y, q.z, eu === i ? 3 : 1.4, eu === i ? 3 : 1.4, 1, 0, eu === i ? BRANCO : C3, pronta ? 0.8 : 0.3, h.gx, h.gz); } if (g.nome) this.nome(g, q.x, y + 0.75, q.z, i === eu); g.b = 0; continue;
      }
      if (j.vivo === 2 && q.y < -5) continue; g.y = q.y; const h = altura(P, q.x, q.z), hy = h.y, gx = h.gx, gz = h.gz;
      const v = Math.hypot(j.vx, j.vz), anda = j.c & 31 && !j.to; g.passo += v * dt * (anda ? 2.4 : 0.4); const tonto = j.to > 0, bal = anda ? Math.abs(Math.sin(g.passo)) * 0.07 : 0, y = q.y + bal, tx = tonto ? -j.vx * 0.03 + Math.sin(tempo * 20) * 0.06 : -s * 0.12 * Math.min(1, v / 4), tz = tonto ? -j.vz * 0.03 + Math.cos(tempo * 17) * 0.06 : -c * 0.12 * Math.min(1, v / 4);
      const pisca = j.prot > 0 ? 1.15 + 0.25 * Math.sin(tempo * 12) : 1; this.corpos.poe(q.x, y, q.z, c, -s, m, m, m, C3, tx, tz, pisca); this.rostos.poe(q.x, y, q.z, c, -s, m, m, m, BRANCO, tx, tz);
      const x3 = g.extra; x3.visible = true; x3.matrix.set(c * m, -tx * m, s * m, q.x, (tx * c - tz * s) * m, m, (tz * c + tx * s) * m, y, -s * m, -tz * m, c * m, q.z, 0, 0, 0, 1); x3.matrixWorldNeedsUpdate = true;
      g.b += (j.b - g.b) * Math.min(1, dt * (j.b < g.b ? 30 : 14)); const tem = j.b > 0.02, r = raioDe(g.b), f = anda ? Math.sin(g.passo) : 0;
      for (const o of [-1, 1]) { const pe = R(o * 0.17 * m, y + (0.08 + Math.max(0, f * o) * 0.12) * m, f * o * 0.22 * m); this.membros.poe(pe[0], pe[1], pe[2], c, -s, 1.1 * m, 0.8 * m, 1.4 * m, C3, 0, 0, 0.72); const festa = w.fimEm && j.vivo === 1, ma = tonto || festa || j.vivo === 2 ? R(o * 0.48 * m, y + (0.85 + Math.sin(tempo * 15 + o) * 0.12) * m, 0.05) : tem ? R(o * 0.27 * m, y + 0.5 * m, 0.4 * m) : R(o * 0.44 * m, y + 0.36 * m, -f * o * 0.2 * m); this.membros.poe(ma[0], ma[1], ma[2], c, -s, m, m, m, C3, 0, 0, 0.86); }
      if (j.vivo !== 1) continue; this.decal(CELULA.sombra, q.x, hy, q.z, 1.15 * m, 1.15 * m, 1, 0, BRANCO, 0.75, gx, gz);
      if (tem) {
        const d = CORPO + r, x = q.x + s * d, z = q.z + c * d, a = altura(P, x, z), ay = a.y, ax = a.gx, az = a.gz; this.bolas.rola(x, q.y + (ay - hy) + r * 0.96, z, s, c, j.gira, r, g.bola); this.decal(CELULA.sombra, x, ay, z, r * 2.5, r * 2.5, 1, 0, BRANCO, 0.8, ax, az);
        if (NIVEIS[this.nivel].rastro && (x - g.rx) ** 2 + (z - g.rz) ** 2 > 0.16) { g.rx = x; g.rz = z; this.rastros.push({ x, z, r: r * 1.9, t: tempo, c: tom("#6fa8dc") }); }
        if (i === eu) for (let n = 0; n < 3; n++) { const e = d + r + 0.45 + n * 0.62 + ((tempo * 0.8) % 1) * 0.2, X = q.x + s * e, Z = q.z + c * e, p = altura(P, X, Z); this.decal(CELULA.ponta, X, p.y, Z, 0.5 + j.b * 0.35, 0.5 + j.b * 0.35, s, c, C3, 0.95 - n * 0.25, p.gx, p.gz); } // para onde vai o tiro
      }
      if (i === eu) this.decal(CELULA.anel, q.x, hy + 0.004, q.z, 1.3, 1.3, 1, 0, C3, 0.95, gx, gz); if (g.nome) this.nome(g, q.x, y + 1.6 * m, q.z, i === eu);
    }
  }
  /** As bolas soltas. */
  voam(w, frac) {
    for (const b of w.b) {
      const f = (frac - 1) / 30, x = b.x + b.vx * f, y = b.y + b.vy * f, z = b.z + b.vz * f, dono = b.d < 0 ? -b.d - 1 : b.d, g = this.gente[dono], r = raioDe(b.b); if (!g) continue; const h = altura(w.P, x, z);
      if (b.t === 1) { this.bolas.poe(x, y, z, 1, 0, 0.45, 0.45, 0.45, g.bola); this.decal(CELULA.alvo, x, h.y, z, 3, 3, 1, 0, BRANCO, 0.9, h.gx, h.gz); continue; }
      const v = Math.hypot(b.vx, b.vz) || 1; this.bolas.rola(x, y + r * 0.96, z, b.vx / v, b.vz / v, (b.v * v) / 30 / r, r, g.bola); if (b.t === 0 && !b.ar) this.decal(CELULA.sombra, x, h.y, z, r * 2.5, r * 2.5, 1, 0, BRANCO, 0.8, h.gx, h.gz); if (b.t === 0 && Math.random() < 0.6) this.estoura(x, y + 0.15, z, BRANCO, 1, 1.2, 0.8);
    }
  }
  nome(g, x, y, z, eu) { const n = g.nome, e = this.dist * (this.palco ? 0.05 : 20 / this.alto) * (eu && !this.palco ? 0 : 1); /* no aparelho, sempre uns 24 pontos de altura, em pé ou deitado */ if (!e) return; n.visible = true; n.position.set(x, y, z); n.scale.set(e * n.razao, e, 1); }
  ar(dt, tempo) {
    for (let i = this.poeira.length - 1; i >= 0; i--) { const q = this.poeira[i]; q.t += dt; if (q.t >= q.d) { this.poeira.splice(i, 1); continue; } q.vy -= (q.g ?? 12) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const e = q.e * (1 - q.t / q.d); this.po.poe(q.x, q.y, q.z, 1, 0, e, e, e, q.c); }
    const a = this.alvo, L = this.palco ? 26 : 16; for (let i = 0; i < NIVEIS[this.nivel].floco; i++) { const f = this.flocos[i], g = (v, c) => c + ((((v * L) / 16 - c) % L) + L) % L - L / 2; this.po.poe(g(f[0] + Math.sin(tempo * 0.7 + f[4]) * 0.5, a.x), 8 - ((tempo * f[3] * 1.2 + f[1]) % 9), g(f[2], a.z), 1, 0, 0.32, 0.32, 0.32, BRANCO); }
  }
  camera(w, pos, dt, eu, mostrando, tempo) {
    const { cam, alvo } = this, P = w.P, vf = Math.tan((cam.fov * Math.PI) / 360), hf = vf * cam.aspect, ang = 0.95; let x = 0, y = 0, z = 0, d;
    if (eu >= 0 && !mostrando) { const j = w.j[eu], q = pos[eu]; d = Math.max(4.9 / hf, 5.2 / vf) * (1 + 0.16 * (j.vivo === 1 ? j.b : 0)); if (j.vivo === 1) { x = q.x * 0.95 + j.fx * 0.9; z = q.z * 0.95 + j.fz * 0.9 - 0.2; y = altura(P, q.x, q.z).y; } else if (j.vivo === 0) { x = q.x * 0.9; z = q.z * 0.9; d *= 1.3; y = 0.6; } else { x = alvo.x; y = alvo.y; z = alvo.z; } }
    else { d = Math.max((P.raio + 0.7) / hf, ((P.raio + 0.6) * Math.sin(ang) + 0.9) / vf) * 1.02 + P.raio * 0.24; z = 0.8; if (mostrando && !this.palco) x = Math.sin(tempo * 0.3) * 1.5; }
    const f = this.pulou ? 1 : Math.min(1, dt * 5), fd = this.pulou ? 1 : Math.min(1, dt * 2.5); alvo.x += (x - alvo.x) * f; alvo.z += (z - alvo.z) * f; alvo.y += (y - alvo.y) * f; this.dist += (d - this.dist) * fd; this.pulou = false; this.treme = Math.max(0, this.treme - dt * 2.5); const s = this.treme * this.treme * 0.22;
    cam.position.set(alvo.x + Math.sin(tempo * 51) * s, alvo.y + Math.sin(ang) * this.dist, alvo.z + Math.cos(ang) * this.dist + Math.cos(tempo * 47) * s); cam.lookAt(alvo.x, alvo.y, alvo.z); this.ceu.position.copy(cam.position);
  }
  soltar() { for (const p of this.pisos) p.geometry.dispose(); this.turma([]); for (const b of this.bandos) b.solta(); for (const m of [this.volta, this.ceu, this.mar]) m?.geometry.dispose(); for (const m of [this.ceu.material, this.mar.material, this.mat, this.matAviso, this.matFig, this.fig]) m.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
