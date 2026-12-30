// O desenho em 3D. Tudo que se repete (monstrinhos, montagens, gente, confete) é InstancedMesh: uma chamada por tipo, não por boneco.
// A cidade, a luz e os monstrinhos ficam em cidade.js, luzes.js e doces.js. No celular não há mapa de sombras: a sombra é uma mancha embaixo de cada um.
import * as T from "../../comum/tres/three.min.js?v=02de06fb7f";
import { ALTO, caixas, malhaDeCaixas, mapaDeLuz, postes, texturasDoChao } from "./cidade.js?v=02de06fb7f";
import { PISTOLA } from "./corpo.js?v=02de06fb7f";
import { ARMAS, MAX_OBRAS, MONSTROS, OBRAS } from "./dados.js?v=02de06fb7f";
import { Doces } from "./doces.js?v=02de06fb7f";
import { Luzes } from "./luzes.js?v=02de06fb7f";
import { C } from "./mapas.js?v=02de06fb7f";
import { andaresDoBolo, chapeu, formaArma, formaChefe, formaObra, pecas } from "./modelos.js?v=02de06fb7f";

const v3 = new T.Vector3(), u3 = new T.Vector3(1, 1, 1), q4 = new T.Quaternion(), eu3 = new T.Euler(), m4 = new T.Matrix4(), base4 = new T.Matrix4(), c3 = new T.Color(), eixoY = new T.Vector3(0, 1, 0), eixoZ = new T.Vector3(0, 0, 1), w3 = new T.Vector3();
export const CONFETE = ["#ffd23d", "#ff5a4f", "#4aa8ff", "#48c774", "#ff8fcf", "#ffffff"];
const NITIDEZ = [2, 1.5, 1.15, 0.85, 0.62], TETO_FX = 300;

