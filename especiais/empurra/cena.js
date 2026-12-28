// A plataforma em 3D. Só desenha: recebe o jogo do motor e mostra. Uma malha por pedaço do chão; bonecos, bumerangues, boias e marcas são cópias da mesma malha.
// O jeito de desenhar (pedaços, cópias, figurinhas no chão, câmera) veio do Bola de Neve (neve/cena.js).
import * as T from "../../comum/tres/three.min.js?v=2917761bb5";
import { corpo, extra, membro, rosto } from "../ultimo/temas.js?v=2917761bb5";
import { AGUA, AVISO, encolhe, falta, firme, meio, noAr, O, planta, pode, pose, previa, quantos, raioAgora } from "./motor.js?v=2917761bb5";
import { PLATAFORMAS } from "./plataformas.js?v=2917761bb5";
import { boia, bumerangue, enfeites, poste, TEMAS } from "./temas.js?v=2917761bb5";

/** Do bom para o fraco: nitidez, enfeites em volta, gotas e bolinhas no ar, rastro do bumerangue. */
export const NIVEIS = [{ dpr: 2, volta: true, po: 90, rastro: true }, { dpr: 1.5, volta: true, po: 60, rastro: true }, { dpr: 1.1, volta: true, po: 36, rastro: true }, { dpr: 0.85, volta: false, po: 18, rastro: true }, { dpr: 0.65, volta: false, po: 0, rastro: false }];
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
function pedaco(P, q, tema) {
  const fora = contorno(q), n = fora.length, pos = [], nor = [], tint = [], topo = tom(tema.piso[q.t % 2]), lado = tom(tema.lado), fundo = tom(tema.fundo), claro = topo.clone().lerp(BRANCO, 0.45);
  const N = fora.map((_, i) => { const a = fora[(i + n - 1) % n], b = fora[(i + 1) % n], x = b[1] - a[1], z = a[0] - b[0], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }), rec = (d) => fora.map(([x, z], i) => [x - N[i][0] * d, z - N[i][1] * d]);
  const A = rec(0.14), B = fora, C = rec(0.34), ponto = (p, dy, m, c) => ({ p: [p[0], dy, p[1]], m, c });
  const tri = (a, b, c) => { const u = [0, 1, 2].map((k) => b.p[k] - a.p[k]), v = [0, 1, 2].map((k) => c.p[k] - a.p[k]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = w[0] * a.m[0] + w[1] * a.m[1] + w[2] * a.m[2]; for (const o of s >= 0 ? [a, b, c] : [a, c, b]) { pos.push(...o.p); nor.push(...o.m); tint.push(o.c.r, o.c.g, o.c.b); } };
  const U = [0, 1, 0];
  if (q.f === 3) { const m = n / 2; for (let i = 0; i < m - 1; i++) { const a = ponto(A[i], 0, U, claro), b = ponto(A[i + 1], 0, U, claro), c = ponto(A[n - 1 - i], 0, U, topo), d = ponto(A[n - 2 - i], 0, U, topo); tri(a, b, d); tri(a, d, c); } }
  else for (let i = 0; i < n; i++) tri(ponto([0, 0], 0, U, topo), ponto(A[i], 0, U, claro), ponto(A[(i + 1) % n], 0, U, claro));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, M = (k, h) => { const v = [N[k][0], h, N[k][1]], q2 = Math.hypot(...v); return v.map((e) => e / q2); }, faixa = (R, dy, S, ey, h1, h2, c1, c2) => { const a = ponto(R[i], dy, M(i, h1), c1), b = ponto(R[j], dy, M(j, h1), c1), c = ponto(S[i], ey, M(i, h2), c2), d = ponto(S[j], ey, M(j, h2), c2); tri(a, b, d); tri(a, d, c); }; faixa(A, 0, B, -0.12, 3, 0.8, BRANCO, claro); faixa(B, -0.12, B, -0.5, 0.2, 0, lado, lado); faixa(B, -0.5, C, -1.7, 0, -0.3, lado, fundo); }
  const r = new T.BufferGeometry(); r.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); r.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); r.setAttribute("color", new T.Float32BufferAttribute(tint, 3)); return r;
}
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
    this.corpos = this.bando(corpo(), this.mat, 16); this.rostos = this.bando(rosto(), this.mat, 16); this.membros = this.bando(membro(), this.mat, 64); this.bums = this.bando(bumerangue(), this.mat, 64); this.boias = this.bando(boia(), this.mat, 16); this.po = this.bando(membro(), this.mat, 110); this.postes = this.bando(poste(), this.mat, 8);
    this.bandos = [this.figs, this.corpos, this.rostos, this.membros, this.bums, this.boias, this.po, this.postes];
    const ceu = new T.SphereGeometry(100, 24, 12); ceu.setAttribute("color", new T.BufferAttribute(new Float32Array(ceu.attributes.position.count * 3), 3)); this.ceu = new T.Mesh(ceu, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, depthWrite: false })); this.ceu.renderOrder = -9; this.ceu.frustumCulled = false; this.cena.add(this.ceu);
    this.mar = new T.Mesh(mar(), new T.MeshLambertMaterial({ vertexColors: true })); this.mar.position.y = AGUA; this.cena.add(this.mar);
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
      const c3 = cor(g.cor); return { cor: c3, bum: BRANCO.clone().lerp(c3, 0.88), extra: e, nome, passo: i, fx: 0, fz: 1, lanca: 0 };
    });
  }
  /** Monta uma plataforma nova. */
  arena(w) {
    this.w = w; const A = PLATAFORMAS[w.cfg.arena], P = planta(w.cfg), tema = TEMAS[A.tema]; for (const p of this.pisos) { this.cena.remove(p); p.geometry.dispose(); }
    this.pisos = P.p.map((q) => { const m = new T.Mesh(pedaco(P, q, tema), this.mat); this.cena.add(m); return m; }); this.foi = new Float64Array(P.n).fill(-1); this.estava = new Uint8Array(P.n).fill(1);
    if (this.volta) { this.cena.remove(this.volta); this.volta.geometry.dispose(); } this.volta = new T.Mesh(enfeites(A.tema, P.raio), this.mat); this.volta.frustumCulled = false; this.volta.visible = NIVEIS[this.nivel].volta; this.cena.add(this.volta);
    const [alto, perto] = tema.ceu.map(tom), p = this.ceu.geometry.attributes.position, c = this.ceu.geometry.attributes.color; for (let i = 0; i < p.count; i++) { const f = Math.max(0, Math.min(1, p.getY(i) / 70 + 0.25)); c.setXYZ(i, perto.r + (alto.r - perto.r) * f, perto.g + (alto.g - perto.g) * f, perto.b + (alto.b - perto.b) * f); } c.needsUpdate = true;
    this.hemi.color.set(tema.luz[0]); this.hemi.groundColor.set(tema.luz[1]); this.sol.color.set(tema.sol); this.mar.material.color.set(tema.mar); this.poeira = []; this.rastros = []; this.pulou = true;
  }
  decal(cel, x, y, z, ex, ez, c = 1, s = 0, cor3 = BRANCO, alfa = 1) { const i = this.figs.poe(x, y + 0.014, z, c, s, ex, 1, ez, cor3); if (i >= 0) { this.cel.array[i * 2] = cel; this.cel.array[i * 2 + 1] = alfa; } }
  estoura(x, y, z, cor3, n, forca = 3, tam = 1) { const max = NIVEIS[this.nivel].po; for (let i = 0; i < n && this.poeira.length < max; i++) { const a = Math.random() * 6.28, v = forca * (0.4 + Math.random() * 0.6); this.poeira.push({ x, y, z, vx: Math.cos(a) * v, vy: forca * (0.5 + Math.random() * 0.8), vz: Math.sin(a) * v, t: 0, d: 0.45 + Math.random() * 0.35, c: cor3, e: tam * (0.5 + Math.random() * 0.8) }); } }

  /** Um quadro. pos: onde cada um aparece; frac: entre um passo e outro; dt em segundos; eu: o meu número (-1 na TV). */
  quadro({ w, pos, frac, dt, tempo, eu }) {
    if (!this.w || w.cfg !== this.w.cfg) this.arena(w); this.w = w; dt = Math.min(0.1, dt); for (const b of this.bandos) b.zera(); const t = w.t - 1 + frac;
    this.piso(w, t, tempo); this.bonecos(w, pos, dt, tempo, eu); this.voam(w, frac, tempo); this.ar(dt);
    this.cel.needsUpdate = true; for (const b of this.bandos) b.manda(); this.camera(w, pos, dt, eu, tempo); this.r.render(this.cena, this.cam);
  }
  piso(w, t, tempo) {
    const { P } = w, pulso = 0.5 + 0.5 * Math.sin(tempo * 9), onda = Math.sin(tempo * 1.3) * 0.025; this.matAviso.color.setRGB(1, 0.42 + 0.3 * pulso, 0.36 + 0.3 * pulso); this.mar.rotation.y = Math.sin(tempo * 0.12) * 0.3; this.mar.position.y = AGUA + onda * 2;
    for (let k = 0; k < P.n; k++) {
      const m = this.pisos[k], q = P.p[k], ok = firme(P, k, w.t); if (ok !== !!this.estava[k]) { this.estava[k] = +ok; this.foi[k] = ok ? -1 : tempo; }
      if (!ok) { const f = tempo - this.foi[k]; m.visible = this.foi[k] >= 0 && f < 1.4; if (m.visible) { m.position.y = -2.6 * f * f; m.rotation.x = f * 0.16 * ((k % 3) - 1); } continue; }
      m.visible = true; m.rotation.x = 0; pose(q, t); const f = falta(P, k, w.t), avisa = f <= AVISO, s = avisa ? 0.02 + 0.04 * (1 - Math.max(0, f) / AVISO) : 0, e = encolhe(q, t); m.position.set(O.x + Math.sin(tempo * 43 + k) * s, (avisa ? -0.08 : 0) - (q.ponte ? 0.035 : 0), O.z + Math.cos(tempo * 39 + k * 2) * s); m.rotation.y = -Math.atan2(O.s, O.c); m.scale.set(e, 1, e); m.material = avisa ? this.matAviso : this.mat;
      if (avisa) { meio(P, k, t); const l = Math.min(3.2, (q.f === 3 ? q.b - q.a : q.a * 2) * 0.85); this.decal(CELULA.racha, O.x, -0.06, O.z, l, l, 1, 0, BRANCO, 0.9); }
    }
    for (const s of P.postes) if (firme(P, s.k, w.t)) { this.postes.poe(s.x, 0, s.z, 1, 0, 1, 1, 1, BRANCO); this.decal(CELULA.sombra, s.x, 0, s.z, 1.9, 1.9); }
  }
  bonecos(w, pos, dt, tempo, eu) {
    const m = this.palco ? 1.22 : 1;
    for (const [i, g] of this.gente.entries()) {
      const j = w.j[i]; g.extra.visible = false; if (g.nome) g.nome.visible = false; if (!j) continue; const q = pos[i], k = Math.min(1, dt * 18); g.fx += (j.fx - g.fx) * k; g.fz += (j.fz - g.fz) * k; const l = Math.hypot(g.fx, g.fz) || 1, s = g.fx / l, c = g.fz / l, C3 = g.cor, R = (x, y, z) => [q.x + x * c + z * s, y, q.z - x * s + z * c]; // para a frente do boneco: (s, c)
      const nada = j.est === 3 || j.est === 0, v = Math.hypot(j.vx, j.vz), anda = j.est === 1 && j.c & 31 && !j.to, tonto = j.to > 0 || j.est === 2; g.passo += v * dt * (anda ? 2.4 : 0.4); g.lanca = Math.max(0, g.lanca - dt * 4);
      const e = m * (j.est === 0 ? 0.85 : 1), y = nada ? AGUA - 0.12 + Math.sin(tempo * 2.4 + i) * 0.07 : q.y + (anda ? Math.abs(Math.sin(g.passo)) * 0.07 : 0), tx = tonto ? -j.vx * 0.035 + Math.sin(tempo * 20) * 0.06 : nada ? Math.sin(tempo * 1.7 + i) * 0.08 : -s * 0.12 * Math.min(1, v / 4), tz = tonto ? -j.vz * 0.035 + Math.cos(tempo * 17) * 0.06 : nada ? Math.cos(tempo * 1.9 + i) * 0.08 : -c * 0.12 * Math.min(1, v / 4);
      const pisca = j.prot > 0 && j.est === 1 ? 1.2 + 0.3 * Math.sin(tempo * 14) : 1; this.corpos.poe(q.x, y, q.z, c, -s, e, e, e, C3, tx, tz, pisca); this.rostos.poe(q.x, y, q.z, c, -s, e, e, e, BRANCO, tx, tz);
      const x3 = g.extra; x3.visible = true; x3.matrix.set(c * e, -tx * e, s * e, q.x, (tx * c - tz * s) * e, e, (tz * c + tx * s) * e, y, -s * e, -tz * e, c * e, q.z, 0, 0, 0, 1); x3.matrixWorldNeedsUpdate = true;
      if (nada) this.boias.poe(q.x, AGUA + 0.12 + Math.sin(tempo * 2.4 + i) * 0.07, q.z, 1, 0, e, e, e, j.est ? BRANCO : C3);
      const livres = quantos(j) - noAr(w, i), tem = livres > 0 && (j.est === 1 || j.est === 0) && !w.fimEm, f = anda ? Math.sin(g.passo) : 0, festa = w.fimEm && j.est === 1;
      for (const o of [-1, 1]) {
        if (!nada) { const pe = R(o * 0.17 * e, y + (0.08 + Math.max(0, f * o) * 0.12) * e, f * o * 0.22 * e); this.membros.poe(pe[0], pe[1], pe[2], c, -s, 1.1 * e, 0.8 * e, 1.4 * e, C3, 0, 0, 0.72); }
        const alto = tonto || festa || j.est === 3, mao = alto ? R(o * 0.48 * e, y + (0.85 + Math.sin(tempo * 15 + o) * 0.12) * e, 0.05) : o > 0 && g.lanca > 0 ? R(0.2 * e, y + 0.55 * e, 0.55 * e) : R(o * 0.46 * e, y + 0.42 * e, o > 0 && tem ? 0.16 * e : -f * o * 0.2 * e); this.membros.poe(mao[0], mao[1], mao[2], c, -s, e, e, e, C3, 0, 0, 0.86);
        if (o > 0 && tem && !tonto) for (let n = 0; n < Math.min(3, livres); n++) { const b = R(0.58 * e, y + (0.5 + n * 0.17) * e, 0.22 * e); this.bums.poe(b[0], b[1], b[2], c, -s, 0.42 * e, 0.42 * e, 0.42 * e, g.bum, 0.25, 0); }
      }
      if (j.est === 1) { this.decal(CELULA.sombra, q.x, 0, q.z, 1.15 * m, 1.15 * m, 1, 0, BRANCO, 0.75); if (j.prot > 0) this.decal(CELULA.anel, q.x, 0.01, q.z, 1.7, 1.7, 1, 0, BRANCO, 0.5 + 0.4 * Math.sin(tempo * 14)); }
      if (i === eu && j.est === 1) { this.decal(CELULA.anel, q.x, 0.004, q.z, 1.3, 1.3, 1, 0, C3, 0.95); if (pode(w, i)) for (const [n, [X, Z, vx, vz]] of previa(j, q).entries()) { const u = Math.hypot(vx, vz) || 1; this.decal(CELULA.ponta, X, 0.006, Z, 0.52, 0.52, vx / u, vz / u, C3, 0.95 - n * 0.1); } } // por onde o bumerangue vai
      if (i === eu && j.est === 0 && pode(w, i)) for (let n = 0; n < 4; n++) this.decal(CELULA.ponta, q.x + j.fx * (1.3 + n * 0.8), AGUA + 0.12, q.z + j.fz * (1.3 + n * 0.8), 0.5, 0.5, j.fx, j.fz, BRANCO, 0.8 - n * 0.15);
      if (g.nome) this.nome(g, q.x, y + 1.6 * e, q.z, i === eu);
    }
  }
  /** Os bumerangues no ar, girando, com sombra e um risco atrás. */
  voam(w, frac, tempo) {
    const R = this.rastros; while (R.length && tempo - R[0].t > 0.32) R.shift(); for (const r of R) if (tempo - r.t > 0.07) this.decal(CELULA.rastro, r.x, r.y, r.z, r.r, r.r, 1, 0, r.c, 0.5 * (1 - (tempo - r.t) / 0.32));
    for (const b of w.b) {
      if (b.f > 1) continue; const g = this.gente[b.d]; if (!g) continue; const f = (frac - 1) / 30, x = b.x + b.vx * f, z = b.z + b.vz * f, gira = tempo * 22 * b.l + (b.n % 7), e = b.r * 1.45 * (this.palco ? 1.25 : 1), y = w.j[b.d].est === 0 && b.v < 8 && !b.f ? 0.2 : 0.55;
      this.bums.poe(x, y, z, Math.cos(gira), Math.sin(gira), e, e, e, g.bum); this.decal(CELULA.sombra, x, 0, z, e * 1.9, e * 1.9, 1, 0, BRANCO, 0.6);
      if (b.f) this.decal(CELULA.anel, x, y - 0.05, z, e * 2.5, e * 2.5, 1, 0, g.cor, 0.75); /* o anel mostra que está voltando */ if (NIVEIS[this.nivel].rastro && R.length < 120) R.push({ x, y: y - 0.02, z, t: tempo, r: e * 1.5, c: g.cor });
    }
  }
  nome(g, x, y, z, eu) { const n = g.nome, e = this.dist * (this.palco ? 0.05 : 20 / this.alto) * (eu && !this.palco ? 0 : 1); /* no aparelho, sempre uns 24 pontos de altura, em pé ou deitado */ if (!e) return; n.visible = true; n.position.set(x, y, z); n.scale.set(e * n.razao, e, 1); }
  ar(dt) { for (let i = this.poeira.length - 1; i >= 0; i--) { const q = this.poeira[i]; q.t += dt; if (q.t >= q.d) { this.poeira.splice(i, 1); continue; } q.vy -= 12 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const e = q.e * (1 - q.t / q.d); this.po.poe(q.x, q.y, q.z, 1, 0, e, e, e, q.c); } }
  camera(w, pos, dt, eu, tempo) {
    const { cam, alvo } = this, P = w.P, vf = Math.tan((cam.fov * Math.PI) / 360), hf = vf * cam.aspect, ang = 0.98; let x = 0, z = 0, d;
    if (eu >= 0) { const j = w.j[eu], q = pos[eu]; d = Math.max(5.6 / hf, 5.6 / vf); if (j.est === 1) { x = q.x * 0.94 + j.fx * 1.1; z = q.z * 0.94 + j.fz * 1.1; } else if (j.est === 0) { x = q.x * 0.55; z = q.z * 0.55; d *= 1.25; } else { x = q.x * 0.6; z = q.z * 0.6; } }
    else { const r = Math.max(raioAgora(P, w.t) + 1.4, P.raio * 0.72); d = Math.max((r + 0.7) / hf, ((r + 0.4) * Math.sin(ang) + 0.6) / vf) + r * 0.16; z = 0.5; if (cam.aspect > 1.3) x = r * 0.2; /* a lista fica à direita */ }
    const f = this.pulou ? 1 : Math.min(1, dt * 4.5), fd = this.pulou ? 1 : Math.min(1, dt * 2); alvo.x += (x - alvo.x) * f; alvo.z += (z - alvo.z) * f; this.dist += (d - this.dist) * fd; this.pulou = false; this.treme = Math.max(0, this.treme - dt * 2.5); const s = this.treme * this.treme * 0.22;
    cam.position.set(alvo.x + Math.sin(tempo * 51) * s, Math.sin(ang) * this.dist, alvo.z + Math.cos(ang) * this.dist + Math.cos(tempo * 47) * s); cam.lookAt(alvo.x, 0, alvo.z); this.ceu.position.copy(cam.position);
  }
  soltar() { for (const p of this.pisos) p.geometry.dispose(); this.turma([]); for (const b of this.bandos) b.solta(); for (const m of [this.volta, this.ceu, this.mar]) m?.geometry.dispose(); for (const m of [this.ceu.material, this.mar.material, this.mat, this.matAviso, this.matFig, this.fig]) m.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
