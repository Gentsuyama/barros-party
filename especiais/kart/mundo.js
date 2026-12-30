// O lugar de cada pista: relevo, pista, muretas, água ou lava, e o enfeite em volta. Só desenho: nada daqui muda a corrida.
import * as T from "../../comum/tres/three.min.js?v=02de06fb7f";
import { FORMAS, RAIO } from "./formas.js?v=02de06fb7f";
import { Massa } from "./massa.js?v=02de06fb7f";
import { perigo } from "./motor.js?v=02de06fb7f";
import { peca } from "./modelos.js?v=02de06fb7f";

// ceu: [alto, horizonte]; luz: [cor do sol, sombra, força]; chao: [perto, morro]; base: altura do terreno longe; mar: [cor, cor 2, altura]
export const CENARIOS = {
  praia: { ceu: ["#3fa9f5", "#c9f0ff"], luz: ["#fff1cf", "#b9cdf2", 0.62], chao: ["#f3d795", "#ecc97f"], beira: "#f0cf88", base: -3, mar: ["#2fb9d8", "#5fd6e6", 0.15], muro: ["#ff6b5e", "#ffffff"], nuvens: 8, perto: ["palmeira", "guardaSol", "cadeiraPraia", "prancha", "castelinho", "concha", "estrela", "boia"], medio: ["quiosque", "salvaVidas", "bangalo", "palmeira", "barquinho"], grande: ["farol", "navio", "escorregadorAgua"] },
  fazenda: { ceu: ["#4aa8f0", "#dff4ff"], luz: ["#fff0c4", "#b6c9ea", 0.62], chao: ["#8ccf5e", "#79c152"], beira: "#93d463", base: 0, morro: 5, muro: ["#c98f55", "#e9c189"], nuvens: 9, perto: ["macieira", "feno", "espantalho", "ovelha", "girassol", "vaca", "arvore", "cercaMadeira"], medio: ["trator", "poco", "macieira", "silo", "arvore"], grande: ["celeiro", "moinhoVento", "casaFazenda"] },
  cidade: { ceu: ["#5b8def", "#ffe2c4"], luz: ["#ffe9c9", "#b4bbe6", 0.58], chao: ["#a8cf8e", "#98c181"], beira: "#cdd1df", base: 0, morro: 0, muro: ["#ffc93c", "#3a3f4d"], nuvens: 5, perto: ["hidrante", "semaforo", "poste", "hotdog", "arvore", "banco", "taxi"], medio: ["predinho", "predio", "caixadagua", "escolar", "arvore"], grande: ["arranha", "predio", "predinho", "arranha", "predio"], cheio: 2 },
  neve: { ceu: ["#6fb7ee", "#eef8ff"], luz: ["#fff6e4", "#b3c6f0", 0.55], chao: ["#f2f8ff", "#dfeefb"], beira: "#eef6ff", base: 0, morro: 9, muro: ["#8fd0f0", "#ffffff"], nuvens: 7, neve: true, perto: ["pinheiroNeve", "bonecoNeve", "foca", "cristal", "bandeira", "pinguim", "pinheiroNeve"], medio: ["iglu", "pinheiroNeve", "icebergzinho", "pinheiroNeve"], grande: ["estacao", "icebergzinho", "iglu"] },
  vulcao: { ceu: ["#5a2f55", "#ff9a5c"], luz: ["#ffd2a0", "#a886b8", 0.62], chao: ["#7a5b62", "#6b4d58"], beira: "#86656a", base: -4, mar: ["#ff6a1f", "#ffc03a", 0.3], muro: ["#ff8a2a", "#5a4650"], nuvens: 4, nuvem: "#8a5a70", cinza: true, perto: ["pedra", "samambaia", "osso", "ovo", "ninho", "cicadacea", "palmeirona"], medio: ["palmeirona", "estego", "esqueleto", "pedra", "cicadacea"], grande: ["vulcao", "trex", "esqueleto", "vulcao"] },
  floresta: { ceu: ["#4a9fd8", "#e2f6d8"], luz: ["#fff2c0", "#a3c5b8", 0.6], chao: ["#6fbb52", "#5aa648"], beira: "#7fc65c", base: 0, morro: 7, muro: ["#a06a3c", "#c98f55"], nuvens: 6, perto: ["cogumelao", "pinheiro", "flor", "veado", "raposa", "cogumelo", "toco", "carvalho"], medio: ["carvalho", "pinheiro", "pinheiro", "carvalho", "cogumelao"], grande: ["casaArvore", "cabana", "pedraMusgo"], cheio: 1.5 },
  deserto: { ceu: ["#4db2ea", "#ffeec2"], luz: ["#fff0c0", "#c9b6d8", 0.66], chao: ["#eec47c", "#e0ae66"], beira: "#f2cd8a", base: 0, morro: 7, muro: ["#d98a4a", "#f6dca4"], nuvens: 3, perto: ["cacto", "palmeira", "pedraAreia", "vasao", "coluna", "camelo", "cacto"], medio: ["tendaDeserto", "obelisco", "palmeira", "cacto", "piramideMenor"], grande: ["piramide", "esfinge", "piramideMenor"] },
  mar: { ceu: ["#0f5f9a", "#3fb6cf"], luz: ["#c9fbff", "#6a9ad0", 0.55], chao: ["#d8c78e", "#6fae9e"], beira: "#d3cd95", base: 0, morro: 8, muro: ["#ff8fbf", "#ffd8e8"], nuvens: 0, bolhas: true, perto: ["coralRosa", "coralAzul", "alga", "conchona", "estrela", "bauTesouro", "aguaViva"], medio: ["coralzao", "coralzao", "golfinho", "tartaruga", "alga"], grande: ["navioAfundado", "submarino", "atlantida", "ruina"], longe: 0.75 },
  castelo: { ceu: ["#2a2a66", "#c98ad0"], luz: ["#ffdcc0", "#8f8fd8", 0.52], chao: ["#6fa85e", "#5a8f5c"], beira: "#8a8f86", base: -2.5, mar: ["#3b6fb8", "#5b93d6", -0.6], morro: 5, muro: ["#a9a4bd", "#7d7896"], nuvens: 5, nuvem: "#a98fc8", estrelas: true, perto: ["tocha", "barril", "bandeirola", "pinheiro", "catapulta", "arvore"], medio: ["torre", "casaEnxaimel", "pinheiro", "arvore"], grande: ["castelo", "torreMago", "dragao", "torre"] },
  espaco: { ceu: ["#0c0a2e", "#3a2a78"], luz: ["#fff4e0", "#7f7fd8", 0.6], chao: ["#8e8bb8", "#7a76a8"], beira: "#8e98c8", base: -30, solto: true, muro: ["#7dffe0", "#5a4bd0"], nuvens: 0, estrelas: true, perto: ["antena", "cristalRoxo", "satelite", "meteoro"], medio: ["discoVoador", "satelite", "meteoro", "cristalzao"], grande: ["planeta", "domo", "foguete", "baseLua"] },
  doces: { ceu: ["#ff9ecb", "#fff0d8"], luz: ["#fff2dc", "#d8b4e8", 0.55], chao: ["#ffc7dd", "#c9f0d2"], beira: "#ffd6e6", base: -0.5, morro: 6, muro: ["#ff5f7f", "#ffffff"], nuvens: 8, nuvem: "#ffe3f1", perto: ["pirulito", "cupcake", "donut", "bengala", "gelatina", "arvoreDoce", "sorvetao"], medio: ["arvoreDoce", "algodao", "sorvetao", "casaBiscoito", "gelatina"], grande: ["bolo", "casteloDoce", "torreWaffle", "casaBiscoito"] },
  parque: { ceu: ["#4a6fe0", "#ffd9e8"], luz: ["#fff0d0", "#b8b4ea", 0.6], chao: ["#93d06f", "#7fc362"], beira: "#e8d3a8", base: 0, morro: 2, muro: ["#ff5a4f", "#ffe07a"], nuvens: 6, perto: ["balao", "carrinhoPipoca", "posteFesta", "arvore", "bilheteria", "banco", "arvore"], medio: ["casteloPula", "xicara", "arvore", "carrossel"], grande: ["rodaGigante", "montanhaRussa", "circo", "barcoViking"] },
};
const PISO = ["#6d7288", "#eccb8c", "#b9e4fb", "#c08a5a", "#cf9a62", "#f9a9c9", "#97a0c0", "#94909e", "#6355d8"], PISO2 = ["#747a92", "#f1d39a", "#c8ecff", "#c89363", "#c58f57", "#fbb6d1", "#9fa8c8", "#9c98a6", "#6d60e2"];
const MOLA = { doces: "#ff7fb0", floresta: "#e8483f", praia: "#4aa8ff", espaco: "#7dffe0" }, JATO = { vulcao: ["#ff7a1f", "#7a5b62"], mar: ["#c9f6ff", "#6fae9e"], castelo: ["#6fd86a", "#7d7896"] }, POCA = { lama: "#7a5233", oleo: "#23263a", calda: "#6b3517", gelo: "#d8f4ff" };
const rgb = (c) => { const k = parseInt(c.slice(1), 16); return [(k >> 16 & 255) / 255, (k >> 8 & 255) / 255, (k & 255) / 255]; }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const acaso = (s) => { let e = s >>> 0; return () => { e = (e + 0x6d2b79f5) >>> 0; let t = e; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------- materiais: a luz é feita nos pontos da malha; longe, tudo vai sumindo na cor do céu ----------
const LUZ = /* glsl */ `uniform vec3 uSol, uCor, uAmb, uCeu; uniform float uForca, uLonge;
vec3 acender(vec3 base, vec3 n, float brilho) { float s = max(0., dot(n, uSol) * .75 + .25); vec3 l = mix(uAmb, vec3(1.), .5 + .42 * n.y) * .7 + uCor * uForca * s * .8; return mix(base * l, base * 1.05, brilho); }
vec3 sumir(vec3 c, float d) { return mix(c, uCeu, smoothstep(uLonge * .3, uLonge, d) * .96); }`;
export function materiais() {
  const u = { uSol: { value: new T.Vector3(-0.46, 1, 0.4).normalize() }, uCor: { value: new T.Color() }, uAmb: { value: new T.Color() }, uCeu: { value: new T.Color() }, uAlto: { value: new T.Color() }, uForca: { value: 0.6 }, uLonge: { value: 200 }, uTempo: { value: 0 }, uGrao: { value: grao() }, uMarA: { value: new T.Color() }, uMarB: { value: new T.Color() } };
  const novo = (v, f, o = {}) => new T.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: f, vertexColors: true, ...o });
  const POR = "mat4 m = modelMatrix;\n#ifdef USE_INSTANCING\n m = m * instanceMatrix;\n#endif\n vec3 tinta = vec3(1.);\n#ifdef USE_INSTANCING_COLOR\n tinta = instanceColor;\n#endif\n";
  return { u,
    massa: novo(`${LUZ} attribute vec2 modo; varying vec3 vC; void main() { ${POR} vec4 w = m * vec4(position, 1.); vec3 n = normalize(mat3(m) * normal); vC = acender(color * mix(vec3(1.), tinta, modo.x), n, modo.y); vec4 q = viewMatrix * w; vC = sumir(vC, -q.z); gl_Position = projectionMatrix * q; }`, "varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.); }"),
    vulto: novo(`${LUZ} attribute vec2 modo; varying vec3 vC; void main() { vec4 w = modelMatrix * vec4(position, 1.); vC = mix(acender(color, normalize(mat3(modelMatrix) * normal), modo.y), vec3(1.), .35); gl_Position = projectionMatrix * viewMatrix * w; }`, "varying vec3 vC; void main() { gl_FragColor = vec4(vC, .42); }", { transparent: true }),
    chao: novo(`${LUZ} varying vec3 vC; varying vec2 vP; varying float vD; void main() { vP = position.xz; vC = acender(color, normal, 0.); vec4 q = viewMatrix * vec4(position, 1.); vD = -q.z; gl_Position = projectionMatrix * q; }`, `${LUZ} uniform sampler2D uGrao; varying vec3 vC; varying vec2 vP; varying float vD; void main() { vec3 c = vC * (.9 + .2 * texture2D(uGrao, vP * .06).r); gl_FragColor = vec4(sumir(c, vD), 1.); }`, { side: T.DoubleSide }),
    mar: novo("varying vec2 vP; varying float vD; void main() { vP = position.xz; vec4 q = viewMatrix * vec4(position, 1.); vD = -q.z; gl_Position = projectionMatrix * q; }", `${LUZ} uniform sampler2D uGrao; uniform float uTempo; uniform vec3 uMarA, uMarB; varying vec2 vP; varying float vD; void main() { float a = texture2D(uGrao, vP * .018 + uTempo * vec2(.012, .007)).r, b = texture2D(uGrao, vP * .027 - uTempo * vec2(.009, .013)).r; vec3 c = mix(uMarA, uMarB, smoothstep(.42, .62, (a + b) * .5)); c = mix(c, vec3(1.), smoothstep(.64, .68, (a + b) * .5) * .55); gl_FragColor = vec4(sumir(c, vD * .8), 1.); }`, { vertexColors: false }),
    ceu: novo("varying float vY; varying vec3 vN; void main() { vN = position; vY = normalize(position).y; vec4 q = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = q.xyww; }", "uniform vec3 uCeu, uAlto; varying float vY; void main() { gl_FragColor = vec4(mix(uCeu, uAlto, smoothstep(.02, .55, vY)), 1.); }", { vertexColors: false, side: T.BackSide, depthWrite: false }),
    sombra: novo(`varying vec2 vU; varying float vA; void main() { vU = position.xz; ${POR} vA = tinta.x; gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.); }`, "varying vec2 vU; varying float vA; void main() { float r = dot(vU, vU); if (r > 1.) discard; gl_FragColor = vec4(.07, .06, .2, (1. - r) * .62 * vA); }", { vertexColors: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    bolha: novo(`varying vec3 vN, vV, vT; void main() { ${POR} vec4 w = viewMatrix * m * vec4(position, 1.); vN = normalize(mat3(viewMatrix) * mat3(m) * position); vV = normalize(-w.xyz); vT = tinta; gl_Position = projectionMatrix * w; }`, "varying vec3 vN, vV, vT; void main() { float f = 1. - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(mix(vT, vec3(1.), f * .5), .12 + .75 * f * f); }", { vertexColors: false, transparent: true, depthWrite: false }),
  };
}
let graoPronto = null;
function grao() { // manchas macias, que se repetem sem emenda
  if (graoPronto) return graoPronto; const n = 128, r = acaso(9), d = new Uint8Array(n * n * 4), v = new Float32Array(n * n);
  for (const [k, f] of [[8, 0.55], [16, 0.3], [32, 0.15]]) { const g = Array.from({ length: k * k }, r); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (x / n) * k, b = (y / n) * k, i = a | 0, j = b | 0, s = suave(0, 1, a - i), t = suave(0, 1, b - j), q = (p, o) => g[(o % k) * k + (p % k)]; v[y * n + x] += f * ((q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t); } }
  for (let i = 0; i < n * n; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v[i] * 255, d[i * 4 + 3] = 255;
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return (graoPronto = t);
}
export function soltarGrao() { graoPronto?.dispose(); graoPronto = null; }

/** Junta quadrados soltos numa malha só, com cor e normal por ponto. */
class Pano {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  /** a, b, c, d em volta. O pano aparece dos dois lados, e a luz conta sempre como se ele olhasse para cima. */
  quad(a, b, c, d, cor, cor2 = cor) { const k = this.p.length / 3, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; const vira = ny < 0 ? -1 / l : 1 / l; nx *= vira; ny *= vira; nz *= vira; for (const [q, w] of [[a, cor], [b, cor], [c, cor2], [d, cor2]]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(w[0], w[1], w[2]); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  malha() { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(this.c), 3)); g.setIndex(new T.BufferAttribute(this.p.length > 196000 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); return g; }
}

/** Monta tudo e devolve { grupo, enfeites, soltar }. */
export class Mundo {
  constructor(p, mat) {
    this.p = p; this.C = CENARIOS[p.cenario]; this.mat = mat; this.grupo = new T.Group(); this.lixo = []; const { C } = this, u = mat.u;
    u.uCeu.value.setRGB(...rgb(C.ceu[1])); u.uAlto.value.setRGB(...rgb(C.ceu[0])); u.uCor.value.setRGB(...rgb(C.luz[0])); u.uAmb.value.setRGB(...rgb(C.luz[1])); u.uForca.value = C.luz[2]; u.uLonge.value = 230 * (C.longe ?? 1);
    this.poe(new T.SphereGeometry(300, 16, 10), mat.ceu, -50);
    if (C.mar) { u.uMarA.value.setRGB(...rgb(C.mar[0])); u.uMarB.value.setRGB(...rgb(C.mar[1])); const g = new T.CircleGeometry(420, 40); g.rotateX(-Math.PI / 2); g.translate(0, p.arena ? -1.4 : C.mar[2], 0); this.poe(g, mat.mar); }
    if (p.arena) this.arena(); else { this.amostras(); if (!C.solto) this.relevo(); this.estrada(); }
    this.enfeitar();
  }
  poe(g, m, ordem = 0) { const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = ordem; o.matrixAutoUpdate = false; this.grupo.add(o); this.lixo.push(g); return o; }
  amostras() { const a = (this.am = []); for (const [k, w] of this.p.vias.entries()) for (let i = 0; i < w.n; i += 1) a.push([w.x[i], w.z[i], w.y[i], w.l + (w.borda[i] === 1 ? 0.6 : w.beira), w.borda[i] === 1 || w.vao[i] ? 1 : 0, k]); }
  /** Distância até a beirada da pista mais perto (negativa = em cima dela). */
  longe(x, z) { let m = 1e9; if (this.p.arena) return Math.max(Math.abs(x) - this.p.w, Math.abs(z) - this.p.h); for (const a of this.am) { const d = Math.sqrt((a[0] - x) ** 2 + (a[1] - z) ** 2) - a[3]; if (d < m) m = d; } return m; }
  /** A altura do terreno: encosta na pista por baixo e vai virando morro longe dela. */
  altura(x, z) {
    const { C } = this; let env = 1e9, perto = 1e9;
    for (const a of this.am) { const dx = a[0] - x, dz = a[1] - z, q = dx * dx + dz * dz; if (q > 3600) continue; const d = Math.sqrt(q) - a[3]; if (d < perto) perto = d; const h = (a[4] ? C.base + 0.3 : a[2] - 0.55) + Math.max(0, d - 4) * 0.4; if (h < env) env = h; }
    const morro = (C.morro ?? 3) * (0.5 + 0.5 * Math.sin(x * 0.031 + 1.7) * Math.cos(z * 0.027)) * suave(18, 60, perto) + (C.morro > 4 ? suave(60, 130, perto) * 9 : 0), fora = C.mar && this.p.cenario === "praia" ? -suave(16, 34, perto) * 4 : 0, base = C.base + morro + fora;
    const t = suave(3, 26, perto); return Math.min(env, env + (base - env) * t);
  }
  relevo() {
    const N = 84, L = 420, P = L / N, pos = [], cor = [], idx = [], { C } = this, a = rgb(C.chao[0]), b = rgb(C.chao[1]), r = acaso(3); this.grade = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = -L / 2 + i * P, z = -L / 2 + j * P, y = this.altura(x, z); this.grade.push(y); pos.push(x, y, z); const t = Math.min(1, Math.max(0, (y - C.base) / 9) * 0.6 + r() * 0.3); let c = mix(a, b, t); if (C.neve && y > 9) c = mix(c, [1, 1, 1], 0.5); cor.push(...c); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i; idx.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(cor), 3)); g.setIndex(idx); g.computeVertexNormals(); this.poe(g, this.mat.chao); this.N = N; this.L = L;
  }
  chaoEm(x, z) { if (this.p.arena || !this.grade) return this.p.arena ? -0.05 : 0; const f = (x + this.L / 2) / (this.L / this.N), g = (z + this.L / 2) / (this.L / this.N), i = Math.max(0, Math.min(this.N - 1, f | 0)), j = Math.max(0, Math.min(this.N - 1, g | 0)), s = Math.min(1, f - i), t = Math.min(1, g - j), q = (a, b) => this.grade[b * (this.N + 1) + a]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; }
  estrada() {
    const { p, C } = this, b = new Pano(), n = p.n, beira = rgb(C.beira), terra = mix(rgb(C.chao[1]), [0.35, 0.22, 0.2], 0.35), [m1, m2] = C.muro.map(rgb), piso = PISO.map(rgb), piso2 = PISO2.map(rgb), branco = [1, 1, 1];
    const dentro = (x, z, menos, folga, y) => { for (const [k, w] of p.vias.entries()) if (k !== menos) for (let i = k ? 0 : 0; i < w.n; i++) { const q = (w.x[i] - x) ** 2 + (w.z[i] - z) ** 2; if (q < (w.l + folga) ** 2 && Math.abs(w.y[i] - y) < 3) return true; } return false; };
    for (const [k, w] of p.vias.entries()) {
      const baixo = k ? -0.05 : 0, P = (i, d, y = 0) => [w.x[i] - w.tz[i] * d, w.y[i] + baixo + y, w.z[i] + w.tx[i] * d], fim = w.fechada ? w.n : w.n - 1, L = w.l;
      for (let i = 0; i < fim; i++) {
        const j = (i + 1) % w.n; if (w.vao[i] && w.vao[j]) continue;
        const faixa = ((i / 5) | 0) & 1, q = (faixa ? piso : piso2)[w.piso[i]], meio = k && dentro(w.x[i], w.z[i], k, -1.5, w.y[i]);
        if (!meio) b.quad(P(i, L), P(i, -L), P(j, -L), P(j, L), q);
        if (!k && i % 6 < 3 && w.piso[i] !== 2) b.quad(P(i, 0.13, 0.03), P(i, -0.13, 0.03), P(j, -0.13, 0.03), P(j, 0.13, 0.03), mix(q, branco, 0.55));
        for (const s of [-1, 1]) {
          const Q = (a, c, d, e, cor) => (s > 0 ? b.quad(d, c, a, e, cor) : b.quad(a, c, d, e, cor)), quad = (d1, y1, d2, y2, cor) => Q(P(i, s * d1, y1), P(i, s * d2, y2), P(j, s * d2, y2), P(j, s * d1, y1), cor), vazio = w.borda[i] === 1, E = vazio ? L + 0.6 : L + w.beira, X = P(i, s * E), abre = dentro(X[0], X[2], k, k ? 0.4 : 1.2, w.y[i]), x1 = P(i, s * (L + 0.3)), abre1 = dentro(x1[0], x1[2], k, 0.2, w.y[i]);
          if (!abre1) { const c = ((i >> 1) & 1) ? branco : m1; quad(L - 0.35, 0.03, L, 0.14, c); quad(L, 0.14, L + 0.42, 0.02, c); }
          if (!vazio) quad(L, -0.06 - (k ? 0.04 : 0), E + 0.3, -0.06 - (k ? 0.04 : 0), beira);
          if (vazio) { quad(L, 0.02, E, -0.1, m1); quad(E, -0.1, E - 0.4, -1.6, terra); }
          else {
            if (!abre) { const c = ((i / 3) | 0) & 1 ? m1 : m2, h = w.borda[i] === 2 ? 0.85 : 0.5, g = 0.42; quad(E - g, -0.06, E - g * 0.8, h * 0.8, c); quad(E - g * 0.8, h * 0.8, E, h, c); quad(E, h, E + g * 0.8, h * 0.8, c); quad(E + g * 0.8, h * 0.8, E + g, -0.4, c); }
            quad(E + 0.3, -0.06, E + 1.8, -1.2, beira); quad(E + 1.8, -1.2, E + 4, C.solto ? -2.4 : -6, terra);
          }
        }
      }
      // as duas pontas de cada vão
      if (!k) for (const v of p.vaos) for (const [i, s] of [[(v.de + 1) % n, 1], [v.ate, -1]]) { const a = P(i, L + 0.4), c = P(i, -L - 0.4), d = P(i, -L, -1.8), e = P(i, L, -1.8); s > 0 ? b.quad(c, a, e, d, terra) : b.quad(a, c, d, e, terra); }
    }
    const w = p.vias[0], P = (i, d, y = 0) => { const q = (i + n) % n; return [w.x[q] - w.tz[q] * d, w.y[q] + y, w.z[q] + w.tx[q] * d]; };
    for (const r of p.rampas) { // rampa: uma cunha com setas
      const A = (j) => (r.a * j) / r.k; for (let j = 0; j < r.k; j++) { const i = r.fim - r.k + j; for (let f = 0; f < 6; f++) { const d0 = -w.l + (w.l * f) / 3, d1 = d0 + w.l / 3; b.quad(P(i, d1, A(j) + 0.05), P(i, d0, A(j) + 0.05), P(i + 1, d0, A(j + 1) + 0.05), P(i + 1, d1, A(j + 1) + 0.05), (j + f + (f > 2 ? 1 : 0)) & 1 ? [1, 0.62, 0.15] : [1, 0.86, 0.35]); } for (const s of [-1, 1]) { const q = [P(i, s * w.l, 0), P(i + 1, s * w.l, 0), P(i + 1, s * w.l, A(j + 1) + 0.05), P(i, s * w.l, A(j) + 0.05)]; s > 0 ? b.quad(q[3], q[2], q[1], q[0], [0.85, 0.45, 0.1]) : b.quad(...q, [0.85, 0.45, 0.1]); } }
      b.quad(P(r.fim, w.l, 0), P(r.fim, -w.l, 0), P(r.fim, -w.l, r.a), P(r.fim, w.l, r.a), [0.75, 0.38, 0.1]);
    }
    for (let i = 0; i < 2; i++) for (let f = 0; f < 14; f++) { const d = -w.l + (w.l * f) / 7; b.quad(P(i, d + w.l / 7, 0.05), P(i, d, 0.05), P(i + 1, d, 0.05), P(i + 1, d + w.l / 7, 0.05), (i + f) & 1 ? branco : [0.14, 0.14, 0.2]); }
    for (const t of p.turbos) this.seta(b, t);
    for (const o of p.perigos) { if (o.t === "poca") this.poca(b, o); if (o.t === "vento" || o.t === "esteira") { const s = (o.i1 - o.i0 + n) % n; for (let j = 0; j < s; j += 3) for (const lat of [-0.5, 0, 0.5]) { const i = (o.i0 + j) % n, d = lat * w.l, c = o.t === "vento" ? [0.85, 0.97, 1] : [0.5, 1, 0.88], a = o.t === "vento" ? (o.fx > 0 ? 1 : -1) : 0; if (a) { const y = 0.04, z = P(i, d + a * 1.1, y), e1 = P(i, d - a * 0.6, y), e2 = P(i + 1, d - a * 0.6, y); a > 0 ? b.quad(z, e1, e2, z, c) : b.quad(e1, z, z, e2, c); } else this.seta(b, { x: P(i, d)[0], z: P(i, d)[2], y: w.y[i], tx: w.tx[i], tz: w.tz[i] }, 0.6, c); } } }
    this.poe(b.malha(), this.mat.chao);
    const g = peca("portal", w.l); const o = this.poe(g, this.mat.massa); o.matrix.makeRotationY(Math.atan2(w.tx[0], w.tz[0])).setPosition(w.x[0], w.y[0], w.z[0]);
  }
  seta(b, t, e = 1, cor = null) { const P = (f, l, y) => [t.x + t.tx * f * e - t.tz * l * e, t.y + y, t.z + t.tz * f * e + t.tx * l * e], q = (p, y, c) => b.quad(...p.map(([f, l]) => P(f, l, y)), c); if (!cor) q([[-2.5, 1.7], [-2.5, -1.7], [2.5, -1.7], [2.5, 1.7]], 0.05, [0.2, 0.62, 1]); for (const f of [-1.6, 0, 1.6]) { q([[f - 0.7, 1.3], [f + 0.3, 0], [f + 1, 0], [f, 1.3]], 0.08, cor ?? [1, 0.95, 0.35]); q([[f + 0.3, 0], [f - 0.7, -1.3], [f, -1.3], [f + 1, 0]], 0.08, cor ?? [1, 0.95, 0.35]); } }
  poca(b, o) { const c = rgb(POCA[o.tipo] ?? "#7a5233"), c2 = mix(c, [1, 1, 1], 0.22), n = 14; for (const [e, y, k] of [[1, 0.045, c], [0.62, 0.06, c2]]) for (let i = 0; i < n; i++) { const P = (q, r) => { const a = (q / n) * 6.2832, w = 1 + 0.12 * Math.sin(q * 2.7), f = Math.cos(a) * o.c * r * w, l = Math.sin(a) * o.w * r * w; return [o.x + o.tx * f - o.tz * l, o.y + y, o.z + o.tz * f + o.tx * l]; }; const m = P(0, 0); b.quad(m, P((i + 1) % n, e), P(i, e), m, k); } }
  arena() {
    const { p, C } = this, b = new Pano(), [m1, m2] = C.muro.map(rgb), t = { doce: ["#fbb6d1", "#fff0f6"], madeira: ["#cf9a62", "#c08a52"], metal: ["#97a0c0", "#858fb4"] }[p.piso].map(rgb), W = p.w, H = p.h, K = 4;
    for (let x = -W; x < W; x += K) for (let z = -H; z < H; z += K) { const X = Math.min(W, x + K), Z = Math.min(H, z + K); b.quad([x, 0, z], [x, 0, Z], [X, 0, Z], [X, 0, z], t[((x / K) + (z / K)) & 1 ? 1 : 0]); }
    const lado = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 3), nx = (z1 - z0) / l, nz = -(x1 - x0) / l; for (let i = 0; i < n; i++) { const A = (q, d, y) => [x0 + ((x1 - x0) * q) / n + nx * d, y, z0 + ((z1 - z0) * q) / n + nz * d], c = i & 1 ? m1 : m2, h = 1.3; b.quad(A(i, 0, 0), A(i + 1, 0, 0), A(i + 1, 0.15, h), A(i, 0.15, h), c); b.quad(A(i, 0.15, h), A(i + 1, 0.15, h), A(i + 1, 1.1, h), A(i, 1.1, h), mix(c, [1, 1, 1], 0.2)); b.quad(A(i, 1.1, h), A(i + 1, 1.1, h), A(i + 1, 1.4, -6), A(i, 1.4, -6), c); } };
    lado(-W, -H, W, -H); lado(W, -H, W, H); lado(W, H, -W, H); lado(-W, H, -W, -H);
    for (const q of p.turbos) this.seta(b, q); this.poe(b.malha(), this.mat.chao);
    if (!C.solto && !C.mar) { const g = new T.CircleGeometry(330, 32); g.rotateX(-Math.PI / 2); g.translate(0, -0.4, 0); const c = new Float32Array(g.attributes.position.count * 3); const k = rgb(C.chao[0]); for (let i = 0; i < c.length; i++) c[i] = k[i % 3]; g.setAttribute("color", new T.BufferAttribute(c, 3)); this.poe(g, this.mat.chao); }
  }
  /** Espalha as coisas do lugar. Cada tipo vira um bando: a mesma malha repetida, cheia de perto e leve de longe. */
  enfeitar() {
    const { p, C } = this, r = acaso(p.qual * 77 + 5), postas = [], tipos = new Map(), cheio = C.cheio ?? 1;
    const poe = (nome, x, z, e, folga, y) => { const raio = RAIO[nome] * e; if (this.longe(x, z) < raio * 0.8 + folga) return false; for (const o of postas) if ((o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + raio) ** 2 * 0.8) return false; const h = y ?? (C.solto ? 0 : this.chaoEm(x, z)); if (C.mar && h < C.mar[2] + 0.1 && !["navio", "barquinho", "boia", "golfinho"].includes(nome) && y === undefined) { if (p.cenario === "praia" || C.mar[2] > h + 0.4) return false; } postas.push({ x, z, r: raio }); if (!tipos.has(nome)) tipos.set(nome, []); tipos.get(nome).push({ x, y: C.mar && ["navio", "barquinho", "boia"].includes(nome) && h < C.mar[2] ? (p.arena ? -1.4 : C.mar[2]) - 0.3 : h, z, e, g: r() * 6.283, sort: r() }); return true; };
    const um = (l) => l[Math.floor(r() * l.length)], area = p.arena ? [p.w + 55, p.h + 55] : [190, 170];
    for (const nome of C.grande) for (let q = 0, t = 0; q < (C.solto ? 3 : 2) * (cheio > 1.5 ? 1.6 : 1) && t < 90; t++) { const x = (r() * 2 - 1) * area[0], z = (r() * 2 - 1) * area[1], e = 1.7 + r() * 0.5; if (poe(nome, x, z, e, 3, C.solto ? -14 + r() * 26 : undefined)) q++; }
    if (!p.arena) for (const w of p.vias) for (let i = 3; i < w.n; i += 4) for (const s of [-1, 1]) if (r() < 0.62 * Math.min(1.3, cheio)) { const nome = um(r() < 0.75 ? C.perto : C.medio), e = 1.5 + r() * 0.6, d = s * (w.l + w.beira + RAIO[nome] * e + 1.4 + r() * r() * 9); poe(nome, w.x[i] - w.tz[i] * d, w.z[i] + w.tx[i] * d, e, 0.8, C.solto ? w.y[i] - 3 - r() * 5 : undefined); }
    for (let q = 0; q < 90 * cheio; q++) poe(um(q % 3 ? C.medio : C.perto), (r() * 2 - 1) * area[0], (r() * 2 - 1) * area[1], 1.6 + r() * 0.8, 4, C.solto ? -18 + r() * 30 : undefined);
    if (p.arena) for (const o of p.obst) { const nome = { coqueiro: "palmeira", barrilzao: "barril", caixotao: "caixote", meteorao: "meteoro", cristal: "cristalzao" }[o.forma] ?? o.forma; if (!tipos.has(nome)) tipos.set(nome, []); tipos.get(nome).push({ x: o.x, y: 0, z: o.z, e: (o.r / RAIO[nome]) * (nome === "palmeira" ? 0.9 : 1.05), g: 0, sort: r(), sempre: true }); }
    this.bandos = []; const M = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), E = new T.Vector3(), V = new T.Vector3();
    for (const [nome, l] of tipos) {
      const [cores, faz] = FORMAS[nome], geos = [false, true].map((leve) => { const m = new Massa(leve); faz(m); return m.pronta(RAIO[nome]); });
      const itens = l.map((o) => ({ x: o.x, z: o.z, y: o.y, r: RAIO[nome] * o.e, alto: geos[0].alto * o.e, m: M.compose(V.set(o.x, o.y - 0.06, o.z), Q.setFromAxisAngle(Y, o.g), E.setScalar(o.e)).clone(), c: cores ? rgb(cores[Math.floor(o.sort * cores.length)]) : [1, 1, 1] }));
      const malhas = geos.map((g) => { const im = new T.InstancedMesh(g, this.mat.massa, l.length); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(l.length * 3), 3).setUsage(T.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; this.grupo.add(im); this.lixo.push(g, im); return im; });
      this.bandos.push({ itens, malhas, nome });
    }
    if (C.nuvens) { const im = new T.InstancedMesh(peca("nuvem"), this.mat.massa, C.nuvens * 2), c = new T.Color().setRGB(...rgb(C.nuvem ?? "#ffffff")); for (let i = 0; i < C.nuvens * 2; i++) { const a = r() * 6.283, d = 110 + r() * 90, e = 3 + r() * 4; im.setMatrixAt(i, M.compose(V.set(Math.cos(a) * d, 36 + r() * 34, Math.sin(a) * d), Q.setFromAxisAngle(Y, a), E.set(e, e * 0.8, e))); im.setColorAt(i, c); } im.frustumCulled = false; this.nuvens = im; this.grupo.add(im); this.lixo.push(im.geometry, im); }
    if (C.estrelas) { const g = new T.BufferGeometry(), v = []; for (let i = 0; i < 420; i++) { const a = r() * 6.283, h = 0.02 + r() * 0.98, q = Math.sqrt(1 - h * h); v.push(Math.cos(a) * q * 280, h * 280 - (C.solto ? 120 : 0), Math.sin(a) * q * 280); } g.setAttribute("position", new T.BufferAttribute(new Float32Array(v), 3)); const m = new T.PointsMaterial({ color: "#fff6d8", size: 2.2, sizeAttenuation: false }); const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = -40; m.depthWrite = false; this.grupo.add(o); this.lixo.push(g, m); }
  }
  /** Só o que está perto e na frente da câmera vai para a placa. */
  enxergar(cam, nivel) {
    const cx = cam.position.x, cz = cam.position.z, e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz) || 1, longe = [230, 200, 160, 120, 90][nivel] * (this.C.longe ?? 1), perto = [55, 38, 26, 0, 0][nivel], olho = (cam.aspect > 1 ? 0.35 : 0.5);
    for (const b of this.bandos) { const [A, L] = b.malhas; let a = 0, k = 0; for (const o of b.itens) { const dx = o.x - cx, dz = o.z - cz, d = Math.sqrt(dx * dx + dz * dz); if (d - o.r > longe * (o.r > 5 ? 1.25 : 1) || ((dx * fx + dz * fz) / l < d * olho - o.r * 2 - 4 && l > 0.5) || (nivel > 1 && o.r / d < 0.012)) continue; const m = d < perto + o.r * 2 ? A : L, i = m === A ? a++ : k++; o.m.toArray(m.instanceMatrix.array, i * 16); m.instanceColor.array.set(o.c, i * 3); } for (const [m, n] of [[A, a], [L, k]]) { m.count = n; m.visible = n > 0; if (n) { for (const at of [m.instanceMatrix, m.instanceColor]) { at.clearUpdateRanges(); at.addUpdateRange(0, n * at.itemSize); at.needsUpdate = true; } } } }
  }
  soltar() { for (const x of this.lixo) x.dispose(); this.grupo.removeFromParent(); }
}

