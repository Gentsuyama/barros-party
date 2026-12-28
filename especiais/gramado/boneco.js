// Os 22 jogadores: uma malha por pedaço do corpo, com todos os exemplares numa chamada só, e a pose de cada um feita em contas a cada quadro.
import * as T from "../../comum/tres/three.min.js?v=2917761bb5";
import { bola, caixa, caps, junta, suave, tecido } from "./formas.js?v=2917761bb5";
import { AC } from "./motor.js?v=2917761bb5";

const PELES = ["#f6cfae", "#e8b48c", "#c98a5e", "#9a6240", "#6f452d", "#efc3a0", "#b57750", "#84543a"], PELOS = ["#2a1c16", "#5a3620", "#1b1b22", "#a8652c", "#e0b050", "#7a3322"], LUVA = "#f4f7ff";
const QUADRIL = 0.8, COXA = 0.38, TRONCO = 0.5, OMBRO = 0.43, BRACO = 0.27;
// A pose: um número para cada junta. S balança para a frente, J dobra o joelho, A abre para o lado, C dobra o cotovelo.
const N = { alto: 0, tomba: 1, rola: 2, torce: 3, curva: 4, sE: 5, jE: 6, aE: 7, sD: 8, jD: 9, aD: 10, bE: 11, cE: 12, oE: 13, bD: 14, cD: 15, oD: 16, cab: 17, vira: 18 }, TAMP = 19;
const seno = Math.sin, abs = Math.abs;

