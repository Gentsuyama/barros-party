// O palco em 3D do Vira-Coisa. Só desenha o que o aparelho já sabe. Uma malha por tipo de coisa, repetida; móveis e paredes numa malha só; sombra é uma mancha.
// O jeito de acender a massinha e de repetir as malhas vem de buraco/cena.js (Buraco Comilão).
import * as T from "../../comum/tres/three.min.js?v=2917761bb5";
import { NOMES, TAM } from "./coisas.js?v=2917761bb5";
import { moldar, MOLDES_MOVEIS, pronta, TONS } from "./formas.js?v=2917761bb5";
import { ALTO_PAREDE, LUGARES } from "./lugares.js?v=2917761bb5";
import { Massa } from "./massa.js?v=2917761bb5";

/** Do bom para o fraco: nitidez, malha leve, até onde a sombra aparece, bolinhas no ar. */
export const NIVEIS = [{ dpr: 2, leve: false, sombra: 99, bolas: 70 }, { dpr: 1.5, leve: false, sombra: 99, bolas: 60 }, { dpr: 1.2, leve: false, sombra: 14, bolas: 40 }, { dpr: 1, leve: true, sombra: 9, bolas: 25 }, { dpr: .75, leve: true, sombra: 0, bolas: 14 }];
const rgb = (c) => { const k = parseInt(c.slice(1), 16); return [k >> 16 & 255, k >> 8 & 255, k & 255]; }, BRANCO = [255, 255, 255], TONS_RGB = TONS.map(rgb);
const LUZ = /* glsl */ `uniform vec3 uCeu; uniform float uLonge; vec3 acender(vec3 b, vec3 n, float l) { float s = max(0., dot(n, normalize(vec3(-.45, 1., .5))) * .7 + .3); vec3 a = mix(vec3(.76, .72, .86), vec3(1.04, 1.02, .98), .5 + .45 * n.y) * .7 + vec3(1., .94, .84) * s * .46; return mix(b * a, b * 1.08, l); }`;
const LUGAR = /* glsl */ `attribute vec4 lugar; attribute vec4 giro; attribute vec4 tom; vec3 por(vec3 p) { p = vec3(p.x * giro.x + p.z * giro.y, p.y, p.z * giro.x - p.x * giro.y); float a = length(giro.zw); if (a > .001) { vec2 d = giro.zw / a; float h = dot(p.xz, d), c = cos(a), s = sin(a), k = h * c + p.y * s; p.y = p.y * c - h * s; p.xz += d * (k - h); } return p; }`;
const NEVOA = "vC = mix(vC, uCeu, .75 * smoothstep(uLonge, uLonge * 2.4, -q.z));", FRAG = "varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.); }";

class Bando {
  constructor(geo, mat, max, ordem = 0) {
    this.max = max; const f = (n, u8) => new T.InstancedBufferAttribute(u8 ? new Uint8Array(max * n) : new Float32Array(max * n), n, !!u8).setUsage(T.DynamicDrawUsage); this.lugar = f(4); this.giro = f(4); this.tom = f(4, true); this.geo = this.monta(geo);
    this.malha = new T.Mesh(this.geo, mat); this.malha.frustumCulled = false; this.malha.renderOrder = ordem; this.n = 0;
  }
  monta(g) { const i = new T.InstancedBufferGeometry(); i.index = g.index; for (const [n, a] of Object.entries(g.attributes)) i.setAttribute(n, a); i.setAttribute("lugar", this.lugar); i.setAttribute("giro", this.giro); i.setAttribute("tom", this.tom); return i; }
  troca(g) { this.geo.dispose(); this.geo = this.malha.geometry = this.monta(g); }
  /** e: tamanho (e ey na altura, que vai em tom.a); ang em radianos; ix, iz: tomba para esse lado. */
  poe(x, y, z, e, ang, cor, ey = 1, ix = 0, iz = 0) { if (this.n >= this.max) return; const k = this.n++ * 4, l = this.lugar.array, q = this.giro.array, t = this.tom.array; l[k] = x; l[k + 1] = y; l[k + 2] = z; l[k + 3] = e; q[k] = Math.cos(ang); q[k + 1] = Math.sin(ang); q[k + 2] = ix; q[k + 3] = iz; t[k] = cor[0]; t[k + 1] = cor[1]; t[k + 2] = cor[2]; t[k + 3] = Math.max(0, Math.min(255, Math.round(ey * 127.5))); }
  manda() { const n = this.n; this.malha.visible = n > 0; this.geo.instanceCount = n; if (n) for (const a of [this.lugar, this.giro, this.tom]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } this.n = 0; }
}
const mola = (t) => (t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);

