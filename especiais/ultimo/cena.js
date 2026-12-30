// O palco em 3D do Último de Pé. Só desenha: recebe a arena do motor e mostra. Uma malha por forma, repetida quantas vezes for preciso: 15 a 45 chamadas de desenho.
import * as T from "../../comum/tres/three.min.js?v=4ee0696329";
import { ARENAS } from "./arenas.js?v=4ee0696329";
import { C, chaoEm, falta, firme, meio, O, pose, topo } from "./motor.js?v=4ee0696329";
import { bolinha, COR_SIMBOLO, corpo, cubo, enfeites, extra, membro, rolo, rosto, TEMAS } from "./temas.js?v=4ee0696329";

/** Do bom para o fraco: nitidez, enfeites em volta, bolinhas no ar. */
export const NIVEIS = [{ dpr: 2, volta: true, po: 90 }, { dpr: 1.5, volta: true, po: 60 }, { dpr: 1.1, volta: true, po: 36 }, { dpr: 0.85, volta: false, po: 18 }, { dpr: 0.65, volta: false, po: 0 }];
const cor = (c) => new T.Color(c), cache = new Map(), tom = (c) => { let r = cache.get(c); if (!r) cache.set(c, r = cor(c)); return r; };
const BRANCO = cor("#ffffff");

/** O contorno da peça, na ordem do relógio visto de baixo; pontos [x, z]. */
function contorno(f, a, b, h) {
  const r = [];
  if (f === 0) { const q = Math.min(0.2, a * 0.3); for (const [sx, sz, g] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i < 4; i++) { const t = (g + i / 3) * (Math.PI / 2); r.push([sx * (a - q) + Math.cos(t) * q, sz * (b - q) + Math.sin(t) * q]); } }
  else if (f === 1) { const R = a / 0.8660254; for (let i = 0; i < 6; i++) { const t = (i + 0.5) * (Math.PI / 3); for (const d of [-0.1, 0.1]) { const u = t + d; r.push([Math.cos(u) * R * 0.965, Math.sin(u) * R * 0.965]); } } }
  else if (f === 2) for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; r.push([Math.cos(t) * a, Math.sin(t) * a]); }
  else { const m = Math.atan(h) * 0.97, n = 7; for (let i = 0; i <= n; i++) { const t = -m + (2 * m * i) / n; r.push([Math.cos(t) * b, Math.sin(t) * b]); } for (let i = n; i >= 0; i--) { const t = -m + (2 * m * i) / n; r.push([Math.cos(t) * a, Math.sin(t) * a]); } }
  return r;
}
/** Uma peça do piso: tampa, quina arredondada, cobertura e a massa de baixo. O topo fica em y = 0. */
function peca(f, a, b, h, e, lado) {
  const c = contorno(f, a - 0.015, b - 0.015, h), n = c.length, mx = c.reduce((s, p) => s + p[0], 0) / n, mz = c.reduce((s, p) => s + p[1], 0) / n, pos = [], nor = [], tint = [], ch = 0.09, enc = (k) => c.map(([x, z]) => { const dx = x - mx, dz = z - mz, d = Math.hypot(dx, dz) || 1; return [x - (dx / d) * k, z - (dz / d) * k]; });
  const L = cor(lado), tri = (p, q, r, np, nq, nr, k) => { for (const [v, m] of [[p, np], [q, nq], [r, nr]]) { pos.push(...v); nor.push(...m); tint.push(...k); } }, W = [1, 1, 1], S = [0.82, 0.82, 0.82], B = [L.r, L.g, L.b];
  const dentro = enc(ch), pe = enc(Math.min(0.14, a * 0.12)), fora = c.map((_, i) => { const p = c[(i + n - 1) % n], q = c[(i + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], d = Math.hypot(dx, dz) || 1; return [dz / d, -dx / d]; }), cap = Math.min(0.3, e * 0.5);
  if (f === 3) { const k = n / 2; for (let i = 0; i < k - 1; i++) { const p = dentro[i], q = dentro[i + 1], r = dentro[n - 2 - i], s = dentro[n - 1 - i], U = [0, 1, 0]; tri([p[0], 0, p[1]], [r[0], 0, r[1]], [q[0], 0, q[1]], U, U, U, W); tri([p[0], 0, p[1]], [s[0], 0, s[1]], [r[0], 0, r[1]], U, U, U, W); } }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, U = [0, 1, 0], ni = fora[i], nj = fora[j], Ni = [ni[0], 0, ni[1]], Nj = [nj[0], 0, nj[1]], Mi = [ni[0] * 0.7, 0.7, ni[1] * 0.7], Mj = [nj[0] * 0.7, 0.7, nj[1] * 0.7];
    if (f !== 3) tri([mx, 0, mz], [dentro[j][0], 0, dentro[j][1]], [dentro[i][0], 0, dentro[i][1]], U, U, U, W);
    const faixa = (A, ya, B2, yb, na, nb, ma, mb, k) => { tri([A[i][0], ya, A[i][1]], [A[j][0], ya, A[j][1]], [B2[j][0], yb, B2[j][1]], na, nb, mb, k); tri([A[i][0], ya, A[i][1]], [B2[j][0], yb, B2[j][1]], [B2[i][0], yb, B2[i][1]], na, mb, ma, k); };
    faixa(dentro, 0, c, -ch, U, U, Mi, Mj, W); faixa(c, -ch, c, -cap, Mi, Mj, Ni, Nj, S); faixa(c, -cap, pe, -e, Ni, Nj, Ni, Nj, B);
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new T.Float32BufferAttribute(tint, 3)); return g;
}