/** Escreve em `p` a pose que o corpo quer agora. o: { v, fase, ac, t, ad, gol, r, bola, tempo, dif } */
export function pose(p, o) {
  p.fill(0); const t = o.t, A = Math.min(1.15, o.v / 7), f = o.fase, c = Math.cos(f), s = seno(f);
  p[N.sE] = s * 0.98 * A + 0.12 * A; p[N.sD] = -s * 0.98 * A + 0.12 * A; p[N.jE] = 0.12 + A * (0.28 + 1.25 * Math.max(0, c)); p[N.jD] = 0.12 + A * (0.28 + 1.25 * Math.max(0, -c)); p[N.bE] = -s * 0.95 * A; p[N.bD] = s * 0.95 * A; p[N.cE] = p[N.cD] = 0.35 + 1.05 * A; p[N.oE] = p[N.oD] = 0.2 + 0.08 * A; p[N.tomba] = 0.04 + 0.2 * A; p[N.torce] = s * 0.2 * A; p[N.alto] = -0.03 + abs(c) * 0.07 * A; p[N.cab] = -0.1 * A;
  if (A < 0.12) { const q = seno(o.tempo * 2.2 + o.dif * 1.7); p[N.alto] = -0.03 + q * 0.008; p[N.oE] = p[N.oD] = 0.24 + q * 0.03; p[N.sE] = 0.1; p[N.sD] = 0.1; p[N.jE] = p[N.jD] = 0.24; p[N.aE] = p[N.aD] = 0.1; if (o.gol) { p[N.alto] = -0.13; p[N.sE] = p[N.sD] = 0.42; p[N.jE] = p[N.jD] = 0.85; p[N.tomba] = 0.24; p[N.oE] = p[N.oD] = 0.75 + q * 0.06; p[N.bE] = p[N.bD] = 0.5; p[N.aE] = p[N.aD] = 0.26; } }
  switch (o.ac) {
    case AC.CHUTA: { const w = suave(0, 3, t), g = suave(3, 6, t), v = suave(6, 11, t); p[N.sD] = -0.95 * w + 2.35 * g - 1.3 * v; p[N.jD] = 1.5 * w - 1.42 * g + 0.4 * v; p[N.sE] = 0.15; p[N.jE] = 0.3; p[N.tomba] = 0.12 * w - 0.34 * g + 0.25 * v; p[N.torce] = 0.4 * w - 0.85 * g + 0.4 * v; p[N.bE] = -0.4 * w + 1.4 * g - 0.8 * v; p[N.oE] = 0.9; p[N.bD] = 0.3 * w - 1.1 * g; p[N.oD] = 0.7; p[N.alto] = 0.05 * g; break; }
    case AC.DOMINA: p[N.sD] = 0.65; p[N.jD] = 0.5; p[N.aD] = 0.15; p[N.oE] = p[N.oD] = 0.7; p[N.tomba] = -0.04; break;
    case AC.BOTE: { const w = suave(0, 3, t) * (1 - suave(8, 13, t)); p[N.alto] = -0.2 * w; p[N.sD] = 1.25 * w; p[N.jD] = 0.12; p[N.sE] = -0.5 * w; p[N.jE] = 1.05 * w; p[N.tomba] = -0.1 * w; p[N.oE] = p[N.oD] = 0.95 * w + 0.2; break; }
    case AC.CARRINHO: { const w = suave(0, 4, t) * (1 - suave(20, 30, t)); p[N.alto] = -0.58 * w; p[N.tomba] = -1.05 * w; p[N.sD] = 0.45 * w; p[N.jD] = 0.08; p[N.sE] = 0.55 * w; p[N.jE] = 1.6 * w; p[N.bE] = -0.9 * w; p[N.oE] = 0.6; p[N.cE] = 0.2; p[N.bD] = 0.7 * w; p[N.oD] = 0.9 * w; p[N.cab] = 0.7 * w; break; }
    case AC.CAI: { const w = suave(0, 8, t) * (1 - suave(24, 34, t)); p[N.alto] = -0.62 * w + 0.12 * seno(Math.min(1, t / 8) * 3.14); p[N.tomba] = 1.42 * w; p[N.sE] = -0.25 * w; p[N.jE] = 0.7 * w; p[N.sD] = 0.1; p[N.jD] = 1.1 * suave(10, 16, t) * w; p[N.bE] = 2.2 * w; p[N.bD] = 1.9 * w; p[N.oE] = p[N.oD] = 0.5; p[N.cE] = p[N.cD] = 0.5; p[N.cab] = -0.6 * w; break; }
    case AC.FINTA: { const w = seno(Math.min(1, t / 11) * 3.14), g = o.dif % 2 ? 1 : -1; p[N.rola] = 0.32 * w * g; p[N.torce] = -0.8 * w * g; p[N.aE] = 0.45 * w; p[N.aD] = 0.45 * w; p[N.oE] = p[N.oD] = 0.9; p[N.alto] = -0.08 * w; break; }
    case AC.CABECA: { const w = suave(0, 3, t), g = suave(3, 5, t), v = suave(6, 12, t); p[N.alto] = 0.42 * seno(Math.min(1, (t + 2) / 13) * 3.14); p[N.curva] = -0.45 * w + 1.0 * g - 0.5 * v; p[N.cab] = -0.3 * w + 0.75 * g - 0.4 * v; p[N.sE] = -0.35; p[N.jE] = 0.9; p[N.sD] = -0.15; p[N.jD] = 0.6; p[N.oE] = p[N.oD] = 1.05; p[N.bE] = p[N.bD] = 0.4; break; }
    case AC.PULA: { if (abs(o.ad) < 0.1) { p[N.alto] = -0.35; p[N.sE] = p[N.sD] = 0.9; p[N.jE] = p[N.jD] = 1.6; p[N.aE] = p[N.aD] = 0.5; p[N.oE] = p[N.oD] = 1.1; p[N.tomba] = 0.35; break; } const w = suave(0, 5, t), g = suave(13, 18, t), v = suave(22, 30, t), l = Math.sign(o.ad) * (Math.cos(o.r) >= 0 ? 1 : -1); p[N.rola] = 1.36 * l * w * (1 - v); p[N.alto] = (0.38 * seno(Math.min(1, t / 15) * 3.14) - 0.55 * g * (1 - v)) - 0.1 * w; p[N.bE] = p[N.bD] = 2.95 * w * (1 - v); p[N.cE] = p[N.cD] = 0.1; p[N.oE] = p[N.oD] = 0.12; p[N.sE] = 0.35 * w; p[N.jE] = 0.7 * w; p[N.sD] = -0.1; p[N.jD] = 0.35; break; }
    case AC.SEGURA: p[N.bE] = p[N.bD] = 0.95; p[N.cE] = p[N.cD] = 1.0; p[N.oE] = p[N.oD] = -0.12; p[N.tomba] = 0.1; break;
    case AC.ARREMESSA: { const g = suave(1, 4, t); p[N.bE] = p[N.bD] = 3.2 - 1.9 * g; p[N.cE] = p[N.cD] = 0.7 - 0.5 * g; p[N.oE] = p[N.oD] = 0.02; p[N.curva] = -0.3 + 0.6 * g; break; }
    case AC.FESTA: { const k = Math.round(abs(o.ad * 10)) % 3, w = o.tempo * 7 + o.dif; if (k === 0) { p[N.alto] = abs(seno(w * 0.75)) * 0.32; p[N.bE] = 2.7 + seno(w) * 0.25; p[N.bD] = 2.7 - seno(w) * 0.25; p[N.oE] = p[N.oD] = 0.35; p[N.cE] = p[N.cD] = 0.25; p[N.jE] = p[N.jD] = 0.5; p[N.sE] = p[N.sD] = 0.25; } else if (k === 1) { p[N.oE] = p[N.oD] = 1.5; p[N.cE] = p[N.cD] = 0; p[N.bE] = p[N.bD] = 0; p[N.rola] = seno(w * 0.5) * 0.35; p[N.tomba] = 0.2; } else { p[N.vira] = w * 0.55; p[N.bE] = 1.6 + seno(w); p[N.bD] = 1.6 - seno(w); p[N.cE] = p[N.cD] = 1.2; p[N.aE] = 0.25 + seno(w) * 0.2; p[N.aD] = 0.25 - seno(w) * 0.2; p[N.alto] = abs(seno(w)) * 0.12; } break; }
    case AC.LAMENTA: p[N.cab] = 0.4; p[N.curva] = 0.16; p[N.bE] = p[N.bD] = o.dif % 2 ? 2.4 : 0.1; p[N.cE] = p[N.cD] = o.dif % 2 ? 2.1 : 1.3; p[N.oE] = p[N.oD] = o.dif % 2 ? 0.5 : 0.55; break;
  }
  if (o.mao && o.ac === 0) { p[N.bE] = p[N.bD] = 3.1; p[N.cE] = p[N.cD] = 0.6; p[N.oE] = p[N.oD] = 0.02; p[N.curva] = -0.2; } return p;
}

