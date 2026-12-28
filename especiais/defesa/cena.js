// O desenho em 3D. Tudo que se repete (monstrinhos, montagens, gente, confete) é InstancedMesh: uma chamada por tipo, não por boneco.
// Sem mapa de sombras: a sombra é uma mancha embaixo de cada um, e a das paredes já vem pintada no chão. A ideia das peças repetidas veio de esquadrao/cena.js.
import * as T from "../../comum/tres/three.min.js?v=76cacd76d3";
import { MAX_OBRAS, MAX_VIVOS, MONSTROS, OBRAS } from "./dados.js?v=76cacd76d3";
import { C, MAPAS } from "./mapas.js?v=76cacd76d3";
import { texturaMassa } from "./massa.js?v=76cacd76d3";
import { andaresDoBolo, chapeu, formaArma, formaMonstro, formaObra, malhaDoLugar, pecas, semente, TEMAS } from "./modelos.js?v=76cacd76d3";

const v3 = new T.Vector3(), u3 = new T.Vector3(1, 1, 1), q4 = new T.Quaternion(), eu3 = new T.Euler(), m4 = new T.Matrix4(), base4 = new T.Matrix4(), c3 = new T.Color(), eixoY = new T.Vector3(0, 1, 0), eixoZ = new T.Vector3(0, 0, 1), w3 = new T.Vector3();
export const CONFETE = ["#ffd23d", "#ff5a4f", "#4aa8ff", "#48c774", "#ff8fcf", "#ffffff"];
const NITIDEZ = [2, 1.5, 1.15, 0.85, 0.62], TETO_FX = 300;

function pintarChao(L, tema) {
  const t = TEMAS[tema], q = 32, c = document.createElement("canvas"); c.width = L.W * q; c.height = L.H * q; const x = c.getContext("2d"), alta = (a, b) => a >= 0 && b >= 0 && a < L.W && b < L.H && L.g[b * L.W + a] === "#";
  for (let b = 0; b < L.H; b++) for (let a = 0; a < L.W; a++) {
    const ch = L.g[b * L.W + a], X = a * q, Y = b * q, viz = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([p, r]) => L.g[(b + r) * L.W + a + p]).filter(Boolean), dentro = ch === "." || "BJ".includes(ch) || (ch !== "," && ch !== "~" && viz.filter((v) => ".BJ".includes(v)).length >= viz.filter((v) => v === ",").length);
    if (ch === "~") { x.fillStyle = t.agua; x.fillRect(X, Y, q, q); x.strokeStyle = tema === "lua" ? "#ffffff30" : "#ffffff55"; x.lineWidth = 2; for (let k = 0; k < 2; k++) { const h = semente(a + k, b); x.beginPath(); x.arc(X + h * q, Y + semente(b, a + k) * q, 3 + h * 4, 0.2, 2.6); x.stroke(); } continue; }
    const [c1, c2, des] = dentro ? t.dentro : [...t.fora, "mato"]; x.fillStyle = (a + b) % 2 && des !== "tabua" ? c2 : c1; x.fillRect(X, Y, q, q);
    if (des === "tabua") { for (let k = 0; k < 4; k++) { x.fillStyle = semente(a * 3 + k, b) > 0.5 ? c1 : c2; x.fillRect(X, Y + k * 8, q, 7); } x.fillStyle = "#00000018"; for (let k = 0; k < 4; k++) x.fillRect(X, Y + k * 8 + 7, q, 1); x.fillRect(X + ((semente(a, b) * q) | 0), Y + ((b + a) % 4) * 8, 1, 7); }
    else if (des === "pedra" || des === "chapa") { x.strokeStyle = des === "chapa" ? "#ffffff40" : "#00000020"; x.lineWidth = 1.5; x.strokeRect(X + 1, Y + 1, q - 2, q - 2); } else { x.fillStyle = dentro ? "#ffffff30" : tema === "lua" ? "#00000018" : "#ffffff28"; for (let k = 0; k < 3; k++) { const r = 1.5 + semente(a, b + k) * (tema === "lua" ? 5 : 2); x.beginPath(); x.arc(X + semente(a + k, b) * q, Y + semente(b + k, a) * q, r, 0, 7); x.fill(); } }
  }
  for (let b = 0; b < L.H; b++) for (let a = 0; a < L.W; a++) { if (alta(a, b)) { const g = x.createRadialGradient(a * q + 22, b * q + 22, 12, a * q + 22, b * q + 22, 34); g.addColorStop(0, "#1a103050"); g.addColorStop(1, "#1a103000"); x.fillStyle = g; x.fillRect(a * q - 14, b * q - 14, 74, 74); } else if (L.g[b * L.W + a] === "o") { const g = x.createRadialGradient(a * q + 17, b * q + 17, 8, a * q + 17, b * q + 17, 22); g.addColorStop(0, "#1a103055"); g.addColorStop(1, "#1a103000"); x.fillStyle = g; x.fillRect(a * q - 6, b * q - 6, 46, 46); } }
  const r = new T.CanvasTexture(c); r.colorSpace = T.SRGBColorSpace; r.anisotropy = 4; return r;
}

