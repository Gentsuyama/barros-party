// O palco em 3D da Mamãe Pata. Só desenha: recebe o lago do motor e mostra. A água, a areia e a grama são uma conta só na placa de vídeo; cada bicho é uma malha repetida.
import * as T from "../../comum/tres/three.min.js?v=33adc944dd";
import { asa, asona, bandeira, bola, carinhaPata, coroa, corpoPata, focinho, gaivota, jacare, laco, ninho, olhao, ovo, palpebra, pas, patinho, volta } from "./modelos.js?v=33adc944dd";
import { casa, GAIVOTA, JACARE, NA_FILA, nivel, onda, OVO, raioNinho, REDEMOINHO, SOLTO, SUSTO, VAGO } from "./motor.js?v=33adc944dd";

/** Do bom para o fraco: nitidez, bolinhas no ar, pingos de chuva e quantos patinhos aparecem em cada ninho. */
export const NIVEIS = [{ dpr: 2, po: 90, chuva: 130, no: 15 }, { dpr: 1.5, po: 60, chuva: 90, no: 12 }, { dpr: 1.1, po: 36, chuva: 60, no: 9 }, { dpr: 0.85, po: 18, chuva: 30, no: 6 }, { dpr: 0.65, po: 0, chuva: 0, no: 5 }];
const cor = (c) => new T.Color(c), cache = new Map(), tom = (c) => { let r = cache.get(c); if (!r) cache.set(c, r = cor(c)); return r; }, BRANCO = cor("#ffffff"), OURO = cor("#ffffff");
const CLIMA = [ // luz de cima, de baixo, sol, força; fundo; o tom da água e da grama
  { ceu: "#fff8e6", chao: "#8fc4d8", sol: "#fff2d0", h: 2.1, s: 2.1, fundo: "#a8e0f0", luz: "#ffffff", raso: "#8fe3e0", fundoAgua: "#3fb4d8", noite: 0 },
  { ceu: "#9fb4ff", chao: "#3a4a90", sol: "#c5d2ff", h: 1.55, s: 0.9, fundo: "#1c2558", luz: "#7a8ce0", raso: "#5f9fd0", fundoAgua: "#3560ae", noite: 1 },
  { ceu: "#e6eef8", chao: "#7f9db0", sol: "#eef4ff", h: 2, s: 1.1, fundo: "#9fb8c8", luz: "#d3dde8", raso: "#86c8cf", fundoAgua: "#4695b8", noite: 0 },
];
// ---------- as figurinhas: sombra, anel, rastro, balões ----------
const CEL = 128, LADO = 4; export const F = { sombra: 0, anel: 1, rastro: 2, alvo: 3, susto: 4, nota: 5, coracao: 6, dorme: 7, estrela: 8, brilho: 9, gaiv: 10, duvida: 11 };
function folha() {
  const c = document.createElement("canvas"); c.width = c.height = LADO * CEL; const x = c.getContext("2d"), em = (k, f) => { x.save(); x.beginPath(); x.rect((k % LADO) * CEL, Math.floor(k / LADO) * CEL, CEL, CEL); x.clip(); x.translate((k % LADO) * CEL + 64, Math.floor(k / LADO) * CEL + 64); x.lineJoin = x.lineCap = "round"; f(); x.restore(); }, roda = (r, cs) => { const g = x.createRadialGradient(0, 0, 2, 0, 0, r); cs.forEach(([p, q]) => g.addColorStop(p, q)); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); };
  em(0, () => roda(62, [[0, "#0a2a4ad0"], [0.6, "#0a2a4a70"], [1, "#0a2a4a00"]])); em(1, () => { x.beginPath(); x.arc(0, 0, 50, 0, 7); x.lineWidth = 10; x.strokeStyle = "#fff"; x.stroke(); });
  em(2, () => { for (const [k, a] of [[0, 0.95], [1, 0.6], [2, 0.32]]) { x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = 8 - k * 2; x.beginPath(); x.moveTo(-18 - k * 15, 54); x.quadraticCurveTo(-10 - k * 9, 0, 0, -34 + k * 20); x.quadraticCurveTo(10 + k * 9, 0, 18 + k * 15, 54); x.stroke(); } });
  em(3, () => { for (let i = 0; i < 10; i++) { x.beginPath(); x.arc(0, 0, 50, (i / 10) * 6.283, ((i + 0.55) / 10) * 6.283); x.lineWidth = 11; x.strokeStyle = "#ff5a4f"; x.stroke(); } });
  const balao = (t, tam, fundo = "#ffffff", letra = "#2a1f4a") => { x.beginPath(); x.arc(0, -4, 50, 0, 7); x.fillStyle = fundo; x.fill(); x.lineWidth = 7; x.strokeStyle = "#2a1f4a"; x.stroke(); x.font = `800 ${tam}px Baloo, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = letra; x.fillText(t, 0, 2); }, solto = (t, tam, c2) => { x.font = `800 ${tam}px Baloo, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 16; x.strokeStyle = "#2a1f4a"; x.strokeText(t, 0, 4); x.fillStyle = c2; x.fillText(t, 0, 4); };
  em(4, () => balao("!", 84, "#ffe066", "#d13a3a")); em(5, () => solto("♪", 100, "#ffffff")); em(6, () => { x.beginPath(); x.moveTo(0, 42); x.bezierCurveTo(-74, -8, -38, -60, 0, -22); x.bezierCurveTo(38, -60, 74, -8, 0, 42); x.lineWidth = 10; x.strokeStyle = "#ffffff"; x.stroke(); x.fillStyle = "#ff5f8f"; x.fill(); }); em(7, () => solto("z", 92, "#d8e4ff"));
  em(8, () => { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 22 : 48, a = (i * Math.PI) / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.lineWidth = 10; x.strokeStyle = "#2a1f4a"; x.stroke(); x.fillStyle = "#ffd23d"; x.fill(); }); em(9, () => roda(62, [[0, "#fff6b0ff"], [0.3, "#ffe98090"], [1, "#ffe98000"]]));
  em(10, () => { x.fillStyle = "#0a2a4ab8"; x.beginPath(); x.ellipse(0, 0, 13, 32, 0, 0, 7); x.fill(); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, -12); x.quadraticCurveTo(s * 34, -34, s * 60, 4); x.quadraticCurveTo(s * 32, -8, 0, 14); x.fill(); } }); em(11, () => balao("?", 76));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const CHAO_FRAG = `
uniform vec3 uA[4]; uniform vec3 uI[2]; uniform vec3 uG[3]; uniform vec3 uLuz, uRaso, uFundo; uniform vec4 uEu; uniform float uT, uChuva, uRio, uOnda, uNoite; varying vec2 vP;
float acaso(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float f = -1e3; for (int i = 0; i < 4; i++) f = max(f, uA[i].z - distance(vP, uA[i].xy)); for (int i = 0; i < 2; i++) f = min(f, distance(vP, uI[i].xy) - uI[i].z);
  float n = ruido(vP * .55), g = f + (n - .5) * .35; vec3 c;
  if (g > 0.) {
    float p = smoothstep(.2, 4.6, g + (n - .5) * .9); c = mix(uRaso, uFundo, floor(p * 5.) / 5. * .75 + p * .25);
    vec2 q = vP; if (uRio > 0.) { float r = length(vP), a = atan(vP.y, vP.x); float l = ruido(vec2(r * 1.6, a * 9. - uT * 1.1)) * ruido(vec2(r * 3.1, a * 5. - uT * .8 + 9.)); c += smoothstep(.42, .55, l) * .13; }
    float o = ruido(q * 1.25 + vec2(uT * .32, uT * .2)) + ruido(q * 1.7 - vec2(uT * .25, -uT * .28)); c += smoothstep(.075, .0, abs(o - 1.)) * (.11 - .05 * uNoite);
    float e = g - .16 - .1 * sin(uT * 1.4 + n * 9.); c = mix(c, vec3(1.), smoothstep(.13, .03, abs(e)) * .75);
    for (int i = 0; i < 3; i++) if (uG[i].z > 0.) { vec2 d = vP - uG[i].xy; float r = length(d), R = 3.5 * uG[i].z; if (r < R) { float s = sin(atan(d.y, d.x) * 3. + r * 2.6 + uT * 6.5), k = 1. - r / R; c = mix(c, uFundo * .55, k * .8); c = mix(c, vec3(1.), smoothstep(.45, .7, s) * min(1., k * 1.6) * .7); c = mix(c, uFundo * .22, smoothstep(.75, .3, r)); } }
    if (uOnda > 0.) { float r = abs(length(vP) - uOnda); c = mix(c, vec3(1.), smoothstep(1.1, .1, r) * .7); }
    if (uChuva > 0.) { vec2 k = vP * 1.1, i = floor(k); float a = acaso(i), t = fract(uT * 1.1 + a * 7.); vec2 m = fract(k) - .5 - (vec2(a, acaso(i + 9.)) - .5) * .4; c += smoothstep(.05, .0, abs(length(m) - t * .42)) * (1. - t) * .38; }
  } else if (g > -1.15) { c = mix(vec3(.88, .69, .38), vec3(.95, .80, .52), n); c *= g > -.22 ? .82 : 1.; }
  else { float b = ruido(vP * .32), d = ruido(vP * 1.9); c = mix(vec3(.22, .52, .17), vec3(.33, .64, .22), floor(b * 4.) / 3.); c *= .95 + .1 * step(.6, d); c = mix(c, vec3(.14, .4, .14), smoothstep(-3., -13., f) * .5); }
  float luz = uNoite * uEu.z * smoothstep(5.6, .5, distance(vP, uEu.xy)); c *= mix(uLuz, vec3(1.15, 1.02, .8), luz * .75);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

/** Muitas cópias da mesma malha: só o que foi posto neste quadro aparece. Veio do Último de Pé (ultimo/cena.js). */
class Bando {
  constructor(geo, mat, max, ordem = 0) { this.m = new T.InstancedMesh(geo, mat, max); this.m.setColorAt(0, BRANCO); this.m.frustumCulled = false; this.m.renderOrder = ordem; this.a = this.m.instanceMatrix.array; this.c = this.m.instanceColor.array; this.max = max; this.n = 0; }
  /** x, y, z; giro (c, s): a frente vai para (s, c); tamanhos; quanto inclina em x e em z. */
  poe(x, y, z, c, s, ex, ey, ez, k3 = BRANCO, tx = 0, tz = 0, k = 1) { if (this.n >= this.max) return -1; const i = this.n++, a = this.a, o = i * 16; s = -s; a[o] = c * ex; a[o + 1] = (tx * c + tz * s) * ex; a[o + 2] = s * ex; a[o + 3] = 0; a[o + 4] = -tx * ey; a[o + 5] = ey; a[o + 6] = -tz * ey; a[o + 7] = 0; a[o + 8] = -s * ez; a[o + 9] = (tz * c - tx * s) * ez; a[o + 10] = c * ez; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; const q = i * 3; this.c[q] = k3.r * k; this.c[q + 1] = k3.g * k; this.c[q + 2] = k3.b * k; return i; }
  /** Com uma conta de girar pronta (asas, pás, focinho). */
  conta(m4, k3 = BRANCO) { if (this.n >= this.max) return; m4.toArray(this.a, this.n * 16); const q = this.n++ * 3; this.c[q] = k3.r; this.c[q + 1] = k3.g; this.c[q + 2] = k3.b; }
  manda() { const { m, n } = this; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
}
const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), EU = new T.Euler(0, 0, 0, "YXZ"), V1 = new T.Vector3(), V2 = new T.Vector3(), vira = (de, para, f) => { let d = para - de; d -= Math.round(d / 6.28318) * 6.28318; return de + d * f; };

export class Cena {
  constructor(tela, { palco = false, nivel: nv = 0, w, eu, cores, nomes }) {
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: "high-performance" }); Object.assign(this, { tela, palco, nivel: nv, eu, cores: cores.map((c) => cor(c)) }); this.claras = this.cores.map((c) => c.clone().lerp(BRANCO, 0.22)); this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(44, 1, 1, 160); this.alvo = new T.Vector3(); this.dist = 20; this.pulou = true; this.larg = this.alto = 0;
    const P = w.P, K = (this.K = CLIMA[w.cfg.clima]); this.cena.background = cor(K.fundo); this.hemi = new T.HemisphereLight(K.ceu, K.chao, K.h); this.sol = new T.DirectionalLight(K.sol, K.s); this.sol.position.set(-6, 12, 7); this.cena.add(this.hemi, this.sol); if (K.noite) { this.vela = new T.PointLight(0xffe2b0, eu >= 0 ? 14 : 0, 7, 1.4); this.cena.add(this.vela); }
    this.mat = new T.MeshLambertMaterial({ vertexColors: true }); this.matLuz = new T.MeshBasicMaterial({ vertexColors: true }); this.matPingo = new T.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.5 }); this.fig = folha();
    this.matFig = new T.ShaderMaterial({ uniforms: { uF: { value: this.fig } }, transparent: true, depthWrite: false, vertexShader: "attribute vec2 cel; varying vec2 vU; varying vec3 vC; varying float vA; void main() { vU = (vec2(mod(cel.x, 4.), 3. - floor(cel.x / 4.)) + mix(vec2(.02), vec2(.98), uv)) / 4.; vC = instanceColor; vA = cel.y; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }", fragmentShader: "uniform sampler2D uF; varying vec2 vU; varying vec3 vC; varying float vA; void main() { vec4 t = texture2D(uF, vU); if (t.a * vA < .02) discard; gl_FragColor = vec4(t.rgb * vC, t.a * vA); \n#include <colorspace_fragment>\n }" });
    const v3 = (l, n, vazio) => Array.from({ length: n }, (_, i) => new T.Vector3(...(l[i] ? l[i].slice(0, 3) : vazio))), lado = P.raio * 2 + 130; this.uni = { uA: { value: v3(P.agua, 4, [0, 0, -500]) }, uI: { value: v3(P.ilhas, 2, [900, 900, 1]) }, uG: { value: v3([], 3, [0, 0, 0]) }, uLuz: { value: cor(K.luz) }, uRaso: { value: cor(K.raso) }, uFundo: { value: cor(K.fundoAgua) }, uEu: { value: new T.Vector4(0, 0, 0, 0) }, uT: { value: 0 }, uChuva: { value: w.cfg.clima === 2 ? 1 : 0 }, uRio: { value: P.corrente }, uOnda: { value: -1 }, uNoite: { value: K.noite } };
    const chao = new T.PlaneGeometry(lado, lado); chao.rotateX(-Math.PI / 2); this.chao = new T.Mesh(chao, new T.ShaderMaterial({ uniforms: this.uni, vertexShader: "varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", fragmentShader: CHAO_FRAG })); this.chao.frustumCulled = false; this.cena.add(this.chao);
    this.volta = new T.Mesh(volta(P, w.cfg.lago), this.mat); this.volta.frustumCulled = false; this.cena.add(this.volta); this.bandos = []; const n = w.cfg.n, b = (g, m, max, o) => { const q = new Bando(g, m, max, o); this.bandos.push(q); this.cena.add(q.m); return q; }, B = this.mat;
    this.corpos = b(corpoPata(), B, n); this.caras = b(carinhaPata(), B, n); this.lacos = b(laco(), B, n); this.asas = b(asa(), B, n * 2); this.patinhos = b(patinho(), B, 120 + n * 16); this.coroas = b(coroa(), B, 12); this.ovos = b(ovo(), B, 40); this.jacares = b(jacare(), B, 4); this.focinhos = b(focinho(), B, 4); this.fechados = b(palpebra(), B, 4); this.abertos = b(olhao(), B, 4); this.gaivotas = b(gaivota(), B, 2); this.asonas = b(asona(), B, 4); this.ninhos = b(ninho(), B, n); this.bandeiras = b(bandeira(), B, n); this.bolas = b(bola(), B, 110); this.luzes = b(bola(), this.matLuz, 70); this.pingos = b(new T.BoxGeometry(0.03, 0.8, 0.03), this.matPingo, 130); if (w.cfg.lago === 0) this.pas = b(pas(), B, 1);
    const deitada = new T.PlaneGeometry(1, 1); deitada.rotateX(-Math.PI / 2); this.figs = b(deitada, this.matFig, 330, 5); const depe = new T.PlaneGeometry(1, 1); depe.rotateX(-0.9); this.baloes = b(depe, this.matFig, 90, 8); for (const q of [this.figs, this.baloes]) { q.cel = new T.InstancedBufferAttribute(new Float32Array(q.max * 2), 2).setUsage(T.DynamicDrawUsage); q.m.geometry.setAttribute("cel", q.cel); } this.matPingo.vertexColors = false;
    this.g = w.m.map((o, i) => ({ giro: Math.atan2(o.fx, o.fz), bate: 0, qua: -9, nome: nomes[i] ? this.placa(nomes[i]) : null })); this.pp = w.p.map((_, k) => ({ giro: k, pulo: -9, fala: Math.random() * 6, e: VAGO })); this.gh = w.h.map(() => ({ giro: 0, boca: 0, y: 6, x: 0, z: 0, foi: -9 })); this.saltos = []; this.poeira = []; this.balao = []; this.aneis = []; this.cheio = w.m.map(() => 0); this.casas = w.m.map((_, i) => casa(w, i)); this.vaga = Array.from({ length: K.noite ? 26 : 0 }, () => [(Math.random() * 2 - 1) * P.x1, (Math.random() * 2 - 1) * P.z1, Math.random() * 6]);
  }
  placa(nome) { const c = document.createElement("canvas"); let x = c.getContext("2d"); const f = "800 44px Baloo, sans-serif"; x.font = f; c.width = Math.ceil(x.measureText(nome).width) + 28; c.height = 62; x = c.getContext("2d"); x.font = f; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 11; x.strokeStyle = "#1a1433"; x.strokeText(nome, c.width / 2, 34); x.fillStyle = "#fff"; x.fillText(nome, c.width / 2, 34); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.razao = c.width / c.height; s.renderOrder = 9; this.cena.add(s); return s; }
  medir(l, a) { this.larg = Math.max(2, l); this.alto = Math.max(2, a); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr)); this.r.setSize(this.larg, this.alto, false); this.cam.aspect = this.larg / this.alto; this.lado = this.palco && this.larg > this.alto ? 0.125 : 0; if (this.lado) this.cam.setViewOffset(this.larg, this.alto, this.larg * this.lado, 0, this.larg, this.alto); /* na TV o placar fica à direita: o lago vai um pouco para a esquerda */ this.cam.updateProjectionMatrix(); this.pulou = true; }
  baixar() { if (this.nivel >= NIVEIS.length - 1) return false; this.nivel++; this.medir(this.larg, this.alto); return true; }
  figura(b, cel, x, y, z, ex, ez = ex, c = 1, s = 0, k3 = BRANCO, alfa = 1) { const i = b.poe(x, y, z, c, s, ex, ex, ez, k3); if (i >= 0) { b.cel.array[i * 2] = cel; b.cel.array[i * 2 + 1] = alfa; } }
  /** Bolinhas que voam: água, folhas, brilho. */
  espirra(x, z, k3, n, forca = 2.5, tam = 1, y = 0.1) { const max = NIVEIS[this.nivel].po; for (let i = 0; i < n && this.poeira.length < max; i++) { const a = Math.random() * 6.28, v = forca * (0.4 + Math.random() * 0.6); this.poeira.push({ x, y, z, vx: Math.cos(a) * v, vy: forca * (0.6 + Math.random() * 0.8), vz: Math.sin(a) * v, t: 0, d: 0.4 + Math.random() * 0.35, c: k3, e: 0.09 * tam * (0.5 + Math.random() * 0.8) }); } }
  /** Um balãozinho que sobe. */
  solta(cel, x, y, z, tam = 0.7, dura = 1) { if (this.balao.length < 50) this.balao.push({ cel, x, y, z, tam, t: 0, d: dura }); }
  /** O patinho pula da água para o ninho. */
  salta(i, x, z, ouro) { const [a, b] = this.casas[i]; this.saltos.push({ i, x, z, a: a + (Math.random() - 0.5) * 1.2, b: b + (Math.random() - 0.5) * 1.2, t: 0, ouro }); }

  /** Um quadro. pos: onde cada um aparece (patas, patinhos, perigos, em ordem); dt em segundos; festa: o número da pata campeã, ou null. */
  quadro({ w, pos, dt, tempo, festa = null, ordem = [] }) {
    dt = Math.min(0.1, dt); if (festa !== null) { this.festeja = Math.min(1, (this.festeja ?? 0) + dt / 1.6); pos = this.roda(w, pos, ordem.length ? ordem : [festa]); } for (const b of this.bandos) b.n = 0; const nm = w.m.length, perto = this.palco || festa !== null ? 1e9 : this.vista ?? 1e9, longe = (x, z) => Math.abs(x - this.alvo.x) > perto * this.cam.aspect + 2.5 || Math.abs(z - this.alvo.z) > perto * 1.35 + 3; this.longe = longe;
    this.patas(w, pos, dt, tempo, festa); this.filhotes(w, pos, nm, dt, tempo, festa); this.lar(w, dt, tempo, festa); this.perigos(w, pos, nm + w.p.length, dt, tempo); this.ar(w, dt, tempo);
    this.uni.uT.value = tempo % 600; this.uni.uOnda.value = onda(w); for (const b of this.bandos) b.manda(); this.figs.cel.needsUpdate = this.baloes.cel.needsUpdate = true; this.camera(w, pos, dt, festa); this.r.render(this.cena, this.cam);
  }
  /** Na festa as patas nadam até a beira do ninho campeão, e a campeã fica no meio. */
  roda(w, pos, ordem) {
    const junto = w.cfg.modo === 1, [a, b] = this.casas[junto ? 0 : ordem[0]], para = Math.atan2(-a, -b), f = this.festeja * this.festeja * (3 - 2 * this.festeja), novo = [...pos];
    ordem.forEach((i, k) => { const g = para + [0, -1, 1, -2, 2][k % 5] * 0.8, r = (junto ? 3.5 : 2.6) + Math.floor(k / 5) * 1.5, q = pos[i]; novo[i] = { ...q, x: q.x + (a + Math.sin(g) * r - q.x) * f, z: q.z + (b + Math.cos(g) * r - q.z) * f }; }); return novo;
  }
  patas(w, pos, dt, tempo, festa) {
    for (const [i, g] of this.g.entries()) {
      const o = w.m[i], q = pos[i], tonta = w.passo < o.to, v = Math.min(1, Math.hypot(o.vx, o.vz) / 4.5), E = this.palco ? 1.5 : 1.18; if (tonta) g.giro += dt * 13; else g.giro = vira(g.giro, festa !== null ? Math.sin(tempo * 2 + i) * 0.5 : Math.atan2(o.fx, o.fz), Math.min(1, dt * 9)); const s = Math.sin(g.giro), c = Math.cos(g.giro);
      if (g.nome) { g.nome.visible = !this.longe(q.x, q.z); const e = this.dist * (this.palco ? 0.036 : 0.026); g.nome.position.set(q.x, 1.75 * E, q.z); g.nome.scale.set(e * g.nome.razao, e, 1); }
      if (this.longe(q.x, q.z)) continue; const alegre = festa !== null ? Math.abs(Math.sin(tempo * 6 + i)) * 0.35 : 0, y = Math.sin(tempo * 2.6 + i * 2) * 0.035 + alegre, bal = Math.sin(tempo * (4 + v * 6) + i) * 0.05 * (0.4 + v), tx = bal * c, tz = -bal * s, gr = tempo - g.qua < 0.35 ? Math.sin(((tempo - g.qua) / 0.35) * 3.14) : 0;
      this.corpos.poe(q.x, y, q.z, c, s, E, E * (1 + gr * 0.08), E, this.claras[i], tx, tz); this.caras.poe(q.x, y + gr * 0.1, q.z, c, s, E, E * (1 + gr * 0.05), E * (1 + gr * 0.08), BRANCO, tx, tz, this.K.noite ? 1.25 : 1); this.lacos.poe(q.x, y + gr * 0.08, q.z, c, s, E, E, E, this.cores[i], tx, tz);
      g.bate += ((festa !== null || gr || tonta ? 1 : 0) - g.bate) * Math.min(1, dt * 10); for (const l of [-1, 1]) { const ab = g.bate * (0.7 + 0.6 * Math.sin(tempo * 24)) + v * 0.08, X = l * (0.41 + ab * 0.16), Y = 0.36 + ab * 0.12; EU.set(0, g.giro, l * ab * 1.3); Q4.setFromEuler(EU); V1.set(q.x + (X * c - 0.05 * s) * E, y + Y * E, q.z + (-X * s - 0.05 * c) * E); this.asas.conta(M4.compose(V1, Q4, V2.setScalar(E)), this.claras[i]); }
      this.figura(this.figs, F.sombra, q.x, 0.02, q.z, 1.5 * E, 1.9 * E, c, s, BRANCO, 0.7); if (i === this.eu && festa === null) this.figura(this.figs, F.anel, q.x, 0.03, q.z, 1.85 * E, 1.85 * E, 1, 0, this.cores[i], 0.75); if (v > 0.25 && festa === null) this.figura(this.figs, F.rastro, q.x - s * 0.55, 0.035, q.z - c * 0.55, 1.6 * E, 2.1 * E, -c, -s, BRANCO, 0.55 * v);
      if (tonta) for (let k = 0; k < 3; k++) { const a = tempo * 7 + k * 2.1; this.figura(this.baloes, F.estrela, q.x + Math.cos(a) * 0.6, 1.5 * E, q.z + Math.sin(a) * 0.6, 0.36); } if (i === this.eu) { this.uni.uEu.value.set(q.x, q.z, 1, 0); this.vela?.position.set(q.x, 2.2, q.z + 0.5); }
      if (this.K.noite) this.figura(this.figs, F.brilho, q.x, 0.015, q.z, 4.2, 4.2, 1, 0, BRANCO, 0.3);
    }
  }
  filhotes(w, pos, de, dt, tempo, festa) {
    const lugarNaFila = new Map(); w.m.forEach((o, i) => o.li.forEach((k, n) => lugarNaFila.set(k, [i, n])));
    for (const [k, p] of w.p.entries()) {
      const g = this.pp[k]; if (p.e === VAGO) { g.e = VAGO; continue; } const q = pos[de + k]; if (g.e !== p.e) { if (p.e === NA_FILA || p.e === SUSTO) g.pulo = tempo; g.e = p.e; } if (this.longe(q.x, q.z)) continue;
      if (p.e === OVO) { const f = Math.max(0, 1 - (p.t - w.passo) / 36), t = f > 0.5 ? Math.sin(tempo * 30) * 0.16 * f : 0; this.ovos.poe(q.x, -0.12 + 0.12 * Math.min(1, f * 3), q.z, 1, 0, 1.1, 1.1, 1.1, BRANCO, t, 0); this.figura(this.figs, F.sombra, q.x, 0.02, q.z, 0.7, 0.7, 1, 0, BRANCO, 0.6); continue; }
      const v = Math.hypot(p.vx, p.vz), n = lugarNaFila.get(k), E = (this.palco ? 1.45 : 1.16) * (p.o ? 1.2 : 1); let alvo = g.giro; if (p.e === SUSTO) g.giro += dt * 16; else { if (v > 0.35) alvo = Math.atan2(p.vx, p.vz); else if (n) { const f = n[1] ? pos[de + w.m[n[0]].li[n[1] - 1]] : pos[n[0]]; alvo = Math.atan2(f.x - q.x, f.z - q.z); } g.giro = vira(g.giro, alvo, Math.min(1, dt * 10)); }
      const s = Math.sin(g.giro), c = Math.cos(g.giro), t = tempo - g.pulo, pula = t < 0.4 ? Math.sin((t / 0.4) * 3.14) * (p.e === SUSTO ? 0.75 : 0.5) : 0, onda2 = n ? Math.sin(tempo * 9 - n[1] * 0.9) : Math.sin(tempo * 3 + k), y = pula + onda2 * (n ? 0.045 : 0.03), reb = onda2 * (n ? 0.1 : 0.05), ap = 1 + Math.max(0, pula) * 0.25;
      this.patinhos.poe(q.x, y, q.z, c, s, E / Math.sqrt(ap), E * ap, E / Math.sqrt(ap), BRANCO, reb * c, -reb * s, this.K.noite ? 1.6 : 1); if (p.o) { this.coroas.poe(q.x, y, q.z, c, s, E, E, E, OURO, reb * c, -reb * s); this.figura(this.figs, F.brilho, q.x, 0.03, q.z, 2.2 + Math.sin(tempo * 5) * 0.3, 2.2, 1, 0); }
      this.figura(this.figs, F.sombra, q.x, 0.018, q.z, 0.75 * E, 0.75 * E, 1, 0, BRANCO, 0.6 * (1 - pula)); if (this.K.noite && !n) this.figura(this.figs, F.brilho, q.x, 0.022, q.z, 1.9, 1.9, 1, 0, BRANCO, 0.75);
      if (p.e === SUSTO) this.figura(this.baloes, F.susto, q.x, 1.15 * E + y, q.z, 0.5); else if (p.e === SOLTO) { g.fala -= dt; if (g.fala < 0) { if (g.fala < -1.1) g.fala = 3.5 + Math.random() * 6; else this.figura(this.baloes, F.nota, q.x + 0.25, (0.95 - g.fala * 0.35) * E, q.z, 0.42, 0.42, 1, 0, BRANCO, 1 + Math.min(0, g.fala + 0.3) * 1.2); } }
    }
  }
  lar(w, dt, tempo, festa) {
    const junto = w.cfg.modo === 1, lim = NIVEIS[this.nivel].no, R = raioNinho(w); for (let i = 0; i < (junto ? 1 : w.m.length); i++) {
      const [x, z] = this.casas[i], nv = nivel(w, i), q = junto ? w.tot : w.m[i].ni; this.cheio[i] += (nv - this.cheio[i]) * Math.min(1, dt * 3); if (this.longe(x, z)) continue; const e = (junto ? 1.5 : 1) * (1 + this.cheio[i] * 0.11), k3 = junto ? tom("#ff8fab") : this.cores[i], giro = Math.atan2(-x, -z), s = Math.sin(giro), c = Math.cos(giro);
      this.ninhos.poe(x, 0, z, c, s, e, e * 1.1, e, BRANCO); this.bandeiras.poe(x, 0, z, 1, 0, e, e * 1.05, e, k3, Math.sin(tempo * 2 + i) * 0.02); this.figura(this.figs, F.anel, x, 0.026, z, R * 2.5, R * 2.5, Math.cos(tempo * 0.4), Math.sin(tempo * 0.4), k3, 0.34 + 0.12 * Math.sin(tempo * 3)); if (this.K.noite) this.figura(this.figs, F.brilho, x, 0.016, z, 8, 8, 1, 0, BRANCO, 0.5);
      const mostra = Math.min(q, Math.round(lim * (junto ? 1.6 : 1))); for (let k = 0; k < mostra; k++) { const a = k * 2.4 + i, r = 0.94 * e * Math.sqrt((k + 0.4) / Math.max(5, mostra)), pu = festa !== null ? Math.abs(Math.sin(tempo * 7 + k * 1.3)) * 0.32 : Math.max(0, Math.sin(tempo * 2.2 + k * 1.7) - 0.8) * 0.5, g2 = a + Math.sin(tempo * 0.7 + k) * 0.6; this.patinhos.poe(x + Math.cos(a) * r, 0.24 * e + pu, z + Math.sin(a) * r, Math.cos(g2), Math.sin(g2), 1.02, 1.02, 1.02, BRANCO, 0, 0, this.K.noite ? 1.5 : 1); }
    }
    for (let i = this.saltos.length - 1; i >= 0; i--) { const q = this.saltos[i]; q.t += dt / 0.42; if (q.t >= 1) { this.saltos.splice(i, 1); if (!this.longe(q.a, q.b)) this.solta(q.ouro ? F.estrela : F.coracao, q.a, 1.1, q.b, 0.5, 0.8); continue; } const f = q.t, g = Math.atan2(q.a - q.x, q.b - q.z); this.patinhos.poe(q.x + (q.a - q.x) * f, 0.35 * f + Math.sin(f * 3.14) * 1.25, q.z + (q.b - q.z) * f, Math.cos(g), Math.sin(g), 1.16, 1.25, 1.16, BRANCO, Math.sin(f * 6.28) * 0.3, 0); }
  }
  perigos(w, pos, de, dt, tempo) {
    let gi = 0; for (const [k, h] of w.h.entries()) {
      const g = this.gh[k], q = pos[de + k];
      if (h.t === JACARE) {
        g.giro = vira(g.giro, Math.atan2(h.fx, h.fz), Math.min(1, dt * 6)); if (this.longe(q.x, q.z)) continue; const s = Math.sin(g.giro), c = Math.cos(g.giro), E = this.palco ? 1.5 : 1.25, sono = h.e === 0 || h.e === 3, y = Math.sin(tempo * 1.5 + k) * 0.05; g.boca += ((h.e === 2 ? 0.55 + 0.25 * Math.sin(tempo * 5) : h.e === 0 ? 0.05 + 0.05 * Math.sin(tempo * 1.5 + k) : h.e === 3 ? 0.3 : 0) - g.boca) * Math.min(1, dt * 7);
        const treme = h.e === 1 ? Math.sin(tempo * 28) * 0.05 : 0; this.jacares.poe(q.x, y, q.z, c, s, E, E, E, BRANCO, treme, 0); (sono ? this.fechados : this.abertos).poe(q.x, y, q.z, c, s, E, E, E, BRANCO, treme, 0); EU.set(-g.boca, g.giro, 0); Q4.setFromEuler(EU); V1.set(q.x + s * 0.72 * E, y + 0.2 * E, q.z + c * 0.72 * E); this.focinhos.conta(M4.compose(V1, Q4, V2.setScalar(E)));
        this.figura(this.figs, F.sombra, q.x, 0.02, q.z, 1.9 * E, 3.6 * E, c, s, BRANCO, 0.75); if (sono) for (let i = 0; i < 2; i++) { const t = (tempo * 0.45 + i * 0.5 + k * 0.3) % 1; this.figura(this.baloes, F.dorme, q.x + s * 0.8 + t * 0.6, 1.1 + t * 1.3, q.z + c * 0.8, 0.35 + t * 0.3, 0.35 + t * 0.3, 1, 0, BRANCO, 1 - t); } if (h.e === 1) { this.figura(this.baloes, F.susto, q.x, 1.9 * E, q.z, 0.85); this.figura(this.figs, F.alvo, q.x, 0.03, q.z, 7, 7, Math.cos(tempo * 2), Math.sin(tempo * 2), BRANCO, 0.75); }
      } else if (h.t === REDEMOINHO) { g.f = (g.f ?? 0) + ((h.e === 2 ? 1 : h.e === 1 ? 0.35 : 0) - (g.f ?? 0)) * Math.min(1, dt * 3); this.uni.uG.value[gi++]?.set(h.x, h.z, g.f < 0.03 ? 0 : g.f); }
      else { // a gaivota: ronda alto; a sombra avisa; desce, dá um rasante e sobe
        const mira = h.e === 1, falta = mira ? (h.tt - w.passo) / 30 : 9, a = tempo * 0.5, tx = mira ? q.x : Math.cos(a) * w.P.x1 * 0.8, tz = mira ? q.z : Math.sin(a) * w.P.z1 * 0.8, vx = tx - g.x, vz = tz - g.z, d = Math.hypot(vx, vz), v = Math.min(1, dt * (mira ? 3.2 : 0.9)); g.x += vx * v; g.z += vz * v; const alt = tempo - g.foi < 0.35 ? 0.9 : mira ? (falta < 0.35 ? 1 + falta * 8 : 4.2) : 6.5; g.y += (alt - g.y) * Math.min(1, dt * (falta < 0.35 ? 12 : 2.5)); if (d > 0.4) g.giro = vira(g.giro, Math.atan2(vx, vz), Math.min(1, dt * 4)); const s = Math.sin(g.giro), c = Math.cos(g.giro), E = this.palco ? 1.7 : 1.3;
        if (mira) { this.figura(this.figs, F.alvo, q.x, 0.04, q.z, 3.1, 3.1, Math.cos(tempo * 3), Math.sin(tempo * 3), BRANCO, falta < 0.7 ? 1 : 0.65); this.figura(this.figs, F.gaiv, q.x, 0.045, q.z, 2.1, 2.1, -c, -s, BRANCO, 0.9); } if (!mira && g.y > 5.5 && !this.palco) continue; // ronda acima da câmera: só a sombra importa
        this.gaivotas.poe(g.x, g.y, g.z, c, s, E, E, E); for (const l of [-1, 1]) { const b = Math.sin(tempo * (mira ? 13 : 6)) * 0.45; EU.set(0, g.giro + (l < 0 ? Math.PI : 0), b); Q4.setFromEuler(EU); V1.set(g.x, g.y + 0.1, g.z); this.asonas.conta(M4.compose(V1, Q4, V2.setScalar(E))); }
      }
    }
    while (gi < 3) this.uni.uG.value[gi++].z = 0;
  }
  ar(w, dt, tempo) {
    for (const q of this.aneis) this.figura(this.figs, F.anel, q.x, 0.05, q.z, 1 + q.t * 10, 1 + q.t * 10, 1, 0, BRANCO, (1 - q.t) * 0.8); // o Quá se espalha pela água
    for (let i = this.poeira.length - 1; i >= 0; i--) { const q = this.poeira[i]; q.t += dt; if (q.t >= q.d) { this.poeira.splice(i, 1); continue; } q.vy -= 10 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const e = q.e * (1 - q.t / q.d); this.bolas.poe(q.x, q.y, q.z, 1, 0, e, e, e, q.c); }
    for (let i = this.balao.length - 1; i >= 0; i--) { const q = this.balao[i]; q.t += dt; if (q.t >= q.d) { this.balao.splice(i, 1); continue; } const f = q.t / q.d, e = q.tam * Math.min(1, f * 6); this.figura(this.baloes, q.cel, q.x, q.y + f * 0.9, q.z, e, e, 1, 0, BRANCO, f > 0.7 ? (1 - f) / 0.3 : 1); }
    for (const [i, v] of this.vaga.entries()) { const x = v[0] + Math.sin(tempo * 0.5 + v[2]) * 1.6, z = v[1] + Math.cos(tempo * 0.4 + i) * 1.6, l = 0.5 + 0.5 * Math.sin(tempo * 2.2 + v[2] * 3); if (!this.longe(x, z)) { this.luzes.poe(x, 0.9 + Math.sin(tempo + i) * 0.4, z, 1, 0, 0.05 + l * 0.04, 0.05 + l * 0.04, 0.05 + l * 0.04, tom("#fff3a0")); this.figura(this.figs, F.brilho, x, 0.05, z, 1.1, 1.1, 1, 0, BRANCO, l * 0.6); } }
    if (w.cfg.clima === 2) { const n = NIVEIS[this.nivel].chuva, L = this.palco ? w.P.raio + 4 : 11; for (let i = 0; i < n; i++) { const t = (tempo * 1.7 + i * 0.137) % 1, a = Math.sin(i * 127.1 + Math.floor(tempo * 1.7 + i * 0.137) * 3.7) * 43758.5, b = Math.sin(i * 311.7 + Math.floor(tempo * 1.7 + i * 0.137) * 5.1) * 24634.6; this.pingos.poe(this.alvo.x + ((a - Math.floor(a)) * 2 - 1) * L, (1 - t) * 13, this.alvo.z + ((b - Math.floor(b)) * 2 - 1) * L, 1, 0, 1, 1, 1, BRANCO, 0.06); } }
    if (this.pas) { const [x, z] = w.P.ilhas[0]; EU.set(0, 0.25, tempo * 0.7); Q4.setFromEuler(EU); V1.set(x + 0.28, 2.85, z + 1.05); this.pas.conta(M4.compose(V1, Q4, V2.setScalar(0.95))); }
  }
  camera(w, pos, dt, festa) {
    const { cam, alvo } = this, P = w.P, vf = Math.tan((cam.fov * Math.PI) / 360), hf = vf * cam.aspect, ang = 0.96; let x = 0, z = 0, d;
    if (festa !== null) { const [a, b] = this.casas[w.cfg.modo === 1 ? 0 : festa]; const r = Math.hypot(a, b) || 1; x = a - (a / r) * 1.1; z = b - (b / r) * 1.1 - (this.palco ? 1.3 : 0.5); d = Math.max(5 / hf, 5.2 / vf); } else if (this.eu >= 0 && !this.palco) { const o = w.m[this.eu], q = pos[this.eu]; d = Math.max(4.9 / hf, 5.6 / vf); x = q.x + o.vx * 0.22; z = q.z + o.vz * 0.22 - 0.2; }
    else { d = Math.max((P.x1 + 1.5) / (hf * (1 - 2 * (this.lado ?? 0))), ((P.z1 + 1) * Math.sin(ang) + 0.6) / vf) + P.z1 * 0.32; z = 1.3; }
    const f = this.pulou ? 1 : Math.min(1, dt * (festa !== null ? 2.4 : 5)); alvo.x += (x - alvo.x) * f; alvo.z += (z - alvo.z) * f; this.dist += (d - this.dist) * (this.pulou ? 1 : Math.min(1, dt * 2.5)); this.pulou = false; this.vista = (this.dist * vf) / Math.sin(ang) + 0.5; cam.position.set(alvo.x, Math.sin(ang) * this.dist, alvo.z + Math.cos(ang) * this.dist); cam.lookAt(alvo.x, 0.3, alvo.z);
  }
  /** Onde um ponto do lago aparece na tela, em pontos da página. */
  naTela(x, z) { V1.set(x, 0.4, z).project(this.cam); return [((V1.x + 1) / 2) * this.larg, ((1 - V1.y) / 2) * this.alto]; }
  soltar() { for (const b of this.bandos) { b.m.geometry.dispose(); b.m.dispose(); } for (const g of this.g) if (g.nome) { g.nome.material.map.dispose(); g.nome.material.dispose(); } this.volta.geometry.dispose(); this.chao.geometry.dispose(); this.chao.material.dispose(); for (const m of [this.mat, this.matLuz, this.matPingo, this.matFig, this.fig]) m.dispose(); this.vela?.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
