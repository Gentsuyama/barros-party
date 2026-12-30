// O palco em 3D do Monstrão na Cidade. Só desenha: recebe a cidade do motor e mostra. Prédio é andar repetido: o que cai sai por baixo e o resto desce.
import * as T from "../../comum/tres/three.min.js?v=02de06fb7f";
import { CIDADES } from "./cidades.js?v=02de06fb7f";
import { MONSTROS } from "./monstros.js?v=02de06fb7f";
import { bicho, braco, coroa, pe, pecasDe, robozao, soltos } from "./modelos.js?v=02de06fb7f";
import { andaresDe, BRIGA, CHEFE_R, CHEIO, CORPO, DX, DZ, MIRA, raioDe, raioGolpe, TIPOS, VIDA } from "./motor.js?v=02de06fb7f";

/** Do bom para o fraco: nitidez, sombra, pedacinhos no ar e peças com menos quinas. */
export const NIVEIS = [{ dpr: 2, sombra: 1536, po: 420 }, { dpr: 1.5, sombra: 1024, po: 300 }, { dpr: 1.15, sombra: 0, po: 200 }, { dpr: 0.9, sombra: 0, po: 120 }, { dpr: 0.7, sombra: 0, po: 70 }];
const cor = (c) => new T.Color(c), BR = cor("#ffffff"), PITCH = 0.92, acaso = (a, b) => a + Math.random() * (b - a), ARCO = ["#ff5f6d", "#ff9f43", "#ffe14d", "#6fdc6f", "#4fb8ff", "#a87bff"].map(cor);
/** De que é feito cada sopro: forma, cores, tamanho e se sobe ou cai. */
const SOPROS = [{ f: "ponta", c: ["#ff5a2d", "#ff9f2d", "#ffd23d"], t: 0.62, g: 3 }, { f: "bola", c: ["#ffc4ee", "#d9c4ff", "#ffffff"], t: 0.85, g: 1.5 }, { f: "cubo", c: ["#dff5ff", "#a5e0ff", "#ffffff"], t: 0.42, g: -2 }, { f: "bola", arco: true, t: 0.6, g: 0 }, { f: "casca", c: ["#ffe14d", "#ffd23d"], t: 0.72, g: -7 }, { f: "bola", c: ["#8fe85a", "#b8f27a", "#6fcf4a"], t: 0.7, g: -6 }, { f: "ponta", c: ["#ffcf5a", "#ff9f3d", "#fff0c4"], t: 0.55, g: 0 }, { f: "bola", c: ["#ffffff", "#d9fff5", "#b8f0e4"], t: 0.62, g: 1 }, { f: "bola", c: ["#5ab8ff", "#8fd8ff", "#3f9fff"], t: 0.52, g: -8 }, { f: "cubo", c: ["#ff5f8f", "#ffd23d", "#5ed3f8", "#7fe08a", "#a87bff"], t: 0.36, g: -3 }].map((s) => ({ ...s, c: s.arco ? ARCO : s.c.map(cor) }));