export class Cena {
  /** gente: [{ nome, cor, of }] ; eu: quem joga aqui, ou -1. */
  constructor(tela, L, gente, eu, { nivel = 0, aoPerder, aoVoltar } = {}) {
    this.tela = tela; this.L = L; this.gente = gente; this.eu = eu; const tema = MAPAS[L.k].tema, tm = (this.tm = TEMAS[tema]); this.descarte = []; const g = (this.guarda = (o) => (this.descarte.push(o), o));
    const r = (this.r = new T.WebGLRenderer({ canvas: tela, antialias: nivel < 2, powerPreference: "high-performance", stencil: false })); r.toneMapping = T.NoToneMapping;
    this.perdeu = (e) => { e.preventDefault(); this.morta = true; aoPerder?.(); }; this.voltou = () => { this.morta = false; aoVoltar?.(); }; tela.addEventListener("webglcontextlost", this.perdeu); tela.addEventListener("webglcontextrestored", this.voltou);
    const s = (this.s = new T.Scene()); this.cam = new T.PerspectiveCamera(62, 1, 0.1, 230); this.cam.rotation.order = "YXZ"; s.fog = new T.Fog(...tm.nevoa);
    const cv = document.createElement("canvas"); cv.width = 4; cv.height = 256; const x = cv.getContext("2d"), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, tm.ceu[0]); gr.addColorStop(0.5, tm.ceu[1]); gr.addColorStop(1, tm.ceu[1]); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); const ct = g(new T.CanvasTexture(cv)); ct.colorSpace = T.SRGBColorSpace;
    this.ceu = new T.Mesh(g(new T.SphereGeometry(200, 14, 10)), g(new T.MeshBasicMaterial({ map: ct, side: T.BackSide, fog: false, depthWrite: false }))); this.ceu.renderOrder = -1; s.add(this.ceu);
    const sol = new T.DirectionalLight("#fff3dc", 2.1); sol.position.set(0.55, 1, 0.4); s.add(sol, new T.HemisphereLight(tema === "lua" ? "#cfd6ff" : "#eaf4ff", tema === "lua" ? "#8d86b8" : "#c2a284", 1.75));
    this.liso = g(new T.MeshLambertMaterial({ vertexColors: true })); const mat = g(new T.MeshLambertMaterial({ vertexColors: true, map: g(texturaMassa()) })), casa = new T.Mesh(g(malhaDoLugar(L, tema)), mat); casa.matrixAutoUpdate = false; s.add(casa);
    const chao = new T.Mesh(g(new T.PlaneGeometry(L.larg, L.fundo)), g(new T.MeshLambertMaterial({ map: g(pintarChao(L, tema)) }))); chao.rotation.x = -Math.PI / 2; chao.position.set(L.larg / 2, 0, L.fundo / 2); s.add(chao);
    const longe = new T.Mesh(g(new T.PlaneGeometry(400, 400)), g(new T.MeshLambertMaterial({ color: tema === "navio" ? tm.agua : tm.fora[1] }))); longe.rotation.x = -Math.PI / 2; longe.position.set(L.larg / 2, -0.12, L.fundo / 2); s.add(longe);
    this.bolo = andaresDoBolo().map((q) => { const m = new T.Mesh(g(q), this.liso); m.position.set(L.bx, 0, L.bz); s.add(m); return m; }); this.boloVida = 1; this.boloTreme = 0;
    this.plano = g(new T.PlaneGeometry(1, 1)); this.turma(gente); this.enfeites(); this.bichos = new Map(); this.obras = new Map(); this.quadros = []; this.nivel = nivel; this.tremor = 0; this.w = this.a = 1; this.lista = []; this.fx = []; this.riscos = []; this.aneis = [];
  }
  inst(geo, mat, n, cor = false) { const m = new T.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; if (cor) m.setColorAt(0, c3.set("#fff")); this.s.add(m); this.descarte.push(m); return m; }
  turma(gente) {
    const n = gente.length, g = pecas(); for (const k in g) this.guarda(g[k]); this.pec = { corpo: this.inst(g.corpo, this.liso, n, true), rosto: this.inst(g.rosto, this.liso, n), perna: this.inst(g.perna, this.liso, n * 2, true), braco: this.inst(g.braco, this.liso, n * 2, true), nuvem: this.inst(g.nuvem, this.liso, n) }; this.estrelas = this.inst(g.estrela, this.liso, MAX_OBRAS * 2);
    this.chapeus = [0, 1, 2, 3, 4].map((o) => this.inst(this.guarda(chapeu(o)), this.liso, n)); this.anda = gente.map(() => ({ f: 0, x: 0, z: 0, v: 0, coice: 0 })); this.formas = new Map();
    this.armas = gente.map(() => { const m = new T.Mesh(this.arma(0), this.liso); m.matrixAutoUpdate = false; m.visible = false; m.frustumCulled = false; this.s.add(m); return m; });
    this.placas = gente.map((p) => { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const z = c.getContext("2d"); z.font = "800 38px Baloo, sans-serif"; z.textAlign = "center"; z.textBaseline = "middle"; z.lineWidth = 9; z.strokeStyle = "#141d3acc"; z.lineJoin = "round"; z.strokeText(p.nome, 128, 34); z.fillStyle = p.cor; z.fillText(p.nome, 128, 34); const t = this.guarda(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(this.guarda(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, sizeAttenuation: false }))); s.visible = false; this.s.add(s); return s; });
  }
  arma(a) { if (!this.formas.has(a)) this.formas.set(a, this.guarda(formaArma(a))); return this.formas.get(a); }
  enfeites() {
    const redondo = (f) => { const c = document.createElement("canvas"); c.width = c.height = 64; f(c.getContext("2d")); const t = this.guarda(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; return t; }, basico = (o) => this.guarda(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o })), deitado = this.guarda(this.plano.clone().rotateX(-Math.PI / 2));
    this.sombra = this.inst(deitado, basico({ map: redondo((x) => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, "rgba(20,12,40,.5)"); g.addColorStop(0.6, "rgba(20,12,40,.32)"); g.addColorStop(1, "rgba(20,12,40,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), polygonOffset: true, polygonOffsetFactor: -2 }), 110);
    this.anel = this.inst(deitado, basico({ map: redondo((x) => { x.strokeStyle = "#fff"; x.lineWidth = 7; x.beginPath(); x.arc(32, 32, 27, 0, 7); x.stroke(); }), polygonOffset: true, polygonOffsetFactor: -3 }), 40, true);
    this.disco = this.inst(deitado, basico({ map: redondo((x) => { x.fillStyle = "#ffffff55"; x.strokeStyle = "#ffffff"; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 29, 0, 7); x.fill(); x.stroke(); }), polygonOffset: true, polygonOffsetFactor: -3 }), 24, true);
    const bola = this.guarda(new T.IcosahedronGeometry(1, 1)); this.pingos = this.inst(bola, this.guarda(new T.MeshLambertMaterial({})), TETO_FX, true); this.risco = this.inst(this.guarda(new T.BoxGeometry(1, 1, 1)), basico({ opacity: 0.85, fog: false }), 60, true);
    this.fundoVida = this.inst(this.plano, basico({ color: "#1a1030", opacity: 0.75, depthTest: false }), 90); this.vida = this.inst(this.plano, basico({ depthTest: false }), 90, true); this.fundoVida.renderOrder = 8; this.vida.renderOrder = 9;
    this.seta = this.inst(this.guarda(new T.ConeGeometry(0.7, 1.5, 4)), this.guarda(new T.MeshBasicMaterial({ color: "#ff4a5e", fog: false })), 8);
    this.quadro = new T.Mesh(this.guarda(new T.PlaneGeometry(1.94, 1.94)), basico({ color: "#7dff9a", opacity: 0.45, polygonOffset: true, polygonOffsetFactor: -4 })); this.quadro.rotation.x = -Math.PI / 2; this.quadro.position.y = 0.03; this.quadro.visible = false; this.s.add(this.quadro);
    this.alcance = new T.Mesh(this.guarda(new T.RingGeometry(0.985, 1, 48)), basico({ color: "#ffffff", opacity: 0.6, side: T.DoubleSide })); this.alcance.rotation.x = -Math.PI / 2; this.alcance.position.y = 0.05; this.alcance.visible = false; this.s.add(this.alcance);
    this.mat2 = this.guarda(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.6 })); this.fantasma = new T.Mesh(this.plano, this.mat2); this.fantasma.visible = false; this.s.add(this.fantasma); this.fantasma2 = new T.Mesh(this.plano, this.mat2); this.fantasma2.visible = false; this.s.add(this.fantasma2);
    this.lencol = this.guarda(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.35 }));
  }

  // ---------- efeitos ----------
  pingo(p) { if (this.fx.length >= TETO_FX) this.fx.shift(); this.fx.push(p); }
  espalha(x, y, z, cores, n, forca, tam, vida = 700) { if (this.nivel > 2) n = Math.ceil(n * 0.6); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.5 - 0.2; this.pingo({ x, y, z, vx: Math.cos(a) * Math.cos(b) * forca * (0.4 + Math.random()), vy: Math.sin(b) * forca + forca * 0.6, vz: Math.sin(a) * Math.cos(b) * forca * (0.4 + Math.random()), c: cores[i % cores.length], r: tam * (0.6 + Math.random() * 0.8), t: 0, v: vida * (0.7 + Math.random() * 0.6) }); } }
  estoura(t, x, z) { const T1 = MONSTROS[t], y = T1.voa ? 1.4 : T1.r; this.espalha(x, y, z, [T1.cor, ...CONFETE], T1.chefe ? 70 : t === 8 ? 5 : 11, T1.chefe ? 8 : 3.8, T1.chefe ? 0.17 : 0.085, T1.chefe ? 2000 : 850); this.roda(x, z, T1.r * 3, T1.cor, 320); if (T1.chefe) this.tremor = 1; }
  roda(x, z, r, cor, vida = 400) { this.aneis.push({ x, z, r, c: cor, t: 0, v: vida }); if (this.aneis.length > 40) this.aneis.shift(); }
  /** Uma bolinha que voa de um ponto a outro (só desenho: o acerto quem decide é a sala). */
  voa(de, ate, cor, tam, vel, arco = 0) { const d = Math.hypot(ate[0] - de[0], ate[2] - de[2]); this.pingo({ de, ate, arco, c: cor, r: tam, t: 0, v: Math.max(40, (d / vel) * 1000) }); }
  liga(p, cor, vida = 160, grossura = 0.07) { for (let i = 0; i + 1 < p.length; i++) { this.riscos.push({ a: p[i], b: p[i + 1], c: Array.isArray(cor) ? cor[i % cor.length] : cor, t: 0, v: vida, g: grossura }); if (this.riscos.length > 58) this.riscos.shift(); } }

  // ---------- a turma ----------
  /** l: [{ i, x, z, yaw, est, arma, of, hp, re, ol, rola }] */
  povoar(l, dt, em, primeira = false) {
    const P = this.pec; let n = 0, k = 0, nu = 0; const ch = [0, 0, 0, 0, 0]; this.manchas = 0; this.barras = 0; this.discos = 0; for (const m of this.armas) m.visible = false; for (const s of this.placas) s.visible = false;
    for (const p of l) {
      const g = this.gente[p.i], a = this.anda[p.i], d = Math.hypot(p.x - a.x, p.z - a.z); a.v += ((d < 2 ? (d / Math.max(1, dt)) * 1000 : 0) - a.v) * Math.min(1, dt / 90); a.x = p.x; a.z = p.z; a.f += a.v * dt * 0.0042; a.coice *= Math.exp(-dt / 80); const so = primeira && p.i === this.eu, bal = Math.min(1, a.v / 4);
      if (!so) { this.placas[p.i].visible = p.i !== this.eu; this.placas[p.i].position.set(p.x, p.est === 1 ? 1.2 : 2.35, p.z); }
      this.mancha(p.x, p.z, p.est === 2 ? 0.7 : 1.15); if (p.ol) this.marcaDisco(p.x, p.z, 1, "#ffd23d"); if (p.est === 1) { this.marcaDisco(p.x, p.z, 1.9, p.re > 0 ? "#7dff9a" : "#ff6b8a"); this.barra(p.x, 1.55, p.z, p.re, "#7dff9a", 1.2); }
      if (p.est === 2) { if (so) continue; m4.compose(v3.set(p.x, 0.25 + Math.sin(em / 400 + p.i) * 0.12, p.z), q4.setFromAxisAngle(eixoY, p.yaw), u3); P.nuvem.setMatrixAt(nu++, m4); continue; }
      const cai = p.est === 1; eu3.set(cai ? -1.35 : p.rola ? -em * 0.02 : bal * -0.08, p.yaw, 0, "YXZ"); base4.compose(v3.set(p.x, cai ? 0.28 : p.rola ? 0.5 : Math.abs(Math.sin(a.f)) * 0.07 * bal, p.z), q4.setFromEuler(eu3), p.rola ? w3.set(0.8, 0.7, 0.8) : u3);
      const mira = !cai && !p.rola, arma = this.armas[p.i], A = this.arma(p.arma); if (arma.userData.id !== p.arma) { arma.geometry = A; arma.userData.id = p.arma; }
      if (so) { eu3.set(p.pit + a.coice * 0.12, p.yaw, 0, "YXZ"); q4.setFromEuler(eu3); v3.set(0.26, -0.26, -0.55 + a.coice * 0.08).applyQuaternion(q4); arma.matrix.compose(v3.add(this.cam.position), q4, w3.setScalar(1)); arma.visible = mira; continue; }
      const poe = (m, i, cor) => { m.setMatrixAt(i, m4); if (cor) m.setColorAt(i, c3.set(cor)); }, peca = (x, y, z, rx, ry) => { eu3.set(rx, ry, 0, "XYZ"); m4.compose(v3.set(x, y, z), q4.setFromEuler(eu3), u3).premultiply(base4); };
      m4.copy(base4); poe(P.corpo, n, g.cor); poe(P.rosto, n); this.chapeus[p.of].setMatrixAt(ch[p.of]++, base4);
      for (const s of [0, 1]) { peca(s ? 0.13 : -0.13, 0.62, 0, Math.sin(a.f + s * Math.PI) * 0.85 * bal, 0); poe(P.perna, k + s, g.cor); peca(s ? 0.29 : -0.29, 1.06, 0, mira ? 0.1 : -0.9, s ? 0.35 : -0.55); poe(P.braco, k + s, g.cor); }
      arma.matrix.compose(v3.set(0.12, 1.08, -0.42 + a.coice * 0.12), q4.setFromEuler(eu3.set(a.coice * 0.2 - (p.rec ? 0.7 : 0), 0, 0)), w3.setScalar(1.35)).premultiply(base4); arma.visible = mira; n++; k += 2;
    }
    P.corpo.count = P.rosto.count = n; P.perna.count = P.braco.count = k; P.nuvem.count = nu; ch.forEach((q, o) => { this.chapeus[o].count = q; this.chapeus[o].instanceMatrix.needsUpdate = true; }); for (const m of Object.values(P)) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  /** Onde fica a ponta da arma de alguém. */
  ponta(p, primeira) { const A = this.anda[p.i]; A.coice = 1; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), f = primeira ? 0.9 : 0.95, l = primeira ? 0.24 : 0.12; return [p.x + c * l - s * f, primeira ? 1.35 : 1.15, p.z - s * l - c * f]; }
  mancha(x, z, r) { if (this.manchas >= 110) return; m4.makeScale(r, 1, r).setPosition(x, 0.02, z); this.sombra.setMatrixAt(this.manchas++, m4); }
  marcaDisco(x, z, r, cor) { if (this.discos >= 24) return; m4.makeScale(r * 2, 1, r * 2).setPosition(x, 0.04, z); this.disco.setMatrixAt(this.discos, m4); this.disco.setColorAt(this.discos++, c3.set(cor)); }
  barra(x, y, z, f, cor, larg = 1) { if (this.barras >= 90) return; q4.copy(this.cam.quaternion); m4.compose(v3.set(x, y, z), q4, w3.set(larg + 0.08, 0.17, 1)); this.fundoVida.setMatrixAt(this.barras, m4); v3.set(-(larg * (1 - f)) / 2, 0, 0.01).applyQuaternion(q4); m4.compose(v3.add(w3.set(x, y, z)).clone(), q4, w3.set(Math.max(0.001, larg * f), 0.1, 1)); this.vida.setMatrixAt(this.barras, m4); this.vida.setColorAt(this.barras++, c3.set(cor)); }

  // ---------- os monstrinhos ----------
  /** l: [{ n, t, x, z, yaw, h, lento, tonto, morde, fundo, foge, corre, nasceu }] */
  monstros(l, em) {
    for (const b of this.bichos.values()) b.q = 0;
    for (const m of l) {
      const M = MONSTROS[m.t]; let b = this.bichos.get(m.t); if (!b) { b = { m: this.inst(this.guarda(formaMonstro(m.t)), M.some ? this.lencol : this.liso, M.chefe ? 6 : MAX_VIVOS + 6, true), q: 0 }; this.bichos.set(m.t, b); } if (b.q >= b.m.instanceMatrix.count) continue;
      const f = em * 0.001 * (3 + M.vel * 2.2) + m.n * 1.7, anda = m.tonto || m.morde ? 0 : 1; let y = 0, sy = 1, rz = 0, rx = 0;
      if (m.fundo) { if (Math.random() < 0.12) this.espalha(m.x, 0.1, m.z, ["#9a6a3e", "#c08a55"], 1, 1.6, 0.13, 420); y = -0.62 + Math.sin(f * 2) * 0.05; } else if (M.voa) { y = Math.sin(f) * 0.16 + (M.chefe ? 0.35 : 0); rz = Math.sin(f * 0.7) * 0.1; } else if (M.pula) { const q = Math.abs(Math.sin(f * 0.7)); y = q * 0.75 * anda; sy = 0.82 + q * 0.3; } else { const q = Math.sin(f * 2); y = Math.abs(q) * 0.07 * anda; sy = 1 + q * 0.07 * anda; rz = Math.sin(f) * 0.09 * anda; }
      if (m.morde) { rx = -0.25 - Math.sin(em * 0.018 + m.n) * 0.28; } if (m.tonto) rz = Math.sin(em * 0.02 + m.n) * 0.16; if (m.corre) m.yaw = em * 0.02;
      const nasce = Math.min(1, (em - m.nasceu) / 260), dor = Math.max(0, 1 - (em - (m.dor ?? -999)) / 130), sx = (2 - sy) * nasce * (1 + dor * 0.16); eu3.set(rx, m.yaw, rz, "YXZ"); m4.compose(v3.set(m.x, y, m.z), q4.setFromEuler(eu3), w3.set(sx, sy * nasce * (1 - dor * 0.14), sx)); b.m.setMatrixAt(b.q, m4);
      b.m.setColorAt(b.q++, m.tonto ? c3.setRGB(0.72, 0.95, 1.5) : m.lento ? c3.setRGB(0.82, 0.92, 1.25) : dor > 0 ? c3.setRGB(1 + dor, 1 + dor * 0.8, 1 + dor * 0.8) : c3.setRGB(1, 1, 1));
      if (!m.fundo) this.mancha(m.x, m.z, M.r * 2.5); if (m.h < 0.995 && !M.chefe && !m.fundo) this.barra(m.x, (M.voa ? 2.25 : M.r * 2 + 0.5) + (M.escudo ? 0.6 : 0), m.z, m.h, m.h > 0.5 ? "#7dff9a" : m.h > 0.25 ? "#ffd23d" : "#ff6b5e", Math.min(1.2, M.r * 1.7)); if (M.escudo && !m.fundo) this.marcaDisco(m.x, m.z, 4, "#4aa8ff");
    }
    for (const b of this.bichos.values()) { b.m.count = b.q; b.m.visible = b.q > 0; if (b.q) { b.m.instanceMatrix.needsUpdate = true; b.m.instanceColor.needsUpdate = true; } }
  }
  // ---------- as montagens ----------
  forma(o) { let f = this.obras.get(o); if (!f) { const g = formaObra(o), faz = (q) => q && this.inst(this.guarda(q), this.liso, MAX_OBRAS + 2); f = { corpo: faz(g.corpo), topo: faz(g.topo), q: 0, geo: g }; this.obras.set(o, f); } return f; }
  /** l: [{ c, o, nv, x, z, f (vida de 0 a 1), giro, coice, ligada }] */
  montagens(l, em) {
    for (const f of this.obras.values()) f.q = 0; let es = 0;
    for (const b of l) {
      const f = this.forma(b.o), k = (1 + (b.nv - 1) * 0.1) * Math.min(1, (em - b.nasceu) / 200 + 0.2), treme = b.dor && em - b.dor < 200 ? Math.sin(em * 0.08) * 0.05 : 0; m4.compose(v3.set(b.x + treme, 0, b.z), q4.setFromAxisAngle(eixoY, OBRAS[b.o].tipo === "muro" ? b.vira : 0), w3.set(k, k, k)); f.corpo.setMatrixAt(f.q, m4);
      if (f.topo) { const giro = b.o === 7 || b.o === 8 ? em * (b.ligada ? 0.006 : 0.002) : b.giro; m4.compose(v3.set(b.x, (b.ligada ? Math.abs(Math.sin(em * 0.02)) * 0.1 : 0) + (b.coice > 0 ? b.coice * 0.06 : 0), b.z), q4.setFromAxisAngle(eixoY, giro), w3.set(k, k * (1 - (b.coice || 0) * 0.1), k)); f.topo.setMatrixAt(f.q, m4); } f.q++;
      for (let s = 1; s < b.nv; s++) { m4.makeScale(1.4, 1.4, 1.4).setPosition(b.x - 0.15 * (b.nv - 1) + s * 0.3 - 0.15, OBRAS[b.o].tapa ? 2.15 : 0.3, b.z); this.estrelas.setMatrixAt(es++, m4); }
      if (OBRAS[b.o].tapa) { this.mancha(b.x, b.z, 2.4); if (b.f < 0.97) this.barra(b.x, 2.5, b.z, b.f, "#7fc8ff", 1.3); }
    }
    for (const f of this.obras.values()) for (const m of [f.corpo, f.topo]) if (m) { m.count = f.q; m.visible = f.q > 0; m.instanceMatrix.needsUpdate = true; } this.estrelas.count = es; this.estrelas.instanceMatrix.needsUpdate = true;
  }
  /** O que está para ser montado: { x, z, o, pode } ou null. */
  escolher(p) { this.quadro.visible = !!p; const f = p && p.o >= 0 ? this.forma(p.o) : null; this.fantasma.visible = !!f; this.fantasma2.visible = !!f?.geo.topo; this.alcance.visible = !!(f && OBRAS[p.o].longe); if (!p) return; this.quadro.position.set(p.x, 0.04, p.z); this.quadro.material.color.set(p.pode ? "#7dff9a" : "#ff5a6e"); if (f) { this.fantasma.geometry = f.geo.corpo; this.fantasma.position.set(p.x, 0, p.z); if (f.geo.topo) { this.fantasma2.geometry = f.geo.topo; this.fantasma2.position.set(p.x, 0, p.z); } if (OBRAS[p.o].longe) { this.alcance.position.set(p.x, 0.06, p.z); this.alcance.scale.setScalar(OBRAS[p.o].longe); } } }
  setas(l, em) { l.forEach(([x, z], i) => { eu3.set(Math.PI, em * 0.002, 0, "XYZ"); m4.compose(v3.set(x, 2.6 + Math.sin(em * 0.005) * 0.35, z), q4.setFromEuler(eu3), u3); this.seta.setMatrixAt(i, m4); }); this.seta.count = l.length; this.seta.instanceMatrix.needsUpdate = true; }
  boloEm(f, dt) { if (f < this.boloVida - 0.001) this.boloTreme = 1; this.boloVida = f; this.boloTreme *= Math.exp(-dt / 200); this.bolo.forEach((m, k) => { const de = k / 3, q = Math.max(0, Math.min(1, (f - de) * 3)); m.visible = q > 0; const s = 0.55 + 0.45 * q; m.scale.set(s * (1 + this.boloTreme * 0.08), (0.35 + 0.65 * q) * (1 - this.boloTreme * 0.1), s * (1 + this.boloTreme * 0.08)); }); this.mancha(this.L.bx, this.L.bz, 3.4); }

  faiscas(dt) {
    const s = dt / 1000; let n = 0; this.fx = this.fx.filter((p) => (p.t += dt) < p.v);
    for (const p of this.fx) { let r = p.r; if (p.de) { const f = p.t / p.v; p.x = p.de[0] + (p.ate[0] - p.de[0]) * f; p.y = p.de[1] + (p.ate[1] - p.de[1]) * f + Math.sin(f * Math.PI) * p.arco; p.z = p.de[2] + (p.ate[2] - p.de[2]) * f; } else { p.vy -= 11 * s; p.x += p.vx * s; p.y += p.vy * s; p.z += p.vz * s; if (p.y < p.r) { p.y = p.r; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; } r *= Math.min(1, (p.v - p.t) / 250); } m4.makeScale(r, r, r).setPosition(p.x, p.y, p.z); this.pingos.setMatrixAt(n, m4); this.pingos.setColorAt(n++, c3.set(p.c)); }
    this.pingos.count = n; n = 0; this.riscos = this.riscos.filter((p) => (p.t += dt) < p.v); for (const p of this.riscos) { w3.set(p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]); const d = w3.length(); if (d < 0.01) continue; q4.setFromUnitVectors(eixoZ, w3.divideScalar(d)); const g = p.g * (1 - p.t / p.v); m4.compose(v3.set((p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2), q4, w3.set(g, g, d)); this.risco.setMatrixAt(n, m4); this.risco.setColorAt(n++, c3.set(p.c)); } this.risco.count = n;
    n = 0; this.aneis = this.aneis.filter((p) => (p.t += dt) < p.v); for (const p of this.aneis) { const f = p.t / p.v, r = p.r * 2 * (0.25 + 0.75 * Math.sqrt(f)); m4.makeScale(r, 1, r).setPosition(p.x, 0.06, p.z); this.anel.setMatrixAt(n, m4); this.anel.setColorAt(n++, c3.set(p.c)); } this.anel.count = n;
    this.sombra.count = this.manchas; this.disco.count = this.discos; this.vida.count = this.fundoVida.count = this.barras; for (const m of [this.pingos, this.risco, this.anel, this.sombra, this.disco, this.vida, this.fundoVida]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  // ---------- a câmera ----------
  /** Atrás do ombro de quem joga; parede no meio, chega mais perto. */
  seguir(x, z, yaw, pit, primeira, dt) {
    const pe = this.cam.aspect < 1, c = this.cam, cp = Math.cos(pit), dx = -Math.sin(yaw), dz = -Math.cos(yaw); this.tremor *= Math.exp(-dt / 220); const tr = this.tremor * 0.14, r = () => (Math.random() - 0.5) * tr;
    if (primeira) { c.position.set(x + r(), 1.62 + r(), z + r()); } else {
      const quer = pe ? 6.8 : 5.4, ox = -dz * 0.55, oz = dx * 0.55, bx = x + (pe ? 0 : ox), bz = z + (pe ? 0 : oz), by = 1.9; let d = quer; const L = this.L; for (let q = 0.4; q <= quer; q += 0.2) { const px = bx - dx * cp * q, pz = bz - dz * cp * q, py = by - Math.sin(pit) * q + q * 0.22, cel = Math.floor(pz / C) * L.W + Math.floor(px / C); if (py < 2.75 && px > 0 && pz > 0 && px < L.larg && pz < L.fundo && L.alto[cel]) { d = Math.max(0.5, q - 0.35); break; } }
      this.dist = this.dist === undefined || d < this.dist ? d : this.dist + (d - this.dist) * Math.min(1, dt / 220); d = this.dist; c.position.set(bx - dx * cp * d + r(), Math.max(0.35, by - Math.sin(pit) * d + d * 0.22) + r(), bz - dz * cp * d + r());
    }
    c.rotation.set(pit - (primeira ? 0 : 0.15), yaw, 0); const fov = pe ? 74 : primeira ? 70 : 60; if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } this.ceu.position.copy(c.position); c.updateMatrixWorld();
  }
  olhar(x, y, z, ax, ay, az) { this.cam.position.set(x, y, z); this.cam.up.set(0, 1, 0); this.cam.lookAt(ax, ay, az); if (this.cam.fov !== 55) { this.cam.fov = 55; this.cam.updateProjectionMatrix(); } this.ceu.position.copy(this.cam.position); this.cam.updateMatrixWorld(); }
  naTela(x, y, z) { v3.set(x, y, z).project(this.cam); return v3.z > 1 ? null : [(v3.x * 0.5 + 0.5) * this.w, (0.5 - v3.y * 0.5) * this.a]; }
  tamanho(w, a) { this.w = w; this.a = a; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NITIDEZ[this.nivel])); this.r.setSize(w, a, false); this.cam.aspect = w / a; this.cam.updateProjectionMatrix(); const alt = (this.eu < 0 ? 0.055 : Math.min(0.1, 36 / a)) * 2 * Math.tan((this.eu < 0 ? 27.5 : w < a ? 37 : 30) * 0.01745); for (const s of this.placas) s.scale.set(alt * 4, alt, 1); }
  desenhar() { if (this.morta || this.r.getContext().isContextLost()) return; this.r.render(this.s, this.cam); this.chamadas = this.r.info.render.calls; this.tris = this.r.info.render.triangles; }
  /** Aparelho lento perde nitidez sozinho; se sobrar, recupera uma vez. */
  medir(dt, em) { if (dt > 180 || document.hidden) return; this.quadros.push(dt); if (this.quadros.length < 45) return; const m = this.quadros.sort((a, b) => a - b)[30]; this.quadros = []; if (m > 24 && this.nivel < NITIDEZ.length - 1) { this.nivel++; this.piorou = em; this.tamanho(this.w, this.a); } else if (m < 12 && this.nivel > 0 && em - (this.piorou ?? 0) > 20000 && !this.subiu) { this.subiu = true; this.nivel--; this.tamanho(this.w, this.a); } }
  soltar() { this.tela.removeEventListener("webglcontextlost", this.perdeu); this.tela.removeEventListener("webglcontextrestored", this.voltou); this.placas[0]?.geometry.dispose(); /* as placas dividem uma forma da biblioteca, que segurava a partida antiga na memória */ for (const o of this.descarte) o.dispose?.(); this.descarte = []; this.s.clear(); this.r.dispose(); this.r.forceContextLoss(); }
}