/** As coisas que se mexem no lugar: bichos, carros, pedras, jatos, molas e balões do parque. */
export class Vivos {
  constructor(p, mat) {
    this.p = p; this.grupo = new T.Group(); this.lixo = []; this.g = []; const c = p.cenario, poe = (geo, itens, cor) => { const im = new T.InstancedMesh(geo, mat.massa, itens.length); if (cor) { const k = new T.Color(); itens.forEach((o, i) => im.setColorAt(i, k.setRGB(...rgb(typeof cor === "function" ? cor(o, i) : cor)))); } im.frustumCulled = false; this.grupo.add(im); this.lixo.push(geo, im); this.g.push({ im, itens }); return im; };
    const forma = (nome) => { const [cores, faz] = FORMAS[nome], m = new Massa(); faz(m); return [m.pronta(RAIO[nome]), cores, RAIO[nome]]; }, por = new Map(), PROPRIA = { bolaNeve: 1, pedraFogo: 1, fantasma: 0.75 }, NOME = { disco: "discoVoador" };
    for (const o of p.perigos) if (o.forma && o.t !== "poca") { if (!por.has(o.forma)) por.set(o.forma, []); por.get(o.forma).push(o); }
    for (const [f, itens] of por) { if (PROPRIA[f]) { poe(peca(f), itens); this.g.at(-1).e = itens[0].r / PROPRIA[f]; } else { const [geo, cores, raio] = forma(NOME[f] ?? f); poe(geo, itens, cores ? (_, i) => cores[i % cores.length] : null); this.g.at(-1).e = (itens[0].r * (f === "taxi" ? 1.25 : 1.35)) / raio; } this.g.at(-1).forma = f; }
    const jatos = p.perigos.filter((o) => o.t === "jato"); if (jatos.length) { const [a, b] = JATO[c] ?? JATO.vulcao; poe(peca("boca"), jatos, b); this.g.at(-1).fixo = true; poe(peca("jato"), jatos, a); this.g.at(-1).jato = true; }
    if (p.molas.length) { poe(peca("mola"), p.molas, MOLA[c] ?? "#ff9338"); this.g.at(-1).mola = true; }
    this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.Y = new T.Vector3(0, 1, 0); this.X = new T.Vector3(1, 0, 0); this.E = new T.Vector3(); this.V = new T.Vector3(); this.R = {}; this.Q2 = new T.Quaternion();
  }
  mexer(passo, t) {
    const { M, Q, Q2, Y, X, E, V, R, p } = this;
    for (const g of this.g) { g.itens.forEach((o, i) => {
      if (g.mola) { M.compose(V.set(o.x, o.y, o.z), Q.identity(), E.set(1, 1 + 0.06 * Math.sin(t * 4 + i), 1)); g.im.setMatrixAt(i, M); return; }
      perigo(p, o, passo, R); let e = g.e ?? 1, y = R.y, gira = 0;
      if (g.fixo) { M.compose(V.set(R.x, y, R.z), Q.identity(), E.setScalar(1)); }
      else if (g.jato) { const f = R.ativo ? R.forca : R.quase ? 0.1 + 0.05 * Math.sin(t * 40) : 0.0001; M.compose(V.set(R.x, y, R.z), Q.setFromAxisAngle(Y, t * 5), E.set(0.6 + f * 0.5, f, 0.6 + f * 0.5)); }
      else {
        if (!R.ativo) e = 0.0001; const w = p.vias[0], rumo = (R.g * Math.PI) / 32768;
        if (o.t === "cruza") { gira = Math.atan2(-w.tz[o.i] * R.vai, w.tx[o.i] * R.vai) - Math.PI / 2; y += g.forma === "disco" ? 0.7 : g.forma === "fantasma" ? 0.35 + 0.2 * Math.sin(t * 3) : Math.abs(Math.sin(t * 9 + i)) * 0.16; Q.setFromAxisAngle(Y, gira); if (g.forma === "bolaMato" || g.forma === "ourico") Q.multiply(Q2.setFromAxisAngle(V.set(0, 0, 1), -t * 7)), y += e * 0.4; }
        else if (o.t === "rola") Q.setFromAxisAngle(Y, rumo).multiply(Q2.setFromAxisAngle(X, -t * 6)), y += e;
        else Q.setFromAxisAngle(Y, t * 2.2 + rumo);
        if (o.t === "rola") { V.set(0, -e, 0).applyQuaternion(Q); M.compose(V.set(R.x + V.x, y + V.y, R.z + V.z), Q, E.setScalar(e)); } else M.compose(V.set(R.x, y, R.z), Q, E.setScalar(e));
      }
      g.im.setMatrixAt(i, M);
    }); g.im.instanceMatrix.needsUpdate = true; }
  }
  soltar() { for (const x of this.lixo) x.dispose(); this.grupo.removeFromParent(); }
}
