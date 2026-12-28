// O desenho em 3D: o mapa numa malha só, com a tinta vinda de uma folha pequena (uma cor por canal) que o próprio desenho alisa e estampa;
// bonecos, gotas e enfeites em peças repetidas. Pintar custa só mandar a folha de novo (uns 170 KB para a placa de vídeo, nada de refazer malha).
// Partes da luz, da qualidade que se ajusta e das faíscas vieram de web/especiais/esquadrao/cena.js (ramo esquadrao).
import * as T from "../../comum/tres/three.min.js?v=4dcc2e86f7";
import { FERRAMENTAS, SUJINHOS } from "./ferramentas.js?v=4dcc2e86f7";
import { C, MURO } from "./mapas.js?v=4dcc2e86f7";
import { clarear, Massa, texturaMassa } from "./massa.js?v=4dcc2e86f7";
import * as MD from "./modelos.js?v=4dcc2e86f7";
import { altura, carroEm, YAW } from "./motor.js?v=4dcc2e86f7";

/** Cores claras e apagadas no cenário: quem brilha é a tinta. */
const TEMAS = {
  praca: { ceu: ["#58b4ee", "#fdf0d8"], sol: [0.5, 1, 0.35], chao: "#e9e2d4", alto: "#f3ead9", muro: "#d9cdbb", topo: "#e58f7b", mato: "#93c47d", copa: "#6fae5e", tipo: "arvore" },
  quintal: { ceu: ["#6bbcf0", "#e9f7dc"], sol: [-0.45, 1, 0.4], chao: "#dfe6cf", alto: "#e8dcc6", muro: "#cdb996", topo: "#a7cf7e", mato: "#8fbf6b", copa: "#5da353", tipo: "girassol" },
  cozinha: { ceu: ["#ffcf9a", "#fff3e0"], sol: [0.35, 1, -0.45], chao: "#e6e0dc", alto: "#d9e4ea", muro: "#c7d3da", topo: "#f0a08c", mato: "#d9b48a", copa: "#e2574c", tipo: "pote" },
  praia: { ceu: ["#39aee6", "#fff0c9"], sol: [0.6, 0.9, 0.3], chao: "#f0dfb8", alto: "#ead19c", muro: "#dfc088", topo: "#f7e6bf", mato: "#6fc9d6", copa: "#4fae62", tipo: "coqueiro" },
  parque: { ceu: ["#74c3f5", "#f2f0ff"], sol: [-0.5, 1, -0.3], chao: "#dfe3e8", alto: "#e6dff0", muro: "#b9c4d8", topo: "#8fc7d9", mato: "#9ccf86", copa: "#f08a9c", tipo: "arvore" },
  feira: { ceu: ["#4aa3e8", "#ffe9c4"], sol: [0.45, 1, 0.5], chao: "#e8dcc8", alto: "#dfcdb0", muro: "#d1b48c", topo: "#e2766a", mato: "#c9d08a", copa: "#58a85a", tipo: "melancia" },
  telhado: { ceu: ["#7a8fe0", "#ffd6b0"], sol: [0.7, 0.75, -0.3], chao: "#ddd6d6", alto: "#e3cfc4", muro: "#c4a99e", topo: "#d9826b", mato: "#b0a8c4", copa: "#8a93b0", tipo: "chamine" },
  vale: { ceu: ["#5fb0ea", "#eaf6d8"], sol: [-0.55, 1, 0.25], chao: "#e2e4cf", alto: "#d8cfae", muro: "#b8a986", topo: "#9cc774", mato: "#86b865", copa: "#4d944d", tipo: "pinheiro" },
  brinquedo: { ceu: ["#b79bf0", "#fff0f6"], sol: [0.4, 1, 0.3], chao: "#ece6ee", alto: "#dfe7f2", muro: "#cbb9dd", topo: "#7fc4e8", mato: "#f0b6cf", copa: "#ffcf5c", tipo: "blocos" },
};
/** A tinta em 3D: mais viva que a cor dos botões, com claridades bem diferentes (laranja, azul, roxo escuro, amarelo claro). O quinto é a sujeira. */
export const TINTAS = ["#f76400", "#4db8ff", "#5417b8", "#ffe600"], SUJEIRA = "#6d5a3f";
const NIVEIS = [{ dpr: 2, sombra: 1, rico: 1 }, { dpr: 1.5, sombra: 1, rico: 1 }, { dpr: 1.15, sombra: 1, rico: 1 }, { dpr: 0.9, sombra: 1, rico: 0 }, { dpr: 0.7, sombra: 0, rico: 0 }, { dpr: 0.5, sombra: 0, rico: 0 }];
const sorte = (a, b = 0) => { let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const m4 = new T.Matrix4(), base4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), u3 = new T.Vector3(1, 1, 1), eu3 = new T.Euler(), c3 = new T.Color(), eixoY = new T.Vector3(0, 1, 0), frente = new T.Vector3(0, 0, 1);