export class Cena {
  /** gente: [{ nome, cor, of }] ; eu: quem joga aqui, ou -1. */
  constructor(tela, L, gente, eu, { nivel = 0, aoPerder, aoVoltar } = {}) {
    this.tela = tela; this.L = L; this.gente = gente; this.eu = eu; this.descarte = []; const g = (this.guarda = (o) => (this.descarte.push(o), o));
    const r = (this.r = new T.WebGLRenderer({ canvas: tela, antialias: nivel < 2, powerPreference: "high-performance", stencil: false })); r.toneMapping = T.NoToneMapping;
    this.perdeu = (e) => { e.preventDefault(); this.morta = true; aoPerder?.(); }; this.voltou = () => { this.morta = false; aoVoltar?.(); }; tela.addEventListener("webglcontextlost", this.perdeu); tela.addEventListener("webglcontextrestored", this.voltou);
    const s = (this.s = new T.Scene()); this.cam = new T.PerspectiveCamera(62, 1, 0.1, 230); this.cam.rotation.order = "YXZ";
    const luz = (this.luz = new Luzes(L, nivel, eu < 0 ? 1 : 0)), pos = postes(L); luz.u.uPostes.value = g(mapaDeLuz(L, pos)); if (eu < 0) { luz.u.uAmb.value = 2.9; luz.u.uLiga.value = 0; } this.liso = luz.massa(); this.mats = []; const fixa = (geo, mat) => { const m = new T.Mesh(g(geo), mat); m.frustumCulled = false; s.add(m); return m; };
    this.ceu = fixa(new T.SphereGeometry(200, 20, 14), luz.ceu()); this.ceu.renderOrder = -1; luz.faz(fixa(malhaDeCaixas(caixas(L, pos, eu < 0)), luz.predio()), "predio"); const chao = fixa(new T.PlaneGeometry(400, 400), luz.chao(...texturasDoChao(L).map(g))); chao.rotation.x = -Math.PI / 2; chao.position.set(L.larg / 2, 0, L.fundo / 2);
    const flocos = g(new T.BufferGeometry()); flocos.setAttribute("position", new T.BufferAttribute(Float32Array.from({ length: 2700 }, (_, k) => (k % 3 ? 0 : k / 3)), 3)); const neve = new T.Points(flocos, luz.neve()); neve.frustumCulled = false; neve.renderOrder = 6; if (eu >= 0) s.add(neve);
    const plano = g(new T.PlaneGeometry(1, 1)), halos = this.inst(plano, luz.halo(false), pos.length + 1); pos.forEach(([x, z], k) => { m4.makeScale(3.2, 3.2, 3.2).setPosition(x, 4.1, z); halos.setMatrixAt(k, m4); }); m4.makeScale(2.6, 2.6, 2.6).setPosition(L.bx, 2.4, L.bz); halos.setMatrixAt(pos.length, m4); halos.count = pos.length + 1; halos.renderOrder = 5;
    this.fogo = this.inst(plano, luz.halo(true), 1); this.fogo.count = 1; this.fogo.visible = false; this.fogo.renderOrder = 7; if (eu >= 0) this.fazerMao(luz, g);
    this.bolo = andaresDoBolo().map((q) => { const m = new T.Mesh(g(q), this.liso); m.position.set(L.bx, 0, L.bz); s.add(m); return m; }); this.boloVida = 1; this.boloTreme = 0;
    this.plano = g(new T.PlaneGeometry(1, 1)); this.turma(gente); this.enfeites(); this.bichos = new Map(); this.obras = new Map(); this.quadros = []; this.nivel = nivel; this.tremor = 0; this.w = this.a = 1; this.lista = []; this.fx = []; this.foco = [L.bx, L.bz]; this.riscos = []; this.aneis = []; this.doces = new Doces(this);
  }
  /** As mãos e a pistola de jujuba; com outra arma, só as mãos, e a arma vai em cima. */
  fazerMao(luz, g) {
    const abre = (t, Tipo) => { const q = atob(t), b = new Uint8Array(q.length); for (let k = 0; k < q.length; k++) b[k] = q.charCodeAt(k); return new Tipo(b.buffer); }, [P, M, I] = [abre(PISTOLA[0], Int16Array), abre(PISTOLA[1], Uint8Array), abre(PISTOLA[2], Uint16Array)], n = P.length / 6, a = new Float32Array(n * 3), b = new Float32Array(n * 3); for (let v = 0; v < n; v++) for (let q = 0; q < 3; q++) { a[v * 3 + q] = P[v * 6 + q] / 32000; b[v * 3 + q] = P[v * 6 + 3 + q] / 8192; }
    const G = g(new T.BufferGeometry()); G.setAttribute("position", new T.BufferAttribute(a, 3)); G.setAttribute("normal", new T.BufferAttribute(b, 3)); G.setAttribute("aM", new T.BufferAttribute(Float32Array.from(M), 2)); G.setIndex(new T.BufferAttribute(I, 1)); this.mao = new T.Mesh(G, luz.mao()); this.mao.frustumCulled = false; this.mao.visible = false; this.s.add(this.mao); this.naMao = new T.Mesh(this.arma(1), luz.massa({ perto: true, claro: 0.1 })); this.naMao.matrixAutoUpdate = false; this.naMao.frustumCulled = false; this.naMao.visible = false; this.s.add(this.naMao); this.rec = 0;
  }
  /** A arma na mão, vista pelos olhos: balanço do passo, coice e recarga (o pente cai e o novo sobe com a mão esquerda). */
  segurar(p, a, bal, em, dt) {
    const A = ARMAS[p.arma], suave = (x, y, v) => { v = Math.max(0, Math.min(1, (v - x) / (y - x))); return v * v * (3 - 2 * v); }, r = a.coice * a.coice; this.rec = p.rec ? Math.min(0.999, this.rec + dt / 1000 / Math.max(0.4, A.rec)) : 0; const t = this.rec, baixa = suave(0, 0.16, t) * (1 - suave(0.8, 1, t)), pc = this.luz.pecas, desl = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
    pc[0].compose(v3.set(0.075 + 0.006 * bal * Math.sin(a.f) - 0.02 * baixa, -0.095 - 0.007 * bal * Math.abs(Math.cos(a.f)) + 0.0025 * Math.sin(em * 0.0016) + 0.012 * r - 0.015 * baixa, 0.33 - 0.045 * r - 0.01 * bal), q4.setFromEuler(eu3.set(-0.1 * r - 0.3 * baixa, 0, -0.35 * baixa + 0.012 * bal * Math.sin(a.f), "XYZ")), u3); if (this.cam.aspect < 1) pc[0].premultiply(desl(-0.035, -0.02, 0.05));
    pc[1].copy(pc[0]).multiply(desl(0, 0, -0.036 * suave(0.35, 1, a.coice))); const cai = suave(0.12, 0.38, t) * (1 - suave(0.44, 0.7, t)), m = suave(0.04, 0.38, t) * (1 - suave(0.44, 0.92, t)); pc[2].copy(pc[0]).multiply(desl(0, -0.32 * cai, -0.07 * cai)); pc[3].copy(pc[0]).multiply(desl(-0.05 * m, -0.32 * m, -0.07 * m));
    this.mao.visible = true; const so = p.arma !== 0; this.mao.material.uniforms.uSoMao.value = so ? 1 : 0; this.naMao.visible = so; const e = pc[0].elements; if (so) { if (this.naMao.userData.id !== p.arma) { this.naMao.geometry = this.arma(p.arma); this.naMao.userData.id = p.arma; } base4.compose(v3.set(e[12], e[13] - 0.075, -(e[14] - 0.06)), q4.setFromEuler(eu3.set(0.1 * r + 0.3 * baixa, 0, 0, "XYZ")), w3.setScalar(0.43)); this.naMao.matrix.multiplyMatrices(this.cam.matrixWorld, base4); }
    this.fogo.visible = this.luz.u.uClarao.value > 0.05 && !A.perto; if (this.fogo.visible) { const longe = so ? 0.62 : 0.47; v3.set(e[12], e[13] + 0.012, -longe).applyMatrix4(this.cam.matrixWorld); m4.makeScale(0.2, 0.2, 0.2).setPosition(v3); this.fogo.setMatrixAt(0, m4); this.fogo.instanceMatrix.needsUpdate = true; }
  }
  inst(geo, mat, n, cor = false) { const m = new T.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; if (cor) m.setColorAt(0, c3.set("#fff")); this.s.add(m); this.descarte.push(m); return m; }
  turma(gente) {
    const n = gente.length, g = pecas(); for (const k in g) this.guarda(g[k]); this.pec = { corpo: this.inst(g.corpo, this.liso, n, true), rosto: this.inst(g.rosto, this.liso, n), perna: this.inst(g.perna, this.liso, n * 2, true), braco: this.inst(g.braco, this.liso, n * 2, true), nuvem: this.inst(g.nuvem, this.liso, n) }; this.estrelas = this.inst(g.estrela, this.liso, MAX_OBRAS * 2);
    this.chapeus = [0, 1, 2, 3, 4].map((o) => this.inst(this.guarda(chapeu(o)), this.liso, n)); this.anda = gente.map(() => ({ f: 0, x: 0, z: 0, v: 0, coice: 0 })); for (const k of ["corpo", "perna", "braco"]) this.luz.faz(this.pec[k], "massa");
    this.armas = gente.map(() => { const m = new T.Mesh(this.arma(0), this.liso); m.matrixAutoUpdate = false; m.visible = false; m.frustumCulled = false; this.s.add(m); return m; });
    this.placas = gente.map((p) => { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const z = c.getContext("2d"); z.font = "800 38px Baloo, sans-serif"; z.textAlign = "center"; z.textBaseline = "middle"; z.lineWidth = 9; z.strokeStyle = "#141d3acc"; z.lineJoin = "round"; z.strokeText(p.nome, 128, 34); z.fillStyle = p.cor; z.fillText(p.nome, 128, 34); const t = this.guarda(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(this.guarda(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false }))); s.visible = false; this.s.add(s); return s; });
  }
  arma(a) { this.formas ??= new Map(); if (!this.formas.has(a)) this.formas.set(a, this.guarda(formaArma(a))); return this.formas.get(a); }
  enfeites() {
    const redondo = (f) => { const c = document.createElement("canvas"); c.width = c.height = 64; f(c.getContext("2d")); const t = this.guarda(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; return t; }, basico = (o) => this.guarda(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o })), deitado = this.guarda(this.plano.clone().rotateX(-Math.PI / 2));
    this.sombra = this.inst(deitado, basico({ map: redondo((x) => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, "rgba(20,12,40,.5)"); g.addColorStop(0.6, "rgba(20,12,40,.32)"); g.addColorStop(1, "rgba(20,12,40,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), polygonOffset: true, polygonOffsetFactor: -2 }), 110);
    this.anel = this.inst(deitado, basico({ map: redondo((x) => { x.strokeStyle = "#fff"; x.lineWidth = 7; x.beginPath(); x.arc(32, 32, 27, 0, 7); x.stroke(); }), polygonOffset: true, polygonOffsetFactor: -3 }), 40, true);
    this.disco = this.inst(deitado, basico({ map: redondo((x) => { x.fillStyle = "#ffffff55"; x.strokeStyle = "#ffffff"; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 29, 0, 7); x.fill(); x.stroke(); }), polygonOffset: true, polygonOffsetFactor: -3 }), 24, true);
    const bola = this.guarda(new T.IcosahedronGeometry(1, 1)); bola.setAttribute("color", new T.BufferAttribute(new Float32Array(bola.attributes.position.count * 3).fill(1), 3)); this.pingos = this.inst(bola, this.luz.massa({ claro: 0.35 }), TETO_FX, true); this.risco = this.inst(this.guarda(new T.BoxGeometry(1, 1, 1)), basico({ opacity: 0.85 }), 60, true);
    this.fundoVida = this.inst(this.plano, basico({ color: "#1a1030", opacity: 0.75, depthTest: false }), 90); this.vida = this.inst(this.plano, basico({ depthTest: false }), 90, true); this.fundoVida.renderOrder = 8; this.vida.renderOrder = 9;
    this.seta = this.inst(this.guarda(new T.ConeGeometry(0.7, 1.5, 4)), this.guarda(new T.MeshBasicMaterial({ color: "#ff4a5e" })), 8);
    this.quadro = new T.Mesh(this.guarda(new T.PlaneGeometry(1.94, 1.94)), basico({ color: "#7dff9a", opacity: 0.45, polygonOffset: true, polygonOffsetFactor: -4 })); this.quadro.rotation.x = -Math.PI / 2; this.quadro.position.y = 0.03; this.quadro.visible = false; this.s.add(this.quadro);
    this.alcance = new T.Mesh(this.guarda(new T.RingGeometry(0.985, 1, 48)), basico({ color: "#ffffff", opacity: 0.6, side: T.DoubleSide })); this.alcance.rotation.x = -Math.PI / 2; this.alcance.position.y = 0.05; this.alcance.visible = false; this.s.add(this.alcance);
    this.mat2 = this.luz.massa({ alfa: 0.6, claro: 0.3 }); this.fantasma = new T.Mesh(this.plano, this.mat2); this.fantasma.visible = false; this.s.add(this.fantasma); this.fantasma2 = new T.Mesh(this.plano, this.mat2); this.fantasma2.visible = false; this.s.add(this.fantasma2);
  }

  // ---------- efeitos ----------
  pingo(p) { if (this.fx.length >= TETO_FX) this.fx.shift(); this.fx.push(p); }
  espalha(x, y, z, cores, n, forca, tam, vida = 700) { if (this.nivel > 2) n = Math.ceil(n * 0.6); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.5 - 0.2; this.pingo({ x, y, z, vx: Math.cos(a) * Math.cos(b) * forca * (0.4 + Math.random()), vy: Math.sin(b) * forca + forca * 0.6, vz: Math.sin(a) * Math.cos(b) * forca * (0.4 + Math.random()), c: cores[i % cores.length], r: tam * (0.6 + Math.random() * 0.8), t: 0, v: vida * (0.7 + Math.random() * 0.6) }); } }
  estoura(t, x, z, n, mais) { const T1 = MONSTROS[t], y = T1.voa ? 1.4 : T1.r; if (!T1.chefe) { this.doces.estoura(t, x, z, n, mais); return; } this.doces.pedacos([x, 1.8, z], 60, 2, 2); this.espalha(x, y, z, [T1.cor, ...CONFETE], T1.chefe ? 70 : 11, T1.chefe ? 8 : 3.8, T1.chefe ? 0.17 : 0.085, T1.chefe ? 2000 : 850); this.roda(x, z, T1.r * 3, T1.cor, 320); if (T1.chefe) this.tremor = 1; }
  roda(x, z, r, cor, vida = 400) { this.aneis.push({ x, z, r, c: cor, t: 0, v: vida }); if (this.aneis.length > 40) this.aneis.shift(); }
  /** Uma bolinha que voa de um ponto a outro (só desenho: o acerto quem decide é a sala). */
  voa(de, ate, cor, tam, vel, arco = 0) { const d = Math.hypot(ate[0] - de[0], ate[2] - de[2]); this.pingo({ de, ate, arco, c: cor, r: tam, t: 0, v: Math.max(40, (d / vel) * 1000) }); }
  liga(p, cor, vida = 160, grossura = 0.07) { for (let i = 0; i + 1 < p.length; i++) { this.riscos.push({ a: p[i], b: p[i + 1], c: Array.isArray(cor) ? cor[i % cor.length] : cor, t: 0, v: vida, g: grossura }); if (this.riscos.length > 58) this.riscos.shift(); } }

  // ---------- a turma ----------
  /** l: [{ i, x, z, yaw, est, arma, of, hp, re, ol, rola }] */
  povoar(l, dt, em, primeira = false) {
    const P = this.pec; let n = 0, k = 0, nu = 0; if (this.mao) this.mao.visible = this.naMao.visible = this.fogo.visible = false; const cl = this.luz.u.uClarao; cl.value *= Math.exp(-dt / 38); const ch = [0, 0, 0, 0, 0]; this.manchas = 0; this.barras = 0; this.discos = 0; for (const m of this.armas) m.visible = false; for (const s of this.placas) s.visible = false;
    for (const p of l) {
      const g = this.gente[p.i], a = this.anda[p.i], d = Math.hypot(p.x - a.x, p.z - a.z); a.v += ((d < 2 ? (d / Math.max(1, dt)) * 1000 : 0) - a.v) * Math.min(1, dt / 90); a.x = p.x; a.z = p.z; a.f += a.v * dt * 0.0042; a.coice *= Math.exp(-dt / 80); const so = primeira && p.i === this.eu, bal = Math.min(1, a.v / 4);
      if (!so) { this.placas[p.i].visible = p.i !== this.eu; this.placas[p.i].position.set(p.x, p.est === 1 ? 1.2 : 2.35, p.z); }
      this.mancha(p.x, p.z, p.est === 2 ? 0.7 : 1.15); if (p.ol) this.marcaDisco(p.x, p.z, 1, "#ffd23d"); if (p.est === 1) { this.marcaDisco(p.x, p.z, 1.9, p.re > 0 ? "#7dff9a" : "#ff6b8a"); this.barra(p.x, 1.55, p.z, p.re, "#7dff9a", 1.2); }
      if (p.est === 2) { if (so) continue; m4.compose(v3.set(p.x, 0.25 + Math.sin(em / 400 + p.i) * 0.12, p.z), q4.setFromAxisAngle(eixoY, p.yaw), u3); P.nuvem.setMatrixAt(nu++, m4); continue; }
      const cai = p.est === 1; eu3.set(cai ? -1.35 : p.rola ? -em * 0.02 : bal * -0.08, p.yaw, 0, "YXZ"); base4.compose(v3.set(p.x, cai ? 0.28 : p.rola ? 0.5 : Math.abs(Math.sin(a.f)) * 0.07 * bal, p.z), q4.setFromEuler(eu3), p.rola ? w3.set(0.8, 0.7, 0.8) : u3);
      const mira = !cai && !p.rola, arma = this.armas[p.i], A = this.arma(p.arma); if (arma.userData.id !== p.arma) { arma.geometry = A; arma.userData.id = p.arma; }
      if (so) { if (mira) this.segurar(p, a, bal, em, dt); continue; }
      const poe = (m, i, cor) => { m.setMatrixAt(i, m4); if (cor) m.setColorAt(i, c3.set(cor)); }, peca = (x, y, z, rx, ry) => { eu3.set(rx, ry, 0, "XYZ"); m4.compose(v3.set(x, y, z), q4.setFromEuler(eu3), u3).premultiply(base4); };
      m4.copy(base4); poe(P.corpo, n, g.cor); poe(P.rosto, n); this.chapeus[p.of].setMatrixAt(ch[p.of]++, base4);
      for (const s of [0, 1]) { peca(s ? 0.13 : -0.13, 0.62, 0, Math.sin(a.f + s * Math.PI) * 0.85 * bal, 0); poe(P.perna, k + s, g.cor); peca(s ? 0.29 : -0.29, 1.06, 0, mira ? 0.1 : -0.9, s ? 0.35 : -0.55); poe(P.braco, k + s, g.cor); }
      arma.matrix.compose(v3.set(0.12, 1.08, -0.42 + a.coice * 0.12), q4.setFromEuler(eu3.set(a.coice * 0.2 - (p.rec ? 0.7 : 0), 0, 0)), w3.setScalar(1.35)).premultiply(base4); arma.visible = mira; n++; k += 2;
    }
    P.corpo.count = P.rosto.count = n; P.perna.count = P.braco.count = k; P.nuvem.count = nu; ch.forEach((q, o) => { this.chapeus[o].count = q; this.chapeus[o].instanceMatrix.needsUpdate = true; }); for (const m of Object.values(P)) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  /** Onde fica a ponta da arma de alguém. */
  ponta(p, primeira) { const A = this.anda[p.i]; A.coice = 1; if (p.i === this.eu) this.luz.u.uClarao.value = 1; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), f = primeira ? 0.9 : 0.95, l = primeira ? 0.1 : 0.12; return [p.x + c * l - s * f, primeira ? 1.5 : 1.15, p.z - s * l - c * f]; }
  mancha(x, z, r) { if (this.manchas >= 110) return; if (!this.luz.qual && this.eu >= 0) r *= 0.75; m4.makeScale(r, 1, r).setPosition(x, 0.02, z); this.sombra.setMatrixAt(this.manchas++, m4); }
  marcaDisco(x, z, r, cor) { if (this.discos >= 24) return; m4.makeScale(r * 2, 1, r * 2).setPosition(x, 0.04, z); this.disco.setMatrixAt(this.discos, m4); this.disco.setColorAt(this.discos++, c3.set(cor)); }
  barra(x, y, z, f, cor, larg = 1) { if (this.barras >= 90) return; q4.copy(this.cam.quaternion); m4.compose(v3.set(x, y, z), q4, w3.set(larg + 0.08, 0.17, 1)); this.fundoVida.setMatrixAt(this.barras, m4); v3.set(-(larg * (1 - f)) / 2, 0, 0.01).applyQuaternion(q4); m4.compose(v3.add(w3.set(x, y, z)).clone(), q4, w3.set(Math.max(0.001, larg * f), 0.1, 1)); this.vida.setMatrixAt(this.barras, m4); this.vida.setColorAt(this.barras++, c3.set(cor)); }

  // ---------- os monstrinhos ----------
  /** l: [{ n, t, x, z, yaw, h, lento, tonto, morde, fundo, foge, corre, nasceu }] */
  monstros(l, em, dt) {
    this.doces.comeca();
    for (const b of this.bichos.values()) b.q = 0;
    for (const m of l) {
      const M = MONSTROS[m.t]; if (m.corre) m.yaw = em * 0.02; if (!M.chefe) { const topo = this.doces.um(m, em); if (!m.fundo) { this.mancha(m.x, m.z, M.r * 2.3); if (m.h < 0.995) this.barra(m.x, topo + (M.escudo ? 0.75 : M.voa ? 0.9 : 0.1), m.z, m.h, m.h > 0.5 ? "#7dff9a" : m.h > 0.25 ? "#ffd23d" : "#ff6b5e", Math.min(1.1, M.r * 1.7)); if (M.escudo) this.marcaDisco(m.x, m.z, 4, "#4aa8ff"); } continue; }
      let b = this.bichos.get(m.t); if (!b) { b = { m: this.luz.faz(this.inst(this.guarda(formaChefe(m.t)), this.liso, 6, true), "massa"), q: 0 }; this.bichos.set(m.t, b); } if (b.q >= b.m.instanceMatrix.count) continue;
      const f = em * 0.001 * (3 + M.vel * 2.2) + m.n * 1.7, anda = m.tonto || m.morde ? 0 : 1; let y = 0, sy = 1, rz = 0, rx = 0;
      if (M.voa) { y = Math.sin(f) * 0.16 + (M.chefe ? 0.35 : 0); rz = Math.sin(f * 0.7) * 0.1; } else { const q = Math.sin(f * 2); y = Math.abs(q) * 0.07 * anda; sy = 1 + q * 0.07 * anda; rz = Math.sin(f) * 0.09 * anda; }
      if (m.morde) { rx = -0.25 - Math.sin(em * 0.018 + m.n) * 0.28; } if (m.tonto) rz = Math.sin(em * 0.02 + m.n) * 0.16;
      const nasce = Math.min(1, (em - m.nasceu) / 260), dor = Math.max(0, 1 - (em - (m.dor ?? -999)) / 130), sx = (2 - sy) * nasce * (1 + dor * 0.16); eu3.set(rx, m.yaw, rz, "YXZ"); m4.compose(v3.set(m.x, y, m.z), q4.setFromEuler(eu3), w3.set(sx, sy * nasce * (1 - dor * 0.14), sx)); b.m.setMatrixAt(b.q, m4);
      b.m.setColorAt(b.q++, m.tonto ? c3.setRGB(0.72, 0.95, 1.5) : m.lento ? c3.setRGB(0.82, 0.92, 1.25) : dor > 0 ? c3.setRGB(1 + dor, 1 + dor * 0.8, 1 + dor * 0.8) : c3.setRGB(1, 1, 1));
      this.mancha(m.x, m.z, M.r * 2.5);
    }
    this.doces.acaba(em, dt); for (const b of this.bichos.values()) { b.m.count = b.q; b.m.visible = b.q > 0; if (b.q) { b.m.instanceMatrix.needsUpdate = true; b.m.instanceColor.needsUpdate = true; } }
  }
  // ---------- as montagens ----------
  forma(o) { let f = this.obras.get(o); if (!f) { const g = formaObra(o), faz = (q) => q && this.luz.faz(this.inst(this.guarda(q), this.liso, MAX_OBRAS + 2), "massa"); f = { corpo: faz(g.corpo), topo: faz(g.topo), q: 0, geo: g }; this.obras.set(o, f); } return f; }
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
      const quer = pe ? 6.8 : 5.4, ox = -dz * 0.55, oz = dx * 0.55, bx = x + (pe ? 0 : ox), bz = z + (pe ? 0 : oz), by = 1.9; let d = quer; const L = this.L; for (let q = 0.4; q <= quer; q += 0.2) { const px = bx - dx * cp * q, pz = bz - dz * cp * q, py = by - Math.sin(pit) * q + q * 0.22, cel = Math.floor(pz / C) * L.W + Math.floor(px / C); if (py < ALTO + 0.1 && px > 0 && pz > 0 && px < L.larg && pz < L.fundo && L.alto[cel]) { d = Math.max(0.5, q - 0.35); break; } }
      this.dist = this.dist === undefined || d < this.dist ? d : this.dist + (d - this.dist) * Math.min(1, dt / 220); d = this.dist; c.position.set(bx - dx * cp * d + r(), Math.max(0.35, by - Math.sin(pit) * d + d * 0.22) + r(), bz - dz * cp * d + r());
    }
    c.rotation.set(pit - (primeira ? 0 : 0.15), yaw, 0); const fov = pe ? 74 : primeira ? 70 : 60; if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } this.ceu.position.copy(c.position); c.updateMatrixWorld(); const U = this.luz.u; U.uFrente.value.set(dx * cp, Math.sin(pit) - (primeira ? 0 : 0.12), dz * cp).normalize(); U.uLan.value.set(x - dz * 0.12, 1.5, z + dx * 0.12); this.foco = [x + dx * 11, z + dz * 11];
  }
  olhar(x, y, z, ax, ay, az) { this.cam.position.set(x, y, z); this.cam.up.set(0, 1, 0); this.cam.lookAt(ax, ay, az); if (this.cam.fov !== 55) { this.cam.fov = 55; this.cam.updateProjectionMatrix(); } this.ceu.position.copy(this.cam.position); this.cam.updateMatrixWorld(); }
  naTela(x, y, z) { v3.set(x, y, z).project(this.cam); return v3.z > 1 ? null : [(v3.x * 0.5 + 0.5) * this.w, (0.5 - v3.y * 0.5) * this.a]; }
  tamanho(w, a) { this.w = w; this.a = a; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NITIDEZ[this.nivel])); this.r.setSize(w, a, false); this.cam.aspect = w / a; this.cam.updateProjectionMatrix(); const alt = (this.eu < 0 ? 0.055 : Math.min(0.1, 36 / a)) * 2 * Math.tan((this.eu < 0 ? 27.5 : w < a ? 37 : 30) * 0.01745); for (const s of this.placas) s.scale.set(alt * 4, alt, 1); }
  desenhar() { if (this.morta || this.r.getContext().isContextLost()) return; const U = this.luz.u; U.uCam.value.copy(this.cam.position); U.uTempo.value = (performance.now() / 1000) % 1000; this.luz.sombrear(this.r, this.s, ...this.foco); this.r.render(this.s, this.cam); this.chamadas = this.r.info.render.calls; this.tris = this.r.info.render.triangles; }
  /** Aparelho lento perde nitidez sozinho; se sobrar, recupera uma vez. */
  medir(dt, em) { if (dt > 180 || document.hidden) return; this.quadros.push(dt); if (this.quadros.length < 45) return; const m = this.quadros.sort((a, b) => a - b)[30]; this.quadros = []; if (m > 24 && this.nivel < NITIDEZ.length - 1) { this.nivel++; this.luz.nivel(this.nivel); this.piorou = em; this.tamanho(this.w, this.a); } else if (m < 12 && this.nivel > 0 && em - (this.piorou ?? 0) > 20000 && !this.subiu) { this.subiu = true; this.nivel--; this.luz.nivel(this.nivel); this.tamanho(this.w, this.a); } }
  soltar() { this.tela.removeEventListener("webglcontextlost", this.perdeu); this.tela.removeEventListener("webglcontextrestored", this.voltou); this.placas[0]?.geometry.dispose(); /* as placas dividem uma forma da biblioteca, que segurava a partida antiga na memória */ for (const o of this.descarte) o.dispose?.(); this.descarte = []; this.luz.soltar(); this.s.clear(); this.r.dispose(); this.r.forceContextLoss(); }
}