/** Muitas cópias da mesma malha: só o que foi posto neste quadro aparece. */
class Bando {
  constructor(cena, geo, mat, max, op = {}) { this.m = new T.InstancedMesh(geo, mat, max); this.m.setColorAt(0, BR); this.m.frustumCulled = false; this.m.castShadow = !!op.sombra; this.m.receiveShadow = !!op.recebe; this.m.renderOrder = op.ordem ?? 0; this.a = this.m.instanceMatrix.array; this.c = this.m.instanceColor.array; this.max = max; this.n = 0; cena.add(this.m); }
  /** Reto, com giro (c, s) em volta do eixo, tamanhos e uma inclinada de leve. */
  poe(x, y, z, c, s, ex, ey, ez, cor3, tx = 0, tz = 0) { if (this.n >= this.max) return; const i = this.n++, a = this.a, o = i * 16; a[o] = c * ex; a[o + 1] = (tx * c + tz * s) * ex; a[o + 2] = -s * ex; a[o + 3] = 0; a[o + 4] = -tx * ey; a[o + 5] = ey; a[o + 6] = -tz * ey; a[o + 7] = 0; a[o + 8] = s * ez; a[o + 9] = 0; a[o + 10] = c * ez; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; this.pinta(i, cor3); }
  matriz(m, cor3) { if (this.n >= this.max) return; const i = this.n++; m.toArray(this.a, i * 16); this.pinta(i, cor3); }
  pinta(i, k) { const q = i * 3; this.c[q] = k.r; this.c[q + 1] = k.g; this.c[q + 2] = k.b; }
  manda() { const { m, n } = this; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true; } this.n = 0; }
  soltar() { this.m.geometry.dispose(); this.m.removeFromParent(); this.m.dispose(); }
}
/** O chão inteiro numa figura só: ruas, faixas, calçadas e quadras. */
function pintarChao(m, C, lado) {
  const c = document.createElement("canvas"); c.width = c.height = lado; const x = c.getContext("2d"), k = lado / (2 * m.meia), p = (v) => (v + m.meia) * k, Q = C.quadra, R = C.rua, caixa = (cx, cz, w, r, q) => { x.fillStyle = q; x.beginPath(); x.roundRect(p(cx - w / 2), p(cz - w / 2), w * k, w * k, r * k); x.fill(); };
  x.fillStyle = C.chao; x.fillRect(0, 0, lado, lado); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) { x.fillStyle = i % 2 ? "#ffffff0d" : "#0000000b"; x.beginPath(); x.arc(r() * lado, r() * lado, (0.5 + r() * 2) * k, 0, 7); x.fill(); }
  x.strokeStyle = C.faixa; x.lineWidth = 0.22 * k; x.setLineDash([1.6 * k, 1.5 * k]); for (let i = 0; i <= m.lado; i++) { const v = p(-m.meia + R / 2 + i * (Q + R)); for (const [a, b, d, e] of [[v, 0, v, lado], [0, v, lado, v]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); } } x.setLineDash([]);
  for (const q of m.quadras) { caixa(q.x, q.z + 0.15, Q + 0.5, 1.6, "#00000026"); caixa(q.x, q.z, Q + 0.3, 1.5, C.calcada); caixa(q.x, q.z, Q - 1.1, 1, q.tipo === "praca" || q.tipo === "casas" ? C.grama : C.calcada); if (q.tipo === "praca") { x.strokeStyle = C.calcada; x.lineWidth = 1.3 * k; x.beginPath(); x.arc(p(q.x), p(q.z), Q * 0.27 * k, 0, 7); x.stroke(); } if (q.tipo === "marco") { x.strokeStyle = C.faixa; x.lineWidth = 0.7 * k; x.beginPath(); x.arc(p(q.x), p(q.z), Q * 0.43 * k, 0, 7); x.stroke(); } for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? "#ffffff18" : "#0000000d"; x.beginPath(); x.arc(p(q.x + (r() - 0.5) * (Q - 2)), p(q.z + (r() - 0.5) * (Q - 2)), (0.2 + r() * 0.7) * k, 0, 7); x.fill(); } }
  for (let i = 0; i < m.lado; i++) for (let j = 0; j < m.lado; j++) { const a = p(-m.meia + R + i * (Q + R)), b = p(-m.meia + j * (Q + R)); x.fillStyle = C.faixa; for (let u = 0; u < 5; u++) { x.fillRect(a - R * k * 0.92 + u * R * k * 0.19, b + R * k * 0.86 + R * k * 0.02, R * k * 0.1, 1.4 * k); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function ceu(a, b) { const c = document.createElement("canvas"); c.width = 4; c.height = 256; const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function sombraRedonda() { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, "#fff"); g.addColorStop(0.6, "#ffffffa0"); g.addColorStop(1, "#fff0"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
/** Placa com nome e tamanho, sempre virada para a câmera. */
function placa() { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); s.renderOrder = 20; s.visible = false; return { s, c, t, era: "", escreve(nome, nv, tom) { const k = nome + nv + tom; if (k === this.era) return; this.era = k; const x = c.getContext("2d"); x.clearRect(0, 0, 256, 64); x.font = "800 34px Baloo, sans-serif"; x.textBaseline = "middle"; x.textAlign = "center"; let n = nome, f = 34; while (x.measureText(n).width > 190) { if (f > 22) x.font = `800 ${(f -= 2)}px Baloo, sans-serif`; else n = n.slice(0, -1); } const w = x.measureText(n).width, l = w + 52, e = 128 - l / 2; x.fillStyle = "#1a1433c8"; x.beginPath(); x.roundRect(e, 8, l, 48, 24); x.fill(); x.fillStyle = tom; x.beginPath(); x.arc(e + 24, 32, 20, 0, 7); x.fill(); x.fillStyle = "#1a1433"; x.font = "800 28px Baloo, sans-serif"; x.fillText(String(nv), e + 24, 35); x.fillStyle = "#fff"; x.font = `800 ${f}px Baloo, sans-serif`; x.fillText(n, e + 46 + w / 2 - 2, 35); t.needsUpdate = true; } }; }

export class Cena {
  constructor(tela, { tv = false, nivel = 0 } = {}) {
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: "high-performance" }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.toneMapping = T.NoToneMapping; this.r.info.autoReset = false;
    Object.assign(this, { tv, nivel, s: new T.Scene(), cam: new T.PerspectiveCamera(40, 1, 1, 420), bandos: [], bichos: [], po: [], foco: new T.Vector3(), alvo: new T.Vector3(), dist: 30, treme: 0, w: 0, h: 0, mapa: null, solta: [], M: new T.Matrix4(), O: new T.Object3D(), livres: [], painel: [0, 0], cima: new T.Vector3(0, 1, 0) });
    this.sol = new T.DirectionalLight("#ffffff", 2.3); this.sol.shadow.bias = -0.0008; this.sol.shadow.normalBias = 0.06; this.hemi = new T.HemisphereLight("#ffffff", "#8a7fb0", 1.75); this.s.add(this.sol, this.sol.target, this.hemi);
    this.mat = new T.MeshLambertMaterial({ vertexColors: true }); const novo = (g, mat, n, op) => { const b = new Bando(this.s, g, mat, n, op); this.bandos.push(b); return b; };
    const S = soltos(); this.solto = {}; for (const k of Object.keys(S)) this.solto[k] = novo(S[k], this.mat, k === "balao" || k === "guarda" ? 40 : 420, { sombra: k === "cubo" });
    this.bracos = novo(braco(), this.mat, 20, { sombra: true }); this.pes = novo(pe(), this.mat, 20, { sombra: true });
    const chato = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), disco = sombraRedonda(); this.sombras = novo(chato, new T.MeshBasicMaterial({ map: disco, transparent: true, opacity: 0.38, depthWrite: false, color: "#1a1433" }), 90, { ordem: 2 });
    this.cascas = novo(new T.SphereGeometry(1, 18, 12), new T.MeshLambertMaterial({ transparent: true, opacity: 0.36, depthWrite: false }), 12, { ordem: 6 }); this.aneis = novo(new T.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), 16, { ordem: 3 }); this.discos = novo(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0.38, depthWrite: false }), 4, { ordem: 3 });
    this.barras = novo(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ depthTest: false, transparent: true, fog: false }), 24, { ordem: 21 }); this.leque = null; this.coroa = new T.Mesh(coroa(), this.mat); this.coroa.visible = false; this.s.add(this.coroa); this.ondas = []; this.regular();
  }
  regular() { const N = NIVEIS[this.nivel]; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, N.dpr)); const s = this.sol.shadow; this.sol.castShadow = N.sombra > 0; if (N.sombra && s.mapSize.x !== N.sombra) { s.mapSize.set(N.sombra, N.sombra); s.map?.dispose(); s.map = null; } if (this.w) this.medir(this.w, this.h); }
  baixar() { if (this.nivel >= NIVEIS.length - 1) return false; this.nivel++; this.regular(); return true; }
  medir(w, h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 52 : 36; this.cam.updateProjectionMatrix(); }

  // ---------- a cidade ----------
  cidade(m) {
    if (this.mapa === m) return; this.limparCidade(); this.mapa = m; const C = (this.C = CIDADES[m.cidade]), P = pecasDe(m.cidade, this.nivel > 2), n = m.n; this.marco = P.marco.map(cor); this.paredes = C.paredes.map(cor); const conta = [0, 0, 0, 0, 0, 0]; for (const t of m.t) conta[t]++;
    const novo = (g, q) => new Bando(this.s, g, this.mat, Math.max(1, q), { sombra: true, recebe: true }); this.pAndar = P.andares.map((g, t) => g && novo(g, conta[t] * TIPOS[t].n)); this.pTopo = P.topos.map((l, t) => l && l.map((g) => novo(g, conta[t]))); this.pMiudo = P.miudos.map((g) => novo(g, conta[0]));
    this.daCidade = [...this.pAndar, ...this.pTopo.flat(), ...this.pMiudo].filter(Boolean); this.queda = new Float32Array(n); this.quica = new Float32Array(n); this.bate = new Float32Array(n); this.enc = new Float32Array(n).fill(1); this.nasceu = new Float32Array(n).fill(1);
    const tex = pintarChao(m, C, this.nivel > 2 ? 1024 : 2048), L = 2 * m.meia, chao = new T.Mesh(new T.PlaneGeometry(L, L).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: tex })); chao.receiveShadow = true; chao.position.y = 0;
    const tab = new T.Mesh(new T.BoxGeometry(L + 5, 3, L + 5), new T.MeshLambertMaterial({ color: C.calcada })); tab.position.y = -1.56; const mesa = new T.Mesh(new T.CircleGeometry(340, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: C.mesa })); mesa.position.y = -3.1; this.chao = [chao, tab, mesa]; this.s.add(...this.chao);
    this.s.background = ceu(...C.ceu); this.s.fog = this.tv ? null : new T.Fog(C.ceu[1], 120, 330); this.sol.color.set(C.luz);
  }
  limparCidade() { if (!this.mapa) return; for (const b of this.daCidade) b.soltar(); for (const m of this.chao) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); m.removeFromParent(); } this.s.background?.dispose?.(); this.mapa = null; }
  // ---------- os monstrões ----------
  /** [{ mon, nome, cor }] */
  turma(l) {
    for (const [i, g] of l.entries()) { let b = this.bichos[i]; if (!b) { b = this.bichos[i] = { mon: -1, malha: new T.Mesh(new T.BufferGeometry(), this.mat), placa: placa(), r: 1, passo: 0, soco: 0, mao: 1, sofre: 0, giro: 0, ax: 0, az: 0, pula: 0, some: 1 }; b.malha.castShadow = true; this.s.add(b.malha, b.placa.s); } b.nome = g.nome; b.tom = g.cor; if (b.mon !== g.mon) { b.mon = g.mon; b.malha.geometry.dispose(); b.malha.geometry = bicho(g.mon, MONSTROS[g.mon].cor, MONSTROS[g.mon].cor2); b.cor = cor(MONSTROS[g.mon].cor); if (g.mon === 2) b.cor = cor("#e2f3ff"); if (g.mon === 9) b.cor = cor("#c98a5a"); } }
  }
  /** Um retrato de cada monstrão, para os botões da escolha. */
  retratos(lado = 150) {
    const s = new T.Scene(), c = new T.PerspectiveCamera(30, 1, 0.1, 50), sol = new T.DirectionalLight("#fff", 2.4), fora = []; c.position.set(1.8, 3.1, 7.2); c.lookAt(0, 1.42, 0); sol.position.set(3, 6, 5); s.add(sol, new T.HemisphereLight("#fff", "#9a8fc0", 1.8)); const w = this.w, h = this.h; this.r.setPixelRatio(1); this.r.setSize(lado, lado, false);
    const gb = braco(), gp = pe(); for (const [i, M] of MONSTROS.entries()) { const tom = i === 2 ? "#e2f3ff" : i === 9 ? "#c98a5a" : M.cor, mt = new T.MeshLambertMaterial({ vertexColors: true, color: tom }), g = new T.Group(), ge = bicho(i, M.cor, M.cor2), corpo = new T.Mesh(ge, this.mat); g.add(corpo); for (const q of [-1, 1]) { const b = new T.Mesh(gb, mt), p = new T.Mesh(gp, mt); b.position.set(q * 0.88, 1.35, 0.1); b.rotation.z = q * 0.75; p.position.set(q * 0.45, 0, 0.12); g.add(b, p); } s.add(g); s.background = i === 2 ? cor("#bcdcff") : cor(M.cor2).lerp(BR, 0.35); this.r.render(s, c); const t = document.createElement("canvas"); t.width = t.height = lado; t.getContext("2d").drawImage(this.r.domElement, 0, 0); fora.push(t); s.remove(g); ge.dispose(); mt.dispose(); } gb.dispose(); gp.dispose(); sol.dispose(); this.regular(); if (w) this.medir(w, h); return fora;
  }
  // ---------- pedacinhos ----------
  solta1(f, x, y, z, vx, vy, vz, vida, tam, c, g = -14, op = {}) { if (this.po.length >= NIVEIS[this.nivel].po) { if (!op.vale) return; this.po.shift(); } this.po.push({ f, x, y, z, vx, vy, vz, vida, ate: vida, tam, c, g, giro: Math.random() * 6, rg: acaso(-6, 6), ima: op.ima ?? -1, chao: op.chao !== false, cresce: op.cresce ?? 0 }); }
  blocos(x, y, z, larg, c, n, ima, forca = 1) { const k = this.nivel > 2 ? 0.5 : 1; for (let i = 0; i < n * k; i++) this.solta1("cubo", x + acaso(-larg, larg), y + acaso(0, 1.4), z + acaso(-larg, larg), acaso(-6, 6) * forca, acaso(3, 10) * forca, acaso(-6, 6) * forca, acaso(0.9, 1.5), acaso(0.32, 0.72) * (1 + larg * 0.1), Math.random() < 0.25 ? BR : c, -20, { ima }); }
  corDoPredio(o) { const m = this.mapa; return m.t[o] === 5 ? this.marco[0] : this.paredes[m.c[o] % this.paredes.length]; }
  /** O que aconteceu na conta vira movimento. `meu`: vale tremer a tela. */
  evento(e, w, eu, pos) {
    const m = this.mapa, b = this.bichos[e.i], perto = (x, z) => this.tv || Math.hypot(x - this.foco.x, z - this.foco.z) < this.dist * 1.6;
    if (e.t === "soco") { if (b) { b.soco = 1; b.mao = -b.mao; } if (e.o !== undefined) { this.bate[e.o] = 1; if (perto(e.x, e.z)) this.blocos(e.x, raioDe(w.j[e.i]) * 1.1, e.z, 0.2, this.corDoPredio(e.o), 2, e.i, 0.6); } if (e.j >= 0) { this.bichos[e.j].sofre = 1; if (perto(e.x, e.z)) for (let k = 0; k < 4; k++) this.solta1("ponta", e.x, raioDe(w.j[e.j]) * 1.5, e.z, acaso(-6, 6), acaso(2, 7), acaso(-6, 6), 0.4, 0.4, ARCO[2], 0); } if (e.j === -2) { this.chefeSofre = 1; this.blocos(e.x, 3, e.z, 0.4, cor("#b9bfd0"), 2, -1, 0.7); } }
    else if (e.t === "boing") { if (b) { b.soco = 0.7; b.sofre = 0.6; } this.bate[e.o] = 0.6; }
    else if (e.t === "andar") {
      const t = m.t[e.o], P = TIPOS[t], x = m.x[e.o], z = m.z[e.o]; this.queda[e.o] += e.foi * P.h; this.quica[e.o] = 0; if (!perto(x, z)) return; const c = this.corDoPredio(e.o), n = Math.min(16, 3 + P.w * (1 + e.foi * 0.5)); this.blocos(x, 0.4, z, P.w * 0.42, c, n, e.i);
      for (let k = 0; k < 3; k++) this.solta1("bola", x + acaso(-1, 1) * P.w * 0.5, 0.4, z + acaso(-1, 1) * P.w * 0.5, acaso(-3, 3), acaso(0.5, 2), acaso(-3, 3), 0.7, 0.7 + P.w * 0.16, cor("#fff6ea"), 1, { cresce: 1.4, chao: false });
      if (t && Math.random() < 0.55) { const g = Math.random() < 0.5; this.solta1(g ? "guarda" : "balao", x + acaso(-1, 1) * P.w * 0.5, e.resta * P.h * 0.5 + 1.2, z + P.w * 0.4, acaso(-1.5, 1.5), g ? 5 : 2.4, acaso(0.5, 2), g ? 4.5 : 5, acaso(1.1, 1.4), ARCO[(Math.random() * 6) | 0], g ? -1.9 : 0.8, { vale: true, chao: false }); }
      if (e.i === eu && !this.tv) this.treme = Math.min(0.5, this.treme + 0.08 * P.n * 0.4);
    } else if (e.t === "ergueu") { const x = m.x[e.o], z = m.z[e.o]; this.ondas.push({ x, z, r: 0.5, ate: TIPOS[m.t[e.o]].w * 1.6 + 2, c: ARCO[2] }); this.blocos(x, 0.5, z, TIPOS[m.t[e.o]].w * 0.5, this.corDoPredio(e.o), 8, -1, 0.8);
    } else if (e.t === "nasce") { this.nasceu[e.o] = 0; this.queda[e.o] = 0; }
    else if (e.t === "cresce" && b) { b.pula = 1; const p = pos[e.i]; if (perto(p.x, p.z)) for (let k = 0; k < 14; k++) { const a = k * 0.449; this.solta1("ponta", p.x, 1, p.z, Math.cos(a) * 8, 5, Math.sin(a) * 8, 0.7, 0.5, ARCO[k % 6], -6); } }
    else if (e.t === "ko" && b) { const p = pos[e.i], r = raioDe(w.j[e.i]); this.blocos(p.x, r, p.z, r * 0.7, b.cor, 22, e.de, 1.1); this.ondas.push({ x: p.x, z: p.z, r: 1, ate: r * 5, c: b.cor }); if (e.i === eu) this.treme = 0.8; }
    else if (e.t === "tromba") { const r = raioDe(w.j[e.i]); if (perto(e.x, e.z)) { this.ondas.push({ x: e.x, z: e.z, r: 0.5, ate: r * 3, c: BR }); this.bichos[e.i].sofre = this.bichos[e.j].sofre = 1; } if (e.i === eu || e.j === eu) this.treme = 0.45; }
    else if (e.t === "golpe") { const R = e.em === 2 ? 10.5 : 7; this.ondas.push({ x: e.x, z: e.z, r: 1, ate: R * 1.15, c: cor("#ff5a5a") }, { x: e.x, z: e.z, r: 0.5, ate: R * 0.8, c: BR }); this.treme = Math.max(this.treme, perto(e.x, e.z) ? 0.8 : 0); for (let k = 0; k < 26; k++) { const a = k * 0.2417; this.solta1("bola", e.x, 0.6, e.z, Math.cos(a) * R * 1.6, 1.5, Math.sin(a) * R * 1.6, 0.6, 1.3, e.em === 2 ? BR : cor("#ffe0b8"), 0, { cresce: 1.5, chao: false }); } }
    else if (e.t === "chefeCaiu") { this.blocos(w.b.x, 5, w.b.z, 4, cor("#ff5a5a"), 60, -1, 2); this.blocos(w.b.x, 8, w.b.z, 3, cor("#5a7fd9"), 60, -1, 2); this.treme = 1.2; }
  }

  // ---------- cada quadro ----------
  /** w: a conta; pos: onde desenhar cada um; eu: -1 na TV; mostra: o monstrão da escolha, de perto. */
  quadro({ w, pos, dt, tempo, eu = -1, mostra = -1, frac = 1 }) {
    const m = this.mapa, s = w.passo, O = this.O; dt = Math.min(dt, 0.1); this.r.info.reset();
    // A câmera: segue o monstrão e se afasta quando ele cresce. Na TV, mostra tudo.
    const retrato = this.w < this.h, eu3 = eu >= 0 ? w.j[eu] : null; let dist, fx, fz, fy = 0;
    if (mostra >= 0) { const p = pos[mostra]; dist = retrato ? 13 : 10; fx = p.x; fz = p.z; fy = 1.3; } else if (this.tv || !eu3) { dist = retrato ? m.meia * 3.9 : m.meia * 2.85; fx = Math.sin(tempo * 0.1) * 3; fz = m.meia * 0.06; } else { const r = this.bichos[eu].r; dist = (retrato ? 25 : 26) + r * (retrato ? 9.5 : 10.5); fx = pos[eu].x; fz = pos[eu].z; fy = r * 0.7; }
    const k = this.pronta ? 1 - Math.exp(-dt * 5) : 1, kd = this.pronta ? 1 - Math.exp(-dt * 2.2) : 1; this.pronta = true; this.foco.x += (fx - this.foco.x) * (this.perto ? k : Math.min(1, k * 2.4)); this.foco.z += (fz - this.foco.z) * Math.min(1, k * 2.4); this.foco.y += (fy - this.foco.y) * k; this.dist += (dist - this.dist) * kd;
    this.treme = Math.max(0, this.treme - dt * 1.8); const tr = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : this.treme * this.dist * 0.014, pit = mostra >= 0 ? 0.3 : this.tv ? 1.02 : PITCH; this.pit = (this.pit ?? pit) + (pit - (this.pit ?? pit)) * k; const cy = Math.sin(this.pit) * this.dist, cz = Math.cos(this.pit) * this.dist;
    this.cam.position.set(this.foco.x + Math.sin(tempo * 71) * tr, this.foco.y + cy + Math.sin(tempo * 83) * tr, this.foco.z + cz); this.cam.lookAt(this.foco.x, this.foco.y, this.foco.z); this.cima.set(0, 1, 0).applyQuaternion(this.cam.quaternion);
    const [px, py] = this.painel; if (px || py) this.cam.setViewOffset(this.w, this.h, px * this.w, py * this.h, this.w, this.h); else if (this.cam.view) this.cam.clearViewOffset();
    const longe = this.tv ? 1e9 : this.dist * (retrato ? 2 : 2.4), R = this.tv ? m.meia * 1.25 : Math.min(m.meia * 1.25, this.dist * 1.05); this.sol.position.set(this.foco.x + R * 0.75, R * 1.9, this.foco.z + R * 0.55); this.sol.target.position.set(this.foco.x, 0, this.foco.z - R * 0.12); const sc = this.sol.shadow.camera; if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 1; sc.far = R * 4.2; sc.updateProjectionMatrix(); }

    // Prédios: os andares que sobraram, descendo; quem fica na frente do meu monstrão se encolhe para não tapar.
    const me = eu >= 0 && mostra < 0 && eu3.vivo ? pos[eu] : null, meuR = me ? this.bichos[eu].r : 0;
    for (let o = 0; o < m.n; o++) {
      const t = m.t[o], P = TIPOS[t], x = m.x[o], z = m.z[o]; if (this.bate[o] > 0) this.bate[o] = Math.max(0, this.bate[o] - dt * 5); if (w.hp[o] <= 0) { this.queda[o] = 0; continue; } if (z - this.foco.z > longe * 0.75 || this.foco.z - z > longe || Math.abs(x - this.foco.x) > longe || (mostra >= 0 && z + P.w / 2 > pos[mostra].z - 0.6 && Math.abs(x - pos[mostra].x) < 5 + P.w / 2)) continue; /* na escolha, nada na frente do monstrão */
      const n = andaresDe(t, w.hp[o]); let y = 0, q = this.queda[o]; if (q > 0) { this.quica[o] += dt * 42; q = this.queda[o] = Math.max(0, q - this.quica[o] * dt); y = q; if (!q) this.bate[o] = Math.max(this.bate[o], 0.8); }
      let e = 1; if (me) { const dz = z - P.w / 2 - me.z, alto = n * P.h + 2; if (dz > -P.w - meuR && z > me.z - meuR * 0.2 && Math.abs(x - me.x) < P.w / 2 + meuR * 1.5 + 0.6) { const cabe = Math.max(0.7, Math.max(0, dz) * 1.05 + meuR * 0.25); if (alto > cabe) e = Math.max(0.12, cabe / alto); } } this.enc[o] += (e - this.enc[o]) * Math.min(1, dt * 7); if (this.nasceu[o] < 1) this.nasceu[o] = Math.min(1, this.nasceu[o] + dt * 1.8);
      const nas = this.nasceu[o], g = nas < 1 ? nas * (2 - nas) * (1 + Math.sin(nas * 9) * 0.1 * (1 - nas)) : 1, b = this.bate[o], tx = b ? Math.sin(tempo * 60 + o) * b * 0.05 : 0, tz = b ? Math.cos(tempo * 53 + o) * b * 0.04 : 0, ey = this.enc[o] * g, gx = g * (1 + b * 0.03), v = m.c[o], c = this.paredes[v % this.paredes.length];
      if (!t) { const a = v * 0.0245; this.pMiudo[v % 3].poe(x, 0, z, Math.cos(a), Math.sin(a), gx * 1.12, g * 1.12 * (0.5 + this.enc[o] * 0.5), gx * 1.12, BR, tx * 2, tz * 2); continue; }
      const A = this.pAndar[t]; for (let i = 0; i < n; i++) { const yi = (y + i * P.h) * ey; A.poe(x - tx * yi, yi, z - tz * yi, 1, 0, gx, ey, gx, t === 5 ? this.marco[(i + P.n - n) % 2] : c, tx, tz); }
      const yt = (y + n * P.h) * ey, vt = (v >> 4) % this.pTopo[t].length; this.pTopo[t][vt].poe(x - tx * yt, yt, z - tz * yt, 1, 0, gx, Math.max(ey, 0.3 * g), gx, BR, tx, tz);
    }
    for (const b of this.daCidade) b.manda();

    // Monstrões
    let lider = -1; if (mostra < 0 && !w.b) for (const [i, q] of w.j.entries()) if (q.pontos > 20 && (lider < 0 || q.pontos > w.j[lider].pontos)) lider = i; this.coroa.visible = false;
    const lado = (this.dist * (retrato ? 0.0088 : 0.0066));
    for (const [i, b] of this.bichos.entries()) {
      const q = w.j[i], p = pos[i], so = mostra >= 0 && i !== mostra, vivo = q.vivo && !so; b.malha.visible = !!vivo; b.placa.s.visible = false; if (!vivo) { b.ax = p.x; b.az = p.z; b.some = 0; continue; }
      b.some = Math.min(1, b.some + dt * 3); b.r += (raioDe(q) * (this.tv ? 1.5 : 1) - b.r) * Math.min(1, dt * 6); b.pula = Math.max(0, b.pula - dt * 1.7); b.soco = Math.max(0, b.soco - dt * 4.6); b.sofre = Math.max(0, b.sofre - dt * 4);
      const an = Math.hypot(p.x - b.ax, p.z - b.az); b.ax = p.x; b.az = p.z; const anda = Math.min(1, an / Math.max(dt, 1e-3) / 4); b.anda = (b.anda ?? 0) + (anda - (b.anda ?? 0)) * Math.min(1, dt * 10); b.passo += (an / b.r) * 2.1; const quer = mostra >= 0 ? Math.sin(tempo * 0.8) * 0.45 : Math.atan2(DX[q.dir], DZ[q.dir]); let dg = quer - b.giro; dg -= Math.round(dg / 6.2832) * 6.2832; b.giro += dg * Math.min(1, dt * 12);
      const sop = s < q.sopra, gelo = s < q.gelo, bol = s < q.bolha, r = b.r * (0.3 + 0.7 * b.some) * (1 + Math.sin(b.pula * 9) * b.pula * 0.16), res = Math.sin(tempo * 2.4 + i) * 0.02, sq = 1 + res - b.sofre * 0.14 + (sop ? Math.sin(tempo * 40) * 0.03 + 0.05 : 0), ba = Math.sin(b.passo * 2) * 0.05 * b.anda, y = (Math.abs(Math.sin(b.passo)) * 0.09 * b.anda + (bol ? 0.9 + Math.sin(tempo * 4) * 0.2 : 0) + Math.max(0, Math.sin(b.pula * 3.14)) * 0.7) * b.r, C = Math.cos(b.giro), S = Math.sin(b.giro), frente = b.soco * 0.16 + (sop ? -0.14 : 0);
      b.malha.position.set(p.x, y, p.z); b.malha.rotation.set(frente, b.giro, ba, "YXZ"); b.malha.scale.set(r * (2 - sq), r * sq, r * (2 - sq));
      for (const [k2, l] of [-1, 1].entries()) {
        const mao = b.mao === l ? b.soco : 0, bal = Math.sin(b.passo + (l > 0 ? 3.14 : 0)) * 0.6 * b.anda, comp = MONSTROS[b.mon].jeito.braco ? 1.35 : 1, lx = l * 0.86, lz = 0.08 + mao * 0.35; O.position.set(p.x + (lx * C + lz * S) * r, y + 1.42 * r * sq, p.z + (-lx * S + lz * C) * r); O.rotation.set(-0.25 + bal - mao * 1.75 - (sop ? 0.5 : 0) - (b.pula > 0 ? b.pula * 2.4 : 0), b.giro, l * (0.55 - mao * 0.35 + (sop ? 0.5 : 0)), "YXZ"); O.scale.set(r, r * comp * (1 + mao * 0.35), r); O.updateMatrix(); this.bracos.matriz(O.matrix, b.cor);
        const pz = Math.sin(b.passo + (k2 ? 3.14 : 0)) * 0.34 * b.anda, pyy = Math.max(0, Math.cos(b.passo + (k2 ? 3.14 : 0))) * 0.22 * b.anda, fx2 = l * 0.46, fz2 = 0.12 + pz; if (b.mon !== 5 && b.mon !== 1) this.pes.poe(p.x + (fx2 * C + fz2 * S) * r, (bol ? y : 0) + pyy * r, p.z + (-fx2 * S + fz2 * C) * r, C, S, r, r, r, b.cor);
      }
      if (this.nivel > 1 || bol) this.sombras.poe(p.x, 0.05, p.z, 1, 0, r * 2.9, 1, r * 2.9, BR);
      if (i === eu && mostra < 0) this.aneis.poe(p.x, 0.07, p.z, 1, 0, r * 1.32, 1, r * 1.32, q.folego >= CHEIO ? ARCO[2] : BR);
      if (bol) this.cascas.poe(p.x, y + 1.15 * r, p.z, 1, 0, r * 1.6, r * 1.6, r * 1.6, cor("#ff9fe8")); else if (gelo) this.cascas.poe(p.x, 1.1 * r, p.z, 1, 0, r * 1.35, r * 1.5, r * 1.35, cor("#7fd8ff")); else if (s < q.prot && mostra < 0) this.cascas.poe(p.x, 1.1 * r, p.z, 1, 0, r * 1.4, r * 1.45, r * 1.4, BR);
      if (s < q.arde && Math.random() < 0.5) this.solta1("ponta", p.x + acaso(-1, 1) * r, r, p.z + acaso(-1, 1) * r, 0, 4, 0, 0.5, 0.5 * r, SOPROS[0].c[(Math.random() * 3) | 0], 2); if (s < q.lento && Math.random() < 0.25) this.solta1("bola", p.x + acaso(-1, 1) * r, 0.3, p.z + acaso(-1, 1) * r, 0, 0.5, 0, 0.6, 0.35 * r, SOPROS[5].c[0], 0);
      if (sop) this.soprar(b, q, p, r, C, S, dt);
      const topo = y + r * 2.75; if (i === lider) { const co = this.coroa; co.visible = true; co.position.set(p.x, topo - r * 0.12 + Math.sin(tempo * 3) * 0.08 * r, p.z); co.scale.setScalar(r * 0.95); co.rotation.y = tempo; }
      if (mostra < 0) {
        const alto = topo + (i === lider ? r * 0.6 : 0), L = (this.tv ? 2.7 : 3.9) * lado * 10; if (b.nome) { b.placa.escreve(b.nome, q.nv, b.tom); b.placa.s.visible = true; b.placa.s.position.set(p.x, alto, p.z).addScaledVector(this.cima, L * 0.15); b.placa.s.scale.set(L, L / 4, 1); }
        if (q.vida < VIDA || (q.nv >= BRIGA && b.nome && !w.b)) { const W = L * 0.52, f = Math.max(0, q.vida / VIDA), yb = b.nome ? 0 : L * 0.08; this.barra(p.x, alto, p.z, yb, W + L * 0.03, L * 0.075, cor("#1a1433")); this.barra(p.x - (W * (1 - f)) / 2, alto, p.z, yb, W * f, L * 0.048, cor(f > 0.5 ? "#6fe08a" : f > 0.25 ? "#ffd23d" : "#ff5a5a")); }
      }
    }
    this.mirar(eu, w, pos, mostra); this.chefe(w, dt, tempo, frac);
    // Pedacinhos: caem, quicam e depois voam para quem derrubou.
    for (let i = this.po.length - 1; i >= 0; i--) {
      const a = this.po[i]; a.vida -= dt; if (a.vida <= 0) { this.po.splice(i, 1); continue; } const idade = a.ate - a.vida, al = a.ima >= 0 && w.j[a.ima]?.vivo && idade > 0.45 ? pos[a.ima] : null;
      if (al) { const R2 = this.bichos[a.ima].r, dx = al.x - a.x, dy = R2 * 1.1 - a.y, dz = al.z - a.z, d = Math.hypot(dx, dy, dz) || 1, v = 16 + R2 * 6; if (d < R2 * 0.8) { this.po.splice(i, 1); continue; } a.vx += ((dx / d) * v - a.vx) * dt * 9; a.vy += ((dy / d) * v - a.vy) * dt * 9; a.vz += ((dz / d) * v - a.vz) * dt * 9; a.vida = Math.max(a.vida, 0.1); if (idade > 3) { this.po.splice(i, 1); continue; } } else a.vy += a.g * dt;
      a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; a.giro += a.rg * dt; if (a.f === "guarda" && a.vy < -1.1) a.vy = -1.1; if (a.chao && a.y < a.tam * 0.5 && !al) { a.y = a.tam * 0.5; a.vy *= -0.4; a.vx *= 0.7; a.vz *= 0.7; }
      const vm = a.f === "balao" || a.f === "guarda", f = vm ? Math.min(1, a.vida * 2, idade * 5) : Math.min(1, a.vida * 4) * (a.cresce ? (0.4 + (idade / a.ate) * a.cresce) * Math.min(1, (a.vida / a.ate) * 1.6) : 1), tm = a.tam * f, g = vm ? Math.sin(tempo * 1.4 + a.rg) * 0.5 : a.giro; this.solto[a.f].poe(a.x, a.y, a.z, Math.cos(g), Math.sin(g), tm, tm, tm, a.c, vm ? Math.sin(tempo * 2 + a.rg) * 0.12 : Math.sin(a.giro) * 0.6, 0);
    }
    for (let i = this.ondas.length - 1; i >= 0; i--) { const o = this.ondas[i]; o.r += (o.ate - o.r) * Math.min(1, dt * 7); this.aneis.poe(o.x, 0.12, o.z, 1, 0, o.r, 1, o.r, o.c); if (o.ate - o.r < o.ate * 0.04) this.ondas.splice(i, 1); }
    for (const b of this.bandos) b.manda(); this.r.render(this.s, this.cam); this.chamadas = this.r.info.render.calls; this.tris = this.r.info.render.triangles;
  }
  barra(x, y, z, sobe, w, h, c) { const b = this.barras; if (b.n >= b.max) return; this.O.position.set(x, y, z).addScaledVector(this.cima, sobe); this.O.quaternion.copy(this.cam.quaternion); this.O.scale.set(w, h, 1); this.O.updateMatrix(); b.matriz(this.O.matrix, c); }
  soprar(b, q, p, r, C, S, dt) {
    const F = SOPROS[b.mon], M = MONSTROS[b.mon].sopro, n = this.nivel > 2 ? 1 : 3; b.sai = (b.sai ?? 0) + dt * 60; const abre = M.abre < 0 ? Math.PI : Math.acos(M.abre);
    while (b.sai > 1) { b.sai -= 1; for (let i = 0; i < n; i++) { const u = acaso(-1, 1), a = b.giro + u * abre, v = (r * M.longe) / 0.5, c = F.arco ? ARCO[Math.min(5, Math.floor((u + 1) * 3))] : F.c[(Math.random() * F.c.length) | 0], vm = acaso(0.75, 1.05); this.solta1(F.f, p.x + Math.sin(a) * r * 0.9, r * acaso(1.2, 1.7), p.z + Math.cos(a) * r * 0.9, Math.sin(a) * v * vm, -r * 1.1 + acaso(0, 2), Math.cos(a) * v * vm, 0.52, F.t * r * acaso(0.8, 1.3), c, F.g * 0.4, { cresce: 1.3, vale: true }); } }
  }
  /** Com o fôlego cheio, um leque claro no chão mostra onde o sopro vai pegar. */
  mirar(eu, w, pos, mostra) {
    const q = eu >= 0 && mostra < 0 ? w.j[eu] : null, ver = q?.vivo && (q.folego >= CHEIO || w.passo < q.sopra); if (!ver) { if (this.leque) this.leque.visible = false; return; } const S = MONSTROS[this.bichos[eu].mon].sopro;
    if (this.leque?.mon !== this.bichos[eu].mon) { this.leque?.geometry.dispose(); this.leque?.material.dispose(); this.leque?.removeFromParent(); const a = S.abre < 0 ? Math.PI : Math.acos(S.abre); this.leque = new T.Mesh(new T.CircleGeometry(1, 24, Math.PI / 2 - a, 2 * a).rotateX(-Math.PI / 2).rotateY(Math.PI), new T.MeshBasicMaterial({ color: "#fff3a0", transparent: true, opacity: 0.3, depthWrite: false })); this.leque.mon = this.bichos[eu].mon; this.leque.renderOrder = 3; this.s.add(this.leque); }
    const r = this.bichos[eu].r * (S.longe + CORPO); this.leque.visible = true; this.leque.position.set(pos[eu].x, 0.09, pos[eu].z); this.leque.scale.set(r, 1, r); this.leque.rotation.y = this.bichos[eu].giro;
  }
  chefe(w, dt, tempo, frac) {
    const b = w.b; if (!b) { if (this.rob) this.rob.g.visible = false; return; }
    if (!this.rob) { const P = robozao(), g = new T.Group(), f = (q) => { const m = new T.Mesh(q, this.mat); m.castShadow = true; g.add(m); return m; }; this.rob = { g, corpo: f(P.corpo), br: [f(P.braco), f(P.braco)], pe: [f(P.pe), f(P.pe)], giro: 0, x: b.x, z: b.z, passo: 0 }; this.s.add(g); }
    const R = this.rob, K = CHEFE_R * 1.02, resta = Math.max(0, b.ate - w.passo + 1 - frac), f = b.em ? 1 - resta / MIRA : 0; R.g.visible = b.hp > 0; if (b.hp <= 0) return; this.chefeSofre = Math.max(0, (this.chefeSofre ?? 0) - dt * 4);
    let x = b.x, z = b.z, y = 0; const salto = b.em === 1 && f > 0.55 ? (f - 0.55) / 0.45 : 0; if (salto) { x += (b.ax - b.x) * salto; z += (b.az - b.z) * salto; y = Math.sin(salto * Math.PI) * 9; } const kk = salto ? 1 : Math.min(1, dt * 9), an = Math.hypot(x - R.x, z - R.z); R.x += (x - R.x) * kk; R.z += (z - R.z) * kk; R.passo += an * 0.5; let dg = Math.atan2(DX[b.dir], DZ[b.dir]) - R.giro; dg -= Math.round(dg / 6.2832) * 6.2832; R.giro += dg * Math.min(1, dt * 5);
    const enche = b.em === 2 ? f : 0, agacha = b.em === 1 && f < 0.55 ? Math.sin(f * 5.7) * 0.16 : 0, an2 = Math.sin(R.passo) * (b.em ? 0 : 1); R.g.position.set(R.x, y, R.z); R.g.rotation.set(0, R.giro + (enche ? tempo * 0 : 0), an2 * 0.05); R.g.scale.set(K * (1 + enche * 0.12 + agacha * 0.5), K * (1 - agacha + this.chefeSofre * 0.02), K * (1 + enche * 0.12 + agacha * 0.5)); R.corpo.position.set(enche ? Math.sin(tempo * 60) * 0.03 : 0, 0, 0);
    for (const [i, l] of [-1, 1].entries()) { R.br[i].position.set(l * 0.88, 1.52, 0); R.br[i].rotation.set(salto ? -2.6 : enche ? -1.5 * f : an2 * l * 0.7, 0, l * (0.35 + enche)); R.pe[i].position.set(l * 0.42, Math.max(0, an2 * l) * 0.2, an2 * l * 0.25); }
    this.sombras.poe(R.x, 0.05, R.z, 1, 0, K * 2.6, 1, K * 2.6, BR); if (b.em) { const G = raioGolpe(b), pis = 0.75 + 0.25 * Math.sin(tempo * 16), v = cor("#ff3b3b"); this.discos.poe(b.ax, 0.1, b.az, 1, 0, G * f, 1, G * f, v); this.discos.poe(b.ax, 0.08, b.az, 1, 0, G, 1, G, cor("#ff8f7f")); this.aneis.poe(b.ax, 0.13, b.az, 1, 0, G * 1.03, 1, G * 1.03, cor(pis > 0.75 ? "#ffffff" : "#ff3b3b")); }
    if (enche && Math.random() < 0.7) this.solta1("bola", R.x + acaso(-3, 3), acaso(3, 8), R.z + acaso(-3, 3), acaso(-2, 2), 3, acaso(-2, 2), 0.5, 1, BR, 2, { cresce: 1.2, chao: false });
  }
  /** Onde um ponto do mundo aparece na tela, em fração. Para as setas de aviso. */
  /** O ponto do chão embaixo do dedo. */
  noChao(px, py) { const v = new T.Vector3((px / this.w) * 2 - 1, 1 - (py / this.h) * 2, 0.5).unproject(this.cam).sub(this.cam.position), k = -this.cam.position.y / v.y; return [this.cam.position.x + v.x * k, this.cam.position.z + v.z * k]; }
  naTela(x, z) { const v = new T.Vector3(x, 2, z).project(this.cam); return v.z > 1 ? [-v.x, 1] : [v.x, -v.y]; }
  soltar() {
    this.limparCidade(); for (const b of this.bandos) { b.m.material.map?.dispose(); if (b.m.material !== this.mat) b.m.material.dispose(); b.soltar(); } for (const b of this.bichos) { b.malha.geometry.dispose(); b.placa.t.dispose(); b.placa.s.material.dispose(); } this.coroa.geometry.dispose(); if (this.leque) { this.leque.geometry.dispose(); this.leque.material.dispose(); } if (this.rob) for (const m of [this.rob.corpo, this.rob.br[0], this.rob.pe[0]]) m.geometry.dispose();
    this.mat.dispose(); this.sol.shadow.map?.dispose(); this.sol.dispose(); this.hemi.dispose(); this.r.dispose(); this.r.forceContextLoss?.();
  }
}