export class Cena {
  /** Lança um erro se o aparelho não tiver 3D. */
  constructor(tela, { nivel = 0, cores, aoPerder, aoVoltar }) {
    this.tela = tela; this.nivel = nivel; this.cores = cores.map(rgb); this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: false, powerPreference: "high-performance" }); this.r.outputColorSpace = T.LinearSRGBColorSpace; T.ColorManagement.enabled = false; this.r.sortObjects = false;
    this.perdeu = (e) => { e.preventDefault(); this.fora = true; aoPerder?.(); }; this.voltou = () => { this.fora = false; aoVoltar?.(); }; tela.addEventListener("webglcontextlost", this.perdeu); tela.addEventListener("webglcontextrestored", this.voltou);
    this.palco = new T.Scene(); this.cam = new T.PerspectiveCamera(70, 1, .05, 90); this.cam.rotation.order = "YXZ"; this.palco.add(this.cam); const u = (this.u = { uCeu: { value: new T.Color() }, uLonge: { value: 16 } }), mat = (v, f, o = {}) => new T.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: f, vertexColors: true, ...o });
    this.mat = {
      coisa: mat(`${LUGAR}${LUZ} attribute vec2 modo; varying vec3 vC; void main() { vec3 e = vec3(lugar.w, lugar.w * tom.a * 2., lugar.w), p = por(position * e) + lugar.xyz, n = normalize(por(normal / e)); vC = acender(color * mix(vec3(1.), tom.rgb, modo.x), n, modo.y); vec4 q = viewMatrix * vec4(p, 1.); ${NEVOA} gl_Position = projectionMatrix * q; }`, FRAG),
      fixo: mat(`${LUZ} attribute vec2 modo; varying vec3 vC; void main() { vC = acender(color, normalize(mat3(modelMatrix) * normal), modo.y); vec4 q = viewMatrix * modelMatrix * vec4(position, 1.); ${NEVOA} gl_Position = projectionMatrix * q; }`, FRAG),
      sombra: mat(`${LUGAR} varying vec2 vP; varying float vF; void main() { vP = position.xz; vF = tom.a; gl_Position = projectionMatrix * viewMatrix * vec4(position * vec3(lugar.w, 1., lugar.w) + lugar.xyz, 1.); }`, "varying vec2 vP; varying float vF; void main() { float d = 1. - length(vP); gl_FragColor = vec4(.12, .07, .2, smoothstep(0., .55, d) * .42 * vF * 2.); }", { vertexColors: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    };
    const molde = (f) => { const m = new Massa(); f(m); return pronta(m); }, n = cores.length, disco = new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), B = "#ffffff"; disco.deleteAttribute("uv"); disco.deleteAttribute("normal");
    const add = (g, max, o) => { const b = new Bando(g, this.mat.coisa, max, o); this.palco.add(b.malha); return b; };
    this.sombra = new Bando(disco, this.mat.sombra, 180, 2); this.palco.add(this.sombra.malha);
    this.corpo = add(molde((m) => { m.to(0, .42, 0, [[.17, 0], [.25, .12], [.24, .4], [.13, .62], [0, .66]], B, { t: 1, n: 12 }).bo(0, 1.27, 0, .25, "#ffd9b5", { sy: .95 }).do(0, 1.33, 0, .262, B, { t: 1, sy: .75 }).cx(0, 1.32, -.24, .34, .04, .2, B, { t: 1, b: .015 }); for (const s of [-1, 1]) m.bo(s * .09, 1.28, -.22, .055, B).bo(s * .09, 1.28, -.262, .03, "#1b1830").bo(s * .27, .82, -.12, .075, "#ffd9b5").tu([[s * .22, .95, 0], [s * .29, .84, -.08]], .06, B, { t: 1 }); m.bo(0, 1.19, -.25, .035, "#ff9a86").ci(0, .78, -.62, .07, .5, "#4a5063", { rx: Math.PI / 2, n: 9 }).bo(0, .78, -.2, .1, "#ffc93c").ci(0, .78, -.68, .1, .08, "#ff8fbf", { rx: Math.PI / 2, n: 10 }); }), n);
    this.perna = add(molde((m) => m.ci(0, -.42, 0, .075, .42, "#4a5d94", { n: 7 }).bo(0, -.38, -.05, .1, "#3a3550", { sy: .55, sz: 1.5, m: 4, n: 7 })), n * 2);
    this.olho = add(molde((m) => m.bo(0, 0, 0, 1, B, { m: 6, n: 10, l: .4 }).bo(0, 0, .62, .55, "#1b1830", { m: 5, n: 8 }).bo(.15, .2, 1.08, .16, B, { l: 1, m: 3, n: 5 })), 40);
    this.bola = add(molde((m) => m.bo(0, 0, 0, 1, B, { t: 1, m: 5, n: 10 })), 220); this.seta = add(molde((m) => m.co(0, 0, 0, .16, .28, "#ffd23d", { rx: Math.PI, l: .6, n: 8 })), 20);
    this.arma = new T.Mesh(molde((m) => m.g(.2, -.21, -.3, { ry: .06 }, (q) => q.ci(0, 0, .1, .055, .42, "#8a7be0", { rx: -Math.PI / 2, n: 12 }).ci(0, 0, -.3, .08, .07, "#ff8fbf", { rx: -Math.PI / 2, n: 12 }).bo(0, .05, -.06, .055, "#ffc93c", { l: .1 }).cx(0, -.14, .05, .05, .13, .07, "#3a3550", { b: .02 }).bo(.01, -.08, .08, .06, "#ffd9b5"))), this.mat.fixo); this.arma.frustumCulled = false; this.arma.renderOrder = 5; this.arma.scale.setScalar(.4); /* encolhida e perto do olho: parece igual e não entra na parede */  this.cam.add(this.arma);
    this.bandos = new Map(); this.manchas = []; this.voando = []; this.poeira = []; this.mostra = new Map(); this.coice = 0; this.tempo = 0; this.lento = 0; this.medida = { n: 0, soma: 0 }; this.geos = new Map();
  }
  /** Monta o lugar: chão, paredes e móveis viram uma malha só. */
  montar(P) {
    this.fixo?.geometry.dispose(); if (this.fixo) this.palco.remove(this.fixo); for (const b of this.bandos.values()) { this.palco.remove(b.malha); b.geo.dispose(); } this.bandos.clear(); this.manchas = []; this.voando = []; this.poeira = []; this.mostra.clear(); this.P = P;
    const L = LUGARES[P.n], m = new Massa(), leve = new Massa(true), q = []; const ceu = rgb(L.ar).map((v) => v / 255); this.u.uCeu.value.setRGB(...ceu); this.r.setClearColor(new T.Color(...ceu));
    const clareia = (c, k) => "#" + rgb(c).map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0")).join("");
    // O chão: placas de 1 m, cada sala com a sua cor e um xadrez bem leve. Fora do prédio, um gramado liso.
    const placa = (x0, z0, x1, z1, y, c) => m.malha([x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 2, 1, 0, 3, 2], c); placa(-30, -30, P.W + 30, P.D + 30, -.3, L.estilo === 'cerca' || L.estilo === 'sebe' ? '#9ad27e' : L.estilo === 'madeira' ? '#6fc3ea' : clareia(L.ar, .97));
    for (const s of L.salas) for (let z = s.r[1]; z < s.r[3]; z++) for (let x = s.r[0]; x < s.r[2]; x++) placa(x, z, x + 1, z + 1, 0, clareia(s.piso, (x + z) % 2 ? 1.03 : .97));
    const [pa, ro] = L.parede; for (const c of P.paredes) { const w = c[3] - c[0], d = c[5] - c[2], x = (c[0] + c[3]) / 2, z = (c[2] + c[5]) / 2, h = ALTO_PAREDE;
      if (L.estilo === "sebe") { m.cx(x, 0, z, w + .2, h - .3, d + .2, pa, { b: .15 }); const n = Math.round(Math.max(w, d) / .55); for (let i = 0; i <= n; i++) m.bo(w > d ? c[0] + (w * i) / n : x, h - .35 + (i % 3) * .06, w > d ? z : c[2] + (d * i) / n, .3, i % 2 ? ro : pa, { m: 4, n: 7 }); }
      else if (L.estilo === "cerca" || L.estilo === "madeira") { const n = Math.max(1, Math.round(Math.max(w, d) / .5)); for (let i = 0; i < n; i++) { const a = (i + .5) / n; m.cx(w > d ? c[0] + w * a : x, 0, w > d ? z : c[2] + d * a, w > d ? w / n - .02 : .16, h - (L.estilo === "cerca" ? (i % 2) * .12 : 0), w > d ? .16 : d / n - .02, i % 2 ? pa : clareia(pa, .93), { b: .03 }); } for (const y of [.5, 1.7]) m.cx(x, y, z, w, .16, d, ro, { b: .04 }); }
      else { m.cx(x, 0, z, w, h, d, pa, { b: .04 }).cx(x, 0, z, w + .06, .16, d + .06, ro, { b: .02 }).cx(x, h - .06, z, w + .06, .14, d + .06, ro, { b: .04 }); if (!L.estilo) { const n = Math.floor(Math.max(w, d) / 3); for (let i = 0; i < n; i++) for (const lado of [-1, 1]) { const k = (i * 7 + Math.round(x * 3 + z * 5) + lado + 40) % 5; if (k > 2) continue; const a = (i + .5) / n, X = w > d ? c[0] + w * a : x + lado * (w / 2 + .01), Z = w > d ? z + lado * (d / 2 + .01) : c[2] + d * a, W = k ? .8 : 1.15, H = k ? .65 : .9; m.cx(X, 1.72 - H / 2, Z, w > d ? W : .05, H, w > d ? .05 : W, k ? ro : "#ffffff", { b: .015 }).cx(X, 1.72 - H / 2 + .08, Z, w > d ? W - .16 : .07, H - .16, w > d ? .07 : W - .16, k ? TONS[(i * 5 + k + 6) % 6] : "#a8def5", { b: .015, l: k ? 0 : .35 }); if (k) m.bo(X, 1.7, Z, .16, "#fff3dc", { sx: w > d ? 1 : .3, sz: w > d ? .3 : 1, m: 4, n: 8 }); else m.cx(X, 1.27, Z, w > d ? .05 : .08, .9, w > d ? .08 : .05, "#ffffff", { b: .01 }); } }
        if (L.estilo === "pedra") { const n = Math.round(Math.max(w, d) / .9); for (let i = 0; i < n; i++) { const a = (i + .5) / n; m.cx(w > d ? c[0] + w * a : x, h + .06, w > d ? z : c[2] + d * a, w > d ? .45 : w, .28, w > d ? d : .45, pa, { b: .04 }); for (let y = 0; y < 4; y++) if ((i + y) % 2) m.cx(w > d ? c[0] + w * a : x, .35 + y * .5, w > d ? z : c[2] + d * a, w > d ? .5 : w + .05, .26, w > d ? d + .05 : .5, clareia(pa, .9 + ((i * 3 + y) % 3) * .07), { b: .05 }); } } } }
    P.moveis.forEach((o, i) => { const de = m.c.length / 3, tom = TONS_RGB[(i * 5 + P.sm) % 6]; m.g(o.x, 0, o.z, { ry: (o.rot * Math.PI) / 16 }, (b) => MOLDES_MOVEIS[o.nome](b, o.w, o.h, o.d)); for (let k = de; k < m.c.length / 3; k++) if (m.m[k * 2]) for (let j = 0; j < 3; j++) m.c[k * 3 + j] *= tom[j] / 255; q.push([o.x, .012, o.z, Math.max(o.w, o.d) * .62]); }); void leve;
    this.fixo = new T.Mesh(pronta(m), this.mat.fixo); this.fixo.frustumCulled = false; this.fixo.matrixAutoUpdate = false; this.palco.add(this.fixo); this.sombras = q;
  }
  molde(t) { const k = t * 2 + (NIVEIS[this.nivel].leve ? 1 : 0); let g = this.geos.get(k); if (!g) this.geos.set(k, g = moldar(NOMES[t], k % 2 === 1)); return g; }
  bando(t) { let b = this.bandos.get(t); if (!b) { b = new Bando(this.molde(t), this.mat.coisa, 24); this.bandos.set(t, b); this.palco.add(b.malha); } return b; }
  mudarNivel(n) { if (n === this.nivel || n < 0 || n >= NIVEIS.length) return; const era = NIVEIS[this.nivel].leve; this.nivel = n; if (era !== NIVEIS[n].leve) for (const [t, b] of this.bandos) b.troca(this.molde(t)); this.tamanho(this.larg, this.alto); }
  tamanho(w, h) { this.larg = w; this.alto = h; if (!w || !h) return; this.r.setPixelRatio(Math.min(NIVEIS[this.nivel].dpr, globalThis.devicePixelRatio || 1)); this.r.setSize(w, h, false); this.cam.aspect = w / h; const v = w < h ? 78 : 62; this.cam.fov = v; this.cam.updateProjectionMatrix(); }

  // ---------- o que acontece ----------
  /** Uma bola de massinha sai do lançador e gruda onde bateu. */
  atirar(de, ate, eixo, cor, gruda = true) { const d = Math.hypot(ate[0] - de[0], ate[1] - de[1], ate[2] - de[2]); this.voando.push({ de, ate, cor, t: 0, dura: Math.max(.05, d / 38), eixo, gruda }); if (this.voando.length > 30) this.voando.shift(); }
  mancha(x, y, z, eixo, cor) { this.manchas.push({ x, y, z, eixo, cor, t: this.tempo, e: .11 + Math.random() * .05 }); if (this.manchas.length > 70) this.manchas.shift(); this.puf(x, y, z, cor, 5, 1.6); }
  puf(x, y, z, cor, n = 14, forca = 2.6) { for (let i = 0; i < n && this.poeira.length < NIVEIS[this.nivel].bolas; i++) { const a = Math.random() * 6.28, v = forca * (.4 + Math.random()); this.poeira.push({ x, y, z, vx: Math.cos(a) * v, vy: 1 + Math.random() * forca, vz: Math.sin(a) * v, t: 0, cor, e: .03 + Math.random() * .045 }); } }
  limparPerto(x, z) { this.manchas = this.manchas.filter((m) => Math.hypot(m.x - x, m.z - z) > .7); }
  /** v: { cam: [x, y, z, yaw, pit], arma, coisas: iterável, eu: a minha coisa ou null, gente, alvo, festa } */
  desenhar(v, dt) {
    if (this.fora || !this.P || !this.larg) return; const s = Math.min(.1, dt / 1000), N = NIVEIS[this.nivel]; this.tempo += s; const cam = this.cam, [cx, cy, cz, yaw, pit] = v.cam; cam.position.set(cx, cy, cz); cam.rotation.set(pit, yaw, 0); this.u.uLonge.value = v.alto ? 60 : 15;
    this.arma.visible = !!v.arma; this.coice = Math.max(0, this.coice - s * 6); if (v.arma) { this.arma.position.set(this.cam.aspect < 1 ? -.1 : 0, -.01 + Math.sin(this.tempo * 9) * .008 * v.arma.anda - (v.arma.cansado ? .16 : 0), this.coice * .09 - .22); this.arma.position.multiplyScalar(.4); this.arma.rotation.x = this.coice * .12; }
    if (N.sombra) for (const q of this.sombras) if (Math.hypot(q[0] - cx, q[2] - cz) < N.sombra + 4) this.sombra.poe(q[0], q[1], q[2], q[3], 0, BRANCO, .8);
    const passo = 1 - Math.exp(-dt / 55); let k = 0; const vistas = new Set();
    for (const o of v.coisas) { // o que se mexe desliza; o que acabou de chegar já nasce no lugar
      const id = o.id ?? "r" + k++; vistas.add(id); let m = this.mostra.get(id); if (!m || Math.hypot(m.x - o.x, m.z - o.z) > 2) this.mostra.set(id, m = { x: o.x, y: o.y, z: o.z }); else { m.x += (o.x - m.x) * passo; m.y += (o.y - m.y) * passo; m.z += (o.z - m.z) * passo; }
      const festa = o.festa ? Math.abs(Math.sin(this.tempo * 7 + o.x)) : 0; this.coisa(o, m.x, m.y + festa * .25, m.z, 1 + festa * .12, !!o.festa, N, cx, cz);
    }
    if (this.mostra.size > vistas.size + 20) for (const id of this.mostra.keys()) if (!vistas.has(id)) this.mostra.delete(id);
    if (v.eu) { const o = v.eu, pula = 1 + Math.sin(this.tempo * 12) * .035 * (o.anda ? 1 : 0); this.coisa(o, o.x, o.y + (o.anda && o.ch ? Math.abs(Math.sin(this.tempo * 11)) * .07 : 0), o.z, o.nasce < 1 ? Math.max(.05, mola(o.nasce)) : pula, true, N, cx, cz, o.nasce < 1 ? Math.max(.05, mola(o.nasce)) : 1); }
    if (v.alvo) this.seta.poe(v.alvo.x, v.alvo.y + TAM[v.alvo.t][1] + .42 + Math.sin(this.tempo * 5) * .06, v.alvo.z, 1, this.tempo * 2, BRANCO); for (const a of v.setas ?? []) this.seta.poe(a.x, a.y + .4 + Math.sin(this.tempo * 5) * .1, a.z, 1.8, this.tempo * 2, BRANCO);
    for (const g of v.gente) { const c = this.cores[g.i], anda = Math.min(1, g.v / 3), f = Math.sin(this.tempo * 13 + g.i) * .75 * anda, fx = -Math.sin(g.yaw), fz = -Math.cos(g.yaw), pulo = Math.abs(Math.sin(this.tempo * 13 + g.i)) * .05 * anda, cai = g.sem ? .35 : 0; this.corpo.poe(g.x, g.y + pulo, g.z, 1, g.yaw, c, 1, fx * cai, fz * cai); for (const l of [-1, 1]) this.perna.poe(g.x - fz * .11 * l, g.y + .43 + pulo, g.z + fx * .11 * l, 1, g.yaw, c, 1, fx * f * l, fz * f * l); if (N.sombra) this.sombra.poe(g.x, .014, g.z, .42, 0, BRANCO, 1); }
    this.voando = this.voando.filter((b) => { b.t += s / b.dura; if (b.t >= 1) { if (b.gruda) this.mancha(...b.ate, b.eixo, b.cor); return false; } const y = Math.sin(b.t * Math.PI) * .12; this.bola.poe(...b.de.map((p, i) => p + (b.ate[i] - p) * b.t + (i === 1 ? y : 0)), .07, 0, b.cor); return true; });
    for (const m of this.manchas) { const t = Math.min(1, (this.tempo - m.t) * 7), e = m.e * mola(t); if (m.eixo === 1) this.bola.poe(m.x, m.y + .01, m.z, e, 0, m.cor, .3); else this.bola.poe(m.x, m.y - .02, m.z, e * .6, 0, m.cor, 1); }
    this.poeira = this.poeira.filter((p) => { p.t += s; p.vy -= 9 * s; p.x += p.vx * s; p.y = Math.max(.03, p.y + p.vy * s); p.z += p.vz * s; if (p.t > .8) return false; this.bola.poe(p.x, p.y, p.z, p.e * (1 - p.t), 0, p.cor); return true; });
    for (const b of this.bandos.values()) b.manda(); for (const b of [this.sombra, this.corpo, this.perna, this.olho, this.bola, this.seta]) b.manda(); cam.updateMatrixWorld(); this.r.render(this.palco, cam); this.medir(dt);
  }
  coisa(o, x, y, z, ey, olhos, N, cx, cz, e = 1) {
    const [r, h] = TAM[o.t], a = (o.rot * Math.PI) / 16; this.bando(o.t).poe(x, y, z, e, a, TONS_RGB[o.tom], ey); if (N.sombra && Math.hypot(x - cx, z - cz) < N.sombra) this.sombra.poe(x, o.y + .013, z, r * 1.35, 0, BRANCO, y > o.y + .1 ? .6 : 1);
    if (olhos) { const g = Math.max(.045, Math.min(.12, r * .28)), s = Math.sin(a), c = Math.cos(a), f = r * .72, l = g * 1.15, alto = y + h * ey * e * .72; for (const k of [-1, 1]) this.olho.poe(x + s * f + c * l * k, alto, z + c * f - s * l * k, g * e, a, BRANCO); }
  }
  /** Onde um ponto do mundo cai na tela, ou null se está atrás. */
  naTela(x, y, z) { const p = new T.Vector3(x, y, z).project(this.cam); return p.z > 1 || p.z < -1 ? null : [(p.x * .5 + .5) * this.larg, (.5 - p.y * .5) * this.alto]; }
  /** Aparelho lento desce a qualidade sozinho; sobrando folga por muito tempo, sobe um degrau (uma vez). */
  medir(dt) { const m = this.medida; if (dt > 400) return; m.n++; m.soma += dt; if (m.n < 45) return; const q = m.soma / m.n; m.n = m.soma = 0; this.media = q; if (q > 26) { this.folga = 0; if (++this.lento >= 2) { this.lento = 0; this.caiu = true; this.mudarNivel(this.nivel + 1); } } else { this.lento = 0; if (q < 17.5 && !this.caiu && this.nivel > 0 && ++this.folga > 12) { this.folga = 0; this.mudarNivel(this.nivel - 1); } } }
  soltar() { this.tela.removeEventListener("webglcontextlost", this.perdeu); this.tela.removeEventListener("webglcontextrestored", this.voltou); this.fixo?.geometry.dispose(); for (const g of this.geos.values()) g.dispose(); for (const b of [...this.bandos.values(), this.sombra, this.corpo, this.perna, this.olho, this.bola, this.seta]) b.geo.dispose(); this.arma.geometry.dispose(); for (const m of Object.values(this.mat)) m.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
/** A figurinha de uma coisa, para os botões. Uma cena só, usada e guardada como imagem. */
const fotos = new Map();
export function retrato(cena, t, tom, lado = 96) {
  const k = t * 6 + tom; if (fotos.has(k)) return fotos.get(k); const c = document.createElement("canvas"); c.width = c.height = lado; fotos.set(k, c);
  const [r, h] = TAM[t], m = moldar(NOMES[t], true), cor = m.attributes.color.array, q = m.attributes.modo.array; for (let i = 0; i < q.length / 2; i++) if (q[i * 2]) for (let j = 0; j < 3; j++) cor[i * 3 + j] = (cor[i * 3 + j] * TONS_RGB[tom][j]) / 255;
  const alvo = new T.WebGLRenderTarget(lado, lado), palco = new T.Scene(), malha = new T.Mesh(m, cena.mat.fixo), cam = new T.PerspectiveCamera(30, 1, .1, 20), d = (Math.max(h, r * 2.1) * .62) / Math.tan(.26) + r; palco.add(malha); malha.rotation.y = .5; cam.position.set(0, h * .5 + d * .32, d); cam.lookAt(0, h * .5, 0); const longe = cena.u.uLonge.value; cena.u.uLonge.value = 99;
  cena.r.setRenderTarget(alvo); cena.r.setClearColor(0, 0); cena.r.clear(); cena.r.render(palco, cam); const px = new Uint8Array(lado * lado * 4); cena.r.readRenderTargetPixels(alvo, 0, 0, lado, lado, px); cena.r.setRenderTarget(null); cena.r.setClearColor(cena.u.uCeu.value, 1); cena.u.uLonge.value = longe; alvo.dispose(); m.dispose();
  const im = new ImageData(lado, lado); for (let y = 0; y < lado; y++) im.data.set(px.subarray((lado - 1 - y) * lado * 4, (lado - y) * lado * 4), y * lado * 4); c.getContext("2d").putImageData(im, 0, 0); return c;
}