const M = () => new T.Matrix4(), eu = new T.Euler(), qt = new T.Quaternion(), um = new T.Vector3(1, 1, 1), ve = new T.Vector3();
const loc = (m, x, y, z, rx, ry, rz) => m.compose(ve.set(x, y, z), qt.setFromEuler(eu.set(rx, ry, rz, "YXZ")), um);
export class Turma {
  /** lista: [{ t, n, gol }]; panos: as cores dos dois times; escala: o quanto o boneco é maior que o de verdade. */
  constructor(cena, lista, panos, escala, times) {
    this.lista = lista; this.escala = escala; this.n = lista.length; this.cena = cena; this.partes = {}; const n = this.n, mat = this.mat = tecido(), pele = lista.map((j, i) => PELES[(i * 5 + (times?.[j.t] ?? 0) * 3) % PELES.length]), pelo = lista.map((j, i) => PELOS[(i * 7 + (times?.[j.t] ?? 0)) % PELOS.length]);
    const camisa = lista.map((j) => (j.gol ? (j.t ? { c1: "#ff8a3d", c2: "#ffd9b0", pano: 6 } : { c1: "#c9f04a", c2: "#3b5a12", pano: 6 }) : panos[j.t])), cc = (a) => a.map((c) => new T.Color(c));
    const poe = (nome, geo, k, c1, c2, pano) => { const g = geo, m = new T.InstancedMesh(g, mat, n * k); m.frustumCulled = false; const a2 = new Float32Array(n * k * 3), ap = new Float32Array(n * k), x1 = cc(c1), x2 = cc(c2); for (let i = 0; i < n; i++) for (let q = 0; q < k; q++) { m.setColorAt(i * k + q, x1[i]); a2.set([x2[i].r, x2[i].g, x2[i].b], (i * k + q) * 3); ap[i * k + q] = pano ? pano[i] : 0; } g.setAttribute("cor2", new T.InstancedBufferAttribute(a2, 3)); g.setAttribute("pano", new T.InstancedBufferAttribute(ap, 1)); cena.add(m); this.partes[nome] = m; };
    const c1 = camisa.map((c) => c.c1), c2 = camisa.map((c) => c.c2), pano = camisa.map((c) => c.pano), calcao = lista.map((j) => (j.gol ? "#2b3350" : panos[j.t].calcao)), meia = lista.map((j, i) => (j.gol ? camisa[i].c1 : panos[j.t].meia)), luva = lista.map((j, i) => (j.gol ? LUVA : pele[i])), W = "#ffffff";
    poe("tronco", junta([[caps(0.2, 0.2, 4, 12), W, { y: 0.27, ex: 1.12, ez: 0.78, q: 0 }], [caps(0.085, 0.3, 3, 8), W, { y: OMBRO, rz: Math.PI / 2, q: 0 }]]), 1, c1, c2, pano);
    poe("quadril", junta([[caps(0.17, 0.09, 3, 10), W, { y: -0.01, ex: 1.18, ez: 0.92, q: 0 }]]), 1, calcao, pele);
    poe("coxa", junta([[caps(0.108, 0.17, 3, 8), W, { y: -0.13, q: 0 }], [caps(0.074, 0.18, 3, 8), W, { y: -0.27, q: 1 }]]), 2, calcao, pele);
    poe("canela", junta([[caps(0.07, 0.22, 3, 8), W, { y: -0.16, q: 0 }], [caps(0.066, 0.13, 3, 8), "#23273a", { y: -0.375, z: 0.055, rx: Math.PI / 2, ex: 1.05, q: 2 }]]), 2, meia, meia);
    poe("braco", junta([[caps(0.078, 0.13, 3, 8), W, { y: -0.09, q: 0 }], [caps(0.055, 0.12, 3, 7), W, { y: -0.2, q: 1 }]]), 2, c1, pele);
    poe("mao", junta([[caps(0.05, 0.13, 3, 7), W, { y: -0.1, q: 0 }], [bola(0.068, 8, 6), W, { y: -0.225, q: 1 }]]), 2, pele, luva);
    // O pescoço vai com a cabeça e nasce dentro do tronco, bem na junta: em qualquer pose ele liga os dois.
    poe("cabeca", junta([[caps(0.09, 0.1, 3, 10), W, { y: 0.02, q: 0 }], [bola(0.215, 14, 10), W, { y: 0.2, ey: 1.06, q: 0 }], [bola(0.034, 7, 5), W, { x: -0.078, y: 0.23, z: 0.185, ez: 0.6 }], [bola(0.034, 7, 5), W, { x: 0.078, y: 0.23, z: 0.185, ez: 0.6 }], [bola(0.019, 6, 5), "#1c1f2e", { x: -0.075, y: 0.228, z: 0.205 }], [bola(0.019, 6, 5), "#1c1f2e", { x: 0.075, y: 0.228, z: 0.205 }], [bola(0.03, 6, 5), W, { y: 0.17, z: 0.213, q: 0 }], [new T.TorusGeometry(0.055, 0.011, 4, 8, Math.PI), "#8a2f2f", { y: 0.115, z: 0.192, rz: Math.PI, rx: 0.2 }], [bola(0.042, 6, 5), W, { x: 0.212, y: 0.19, q: 0 }], [bola(0.042, 6, 5), W, { x: -0.212, y: 0.19, q: 0 }]]), 1, pele, pele);
    const CAB = [[[bola(0.226, 12, 6), W, { y: 0.235, z: -0.028, ey: 0.95, q: 0 }]], [[bola(0.222, 10, 6), W, { y: 0.245, z: -0.035, q: 0 }], [caixa(0.07, 0.13, 0.36), W, { y: 0.43, z: -0.02, q: 0 }]], [0, 1, 2, 3, 4, 5, 6].map((k) => [bola(0.115, 7, 5), W, { x: seno(k * 0.9) * 0.15, y: 0.33 + (k % 2) * 0.05, z: Math.cos(k * 0.9) * 0.13 - 0.05, q: 0 }]), [[bola(0.224, 10, 6), W, { y: 0.24, z: -0.032, q: 0 }], [bola(0.1, 8, 6), W, { y: 0.33, z: -0.23, q: 0 }]]];
    this.estilo = lista.map((_, i) => (i * 3 + (times?.[lista[i].t] ?? 0)) % 4); CAB.forEach((c, k) => poe("cab" + k, junta(c), 1, pelo, pelo));
    // O número nas costas.
    const tl = document.createElement("canvas"); tl.width = tl.height = 256; const x = tl.getContext("2d"); x.font = "800 50px Baloo, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; for (let i = 0; i < 16; i++) { const a = (i % 4) * 64 + 32, b = ((i / 4) | 0) * 64 + 35; x.lineWidth = 9; x.strokeStyle = "#141a30"; x.lineJoin = "round"; x.strokeText(String(i), a, b); x.fillStyle = "#fff"; x.fillText(String(i), a, b); }
    this.tex = new T.CanvasTexture(tl); this.tex.colorSpace = T.SRGBColorSpace; const mn = this.matN = new T.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.35 }); mn.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 qualN;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = vMapUv * 0.25 + qualN;"); };
    const gn = new T.PlaneGeometry(0.27, 0.27); gn.rotateY(Math.PI); gn.translate(0, 0.3, -0.168); const un = new Float32Array(n * 2); lista.forEach((j, i) => { const k = (j.n + 1) % 16; un[i * 2] = (k % 4) / 4; un[i * 2 + 1] = 0.75 - ((k / 4) | 0) / 4; }); gn.setAttribute("qualN", new T.InstancedBufferAttribute(un, 2)); this.num = new T.InstancedMesh(gn, mn, n); this.num.frustumCulled = false; cena.add(this.num);
    const gs = new T.CircleGeometry(0.42, 14); gs.rotateX(-Math.PI / 2); this.matS = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false }); this.sombra = new T.InstancedMesh(gs, this.matS, n + 1); this.sombra.frustumCulled = false; this.sombra.renderOrder = 1; cena.add(this.sombra);
    this.p = lista.map(() => new Float32Array(TAMP)); this.quer = new Float32Array(TAMP); this.fase = lista.map((_, i) => i * 1.3); this.ac = lista.map(() => [0, 0]); this.m = { r: M(), c: M(), a: M(), b: M(), t: M(), h: M() }; this.zero = M().makeScale(0, 0, 0);
  }
  /** Um quadro. js: [{ x, z, y, r, v, ac, at, ad, ex, mao }], já no lugar certo. dt em segundos. */
  quadro(js, dt, tempo) {
    const E = this.escala, P = this.partes, m = this.m, q = this.quer;
    for (let i = 0; i < this.n; i++) {
      const j = js[i], p = this.p[i], cabelos = P["cab" + this.estilo[i]]; if (j.some) { for (const k in P) { const u = P[k], c = u.count / this.n; for (let a = 0; a < c; a++) u.setMatrixAt(i * c + a, this.zero); } this.num.setMatrixAt(i, this.zero); this.sombra.setMatrixAt(i, this.zero); continue; }
      this.fase[i] += j.v * dt * (2.35 / E); pose(q, { v: j.v, fase: this.fase[i], ac: j.ac, t: j.at, ad: j.ad ?? 0, gol: this.lista[i].gol, r: j.r, tempo, dif: i, mao: j.mao }); const f = 1 - Math.exp(-dt * (j.ac && j.ac < 9 ? 38 : 18)); for (let k = 0; k < TAMP; k++) p[k] = dt > 0.3 || k === N.vira ? q[k] : p[k] + (q[k] - p[k]) * f;
      m.r.compose(ve.set(j.x, 0, j.z), qt.setFromEuler(eu.set(0, Math.PI / 2 - j.r + p[N.vira], 0)), um.set(E, E, E)); um.set(1, 1, 1);
      loc(m.c, 0, QUADRIL + p[N.alto] - 0.03 - (p[N.jE] + p[N.jD]) * 0.012, 0, p[N.tomba], 0, p[N.rola]); m.c.premultiply(m.r); P.quadril.setMatrixAt(i, m.c);
      loc(m.a, 0, 0.02, 0, p[N.curva], p[N.torce], 0); m.t.multiplyMatrices(m.c, m.a); P.tronco.setMatrixAt(i, m.t); this.num.setMatrixAt(i, m.t);
      loc(m.a, 0, TRONCO + 0.03, 0.01, p[N.cab], -p[N.torce] * 0.7, 0); m.h.multiplyMatrices(m.t, m.a); P.cabeca.setMatrixAt(i, m.h); cabelos.setMatrixAt(i, m.h); for (let k = 0; k < 4; k++) if (k !== this.estilo[i]) P["cab" + k].setMatrixAt(i, this.zero);
      for (let l = 0; l < 2; l++) { const s = l ? -1 : 1, o = l ? 3 : 0; loc(m.a, s * 0.105, -0.05, 0, -p[N.sE + o], 0, s * p[N.aE + o]); m.b.multiplyMatrices(m.c, m.a); P.coxa.setMatrixAt(i * 2 + l, m.b); loc(m.a, 0, -COXA, 0, p[N.jE + o], 0, 0); m.a.premultiply(m.b); P.canela.setMatrixAt(i * 2 + l, m.a);
        loc(m.a, s * 0.235, OMBRO, 0, -p[N.bE + o], 0, s * p[N.oE + o]); m.b.multiplyMatrices(m.t, m.a); P.braco.setMatrixAt(i * 2 + l, m.b); loc(m.a, 0, -BRACO, 0, -p[N.cE + o], 0, 0); m.a.premultiply(m.b); P.mao.setMatrixAt(i * 2 + l, m.a); }
      const e = E * (1 - Math.min(0.4, Math.max(0, p[N.alto]))); m.a.compose(ve.set(j.x + 0.08, 0.025, j.z + 0.06), qt.identity(), um.set(e, 1, e)); um.set(1, 1, 1); this.sombra.setMatrixAt(i, m.a);
    }
    for (const k in P) P[k].instanceMatrix.needsUpdate = true; this.num.instanceMatrix.needsUpdate = true; this.sombra.instanceMatrix.needsUpdate = true;
  }
  sombraDaBola(x, y, z, r) { const e = (r / 0.42) * (1.1 + Math.min(1.2, y * 0.12)); this.m.a.compose(ve.set(x + y * 0.12, 0.03, z + y * 0.08), qt.identity(), um.set(e, 1, e)); um.set(1, 1, 1); this.sombra.setMatrixAt(this.n, this.m.a); }
  soltar() { for (const u of [...Object.values(this.partes), this.num, this.sombra]) { this.cena.remove(u); u.geometry.dispose(); u.dispose(); } for (const u of [this.mat, this.matN, this.matS, this.tex]) u.dispose(); }
}