/** Chão, blocos, rampas e paredes. Cada ponto leva também o lugar dele na folha de tinta (tuv; -1 = não se pinta). */
function malhaDoMapa(M, tm) {
  const p = [], n = [], c = [], t = [], ix = [], cor = new T.Color(), L = C * 4;
  const quad = (a, b, d, e, nor, tom, uvs) => { const k = p.length / 3; for (const [q, w] of [[a, 0], [b, 1], [d, 2], [e, 3]]) { p.push(...q); n.push(...nor); const f = tom[2] ? 1 : tom[1] ?? 1; cor.set(tom[0]); const g = tom[3]?.[w] ?? f; c.push(cor.r * g, cor.g * g, cor.b * g); t.push(...(uvs ? uvs[w] : [-1, -1])); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const alt = (x, z) => M.sol[z * M.W + x] === 1 ? MURO : M.sol[z * M.W + x] === 2 ? 0 : null;
  for (let z = 0; z < M.H; z++) for (let x = 0; x < M.W; x++) {
    const i = z * M.W + x, X = x * C, Z = z * C, y = (a, b) => (M.sol[i] ? alt(x, z) : M.h0[i] + M.sx[i] * a + M.sz[i] * b), pinta = !M.sol[i], h = M.sol[i] ? 0 : M.h0[i], xadrez = ((x + z) & 1) * 0.022 + sorte(x, z) * 0.02;
    const tom = M.sol[i] === 1 ? tm.topo : M.sol[i] === 2 ? tm.chao : h > 0.5 || M.rampa[i] ? tm.alto : tm.chao, uv = (a, b) => [(X * 4 + a * 4) / M.gw, (Z * 4 + b * 4) / M.gt], N = M.rampa[i] ? new T.Vector3(-M.sx[i], 1, -M.sz[i]).normalize().toArray() : [0, 1, 0];
    // Um escurinho no pé de cada parede dá peso às formas.
    const pe = (a, b) => { let k = 1 - xadrez; for (const [q, w] of [[a ? 1 : -1, 0], [0, b ? 1 : -1], [a ? 1 : -1, b ? 1 : -1]]) { const X2 = x + q, Z2 = z + w; if (X2 < 0 || Z2 < 0 || X2 >= M.W || Z2 >= M.H) continue; const j = Z2 * M.W + X2, hj = M.sol[j] === 1 ? MURO : M.sol[j] ? 0 : M.h0[j]; if (!M.sol[i] && !M.rampa[j] && !M.rampa[i] && hj - h > 0.5) { k -= 0.13; break; } } return k; };
    quad([X, y(0, 0), Z], [X, y(0, C), Z + C], [X + C, y(C, C), Z + C], [X + C, y(C, 0), Z], N, [tom, 1, 0, [pe(0, 0), pe(0, 1), pe(1, 1), pe(1, 0)]], pinta ? [uv(0, 0), uv(0, C), uv(C, C), uv(C, 0)] : null);
    // Lados: do meu topo até o do vizinho mais baixo.
    for (const [d, dx, dz] of [[0, -1, 0], [1, 1, 0], [2, 0, -1], [3, 0, 1]]) { // d: a parede é vista por quem está em (x+dx, z+dz) olhando para mim
      const x2 = x + dx, z2 = z + dz; if (x2 < 0 || z2 < 0 || x2 >= M.W || z2 >= M.H) continue; const j = z2 * M.W + x2, yj = (a, b) => (M.sol[j] ? alt(x2, z2) : M.h0[j] + M.sx[j] * a + M.sz[j] * b);
      const a = dx ? (dx > 0 ? C : 0) : 0, A = dx ? (dx > 0 ? 0 : C) : 0, b = dz ? (dz > 0 ? C : 0) : 0, B = dz ? (dz > 0 ? 0 : C) : 0; const ini = dx ? [[a, 0], [A, 0]] : [[0, b], [0, B]], fim = dx ? [[a, C], [A, C]] : [[C, b], [C, B]];
      const h0 = y(...ini[0]), h1 = y(...fim[0]), l0 = yj(...ini[1]), l1 = yj(...fim[1]); if (h0 - l0 < 0.02 && h1 - l1 < 0.02) continue; const P0 = [X + ini[0][0], 0, Z + ini[0][1]], P1 = [X + fim[0][0], 0, Z + fim[0][1]], f = M.face[j * 4 + d], cr = M.sol[i] === 1 ? tm.muro : clarear(tm.alto, 0.88), at = (P, yy) => [P[0], yy, P[2]];
      const u = f >= 0 ? (s, yy) => [((f % M.gw) + (s ? 3.98 : 0.02)) / M.gw, (Math.floor(f / M.gw) + Math.max(0.05, Math.min(7.95, yy * 2))) / M.gt] : null, v = [at(P0, Math.max(h0, l0)), at(P0, l0), at(P1, l1), at(P1, Math.max(h1, l1))], uvs = u && [u(0, h0), u(0, l0), u(1, l1), u(1, h1)], tons = [1, 0.74, 0.74, 1], ordem = (dx < 0 || dz > 0) ? [0, 1, 2, 3] : [3, 2, 1, 0];
      quad(...ordem.map((q) => v[q]), [dx, 0, dz], [cr, 1, 0, ordem.map((q) => tons[q])], uvs && ordem.map((q) => uvs[q]));
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setAttribute("tuv", new T.Float32BufferAttribute(t, 2)); g.setIndex(p.length / 3 > 65535 ? new T.Uint32BufferAttribute(ix, 1) : new T.Uint16BufferAttribute(ix, 1)); void L; return g;
}
function enfeites(M, tm) {
  const m = new Massa();
  for (let i = 0; i < M.n; i++) if (M.sol[i] === 2) {
    const x = (i % M.W) * C + 1, z = Math.floor(i / M.W) * C + 1, h = sorte(i, 3); m.canto(x - 0.95, 0, z - 0.95, x + 0.95, 0.3, z + 0.95, clarear(tm.muro, 0.92), { r: 0.12 });
    if (tm.tipo === "coqueiro") { m.rolo(x, 1.7, z, 0.24, 3, "#a9794a", { eixo: "y", a: 10, r2: 0.17 }); for (let q = 0; q < 6; q++) m.em({ x, y: 3.2, z, ry: q * 1.05 + h, rx: 0.4 }).bola(0, 0, -0.85, 0.27, tm.copa, { ry: 0.07, rz: 0.95, a: 8, b: 6 }); m.em(); }
    else if (tm.tipo === "girassol") { for (const s of [-0.45, 0.4]) m.rolo(x + s, 1, z + s * 0.6, 0.06, 1.7, "#5da353", { eixo: "y", a: 8 }).bola(x + s, 1.95, z + s * 0.6, 0.42, "#ffc83d", { rz: 0.14, a: 14, b: 8 }).bola(x + s, 1.95, z + s * 0.6, 0.2, "#7a4a26", { rz: 0.2, a: 10, b: 8 }); m.bola(x, 0.5, z, 0.7, tm.copa, { ry: 0.45 }); }
    else if (tm.tipo === "pote") m.rolo(x, 1.25, z, 0.78, 1.9, h < 0.5 ? "#e2574c" : "#5aa7c9", { eixo: "y", a: 20, r2: 0.72 }).rolo(x, 2.3, z, 0.6, 0.3, "#fff3da", { eixo: "y", a: 18 }).bola(x, 2.55, z, 0.17, "#8a5236", {});
    else if (tm.tipo === "melancia") m.bola(x, 1.05, z, 0.86, "#3f9a4e", { ry: 0.8, a: 18, b: 12 }).bola(x, 1.12, z, 0.82, "#7ccf6a", { ry: 0.76, rz: 0.88, a: 5, b: 10 }).rolo(x, 1.95, z, 0.06, 0.25, "#7a5a34", { eixo: "y", a: 6 });
    else if (tm.tipo === "chamine") { m.canto(x - 0.65, 0.2, z - 0.65, x + 0.65, 2.7, z + 0.65, "#c98a78", { r: 0.1, sombra: 0.8 }).canto(x - 0.8, 2.6, z - 0.8, x + 0.8, 2.95, z + 0.8, "#efe6df", { r: 0.1 }); }
    else if (tm.tipo === "pinheiro") { m.rolo(x, 0.7, z, 0.2, 0.9, "#7a5a3a", { eixo: "y", a: 8 }); for (let q = 0; q < 3; q++) m.rolo(x, 1.4 + q * 0.75, z, 0.95 - q * 0.25, 0.95, clarear(tm.copa, 0.9 + q * 0.1), { eixo: "y", a: 12, r2: 0.25 }); }
    else if (tm.tipo === "blocos") { const k = ["#ff6b57", "#ffc83d", "#58b98a", "#4aa8ff"]; for (let q = 0; q < 3; q++) m.em({ x, y: 0.75 + q * 0.92, z, ry: (sorte(i, q) - 0.5) * 0.7 }).caixa(0, 0, 0, 1.25 - q * 0.2, 0.9, 1.25 - q * 0.2, k[(i + q) % 4]); m.em(); }
    else { m.rolo(x, 1, z, 0.2, 1.7, "#8a6544", { eixo: "y", a: 10 }); for (let q = 0; q < 4; q++) m.bola(x + Math.cos(q * 1.6 + h * 6) * (q ? 0.42 : 0), 2.2 + (q ? sorte(q, i) * 0.4 : 0.45), z + Math.sin(q * 1.6 + h * 6) * (q ? 0.42 : 0), 0.68, clarear(tm.copa, 0.9 + sorte(q, i) * 0.25), { a: 10, b: 8 }); }
  }
  const cx = M.larg / 2, cz = M.fundo / 2; for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, d = 1 + sorte(i, 8) * 0.25, R = 7 + sorte(i, 9) * 8; m.bola(cx + Math.cos(a) * (cx + 22) * d, -2, cz + Math.sin(a) * (cz + 22) * d, R * 1.3, clarear(tm.mato, 0.88 + sorte(i, 4) * 0.25), { ry: R, a: 14, b: 8 }); }
  m.canto(cx - 90, -1.2, cz - 90, cx + 90, -0.4, cz + 90, tm.mato, { r: 0.1 }); return m.geo();
}
const VERT = "attribute vec2 tuv; varying vec2 vT; varying vec3 vW;\n#include <common>", FRAG = `uniform sampler2D folha; uniform vec3 tintas[5]; uniform vec2 passoT; uniform float relogio; uniform float sujo; varying vec2 vT; varying vec3 vW;\n#include <common>`;
const POE = `#include <color_fragment>
if (vT.x > -0.5) {
  vec2 onda = vec2(sin(vW.z * 4.7 + vW.x * 2.1 + vW.y * 3.0), sin(vW.x * 5.3 - vW.z * 1.7 + vW.y * 2.0)) * 0.42 * passoT;
  vec4 w = texture2D(folha, vT + onda); float m = max(max(w.r, w.g), max(w.b, w.a));
  float cobre = smoothstep(0.40, 0.48, m);
  if (cobre > 0.0) {
    vec2 e = abs(normalW.y) > 0.5 ? vW.xz : vec2(vW.x + vW.z, vW.y); vec3 k; float s;
    if (w.r == m) { k = tintas[0]; vec2 g = fract(e * 0.9) - 0.5; s = 1.0 - smoothstep(0.15, 0.2, length(g)); }
    else if (w.g == m) { if (sujo > 0.5) { k = tintas[4]; s = step(0.55, sin(e.x * 3.1 + sin(e.y * 2.3)) * sin(e.y * 2.9)); } else { k = tintas[1]; s = smoothstep(0.62, 0.7, abs(fract((e.x + e.y) * 0.55) - 0.5) * 2.0); } }
    else if (w.b == m) { k = tintas[2]; vec2 g = abs(fract(e * 0.8) - 0.5); s = 1.0 - smoothstep(0.06, 0.09, min(g.x, g.y) + step(0.26, max(g.x, g.y))); }
    else { k = tintas[3]; s = smoothstep(0.66, 0.74, abs(fract(e.y * 0.75 + sin(e.x * 2.6) * 0.14) - 0.5) * 2.0); }
    k *= 1.0 - 0.17 * s;
    float beira = 1.0 - smoothstep(0.48, 0.80, m); k *= 1.0 - 0.20 * beira;
    #ifdef RICO
      vec4 w2 = texture2D(folha, vT + onda + passoT * vec2(-1.1, -1.1)); float m2 = max(max(w2.r, w2.g), max(w2.b, w2.a)); k += clamp(m - m2, -0.3, 0.3) * 0.32;
      vec3 V = normalize(cameraPosition - vW), Nn = normalize(normalW + vec3(sin(vW.x * 3.1 + vW.z * 1.3), 0.0, sin(vW.z * 2.7 - vW.x * 1.9)) * 0.10); float br = pow(max(0.0, dot(Nn, normalize(V + solDir))), 170.0); k += br * 0.25 * (1.0 - beira);
    #endif
    diffuseColor.rgb = mix(diffuseColor.rgb, k, cobre);
  }
}`;

export class Cena {
  /** gente: [{ nome, cor, propria, time }]. tv: vista de cima o tempo todo. */
  constructor(tela, M, gente, { cfg, tv = false, nivel = 0, aoPerder, aoVoltar } = {}) {
    Object.assign(this, { tela, M, gente, cfg, tv }); this.lixo = []; const guarda = (this.guarda = (o) => (this.lixo.push(o), o)), tm = (this.tm = TEMAS[M.tema]);
    const r = (this.r = new T.WebGLRenderer({ canvas: tela, antialias: nivel < 2, powerPreference: "high-performance", stencil: false })); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = T.NoToneMapping;
    this.perdeu = (e) => { e.preventDefault(); this.morta = true; aoPerder?.(); }; this.voltou = () => { this.morta = false; r.shadowMap.needsUpdate = true; this.folha.needsUpdate = true; aoVoltar?.(); }; tela.addEventListener("webglcontextlost", this.perdeu); tela.addEventListener("webglcontextrestored", this.voltou);
    const s = (this.s = new T.Scene()); this.cam = new T.PerspectiveCamera(62, 1, 0.1, 260); this.cam.rotation.order = "YXZ"; if (!tv) s.fog = new T.Fog(tm.ceu[1], 45, 130);
    const cv = document.createElement("canvas"); cv.width = 4; cv.height = 128; const x = cv.getContext("2d"), gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, tm.ceu[0]); gr.addColorStop(0.52, tm.ceu[1]); gr.addColorStop(1, tm.ceu[1]); x.fillStyle = gr; x.fillRect(0, 0, 4, 128); const ct = guarda(new T.CanvasTexture(cv)); ct.colorSpace = T.SRGBColorSpace;
    this.ceu = new T.Mesh(guarda(new T.SphereGeometry(200, 14, 10)), guarda(new T.MeshBasicMaterial({ map: ct, side: T.BackSide, fog: false, depthWrite: false }))); this.ceu.renderOrder = -1; s.add(this.ceu);
    const cx = M.larg / 2, cz = M.fundo / 2, sd = new T.Vector3(...tm.sol).normalize(), sol = (this.sol = new T.DirectionalLight("#fff4e0", 2.1)); sol.position.set(cx + sd.x * 60, sd.y * 60, cz + sd.z * 60); sol.target.position.set(cx, 0, cz); sol.castShadow = true; const L = Math.hypot(cx, cz) + 2, k = sol.shadow.camera; k.left = k.bottom = -L; k.right = k.top = L; k.near = 5; k.far = 130; sol.shadow.mapSize.set(1536, 1536); sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.07; s.add(sol, sol.target, new T.HemisphereLight("#ffffff", "#c9b8a8", 1.55));
    // A folha de tinta: um canal por time.
    this.dados = new Uint8Array(M.gw * M.gt * 4); const f = (this.folha = guarda(new T.DataTexture(this.dados, M.gw, M.gt, T.RGBAFormat))); f.magFilter = f.minFilter = T.LinearFilter; f.generateMipmaps = false; f.needsUpdate = true;
    this.mat = guarda(new T.MeshLambertMaterial({ vertexColors: true })); this.uni = { folha: { value: f }, tintas: { value: [...TINTAS, SUJEIRA].map((q) => new T.Color(q)) }, passoT: { value: new T.Vector2(1 / M.gw, 1 / M.gt) }, relogio: { value: 0 }, sujo: { value: cfg.modo === 3 ? 1 : 0 }, solDir: { value: sd } };
    this.mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, this.uni); sh.vertexShader = sh.vertexShader.replace("#include <common>", VERT + "\nvarying vec3 normalW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvT = tuv; vW = position; normalW = normal;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", FRAG + "\nvarying vec3 normalW; uniform vec3 solDir;").replace("#include <color_fragment>", POE); };
    this.chao = new T.Mesh(guarda(malhaDoMapa(M, tm)), this.mat); this.chao.castShadow = this.chao.receiveShadow = true; this.chao.matrixAutoUpdate = false; s.add(this.chao);
    this.massa = guarda(new T.MeshLambertMaterial({ vertexColors: true, map: guarda(texturaMassa(128)) })); this.liso = guarda(new T.MeshLambertMaterial({ vertexColors: true })); const en = new T.Mesh(guarda(enfeites(M, tm)), this.massa); en.castShadow = en.receiveShadow = true; en.matrixAutoUpdate = false; s.add(en);
    this.montarBonecos(); this.montarCoisas(); this.nivel = -1; this.qualidade(nivel); this.quadros = []; r.shadowMap.needsUpdate = true; this.camera = null; this.topo = 0;
  }
  inst(geo, mat, n, cor = true) { const m = new T.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; if (cor) m.setColorAt(0, c3.set("#fff")); this.s.add(m); this.lixo.push(m); return m; }
  montarBonecos() {
    const n = this.gente.length, g = MD.pecas(); for (const k in g) this.guarda(g[k]); this.P = {}; for (const k of ["corpo", "cabeca", "rosto", "tanque", "nivel", "onda", "olhos"]) this.P[k] = this.inst(g[k], this.liso, n, !["rosto", "olhos", "tanque"].includes(k)); for (const k of ["perna", "braco"]) this.P[k] = this.inst(g[k], this.liso, n * 2);
    const sc = document.createElement("canvas"); sc.width = sc.height = 64; const x = sc.getContext("2d"), gr = x.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, "rgba(20,15,35,.5)"); gr.addColorStop(1, "rgba(20,15,35,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const pl = (this.plano = this.guarda(new T.PlaneGeometry(1, 1))), deitado = this.guarda(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)); this.deitado = deitado;
    this.sombra = this.inst(deitado, this.guarda(new T.MeshBasicMaterial({ map: this.guarda(new T.CanvasTexture(sc)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })), n + 30, false);
    this.gf = new Map(); this.tools = this.gente.map(() => { const m = new T.Mesh(this.geoF(0, 0), this.liso); m.visible = false; m.matrixAutoUpdate = false; this.s.add(m); return m; }); this.anda = this.gente.map(() => ({ f: 0, x: 0, y: 0, z: 0, v: 0, yaw: 0, tiro: 0, mg: 0, vira: 0 }));
    this.bolhas = this.inst(this.guarda(new T.SphereGeometry(1, 16, 12)), this.guarda(new T.MeshLambertMaterial({ transparent: true, opacity: 0.3, depthWrite: false })), n);
    this.placas = this.gente.map((p) => { const c = document.createElement("canvas"); c.width = 256; c.height = 64; const z = c.getContext("2d"); z.font = "800 40px Baloo, 'Baloo 2 Variable', sans-serif"; z.textAlign = "center"; z.textBaseline = "middle"; z.lineWidth = 10; z.strokeStyle = "#141d3aee"; z.lineJoin = "round"; z.strokeText(p.nome, 128, 34, 246); z.fillStyle = clarear2(p.cor, 0.5); z.fillText(p.nome, 128, 34, 246); const t = this.guarda(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(this.guarda(new T.SpriteMaterial({ map: t, transparent: true, depthTest: this.tv ? false : true, depthWrite: false, fog: false, sizeAttenuation: false }))); s.visible = false; this.s.add(s); return s; });
  }
  geoF(k, time) { const c = k * 4 + time; if (!this.gf.has(c)) this.gf.set(c, this.guarda(MD.ferramenta(k, TINTAS[time]))); return this.gf.get(c); }
  montarCoisas() {
    const mm = new Massa(); mm.bola(0, 0, 0, 1, "#ffffff", { a: 9, b: 7 }); const bola = (this.gBola = this.guarda(mm.geo())); this.gotas = this.inst(bola, this.liso, 220); this.pingos = this.inst(bola, this.liso, 200); this.lp = []; this.discos = this.inst(this.guarda(MD.disco()), this.liso, 12); this.bolao = this.inst(bola, this.liso, 6); this.nuvem = this.inst(bola, this.liso, 40);
    this.fontes = this.inst(this.guarda(MD.chafariz()), this.liso, 6, false); const cs = MD.sujinho(); this.sc = this.inst(this.guarda(cs.corpo), this.liso, 30); this.sr = this.inst(this.guarda(cs.rosto), this.liso, 30, false);
    const an = this.guarda(new T.RingGeometry(0.26, 0.36, 28).rotateX(-Math.PI / 2)); this.mira = new T.Mesh(an, this.guarda(new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, fog: false }))); this.mira.renderOrder = 8; this.mira.visible = false; this.s.add(this.mira);
    this.vcAnel = new T.Mesh(this.guarda(new T.RingGeometry(0.62, 0.76, 32).rotateX(-Math.PI / 2)), this.guarda(new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))); this.vcAnel.visible = false; this.s.add(this.vcAnel);
    if (this.cfg.modo === 1) { // a beirada da zona
      const M = this.M, p = [], ix = []; const poe = (a, b, c, d, h) => { const k = p.length / 3; p.push(a, h, b, a, h, d, c, h, d, c, h, b); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); };
      for (let i = 0; i < M.n; i++) if (M.zonaT[i]) { const x = i % M.W, z = Math.floor(i / M.W), X = x * C, Z = z * C, h = M.h0[i] + 0.04; if (!M.zonaT[i - 1]) poe(X, Z, X + 0.16, Z + C, h); if (!M.zonaT[i + 1]) poe(X + C - 0.16, Z, X + C, Z + C, h); if (!M.zonaT[i - M.W]) poe(X, Z, X + C, Z + 0.16, h); if (!M.zonaT[i + M.W]) poe(X, Z + C - 0.16, X + C, Z + C, h); }
      const g = this.guarda(new T.BufferGeometry()); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); this.zona = new T.Mesh(g, this.guarda(new T.MeshBasicMaterial({ color: "#fff", side: T.DoubleSide }))); this.s.add(this.zona);
    }
    if (this.cfg.modo === 2) { this.carro = new T.Mesh(this.guarda(MD.carrinho()), this.massa); this.s.add(this.carro); const l = []; for (const t of this.cfg.bases.map((b) => this.M.trilhos[b])) for (let q = 1; q < t.p.length; q++) for (const f of [0, 0.5]) l.push([t.p[q - 1][0] + (t.p[q][0] - t.p[q - 1][0]) * f, t.p[q - 1][1] + (t.p[q][1] - t.p[q - 1][1]) * f]); const d = this.inst(this.guarda(new T.CircleGeometry(0.17, 12).rotateX(-Math.PI / 2)), this.guarda(new T.MeshBasicMaterial({ color: "#ffffff", polygonOffset: true, polygonOffsetFactor: -2 })), l.length, false); l.forEach(([x, z], q) => d.setMatrixAt(q, m4.makeTranslation(x, altura(this.M, x, z) + 0.05, z))); d.count = l.length; this.roda = 0; }
  }

  // ---------- a tinta ----------
  /** `sujas`: quadradinhos que mudaram, ou null para refazer tudo. */
  pintar(vis, sujas) {
    const d = this.dados, um = (c) => { const o = c * 4; d[o] = d[o + 1] = d[o + 2] = d[o + 3] = 0; if (vis[c]) d[o + vis[c] - 1] = 255; };
    if (!sujas) { const M = this.M, dona = {}; this.cfg.bases.forEach((b, t) => { if (this.cfg.modo !== 3 || t === 0) dona[b] = t; }); for (let c = 0; c < vis.length; c++) if (M.conta[c] === 3) { const x = c % M.gw, z = Math.floor(c / M.gw), b = M.base[Math.floor(z / 8) * M.W + Math.floor(x / 8)]; if (dona[b] !== undefined) { const o = c * 4; d.fill(0, o, o + 4); d[o + dona[b]] = 255; } else um(c); } else um(c); }
    else if (!sujas.length) return; else for (const c of sujas) um(c); this.sujo = true;
  }
  mandarTinta(em) { if (this.sujo && em - (this.mandou ?? 0) > (this.nivel > 3 ? 95 : this.nivel > 1 ? 45 : 15)) { this.sujo = false; this.mandou = em; this.folha.needsUpdate = true; } }

  // ---------- quem está em cena ----------
  /** l: [{ i, x, y, z, j }] (j: o boneco do motor). */
  povoar(l, passo, dt, eu) {
    const P = this.P, em = performance.now(); let n = 0, k = 0, no = 0, nb = 0, ns = 0, nn = 0; for (const m of this.tools) m.visible = false; for (const s of this.placas) s.visible = false; const poe = (m, i, cor) => { m.setMatrixAt(i, m4); if (cor) m.setColorAt(i, c3.set(cor)); };
    for (const { i, x, y, z, j } of l) {
      const g = this.gente[i], a = this.anda[i], d = Math.hypot(x - a.x, z - a.z), cor = TINTAS[g.time]; a.v += ((d < 1.2 ? (d / Math.max(1, dt)) * 1000 : 0) - a.v) * Math.min(1, dt / 90); if (d > 0.02 && d < 1.2) a.vira = Math.atan2(-(x - a.x), -(z - a.z)); a.x = x; a.z = z; if (!j.vi) { a.mg = 0; continue; }
      a.f += a.v * dt * 0.0062; const usa = passo - j.us < 14, quer = usa || a.v < 0.6 ? (j.yaw * 2 * Math.PI) / YAW : a.vira, dif = Math.atan2(Math.sin(quer - a.yaw), Math.cos(quer - a.yaw)); a.yaw += (Math.abs(dif) > 0.02 && (usa || a.v > 0.6) ? dif : 0) * Math.min(1, dt / 70); a.mg += ((j.mg ? 1 : 0) - a.mg) * Math.min(1, dt / 60); a.tiro *= Math.exp(-dt / 90); const pisca = passo < j.pr && Math.floor(em / 90) % 2;
      const chao = j.ch ? y : altura(this.M, x, z); if (chao < 5) { const t = j.mg ? 0.9 : 1.15; m4.makeScale(t, 1, t).setPosition(x, chao + 0.03, z); this.sombra.setMatrixAt(ns++, m4); }
      if (passo < j.bo) { m4.makeScale(1, 1.05, 1).setPosition(x, y + 0.8, z); m4.scale(v3.setScalar(1.05 + Math.sin(em / 130) * 0.04)); poe(this.bolhas, nb++, clarear2(cor)); }
      const s = this.placas[i]; if (i !== eu) { s.position.set(x, y + (j.mg ? 1.1 : 2.15), z); const e = this.tv ? 1.25 : 1; s.scale.set(0.15 * e, 0.0375 * e, 1); s.visible = j.tm === (this.gente[eu]?.time ?? j.tm) || !j.mg; }
      if (a.mg > 0.5) { // mergulhado: só o lombo e os olhinhos
        const oy = Math.sin(a.f * 2.4) * 0.05, em2 = a.v > 3 ? 1.25 : 1; q4.setFromAxisAngle(eixoY, a.yaw); if (j.sb) q4.multiply(new T.Quaternion().setFromAxisAngle(v3.set(1, 0, 0), 1.2)); m4.compose(v3.set(x, y + 0.05 + oy + (j.sb ? 0.3 : 0), z), q4, u3.set(1, 1, em2)); u3.setScalar(1); poe(P.onda, no, cor); poe(P.olhos, no); no++; if (a.v > 4 && Math.random() < dt / 45 && this.nivel < 4) this.espalha(x, y + 0.1, z, cor, 1, 1.6, 0.09, 420); continue;
      }
      if (pisca || (i === eu && this.perto)) continue; const bal = Math.min(1, a.v / 4), sobe = Math.abs(Math.sin(a.f)) * 0.07 * bal, estica = j.ch ? 1 + Math.sin(em / 420 + i) * 0.012 : 1.08; base4.compose(v3.set(x, y + sobe, z), q4.setFromEuler(eu3.set(bal * -0.1, a.yaw, Math.sin(a.f) * 0.07 * bal, "YXZ")), u3.set(1 / Math.sqrt(estica), estica, 1 / Math.sqrt(estica))); u3.setScalar(1);
      const peca = (px, py, pz, rx, ry, rz) => { eu3.set(rx, ry, rz, "XYZ"); m4.compose(v3.set(px, py, pz), q4.setFromEuler(eu3), u3).premultiply(base4); }, pit = usa ? -0.6 + (j.pit * 1.3) / 39 : 0;
      m4.copy(base4); poe(P.corpo, n, cor); poe(P.tanque, n); poe(P.cabeca, n, g.propria); poe(P.rosto, n); m4.makeScale(1, Math.max(0.02, (j.tq / 1000) * 0.4), 1).setPosition(0, 0.52, 0.36).premultiply(base4); poe(P.nivel, n, cor);
      const rola = FERRAMENTAS[j.f].tipo === "rolo" || FERRAMENTAS[j.f].tipo === "pincel"; for (const q of [0, 1]) { peca(q ? 0.17 : -0.17, 0.3, 0, Math.sin(a.f + q * Math.PI) * 0.85 * bal, 0, 0); poe(P.perna, k + q, cor); peca(q ? 0.35 : -0.35, 0.8, -0.04, pit * 0.8 + (usa ? 0 : -0.35 + Math.sin(a.f + q * Math.PI + 3.14) * 0.6 * bal * (q ? 0.3 : 1)), q ? 0.3 : -0.5, 0); poe(P.braco, k + q, g.propria); }
      const t = this.tools[i], geo = this.geoF(j.f, g.time); if (t.geometry !== geo) t.geometry = geo; eu3.set(rola ? (usa ? -0.62 : 0.5) : pit * 0.9 + a.tiro * 0.18 - (usa ? 0 : 0.25), 0, 0, "XYZ"); t.matrix.compose(v3.set(0.2, 0.82 - (rola && usa ? 0.12 : 0), -0.36 + a.tiro * 0.06), q4.setFromEuler(eu3), u3.setScalar(1.15)).premultiply(base4); u3.setScalar(1); t.matrixWorldNeedsUpdate = true; t.visible = true; nn++; n++; k += 2;
    }
    for (const q of ["corpo", "cabeca", "rosto", "tanque", "nivel"]) P[q].count = n; P.perna.count = P.braco.count = k; P.onda.count = P.olhos.count = no; this.bolhas.count = nb; this.nSombra = ns; for (const m of [...Object.values(P), this.bolhas]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } void nn;
  }
  /** Gotas, balões, bolões, nuvens, chafarizes, sujinhos, zona e carrinho. */
  coisas(cli, dt) {
    const v = cli.visto, em = performance.now(); let g = 0, d = 0, b = 0, nu = 0, fo = 0, s = 0, ns = this.nSombra ?? 0; const poe = (m, i, cor) => { m.setMatrixAt(i, m4); if (cor) m.setColorAt(i, c3.set(cor)); };
    for (const t of v.t) {
      const [x, y, z] = cli.meio(t), cor = TINTAS[t.tm]; if (t.k === 2) { if (d < 12) { q4.setFromAxisAngle(eixoY, em * 0.02); m4.compose(v3.set(x, y, z), q4, u3.setScalar(1.2)); u3.setScalar(1); poe(this.discos, d++, cor); } continue; } if (g >= 218) break;
      if (t.k === 1) { m4.makeScale(0.27, 0.31, 0.27).setPosition(x, y, z); poe(this.gotas, g++, cor); } else { const V = Math.hypot(t.vx, t.vy, t.vz), r = 0.07 + t.r * 0.09; q4.setFromUnitVectors(frente, v3.set(t.vx, t.vy, t.vz).divideScalar(V || 1)); m4.compose(v3.set(x, y, z), q4, u3.set(r, r, r * (1 + V * 0.075))); u3.setScalar(1); poe(this.gotas, g++, cor); }
    }
    for (const o of v.c) {
      const [x, y, z] = cli.meio(o), cor = TINTAS[o.tm]; if (o.k === 0) { for (let q = 0; q < 7 && nu < 40; q++) { const a = q * 0.9, r = q ? 1.5 : 0, t = (q ? 1.05 : 1.6) * (1 + Math.sin(em / 300 + q) * 0.04); m4.makeScale(t * 1.2, t * 0.72, t * 1.2).setPosition(x + Math.cos(a) * r, y + (q % 2) * 0.25, z + Math.sin(a) * r); poe(this.nuvem, nu++, q % 3 ? clarear2(cor) : "#ffffff"); } if (this.nivel < 5) for (let q = 0; q < 2; q++) if (g < 218) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 3.2, f = Math.random(); m4.makeScale(0.06, 0.34, 0.06).setPosition(x + Math.cos(a) * r, 0.5 + f * (y - 1), z + Math.sin(a) * r); poe(this.gotas, g++, cor); } }
      else if (o.k === 1 && b < 6) { q4.setFromAxisAngle(v3.set(o.vz, 0, -o.vx).normalize(), em * 0.009); m4.compose(v3.set(x, y + 0.95, z), q4, u3.setScalar(1)); m4.scale(v3.set(1, 0.95, 1)); poe(this.bolao, b++, cor); } else if (o.k === 2 && fo < 6) { m4.makeTranslation(x, y, z); poe(this.fontes, fo++); for (let q = 0; q < 6 && g < 218; q++) { const a = em * 0.004 + q * 1.05, f = (em * 0.0016 + q * 0.17) % 1; m4.makeScale(0.12, 0.12, 0.12).setPosition(x + Math.cos(a) * f * 3.4, y + 0.9 + Math.sin(f * 3) * 1.5 - f * 0.6, z + Math.sin(a) * f * 3.4); poe(this.gotas, g++, cor); } }
    }
    for (const m of v.m) { if (s >= 30) break; const S = SUJINHOS[m.k], [x, y, z] = cli.lugarDe(m), t = Math.min(1, (v.passo - m.em) / 14) * S.r, p = Math.sin(em / 110 + m.n) * 0.09, leva = v.passo - m.ul < 4; q4.setFromAxisAngle(eixoY, (m.g * 2 * Math.PI) / YAW); m4.compose(v3.set(x, y, z), q4, u3.set(t * (1 - p), t * (1 + p), t * (1 - p))); u3.setScalar(1); poe(this.sc, s, leva ? "#d8c39a" : ["#8a6f4c", "#7d8a4c", "#6b5570", "#5d4a38"][m.k]); poe(this.sr, s); s++; if (ns < this.gente.length + 30) { m4.makeScale(S.r * 3, 1, S.r * 3).setPosition(x, y + 0.03, z); this.sombra.setMatrixAt(ns++, m4); } }
    this.gotas.count = g; this.discos.count = d; this.bolao.count = b; this.nuvem.count = nu; this.fontes.count = fo; this.sc.count = this.sr.count = s; this.sombra.count = ns; for (const m of [this.gotas, this.discos, this.bolao, this.nuvem, this.fontes, this.sc, this.sr, this.sombra]) { m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    if (this.zona) this.zona.material.color.set(v.zd >= 0 ? TINTAS[v.zd] : "#ffffff").multiplyScalar(0.8 + Math.sin(em / 250) * 0.2);
    if (this.carro) { const [x, z, dx, dz] = carroEm(cli.certo), c = this.carro, h = altura(this.M, x, z), f = Math.min(1, dt / 160); if (!this.carroOk) { c.position.set(x, h, z); this.carroOk = 1; } c.position.x += (x - c.position.x) * f; c.position.z += (z - c.position.z) * f; c.position.y += (h - c.position.y) * f; const a = Math.atan2(-dx, -dz), q = Math.atan2(Math.sin(a - c.rotation.y), Math.cos(a - c.rotation.y)); c.rotation.y += q * f * 0.6; }
  }
  // ---------- faíscas de tinta ----------
  espalha(x, y, z, cor, n, forca, tam, vida = 600) { for (let i = 0; i < n; i++) { if (this.lp.length > 195) this.lp.shift(); const a = Math.random() * 6.28, f = forca * (0.4 + Math.random() * 0.7); this.lp.push({ x, y, z, vx: Math.cos(a) * f, vy: forca * (0.5 + Math.random() * 0.8), vz: Math.sin(a) * f, c: Array.isArray(cor) ? cor[i % cor.length] : cor, r: tam * (0.6 + Math.random() * 0.8), t: 0, v: vida * (0.7 + Math.random() * 0.6) }); } }
  caiu(pi) { if (this.nivel > 4) { pi.length = 0; return; } let q = 0; for (let k = 0; k < pi.length && q < 14; k += 5) { const [x, y, z, r, tm] = pi.slice(k, k + 5); if (Math.hypot(x - this.cam.position.x, z - this.cam.position.z) > (this.tv ? 99 : 26) || (r < 0.65 && Math.random() < 0.6)) continue; q++; this.espalha(x, y + 0.08, z, this.cfg.modo === 3 && tm === 1 ? SUJEIRA : TINTAS[tm], r > 1.5 ? 12 : this.nivel > 2 ? 1 : 2, r > 1.5 ? 4 : 1.9, 0.06 + r * 0.035, 380); } pi.length = 0; }
  faiscas(dt) { const s = dt / 1000; let n = 0; this.lp = this.lp.filter((p) => (p.t += dt) < p.v); for (const p of this.lp) { p.vy -= 12 * s; p.x += p.vx * s; p.y += p.vy * s; p.z += p.vz * s; const r = p.r * Math.min(1, (p.v - p.t) / 200); m4.makeScale(r, r, r).setPosition(p.x, p.y, p.z); this.pingos.setMatrixAt(n, m4); this.pingos.setColorAt(n++, c3.set(p.c)); } this.pingos.count = n; this.pingos.visible = n > 0; if (n) { this.pingos.instanceMatrix.needsUpdate = true; this.pingos.instanceColor.needsUpdate = true; } }

  // ---------- câmera ----------
  /** Atrás do boneco, um pouco acima; encosta quando há parede no caminho. */
  seguir(x, y, z, yaw, pit, dt, nadando) {
    const c = this.cam, pe = c.aspect < 0.9, D = (pe ? 6.3 : 5.4) + (nadando ? 0.5 : 0), f = pe ? 70 : 60; if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } const k = (this.camera ??= { x, y, z, d: D }), q = Math.min(1, dt / 45), qy = Math.min(1, dt / 110); if (Math.hypot(k.x - x, k.z - z) > 6) Object.assign(k, { x, y, z }); k.x += (x - k.x) * q; k.y += (y - k.y) * qy; k.z += (z - k.z) * q;
    // Parede atrás? Em vez de colar nas costas, a câmera sobe e olha por cima.
    const ox = k.x, oy = k.y + 1.45, oz = k.z, base = 0.40 - pit * 0.75, livre = (el) => { this.teto2 = 99; const s = Math.sin(yaw) * Math.cos(el), dy = Math.sin(el), w = Math.cos(yaw) * Math.cos(el); let dentro = false; for (let t = 0.4; t <= D; t += 0.2) { const X = ox + s * t, Z = oz + w * t, Y = oy + dy * t, h = altura(this.M, X, Z), tapa = (h > 50 ? MURO : h > 5 ? 2.2 : h) > Y - 0.2; if (tapa && h > 5 && h < 50) return Math.max(1.1, t - 0.4); if (dentro && !tapa) return Math.max(1.1, t - 0.35); dentro = tapa; this.teto2 = dentro ? (h > 50 ? MURO : h) - 0.25 : 99; } return D; }; // por dentro da parede a câmera enxerga (as costas dela não se desenham); só não pode sair do outro lado
    let mais = 0, d = livre(base); for (let m = 0.15; d < D * 0.8 && m <= 0.95 && base + m < 1.4; m += 0.16) { const q = livre(base + m); if (q > d + 0.3) { d = q; mais = m; } } k.m = (k.m ?? mais) + (mais - (k.m ?? mais)) * Math.min(1, dt / (mais > (k.m ?? 0) ? 110 : 420)); const el = base + k.m; d = Math.max(d < 2 ? d : 1.1, livre(el)); k.d += (d - k.d) * Math.min(1, dt / (d < k.d ? 40 : 260)); this.perto = k.d < 2.3;
    c.position.set(ox + Math.sin(yaw) * Math.cos(el) * k.d, Math.min(oy + Math.sin(el) * k.d, this.teto2), oz + Math.cos(yaw) * Math.cos(el) * k.d); c.rotation.set(-(el - (pe ? 0.02 : 0.15) - k.m * 0.12), yaw, 0); this.ceu.position.copy(c.position);
  }
  /** O mapa inteiro visto de cima. `f`: 0 a 1, quanto da subida já foi. `folga`: parte da tela livre embaixo e em cima. */
  deCima(f = 1, folga = 0.04) {
    const c = this.cam, M = this.M, tan = Math.tan((38 * Math.PI) / 360); if (c.fov !== 38) { c.fov = 38; c.updateProjectionMatrix(); } const gira = c.aspect < 0.9 && M.larg > M.fundo, L = gira ? M.fundo : M.larg, F = gira ? M.larg : M.fundo, H = Math.max((F * (0.5 + folga)) / tan, (L * 0.52) / (tan * c.aspect)) + 3, inc = 0.2, cx = M.larg / 2, cz = M.fundo / 2; if (this.s.fog) this.s.fog = null;
    v3.set(cx + (gira ? H * Math.sin(inc) : 0), H * Math.cos(inc), cz + (gira ? 0 : H * Math.sin(inc))); if (f < 1) { const g = 1 - (1 - f) ** 3; if (!this.dePartida) this.dePartida = [c.position.clone(), c.rotation.x, c.rotation.y]; const [p, rx, ry] = this.dePartida, yf = gira ? Math.PI / 2 : 0; c.position.lerpVectors(p, v3, g); c.rotation.set(rx + (-(Math.PI / 2 - inc) - rx) * g, ry + Math.atan2(Math.sin(yf - ry), Math.cos(yf - ry)) * g, 0); } else { c.position.copy(v3); c.rotation.set(-(Math.PI / 2 - inc), gira ? Math.PI / 2 : 0, 0); } this.ceu.position.copy(c.position);
  }
  marcar(p, cor) { const m = this.mira; m.visible = !!p; if (!p) return; m.position.set(p[0], p[1] + 0.06, p[2]); m.material.color.set(cor); const d = Math.min(1.5, 0.7 + this.cam.position.distanceTo(m.position) * 0.04); m.scale.setScalar(d); }
  aqui(p, cor) { const m = this.vcAnel; m.visible = !!p; if (p) { m.position.set(p[0], p[1] + 0.05, p[2]); m.material.color.set(cor); } }
  naTela(x, y, z) { v3.set(x, y, z).project(this.cam); return v3.z > 1 ? null : [(v3.x * 0.5 + 0.5) * this.w, (0.5 - v3.y * 0.5) * this.a]; }

  // ---------- qualidade ----------
  qualidade(n) { n = Math.max(0, Math.min(NIVEIS.length - 1, n)); if (n === this.nivel) return; const q = NIVEIS[n], s = !!q.sombra; this.nivel = n; if (this.sol.castShadow !== s) { this.sol.castShadow = s; if (s) this.r.shadowMap.needsUpdate = true; } const rico = q.rico ? { RICO: 1 } : {}; if (!!this.mat.defines?.RICO !== !!q.rico) { this.mat.defines = rico; this.mat.customProgramCacheKey = () => "tinta" + q.rico; this.mat.needsUpdate = true; } this.tamanho(this.w, this.a); }
  medir(dt) { this.quadros.push(dt); if (this.quadros.length < 70) return; const m = this.quadros.sort((a, b) => a - b)[42]; this.quadros = []; if (document.visibilityState !== "visible") return; if (m > 24 && this.nivel < NIVEIS.length - 1) { this.teto = this.nivel + 1; this.qualidade(this.nivel + (m > 45 ? 2 : 1)); this.bom = 0; } else if (m < 17.5 && this.nivel > (this.teto ?? 0)) { this.bom = (this.bom ?? 0) + 1; if (this.bom > 4) { this.bom = 0; this.qualidade(this.nivel - 1); } } }
  tamanho(w, a) { if (!w || !a) return; this.w = w; this.a = a; this.medida = true; this.cam.aspect = w / a; this.cam.updateProjectionMatrix(); }
  desenhar(em) { if (this.morta) return; if (this.medida) { this.medida = false; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr)); this.r.setSize(this.w, this.a, false); } // mudar o tamanho apaga a tela: só na hora de desenhar, senão pisca
    this.mandarTinta(em); this.r.render(this.s, this.cam); this.chamadas = this.r.info.render.calls; this.tris = this.r.info.render.triangles; }
  soltar() { this.tela.removeEventListener("webglcontextlost", this.perdeu); this.tela.removeEventListener("webglcontextrestored", this.voltou); for (const o of this.lixo) o.dispose?.(); this.sol.shadow.map?.dispose(); this.s.clear(); this.r.dispose(); this.r.forceContextLoss(); } // o navegador só aguenta uns 16 desenhos 3D abertos
}
const clarear2 = (c, f = 0.35) => "#" + c3.set(c).lerp(new T.Color("#ffffff"), f).getHexString();