// ---------- as figurinhas coladas no piso (símbolos, rachas, sombra, setas): uma folha só ----------
const LADO = 8, CEL = 128;
export const CELULA = { estrela: 0, lua: 1, coracao: 2, gota: 3, folha: 4, xis: 5, seta: 6, racha1: 8, pergunta: 9, n1: 11, racha2: 16, racha3: 17, alerta: 18, sombra: 19, listras: 20, alvo: 21, anel: 22, vento: 23, poder0: 24 };
export function pintarSimbolo(x, k, c, t, cheio = "#ffffff", borda = "#2a1f4a") {
  x.save(); x.translate(c, c); x.scale(t / 100, t / 100); x.lineJoin = "round"; x.beginPath();
  if (k === 0) for (let i = 0; i < 10; i++) { const r = i % 2 ? 19 : 42, a = (i * Math.PI) / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r + 3); }
  else if (k === 1) { x.arc(0, 0, 38, 0.75, 5.53); x.arc(17, 0, 28, 5.0, 1.28, true); }
  else if (k === 2) { x.moveTo(0, 36); x.bezierCurveTo(-60, -5, -32, -48, 0, -18); x.bezierCurveTo(32, -48, 60, -5, 0, 36); }
  else if (k === 3) { x.moveTo(0, -44); x.bezierCurveTo(12, -16, 32, 0, 30, 14); x.arc(0, 12, 30, 0, Math.PI); x.bezierCurveTo(-32, 0, -12, -16, 0, -44); }
  else if (k === 4) { x.moveTo(-36, 36); x.bezierCurveTo(-46, -26, 6, -46, 40, -40); x.bezierCurveTo(46, -4, 24, 44, -36, 36); }
  else if (k === 5) { for (const a of [0.785, 2.356, 3.927, 5.498]) { const c2 = Math.cos(a), s = Math.sin(a); x.lineTo(c2 * 40 - s * 10, s * 40 + c2 * 10 ); x.lineTo(Math.cos(a + 0.785) * 15, Math.sin(a + 0.785) * 15); x.lineTo(Math.cos(a + 1.571) * 40 + Math.sin(a + 1.571) * 10, Math.sin(a + 1.571) * 40 - Math.cos(a + 1.571) * 10); } }
  x.closePath(); x.lineWidth = 11; x.strokeStyle = borda; x.stroke(); x.fillStyle = cheio; x.fill(); if (k === 4) { x.beginPath(); x.moveTo(-30, 30); x.lineTo(22, -22); x.lineWidth = 6; x.stroke(); } x.restore();
}
function folha() {
  const c = document.createElement("canvas"); c.width = c.height = LADO * CEL; const x = c.getContext("2d"), em = (k, f) => { x.save(); x.beginPath(); x.rect((k % LADO) * CEL, Math.floor(k / LADO) * CEL, CEL, CEL); x.clip(); x.translate((k % LADO) * CEL + CEL / 2, Math.floor(k / LADO) * CEL + CEL / 2); f(); x.restore(); };
  for (let k = 0; k < 6; k++) em(k, () => pintarSimbolo(x, k, 0, 112, k === 5 ? "#ff4b4b" : "#ffffff", k === 5 ? "#ffffff" : "#2a1f4a"));
  em(6, () => { x.beginPath(); for (const [a, b] of [[-40, -14], [4, -14], [4, -38], [46, 0], [4, 38], [4, 14], [-40, 14]]) x.lineTo(a, b); x.closePath(); x.lineJoin = "round"; x.lineWidth = 9; x.strokeStyle = "#2a1f4a"; x.stroke(); x.fillStyle = "#fff"; x.fill(); });
  const racha = (n, l) => { x.strokeStyle = "#3a2440"; x.lineCap = "round"; x.lineJoin = "round"; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r() * 0.5; let px = Math.cos(a) * 4, py = Math.sin(a) * 4; x.beginPath(); x.moveTo(px, py); for (let d = 0; d < 4; d++) { const b = a + (r() - 0.5) * 1.1; px += Math.cos(b) * l; py += Math.sin(b) * l; x.lineTo(px, py); if (d === 1) { x.lineTo(px + Math.cos(b + 1) * l * 0.7, py + Math.sin(b + 1) * l * 0.7); x.moveTo(px, py); } } x.lineWidth = 5; x.stroke(); } };
  em(8, () => racha(3, 9)); em(16, () => racha(5, 13)); em(17, () => racha(8, 15));
  em(18, () => { racha(9, 15); x.lineWidth = 11; for (let i = 0; i < 16; i++) { x.strokeStyle = i % 2 ? "#fff" : "#26203a"; const L = 54, p = [[-L, -L], [L, -L], [L, L], [-L, L]], a = Math.floor(i / 4), b = p[a], d = p[(a + 1) % 4], f = (i % 4) / 4; x.lineCap = "butt"; x.beginPath(); x.moveTo(b[0] + (d[0] - b[0]) * f, b[1] + (d[1] - b[1]) * f); x.lineTo(b[0] + (d[0] - b[0]) * (f + 0.25), b[1] + (d[1] - b[1]) * (f + 0.25)); x.stroke(); } });
  const escreve = (t, tam) => { x.font = `800 ${tam}px Baloo, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 14; x.strokeStyle = "#2a1f4a"; x.strokeText(t, 0, 6); x.fillStyle = "#fff"; x.fillText(t, 0, 6); };
  em(9, () => escreve("?", 80)); for (let k = 1; k < 5; k++) em(10 + k, () => escreve(String(k), 118));
  em(19, () => { const g = x.createRadialGradient(0, 0, 8, 0, 0, 62); g.addColorStop(0, "#000000d0"); g.addColorStop(0.65, "#00000070"); g.addColorStop(1, "#00000000"); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); });
  em(20, () => { x.fillStyle = "#fff"; for (let i = -2; i < 3; i++) { x.beginPath(); x.moveTo(i * 32 - 12, -64); x.lineTo(i * 32 + 6, -64); x.lineTo(i * 32 + 22, 0); x.lineTo(i * 32 + 6, 64); x.lineTo(i * 32 - 12, 64); x.lineTo(i * 32 + 4, 0); x.fill(); } });
  em(21, () => { for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(0, 0, 52, (i / 12) * 6.283, ((i + 0.55) / 12) * 6.283); x.lineWidth = 13; x.strokeStyle = "#ff4b4b"; x.stroke(); x.beginPath(); x.arc(0, 0, 52, ((i + 0.5) / 12) * 6.283, ((i + 1.05) / 12) * 6.283); x.strokeStyle = "#fff"; x.stroke(); } x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fillStyle = "#ff4b4b"; x.fill(); });
  em(22, () => { x.beginPath(); x.arc(0, 0, 50, 0, 7); x.lineWidth = 11; x.strokeStyle = "#fff"; x.stroke(); });
  ["⬆️", "🦶", "🎈", "⚡"].forEach((e, i) => em(24 + i, () => { x.beginPath(); x.arc(0, 0, 58, 0, 7); x.fillStyle = "#fff"; x.fill(); x.lineWidth = 7; x.strokeStyle = "#2a1f4a"; x.stroke(); x.font = "70px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#000"; x.fillText(e, 0, 6); }));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** O fundo lá embaixo: mais claro perto da arena, em ondas largas, para não ser uma cor chapada. */
function mar() { const g = new T.RingGeometry(0, 95, 48, 24), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), k = 1.12 - Math.min(0.42, r / 70) + (Math.round(r / 3.96) % 2 ? 0.07 : 0); c.set([k, k, k], i * 3); } g.setAttribute("color", new T.BufferAttribute(c, 3)); return g.rotateX(-Math.PI / 2); }

/** Muitas cópias da mesma malha: só o que foi posto neste quadro aparece. */
class Bando {
  constructor(geo, mat, max, ordem = 0) { this.m = new T.InstancedMesh(geo, mat, max); this.m.setColorAt(0, BRANCO); this.m.frustumCulled = false; this.m.renderOrder = ordem; this.a = this.m.instanceMatrix.array; this.c = this.m.instanceColor.array; this.max = max; this.n = 0; }
  zera() { this.n = 0; }
  /** x, y, z; giro (c, s); tamanhos; e quanto inclina em x e em z. */
  poe(x, y, z, c, s, ex, ey, ez, cor3, tx = 0, tz = 0, k = 1) { if (this.n >= this.max) return -1; const i = this.n++, a = this.a, o = i * 16; a[o] = c * ex; a[o + 1] = (tx * c + tz * s) * ex; a[o + 2] = s * ex; a[o + 3] = 0; a[o + 4] = -tx * ey; a[o + 5] = ey; a[o + 6] = -tz * ey; a[o + 7] = 0; a[o + 8] = -s * ez; a[o + 9] = (tz * c - tx * s) * ez; a[o + 10] = c * ez; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; const q = i * 3; this.c[q] = cor3.r * k; this.c[q + 1] = cor3.g * k; this.c[q + 2] = cor3.b * k; return i; }
  manda() { const { m, n } = this; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  solta() { this.m.geometry.dispose(); this.m.dispose(); }
}

export class Cena {
  constructor(tela, { palco = false, nivel = 0 } = {}) {
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: "high-performance" }); this.tela = tela; this.palco = palco; this.nivel = nivel; this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(46, 1, 0.5, 220); this.alvo = new T.Vector3(); this.dist = 14; this.pulou = true;
    this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 2); this.sol = new T.DirectionalLight(0xfff4e0, 2.1); this.sol.position.set(-6, 12, 7); this.cena.add(this.hemi, this.sol);
    this.mat = new T.MeshLambertMaterial({ vertexColors: true }); this.fig = folha();
    this.matFig = new T.ShaderMaterial({ uniforms: { uF: { value: this.fig }, uLuz: { value: 1 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: "attribute vec2 cel; varying vec2 vU; varying vec3 vC; varying float vA; void main() { float k = floor(cel.x); vU = (vec2(mod(k, 8.), 7. - floor(k / 8.)) + mix(vec2(.02), vec2(.98), uv)) / 8.; vC = instanceColor; vA = cel.y; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }", fragmentShader: "uniform sampler2D uF; uniform float uLuz; varying vec2 vU; varying vec3 vC; varying float vA; void main() { vec4 t = texture2D(uF, vU); if (t.a * vA < .02) discard; gl_FragColor = vec4(t.rgb * vC * uLuz, t.a * vA); \n#include <colorspace_fragment>\n }" });
    const chato = new T.PlaneGeometry(1, 1); chato.rotateX(-Math.PI / 2); this.figs = this.bando(chato, this.matFig, 460, 5); this.cel = new T.InstancedBufferAttribute(new Float32Array(920), 2).setUsage(T.DynamicDrawUsage); chato.setAttribute("cel", this.cel);
    const depe = new T.PlaneGeometry(1, 1); depe.rotateX(-0.85); /* de frente para a câmera, que olha de cima */ this.placas = this.bando(depe, this.matFig, 8, 6); this.cel2 = new T.InstancedBufferAttribute(new Float32Array(16), 2).setUsage(T.DynamicDrawUsage); depe.setAttribute("cel", this.cel2);
    this.corpos = this.bando(corpo(), this.mat, 20); this.rostos = this.bando(rosto(), this.mat, 20); this.membros = this.bando(membro(), this.mat, 80); this.bolas = this.bando(bolinha(), this.mat, 240); this.rolos = this.bando(rolo(), this.mat, 16); this.cubos = this.bando(cubo(), this.mat, 16); this.po = this.bando(membro(), this.mat, 100);
    const ceu = new T.SphereGeometry(100, 24, 12); ceu.setAttribute("color", new T.BufferAttribute(new Float32Array(ceu.attributes.position.count * 3), 3)); this.ceu = new T.Mesh(ceu, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, depthWrite: false })); this.ceu.renderOrder = -9; this.ceu.frustumCulled = false; this.cena.add(this.ceu);
    this.mar = new T.Mesh(mar(), new T.MeshLambertMaterial({ transparent: true, vertexColors: true })); this.mar.renderOrder = 3; this.cena.add(this.mar);
    this.pisos = []; this.gente = []; this.poeira = []; this.w = null; this.medir(tela.clientWidth || 300, tela.clientHeight || 300);
  }
  bando(g, m, max, ordem) { const b = new Bando(g, m, max, ordem); this.cena.add(b.m); return b; }
  medir(l, a) { this.larg = Math.max(2, l); this.alto = Math.max(2, a); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr)); this.r.setSize(this.larg, this.alto, false); this.cam.aspect = this.larg / this.alto; this.cam.updateProjectionMatrix(); this.pulou = true; }
  baixar() { if (this.nivel >= NIVEIS.length - 1) return false; this.nivel++; this.medir(this.larg, this.alto); if (this.volta) this.volta.visible = NIVEIS[this.nivel].volta; return true; }

  /** Quem joga: a cor e o boneco de cada um, e o nome de quem é pessoa. */
  turma(gente) {
    for (const g of this.gente) { this.cena.remove(g.extra); g.extra.geometry.dispose(); if (g.nome) { this.cena.remove(g.nome); g.nome.material.map.dispose(); g.nome.material.dispose(); } }
    this.gente = gente.map((g, i) => {
      const e = new T.Mesh(extra(g.boneco), this.mat); e.frustumCulled = false; this.cena.add(e); let nome = null;
      if (g.nome) { const c = document.createElement("canvas"); let x = c.getContext("2d"); const f = "800 44px Baloo, sans-serif"; x.font = f; c.width = Math.ceil(x.measureText(g.nome).width) + 28; c.height = 62; x = c.getContext("2d"); x.font = f; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 11; x.strokeStyle = "#1a1433"; x.strokeText(g.nome, c.width / 2, 34); x.fillStyle = "#fff"; x.fillText(g.nome, c.width / 2, 34); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; nome = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); nome.razao = c.width / c.height; nome.renderOrder = 9; this.cena.add(nome); }
      return { cor: cor(g.cor), extra: e, nome, giro: 0, fase: i, passo: 0, y: 0, vivo: 1, soco: 0, tonto: 0, amassa: 0 };
    });
  }
  /** Monta uma arena nova. */
  arena(w) {
    this.w = w; const A = ARENAS[w.cfg.arena], P = w.P, tema = (this.tema = TEMAS[A.tema]); this.A = A; for (const p of this.pisos) { this.cena.remove(p.m); p.solta(); }
    const grupos = new Map(); this.deQuem = new Array(P.n); for (let k = 0; k < P.n; k++) { const c = [P.f[k], P.a[k], P.b[k], P.h[k], P.e[k]].join(); if (!grupos.has(c)) grupos.set(c, []); grupos.get(c).push(k); } this.pisos = [];
    for (const ks of grupos.values()) { const k = ks[0], b = this.bando(peca(P.f[k], P.a[k], P.b[k], P.h[k], P.e[k], tema.lado), this.mat, ks.length); for (const q of ks) this.deQuem[q] = b; this.pisos.push(b); }
    this.foi = new Float64Array(P.n).fill(-1); this.veio = new Float64Array(P.n).fill(-1e9); this.estava = new Uint8Array(P.n).fill(1); this.tons = P.t.map((t, k) => { const c = tom(tema.piso[t % 3]).clone(), v = 0.95 + 0.08 * (((k * 37) % 11) / 10); c.multiplyScalar(v); return c; });
    if (this.volta) { this.cena.remove(this.volta); this.volta.geometry.dispose(); } this.volta = new T.Mesh(enfeites(A.tema, P.raio), this.mat); this.volta.frustumCulled = false; this.volta.visible = NIVEIS[this.nivel].volta; this.cena.add(this.volta);
    const [alto, perto] = tema.ceu.map(tom), p = this.ceu.geometry.attributes.position, c = this.ceu.geometry.attributes.color; for (let i = 0; i < p.count; i++) { const f = Math.max(0, Math.min(1, p.getY(i) / 70 + 0.25)); c.setXYZ(i, perto.r + (alto.r - perto.r) * f, perto.g + (alto.g - perto.g) * f, perto.b + (alto.b - perto.b) * f); } c.needsUpdate = true;
    this.hemi.color.set(tema.luz[0]); this.hemi.groundColor.set(tema.luz[1]); this.mar.material.color.set(A.gel ? "#ff5fa2" : tema.mar[0]); this.mar.material.opacity = A.gel ? 0.78 : tema.mar[1]; this.mar.material.depthWrite = !A.agua; this.mar.position.y = A.agua ? A.agua(w, 0) : P.baixo - 4.6;
    if (A.escuro && !this.vela) { this.vela = new T.PointLight(0xffe2b0, 0, 5.5, 1.2); this.cena.add(this.vela); } else if (!A.escuro && this.vela) { this.cena.remove(this.vela); this.vela.dispose(); this.vela = null; }
    this.poeira = []; this.pulou = true; for (const g of this.gente) { g.vivo = 1; g.y = 0; }
  }
  decal(cel, x, y, z, ex, ez, c = 1, s = 0, cor3 = BRANCO, alfa = 1, tx = 0, tz = 0) { const i = this.figs.poe(x, y + 0.012, z, c, s, ex, 1, ez, cor3, tx, tz); if (i >= 0) { this.cel.array[i * 2] = cel; this.cel.array[i * 2 + 1] = alfa; } }
  /** Bolinhas que voam: quando algo cai, bate ou pousa. */
  estoura(x, y, z, cor3, n, forca = 3, tam = 1) { const max = NIVEIS[this.nivel].po; for (let i = 0; i < n && this.poeira.length < max; i++) { const a = Math.random() * 6.28, v = forca * (0.4 + Math.random() * 0.6); this.poeira.push({ x, y, z, vx: Math.cos(a) * v, vy: forca * (0.5 + Math.random() * 0.8), vz: Math.sin(a) * v, t: 0, d: 0.45 + Math.random() * 0.35, c: cor3, e: tam * (0.5 + Math.random() * 0.8), g: 12 }); } }

  /** Um quadro. pos: onde cada um aparece; frac: entre um passo e outro; dt em segundos; eu: o meu número (-1 na TV). */
  quadro({ w, certo, pos, frac, dt, tempo, eu, mostrando = false }) {
    if (!this.w || w.cfg !== this.w.cfg) this.arena(w); this.w = w; const { A, r } = this, P = w.P, p = w.passo - 1 + frac; dt = Math.min(0.1, dt);
    for (const b of this.pisos) b.zera(); for (const b of [this.figs, this.placas, this.corpos, this.rostos, this.membros, this.bolas, this.rolos, this.cubos, this.po]) b.zera();
    // andares de cima somem para eu enxergar o meu
    let vista = 1e9; if (P.nv[P.n - 1] || P.nv.some((n) => n)) { const alto = eu >= 0 && w.j[eu].vivo === 1 ? pos[eu].y : Math.max(...w.j.map((j, i) => (j.vivo === 1 ? pos[i].y : -1e9))); vista = alto + 2.4; }
    const escuro = A.escuro ? A.escuro(w) : 0, luz = 1 - escuro * (this.palco ? 0.6 : 0.93); this.hemi.intensity = 2 * luz; this.sol.intensity = 2.1 * luz; this.matFig.uniforms.uLuz.value = Math.max(0.12, luz); this.ceu.material.color.setScalar(Math.max(0.1, luz)); if (this.vela) this.vela.intensity = eu >= 0 && w.j[eu].vivo === 1 ? 26 * escuro : 0;
    if (A.agua) this.mar.position.y = A.agua(w, p);
    this.piso(w, tempo, vista); this.coisas(w, p, tempo); this.bonecos(w, pos, dt, tempo, eu, certo); this.voando(dt);
    this.cel.needsUpdate = this.cel2.needsUpdate = true; for (const b of this.pisos) b.manda(); for (const b of [this.figs, this.placas, this.corpos, this.rostos, this.membros, this.bolas, this.rolos, this.cubos, this.po]) b.manda();
    this.camera(w, pos, dt, eu, mostrando, tempo); r.render(this.cena, this.cam);
  }
  piso(w, tempo, vista) {
    const { A, tons, foi, veio, estava } = this, P = w.P, aviso = A.aviso ?? 46, incl = A.inclina ? w.x : null;
    for (let k = 0; k < P.n; k++) {
      if (P.y[k] > vista) continue; const ok = firme(w, k); if (ok !== !!estava[k]) { estava[k] = +ok; if (ok) veio[k] = tempo; else foi[k] = tempo; }
      pose(w, k, w.passo); let { x, y, z, c, s } = O, e = 1, tx = 0, tz = 0, cor3 = tons[k], claro = 1; if (incl) { y += incl[0] * x + incl[1] * z; tx = incl[0]; tz = incl[1]; }
      if (!ok) { const t = tempo - foi[k]; if (foi[k] < 0 || t > 0.9) continue; y -= 9 * t * t; tx += t * 0.5 * ((k % 3) - 1); tz += t * 0.5 * ((k % 2) * 2 - 1); e = 1 - t * 0.35; this.deQuem[k].poe(x, y, z, c, s, e, 1, e, cor3, tx, tz, 0.85); continue; }
      const nasce = tempo - veio[k]; if (nasce < 0.3) e = 0.3 + 0.7 * (nasce / 0.3);
      const f = falta(w, k), avisa = f > 0 && f <= aviso; let marca = A.marca ? A.marca(w, k) : -1;
      if (A.quica) e *= 1 - w.v[k] * 0.09;
      if (avisa) { const g = 0.035 + 0.05 * (1 - f / aviso); x += Math.sin(tempo * 47 + k) * g; z += Math.cos(tempo * 41 + k * 2) * g; y -= 0.07 + 0.09 * (1 - f / aviso); tx += Math.sin(tempo * 33 + k) * 0.03; claro = Math.floor(tempo * 7) % 2 ? 1.18 : 0.8; }
      if (marca >= 0 && marca < 5 && A === ARENAS[12]) cor3 = tom(COR_SIMBOLO[marca]); if (A.gel) { const q = P.y[k] / (P.alto || 1); claro *= 0.82 + 0.25 * q; } else if (P.y[k] > 0.1 && !A.anda) claro *= 0.94 + 0.07 * P.y[k];
      this.deQuem[k].poe(x, y, z, c, s, e, 1, e, cor3, tx, tz, claro); if (A.sobe) { this.bolas.poe(x, y - 1.35, z, 1, 0, 1.05, 1.1, 1.05, tom(["#ff7f92", "#5fc8e8", "#ffd45c", "#7ddb6a", "#b79bff"][P.t[k]])); }
      if (P.f[k] === 3) { const m = (P.a[k] + P.b[k]) / 2; x += m * c; z += m * s; } const tam = P.f[k] === 3 ? P.b[k] - P.a[k] : P.a[k] * 2;
      if (avisa) { const l = tam * (P.f[k] === 1 || P.f[k] === 2 ? 0.76 : 0.94); this.decal(CELULA.alerta, x, y, z, l, l, c, s, BRANCO, 0.95, tx, tz); }
      if (marca >= 0) { if (marca === 7) { c = -c; s = -s; } this.decal(marca === 7 ? 6 : marca, x, y + 0.004, z, tam * 0.72, tam * 0.72, c, s, BRANCO, marca === 9 ? 0.35 : A.esteira ? 0.55 : 1, tx, tz); }
      else if (A.quica && w.v[k] >= 3 && !avisa) this.decal(CELULA.alerta, x, y, z, tam * 0.68, tam * 0.68, c, s, BRANCO, 0.9); // só aguenta mais um pulo
      else if (A.racha && !A.quica && w.v[k] && !avisa) this.decal([0, 8, 16, 17][Math.min(3, w.v[k])], x, y, z, tam * 0.95, tam * 0.95, 1, 0, BRANCO, 0.9);
    }
    for (let s = 0; s < 2; s++) { const k = w.it[s * 2]; if (k < 0 || !firme(w, k)) continue; meio(w, k); const y = topo(w, k, O.x, O.z) + 0.75 + Math.sin(tempo * 3) * 0.1, i = this.placas.poe(O.x, y, O.z, 1, 0, 0.85, 0.85, 0.85, BRANCO); if (i >= 0) { this.cel2.array[i * 2] = CELULA.poder0 + w.it[s * 2 + 1]; this.cel2.array[i * 2 + 1] = 1; } this.decal(CELULA.sombra, O.x, y - 0.75, O.z, 0.8, 0.8, 1, 0, BRANCO, 0.5); }
    for (const t of w.pt) if (t[3] > w.passo) { const f = Math.min(1, (t[3] - w.passo) / 25), b = tom("#ffffff"); for (let i = 0; i < 7; i++) { const a = i * 1.047, d = i ? 0.72 : 0; this.bolas.poe(t[0] + Math.cos(a) * d, t[1] - 0.26, t[2] + Math.sin(a) * d, 1, 0, 0.5 * f, 0.27 * f, 0.5 * f, b); } }
  }
  coisas(w, p, tempo) {
    const { A } = this, verm = tom("#ff5a4f"), am = tom("#ffd23d"), br = tom("#ffffff"), azul = tom("#38b6ff");
    if (A.coisas) for (const o of A.coisas(w, p)) {
      if (o.t === "barra") { const f = p - w.passo, a = Math.atan2(o.s, o.c) + (o.om / 30) * f, c = Math.cos(a), s = Math.sin(a), n = 6; for (let i = 0; i < n; i++) for (const l of o.dois ? [1, -1] : [1]) { const d = 0.6 + ((i + 0.5) / n) * (o.l - 0.6); this.rolos.poe(c * d * l, o.y, s * d * l, c, s, (o.l - 0.6) / n, o.r, o.r, i % 2 ? br : o.alta ? tom("#a87bff") : verm); } this.rolos.poe(0, 1, 0, 0.001, 0, 0.001, 0.001, 0.001, br); this.bolas.poe(0, 0.5, 0, 1, 0, 0.55, 1.5, 0.55, am); if (!o.alta) for (const l of o.dois ? [1, -1] : [1]) this.decal(CELULA.sombra, (c * o.l * l) / 2, 0, (s * o.l * l) / 2, o.l, 0.9, c, s, br, 0.55); }
      else if (o.parede) { const L = o.larg, y = o.h / 2, z = o.s * o.dz, xs = o.vaos.map(([a, b]) => [-a * o.dz - b, -a * o.dz + b]).sort((a, b) => a[0] - b[0]); let de = -L; const poe = (a, b) => { if (b - a > 0.05) { this.cubos.poe((a + b) / 2, y, z, 1, 0, b - a, o.h, 0.5, verm); this.cubos.poe((a + b) / 2, o.h + 0.06, z, 1, 0, b - a, 0.16, 0.62, am); } }; for (const [a, b] of xs) { poe(de, a); de = Math.max(de, b); for (const q of [a, b]) this.bolas.poe(q, o.h + 0.2, z, 1, 0, 0.2, 0.2, 0.2, br); this.decal(CELULA.seta, (a + b) / 2, 0, z + o.dz * 1.3, 1, 1, 0, -o.dz, br, 0.9); } poe(de, L); }
      else if (o.t === "onda") { const l = w.P.raio * 1.42, c = -o.dz, s = o.dx, x = o.dx * o.s, z = o.dz * o.s; this.rolos.poe(x, 0.12, z, c, s, l, 0.5, 0.55, azul); this.rolos.poe(x + o.dx * 0.12, 0.42, z + o.dz * 0.12, c, s, l, 0.17, 0.22, br); for (let i = -3; i < 4; i++) this.decal(CELULA.seta, x + o.dx * 1.4 + (c * i * l) / 7, 0, z + o.dz * 1.4 + (s * i * l) / 7, 0.8, 0.8, o.dx, o.dz, br, 0.55); }
      else if (o.t === "bola") { const c = Math.sqrt(o.vx * o.vx + o.vz * o.vz), dx = o.vx / c, dz = o.vz / c; if (o.espera) { const L = 24; for (let i = 0; i < 6; i++) this.decal(CELULA.listras, o.x0 + dx * (2 + i * 4), 0, o.z0 + dz * (2 + i * 4), 4, o.r * 2, dx, dz, tom("#ff6f61"), 0.45 + 0.3 * Math.sin(tempo * 12)); void L; } const g = tempo * 5; this.bolas.poe(o.x, o.r, o.z, 1, 0, o.r, o.r, o.r, tom("#ff9f1c")); for (let i = 0; i < 4; i++) { const a = g + i * 1.571; this.bolas.poe(o.x + dx * Math.cos(a) * o.r * 0.8, o.r + Math.sin(-a) * o.r * 0.8, o.z + dz * Math.cos(a) * o.r * 0.8, dx, dz, o.r * 0.32, o.r * 0.32, o.r * 0.45, br); } this.decal(CELULA.sombra, o.x, 0, o.z, o.r * 2.6, o.r * 2.6, 1, 0, br, 0.8); }
      else if (o.t === "marsh") { this.decal(CELULA.alvo, o.x, 0, o.z, 3.3 * (0.5 + o.f * 0.5), 3.3 * (0.5 + o.f * 0.5), Math.cos(tempo * 3), Math.sin(tempo * 3), br, 0.95); const y = o.y + 0.55; this.rolos.poe(o.x, y, o.z, 1, 0, 1.3, 0.75, 0.75, tom("#ffd9e8"), Math.sin(tempo * 4) * 0.4, 0.2); }
    }
    if (A.inclina) for (const b of w.b) { const y = w.x[0] * b[0] + w.x[1] * b[1], f = b[2] - w.passo; if (f > 0) this.decal(CELULA.alvo, b[0], y, b[1], 2.2, 2.2, Math.cos(tempo * 3), Math.sin(tempo * 3), br, 0.95, w.x[0], w.x[1]); this.bolas.poe(b[0], y + 0.55 + Math.max(0, f) * 0.3, b[1], 1, 0, 0.85, 0.7, 0.85, tom("#8f6b4a")); this.bolas.poe(b[0], y + 1.25 + Math.max(0, f) * 0.3, b[1], 1, 0, 0.24, 0.26, 0.24, tom("#6e4f34")); }
    if (A.vento) { const v = A.vento(w); if ((v[0] || v[1]) && this.poeira.length < NIVEIS[this.nivel].po && Math.random() < 0.6) { const R = w.P.raio; this.poeira.push({ x: (Math.random() * 2 - 1) * R - v[0] * 0.3, y: 0.3 + Math.random() * 2, z: (Math.random() * 2 - 1) * R - v[1] * 0.3, vx: v[0] * 1.3, vy: 0, vz: v[1] * 1.3, t: 0, d: 0.8, c: br, e: 0.7, g: 0 }); } }
  }
  bonecos(w, pos, dt, tempo, eu) {
    const { A } = this, alto = w.P.alto + (A.sobe ? 0 : 0), m = this.palco ? 1.25 : 1;
    for (const [i, g] of this.gente.entries()) {
      const j = w.j[i]; g.extra.visible = false; if (g.nome) g.nome.visible = false; if (!j) continue; const q = pos[i], alvo = Math.atan2(j.fx, j.fz); let d = alvo - g.giro; d -= Math.round(d / 6.28318) * 6.28318; g.giro += d * Math.min(1, dt * 14); const s = Math.sin(g.giro), c = Math.cos(g.giro); // para a frente do boneco: (s, c)
      const C3 = g.cor, R = (x, y, z) => [q.x + x * c + z * s, y, q.z - x * s + z * c];
      if (j.vivo === 0) { // virou nuvem
        const base = this.palco || eu !== i ? alto + 2.3 : alto + 2.6; g.y += (base - g.y) * Math.min(1, dt * 2.5); const y = g.y + Math.sin(tempo * 1.8 + i) * 0.12, b = tom("#ffffff"); for (const [x, yy, z, e] of [[0, 0, 0, 0.5], [0.45, -0.08, 0, 0.34], [-0.45, -0.1, 0, 0.36], [0.12, 0.24, -0.08, 0.36]]) { const v = R(x, y + yy, z); this.bolas.poe(v[0], v[1], v[2], 1, 0, e, e * 0.82, e, b); } { const v = R(0, y - 0.3, 0); this.bolas.poe(v[0], v[1], v[2], 1, 0, 0.42, 0.16, 0.42, C3); } this.rostos.poe(...R(0, y - 0.7, 0.14), c, -s, 1.05, 1.05, 1.05, BRANCO);
        const k = chaoEm(w, q.x, q.z, 60, 0.3); if (k >= 0 && (eu === i || this.palco)) this.decal(CELULA.anel, q.x, C.y, q.z, eu === i ? 4.6 : 1.4, eu === i ? 4.6 : 1.4, 1, 0, eu === i ? tom("#ffffff") : C3, 0.55); if (g.nome) this.nome(g, q.x, y + 0.75, q.z, i === eu); continue;
      }
      if (j.vivo === 2) continue; g.y = q.y;
      const v = Math.sqrt(j.vx * j.vx + j.vz * j.vz), chao = j.k >= 0; g.passo += v * dt * 2.6; g.amassa += ((chao ? 0 : Math.max(-0.16, Math.min(0.2, j.vy * 0.022))) - g.amassa) * Math.min(1, dt * 12); g.soco = Math.max(0, g.soco - dt * 4); if (j.to) g.tonto = 0.25; else g.tonto = Math.max(0, g.tonto - dt);
      const bal = chao ? Math.abs(Math.sin(g.passo)) * 0.07 * Math.min(1, v / 3) : 0, ey = m * (1 + g.amassa), ex = m * (1 - g.amassa * 0.5), y = q.y + bal, tx = g.tonto ? Math.sin(tempo * 22) * 0.16 : s * Math.min(0.14, v * 0.025) * -1, tz = g.tonto ? Math.cos(tempo * 19) * 0.16 : c * Math.min(0.14, v * 0.025) * -1;
      const pisca = j.prot > 0 && !w.fimEm && Math.floor(tempo * 9) % 2 ? 1.45 : 1; this.corpos.poe(q.x, y, q.z, c, -s, ex, ey, ex, C3, tx, tz, pisca); this.rostos.poe(q.x, y, q.z, c, -s, ex, ey, ex, BRANCO, tx, tz);
      const x3 = g.extra; x3.visible = true; x3.matrixAutoUpdate = false; x3.matrix.set(c * ex, -tx * ey, s * ex, q.x, (tx * c - tz * s) * ex, ey, (tz * c + tx * s) * ex, y, -s * ex, -tz * ey, c * ex, q.z, 0, 0, 0, 1); x3.matrixWorldNeedsUpdate = true;
      const f = Math.sin(g.passo) * Math.min(1, v / 2.5), pula = !chao && j.ag < 0; for (const l of [-1, 1]) {
        const pe = R(l * 0.17 * m, y + (pula ? 0.02 : 0.08 + Math.max(0, f * l) * 0.12) * m, (chao ? f * l * 0.2 : -0.08) * m); this.membros.poe(pe[0], pe[1], pe[2], c, -s, 1.1 * m, 0.8 * m, 1.4 * m, C3, 0, 0, 0.72);
        const ma = j.ag >= 0 ? R(l * 0.26 * m, y + 1.02 * m, 0.34 * m) : g.soco ? R(l * 0.2 * m, y + 0.45 * m, (0.4 + Math.sin(g.soco * 3.14) * 0.32) * m) : pula ? R(l * 0.5 * m, y + (0.72 + g.amassa) * m, 0.05) : w.fimEm && j.vivo === 1 ? R(l * 0.45 * m, y + (0.95 + Math.sin(tempo * 14 + l) * 0.1) * m, 0.05) : R(l * 0.44 * m, y + 0.36 * m, -f * l * 0.2 * m); this.membros.poe(ma[0], ma[1], ma[2], c, -s, m, m, m, C3, 0, 0, 0.86); }
      const k = chaoEm(w, q.x, q.z, q.y + 0.3, 0.1); if (k >= 0) { const longe = Math.max(0.35, 1 - (q.y - C.y) * 0.12); this.decal(CELULA.sombra, q.x, C.y + 0.006, q.z, 1.05 * m, 1.05 * m, 1, 0, BRANCO, 0.75 * longe, A.inclina ? w.x[0] : 0, A.inclina ? w.x[1] : 0); if (i === eu) this.decal(CELULA.anel, q.x, C.y + 0.01, q.z, 1.25, 1.25, 1, 0, C3, 0.9, A.inclina ? w.x[0] : 0, A.inclina ? w.x[1] : 0); }
      if (j.pd) { const n = this.placas.poe(q.x, y + 1.62 * m, q.z, 1, 0, 0.42 * m, 0.42 * m, 0.42, BRANCO); if (n >= 0) { this.cel2.array[n * 2] = CELULA.poder0 + j.pd - 1; this.cel2.array[n * 2 + 1] = j.pd === 3 || j.pa - w.passo > 45 || Math.floor(tempo * 6) % 2 ? 1 : 0.3; } } if (j.pq) { this.bolas.poe(q.x, y + 2.05, q.z, 1, 0, 0.75, 0.42, 0.75, tom("#ff7f92")); this.bolas.poe(q.x, y + 2.3, q.z, 1, 0, 0.45, 0.26, 0.45, tom("#ffffff")); }
      if (g.nome) this.nome(g, q.x, y + (j.pd ? 2 : 1.55) * m, q.z, i === eu); if (i === eu && this.vela) this.vela.position.set(q.x, q.y + 1.8, q.z + 0.4);
    }
  }
  nome(g, x, y, z, eu) { const n = g.nome, e = this.dist * (this.palco ? 0.042 : 0.03) * (eu && !this.palco ? 0 : 1); if (!e) return; n.visible = true; n.position.set(x, y, z); n.scale.set(e * n.razao, e, 1); }
  voando(dt) { for (let i = this.poeira.length - 1; i >= 0; i--) { const q = this.poeira[i]; q.t += dt; if (q.t >= q.d) { this.poeira.splice(i, 1); continue; } q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const e = q.e * (1 - q.t / q.d); this.po.poe(q.x, q.y, q.z, 1, 0, e, e, e, q.c); } }
  camera(w, pos, dt, eu, mostrando, tempo) {
    const { cam, alvo } = this, P = w.P, vf = Math.tan((cam.fov * Math.PI) / 360), hf = vf * cam.aspect; let x = 0, y, z = 0, d, ang = 0.92; // ang: quanto olha de cima
    if (eu >= 0 && !mostrando) { const j = w.j[eu], q = pos[eu]; d = Math.max(4.9 / hf, 5.3 / vf); x = q.x * 0.94; z = q.z * 0.94 - 0.6; y = j.vivo === 1 ? q.y : j.vivo === 0 ? P.alto * 0.6 : this.alvo.y; if (j.vivo === 0) d *= 1.25; if (j.vivo === 2) { x = alvo.x; z = alvo.z; } if (this.A.sobe || this.A.anda) d *= 1.08; }
    else { const vivos = pos.filter((_, i) => w.j[i].vivo === 1).map((p) => p.y); y = P.nv.some((n) => n) && vivos.length ? Math.max(P.baixo, Math.max(...vivos) - 1) : P.alto * 0.4; d = Math.max((P.raio + 0.6) / hf, ((P.raio + 0.5) * Math.sin(ang) + 0.9) / vf) * (P.nv.some((n) => n) ? 1.16 : 1.02) + P.raio * 0.24; z = 0.9; if (mostrando && !this.palco) x = Math.sin(tempo * 0.3) * 1.5; }
    const f = this.pulou ? 1 : Math.min(1, dt * 7), fy = this.pulou ? 1 : Math.min(1, dt * 4); alvo.x += (x - alvo.x) * f; alvo.z += (z - alvo.z) * f; alvo.y += (y - alvo.y) * fy; this.dist += (d - this.dist) * (this.pulou ? 1 : Math.min(1, dt * 2.5)); this.pulou = false;
    cam.position.set(alvo.x, alvo.y + Math.sin(ang) * this.dist, alvo.z + Math.cos(ang) * this.dist); cam.lookAt(alvo.x, alvo.y, alvo.z); this.ceu.position.copy(cam.position);
  }
  soltar() { for (const p of this.pisos) p.solta(); for (const b of [this.figs, this.placas, this.corpos, this.rostos, this.membros, this.bolas, this.rolos, this.cubos, this.po]) b.solta(); this.turma([]); for (const m of [this.volta, this.ceu, this.mar]) if (m) { m.geometry.dispose(); } this.ceu.material.dispose(); this.mar.material.dispose(); this.mat.dispose(); this.matFig.dispose(); this.fig.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
