// O mar em 3D. Só desenha: recebe o mar do motor e mostra. Uma malha por coisa, repetida quantas vezes for preciso: umas 30 chamadas de desenho.
import * as T from "../../comum/tres/three.min.js?v=f77ef1637f";
import { aba, baleia, boia, bolinha, braco, caixote, capitao, chapeu, coroa, jangada, marca, PECA, pedra, polvo } from "./modelos.js?v=f77ef1637f";
import { BALEIA, BARCO, CANHAO, CASCO, escala, IMA, LUGARES, maior, MESA, NADA, PIRATA, POLVO, soma, VELA, vidaDe } from "./motor.js?v=f77ef1637f";

/** Do bom para o fraco: nitidez, bolhinhas no ar e espuma na água. */
export const NIVEIS = [{ dpr: 2, po: 90, es: 130 }, { dpr: 1.5, po: 60, es: 100 }, { dpr: 1.1, po: 40, es: 60 }, { dpr: 0.85, po: 20, es: 30 }, { dpr: 0.65, po: 10, es: 0 }];
/** A cor de cada nível de peça: cinza, azul e dourado. */
export const COR_NIVEL = ["#aab4c6", "#aab4c6", "#38c6ff", "#ffc928"];
const cache = new Map(), tom = (c) => { let r = cache.get(c); if (!r) cache.set(c, r = new T.Color(c)); return r; }, BRANCO = new T.Color("#ffffff"), NIVEL = COR_NIVEL.map((c) => new T.Color(c));
const SOMBRA = 0, ANEL = 1, ESPUMA = 2, ALVO = 3, SETA = 4, TRACO = 5;

/** Muitas cópias da mesma malha: só o que foi posto neste quadro aparece. */
class Bando {
  constructor(geo, mat, max, ordem = 0) { this.m = new T.InstancedMesh(geo, mat, max); this.m.setColorAt(0, BRANCO); this.m.frustumCulled = false; this.m.renderOrder = ordem; this.a = this.m.instanceMatrix.array; this.c = this.m.instanceColor.array; this.max = max; this.n = 0; }
  /** x, y, z; a frente (c, s); tamanhos; quanto inclina: tx para a frente, tz para o lado; e o brilho. */
  poe(x, y, z, c, s, ex, ey, ez, cor, tx = 0, tz = 0, k = 1) { if (this.n >= this.max) return -1; const i = this.n++, a = this.a, o = i * 16, ux = -(tx * c) + tz * s, uz = -(tx * s) - tz * c; a[o] = c * ex; a[o + 1] = tx * ex; a[o + 2] = s * ex; a[o + 3] = 0; a[o + 4] = ux * ey; a[o + 5] = ey; a[o + 6] = uz * ey; a[o + 7] = 0; a[o + 8] = -s * ez; a[o + 9] = tz * ez; a[o + 10] = c * ez; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; const q = i * 3; this.c[q] = cor.r * k; this.c[q + 1] = cor.g * k; this.c[q + 2] = cor.b * k; return i; }
  manda() { const { m, n } = this; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } this.n = 0; }
  solta() { this.m.geometry.dispose(); this.m.dispose(); }
}
const AGUA = { vertexShader: "varying vec2 vP; void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }", fragmentShader: `uniform float uT, uR; varying vec2 vP;
void main() { vec2 p = vP; float a = sin(p.x * .55 + uT * .7 + sin(p.y * .38 + uT * .4) * 1.6), b = sin(p.y * .62 - uT * .55 + sin(p.x * .33 - uT * .3) * 1.8), o = a * b; float r = length(p), f = r - uR - 1.6;
 vec3 c = mix(vec3(.07, .47, .72), vec3(.12, .62, .80), smoothstep(-.7, .7, o)); c = mix(c, vec3(.42, .86, .92), smoothstep(.80, .86, o) * .75); c = mix(c, vec3(.05, .33, .58), smoothstep(0., .5, f)); float e = abs(f - sin(atan(p.y, p.x) * 40. + uT) * .12); c = mix(c, vec3(.93, .99, 1.), 1. - smoothstep(.12, .3, e));
 gl_FragColor = vec4(pow(c, vec3(2.2)), 1.); \n#include <colorspace_fragment>\n }` };
const CHAO = { vertexShader: "attribute vec2 cel; varying vec2 vU, vK; varying vec3 vC; void main() { vU = uv * 2. - 1.; vK = cel; vC = instanceColor; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }", fragmentShader: `varying vec2 vU, vK; varying vec3 vC;
void main() { float r = length(vU), a = 0.; int k = int(vK.x + .5); vec3 c = vC; if (k == 0) a = 1. - smoothstep(.35, 1., r); else if (k == 1) a = smoothstep(.84, .88, r) - smoothstep(.95, .99, r); else if (k == 2) a = (1. - smoothstep(.75, .95, r)) * (.45 + .55 * smoothstep(.3, .8, r));
 else if (k == 3) { a = 1. - smoothstep(.95, 1., r); float l = smoothstep(.78, .82, r); float d = step(0., sin(atan(vU.y, vU.x) * 9.)); c = mix(vC, mix(vC, vec3(1.), d), l); a *= mix(.35, 1., l); }
 else if (k == 4) { float l = (.85 - vU.x) * .55; a = step(-.6 + (1. - abs(vU.y)) * .25, vU.x) * (1. - smoothstep(l - .04, l, abs(vU.y))); } else { a = (smoothstep(.975, .98, r) - smoothstep(.992, .997, r)) * step(0., sin(atan(vU.y, vU.x) * 40.)); }
 if (a * vK.y < .01) discard; gl_FragColor = vec4(c, a * vK.y); \n#include <colorspace_fragment>\n }` };

export class Cena {
  constructor(tela, { palco = false, nivel = 0 } = {}) {
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: "high-performance" }); this.palco = palco; this.nivel = nivel; this.cena = new T.Scene(); this.cena.background = new T.Color("#0d5a94"); this.cam = new T.PerspectiveCamera(40, 1, 1, 260); this.alvo = new T.Vector3(); this.dist = 26; this.pulou = true; this.tremor = 0;
    const sol = new T.DirectionalLight(0xfff4e0, 2.2); sol.position.set(-6, 12, 7); this.cena.add(new T.HemisphereLight(0xffffff, 0x5fa9d6, 2), sol);
    this.mat = new T.MeshLambertMaterial({ vertexColors: true }); this.mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 modo;").replace("#include <color_vertex>", "vColor = vec3(1.); vColor *= color.rgb;\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz *= mix(vec3(max(instanceColor.r, max(instanceColor.g, instanceColor.b)) > 1.02 ? 1.35 : 1.), instanceColor.xyz, modo.x);\n#endif"); };
    this.uAgua = { uT: { value: 0 }, uR: { value: 30 } }; this.agua = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new T.ShaderMaterial({ ...AGUA, uniforms: this.uAgua })); this.agua.renderOrder = -5; this.agua.frustumCulled = false; this.cena.add(this.agua);
    this.matChao = new T.ShaderMaterial({ ...CHAO, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); const chato = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.cel = new T.InstancedBufferAttribute(new Float32Array(520), 2).setUsage(T.DynamicDrawUsage); chato.setAttribute("cel", this.cel);
    this.bandos = []; const b = (g, max, mat = this.mat, ordem = 0) => { const x = new Bando(g, mat, max, ordem); this.cena.add(x.m); this.bandos.push(x); return x; };
    this.chao = b(chato, 260, this.matChao, -1); this.jang = b(jangada(), 24); this.abas = b(aba(), 48); this.pecas = PECA.map((g) => b(g(), 90)); this.capit = b(capitao(), 24); this.chap = b(chapeu(), 4); this.caix = b(caixote(), 80); this.boias = b(boia(), 44); this.bolas = b(bolinha(), 260); this.pedras = b(pedra(), 12); this.marcas = b(marca(), 60); this.bal = b(baleia(), 1); this.pol = b(polvo(), 1); this.bracos = b(braco(), 14); this.coro = b(coroa(), 1);
    this.gente = []; this.poeira = []; this.espuma = []; this.medir(tela.clientWidth || 300, tela.clientHeight || 300);
  }
  medir(l, a) { this.larg = Math.max(2, l); this.alto = Math.max(2, a); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr)); this.r.setSize(this.larg, this.alto, false); this.cam.aspect = this.larg / this.alto; this.cam.updateProjectionMatrix(); this.pulou = true; }
  baixar() { if (this.nivel >= NIVEIS.length - 1) return false; this.nivel++; this.medir(this.larg, this.alto); return true; }
  /** Quem joga: a cor de cada um, e o nome de quem é pessoa. */
  turma(gente) {
    for (const g of this.gente) if (g.nome) { this.cena.remove(g.nome); g.nome.material.map.dispose(); g.nome.material.dispose(); }
    this.gente = gente.map((g) => { let nome = null; if (g.nome) { const c = document.createElement("canvas"); let x = c.getContext("2d"); const f = "800 44px Baloo, sans-serif"; x.font = f; c.width = Math.ceil(x.measureText(g.nome).width) + 28; c.height = 62; x = c.getContext("2d"); x.font = f; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 11; x.strokeStyle = "#12304f"; x.strokeText(g.nome, c.width / 2, 34); x.fillStyle = "#fff"; x.fillText(g.nome, c.width / 2, 34); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; nome = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); nome.razao = c.width / c.height; nome.renderOrder = 9; nome.visible = false; this.cena.add(nome); } return { cor: new T.Color(g.cor), nome }; });
    this.vis = []; // o que cada navio tem só na tela: rumo macio, sustos e para onde aponta cada canhão
  }
  doNavio(i) { return (this.vis[i] ??= { c: 0, s: -1, e: 1, bate: 0, k: -1, cano: Array(9).fill(null), solta: 0, nasce: Array(9).fill(1), esp: 0, afunda: 1 }); }
  decal(cel, x, z, ex, ez, c = 1, s = 0, cor = BRANCO, alfa = 1) { const i = this.chao.poe(x, 0.02, z, c, s, ex, 1, ez, cor); if (i >= 0) { this.cel.array[i * 2] = cel; this.cel.array[i * 2 + 1] = alfa; } }
  /** Bolhinhas que voam: água, lascas e fumaça. g: quanto pesa. */
  estoura(x, y, z, cor, n, forca = 3, tam = 1, g = 12) { const max = NIVEIS[this.nivel].po; cor = typeof cor === "string" ? tom(cor) : cor; for (let i = 0; i < n && this.poeira.length < max; i++) { const a = Math.random() * 6.28, v = forca * (0.4 + Math.random() * 0.6); this.poeira.push({ x, y, z, vx: Math.cos(a) * v, vy: forca * (0.6 + Math.random() * 0.9), vz: Math.sin(a) * v, t: 0, d: 0.45 + Math.random() * 0.4, c: cor, e: tam * (0.14 + Math.random() * 0.18), g }); } }
  onda(x, z, r = 1.4) { if (this.espuma.length < NIVEIS[this.nivel].es + 12) this.espuma.push({ x, z, r: 0.3, v: r * 1.6, t: 0, d: 0.9, k: ANEL }); }

  /** Um quadro. pos: onde cada navio aparece; frac: entre um passo e outro; dt em segundos; eu: o meu número (-1 na TV). */
  quadro({ w, pos, frac, dt, tempo, eu }) {
    dt = Math.min(0.1, dt); this.uAgua.uT.value = tempo; this.uAgua.uR.value = w.P.R; const p = w.passo - 1 + frac, lider = maior(w, 3); this.w = w;
    for (const [x, z, r] of w.P.pedras) { this.decal(ESPUMA, x, z, r * 1.32 + Math.sin(tempo * 1.4 + x) * 0.08, r * 1.32 + Math.sin(tempo * 1.4 + x) * 0.08, 1, 0, BRANCO, 0.5); this.pedras.poe(x, 0, z, Math.cos(x), Math.sin(x), r, r, r, BRANCO); }
    { const n = Math.min(60, Math.round(w.P.R * 1.5)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, R = w.P.R + 1.6; this.marcas.poe(Math.cos(a) * R, Math.sin(tempo * 1.7 + i) * 0.08, Math.sin(a) * R, 1, 0, 0.8, 0.8, 0.8, tom(i % 2 ? "#ff5a4f" : "#ffd23d"), Math.sin(tempo + i) * 0.1); } }
    this.espumas(dt); this.acontecimento(w, p, tempo); this.boiando(w, p, tempo); w.j.forEach((j, i) => this.navio(w, j, i, pos[i], dt, tempo, eu, lider));
    for (const t of w.b) { const f = 1 - frac, x = t.x - t.vx * f, z = t.z - t.vz * f, v = Math.max(0, Math.min(1, (p - t.n) / Math.max(4, t.f - t.n))), y = 0.75 + Math.sin(v * 3.1) * 0.7; this.decal(SOMBRA, x, z, 0.3, 0.3, 1, 0, tom("#06304f"), 0.5); this.bolas.poe(x, y, z, 1, 0, 0.42 + t.d * 0.08, 0.42 + t.d * 0.08, 0.42 + t.d * 0.08, tom(t.i >= w.cfg.n ? "#5a2d78" : "#2b3246")); }
    this.voando(dt); this.cel.needsUpdate = true; for (const b of this.bandos) b.manda(); this.camera(w, pos, dt, eu); this.r.render(this.cena, this.cam);
  }
  espumas(dt) { let q = 0; for (const e of this.espuma) { e.t += dt; if (e.t >= e.d) continue; const f = e.t / e.d; e.r += e.v * dt; this.decal(e.k, e.x, e.z, e.r, e.r, 1, 0, BRANCO, (1 - f) * (e.k === ANEL ? 0.9 : 0.42)); this.espuma[q++] = e; } this.espuma.length = q; }
  boiando(w, p, tempo) {
    for (const c of w.x) { if (c.em > w.passo) continue; const y = -0.18 + Math.sin(tempo * 2 + c.x) * 0.08, a = c.x + Math.sin(tempo * 0.7 + c.z) * 0.3, fica = c.ate && c.ate - w.passo < 90 && Math.floor(tempo * 6) % 2 ? 0.6 : 1; this.decal(ESPUMA, c.x, c.z, 0.85, 0.85, 1, 0, BRANCO, 0.45); if (c.q) this.decal(ANEL, c.x, c.z, 1.25 + Math.sin(tempo * 4) * 0.1, 1.25 + Math.sin(tempo * 4) * 0.1, 1, 0, tom("#ffe45c"), 0.9); const e = c.q ? 1.15 : 1; this.caix.poe(c.x, y, c.z, Math.cos(a), Math.sin(a), e, e, e, tom(c.q ? "#ffc928" : "#e0a35e"), Math.sin(tempo * 1.7 + c.z) * 0.1, Math.cos(tempo * 1.4 + c.x) * 0.1, fica); }
    for (const s of w.s) { const y = Math.sin(tempo * 2.4 + s.x) * 0.07, a = tempo * 0.8 + s.z, some = s.ate - w.passo < 90 && Math.floor(tempo * 7) % 2 ? 0.55 : 1; this.decal(ANEL, s.x, s.z, 1.1, 1.1, 1, 0, NIVEL[s.n], 0.9); this.boias.poe(s.x, y, s.z, 1, 0, 1, 1, 1, BRANCO, 0, 0, some); const e = 0.9 + s.n * 0.08; this.pecas[s.t].poe(s.x, y + 0.12, s.z, Math.cos(a), Math.sin(a), e, s.t === VELA ? e * 0.6 : e, e, NIVEL[s.n], 0, 0, some); }
  }
  navio(w, j, i, q, dt, tempo, eu, lider) {
    const g = this.gente[i], v = this.doNavio(i); if (g?.nome) g.nome.visible = false;
    if (!j.v) { v.afunda = 0; v.nasce.fill(0); return; } if (!v.afunda) { v.afunda = 1; v.c = j.fx; v.s = j.fz; v.e = 0.3; }
    const k = Math.min(1, dt * 14); v.c += (j.fx - v.c) * k; v.s += (j.fz - v.s) * k; const l = Math.hypot(v.c, v.s) || 1, c = v.c / l, s = v.s / l; v.e += (escala(j) - v.e) * Math.min(1, dt * 6); v.bate = Math.max(0, v.bate - dt * 3.5); const e = v.e, vel = Math.hypot(j.vx, j.vz) * 30;
    const cor = j.t === PIRATA ? tom("#6b3fa0") : j.t === BARCO ? tom("#ffd23d") : g.cor, cr = j.fx * j.rz - j.fz * j.rx, tx = Math.sin(tempo * 1.9 + i) * 0.03 + v.bate * Math.sin(tempo * 40) * 0.09, tz = Math.cos(tempo * 1.6 + i * 2) * 0.035 + Math.max(-1, Math.min(1, cr)) * 0.09, y = Math.sin(tempo * 2.1 + i) * 0.05, susto = j.es > w.passo && j.t !== BARCO && Math.floor(tempo * 9) % 2 ? 1.4 : 1;
    const L = (f, z, a = 0) => [q.x + (f * c - z * s) * e, (y + a + tx * f + tz * z) * e, q.z + (f * s + z * c) * e];
    // a água em volta: sombra, espuma do rastro e o anel de quem sou eu
    this.decal(SOMBRA, q.x + 0.25, q.z + 0.35, 2.7 * e, 1.6 * e, c, s, tom("#063a5e"), 0.5); if (i === eu) { this.decal(ANEL, q.x, q.z, 3 * e, 3 * e, 1, 0, cor, 0.95); if (soma(j, CANHAO)) { const r = 9.1 + e; this.decal(TRACO, q.x, q.z, r, r, Math.cos(tempo * 0.12), Math.sin(tempo * 0.12), BRANCO, 0.5); } }
    v.esp += vel * dt; if (v.esp > 0.75 && NIVEIS[this.nivel].es > this.espuma.length) { v.esp = 0; for (const z of [-0.7, 0.7]) { const r = L(-1.7, z); this.espuma.push({ x: r[0], z: r[2], r: 0.32 * e, v: 0.45, t: 0, d: j.im > 0 ? 1.6 : 1.1, k: ESPUMA }); } } if (j.c & 32 && j.t === MESA && Math.random() < 0.5) { const r = L(1.6, (Math.random() - 0.5) * 2); this.estoura(r[0], 0.1, r[2], BRANCO, 1, 2.4, 1); }
    this.jang.poe(q.x, y * e, q.z, c, s, e, e, e, cor, tx, tz, susto);
    for (let k = 0; k < 9; k++) {
      const t = j.pt[k]; if (t === NADA) { v.nasce[k] = 0; continue; } v.nasce[k] = Math.min(1, v.nasce[k] + dt * 3.2); const n = j.pn[k], b = v.nasce[k], pulo = b < 1 ? 1 + Math.sin(b * Math.PI) * 0.5 : 1, [f, z] = LUGARES[k], E = e * (0.92 + n * 0.13) * pulo * (0.3 + 0.7 * b), vida = j.pv[k] / vidaDe(t, n), fraca = vida < 0.45; let dc = c, ds = s;
      if (k > 6) { const m = z < 0 ? -1 : 1, r = L(0, m * 0.95); this.abas.poe(r[0], r[1], r[2], c * m, s * m, e, e, e, cor, tx * m, tz * m, susto); }
      if (t === CANHAO) { let a = v.cano[k]; if (!a) a = v.cano[k] = { c: k === 0 ? c : k === 6 ? -c : z < 0 ? s : z > 0 ? -s : c, s: k === 0 ? s : k === 6 ? -s : z < 0 ? -c : z > 0 ? c : s, r: 0 }; dc = a.c; ds = a.s; a.r = Math.max(0, a.r - dt * 5); }
      else if (t === CASCO || (t !== VELA && k > 1 && k !== 6)) { if (k > 1 && k !== 6) { const m = z < 0 ? 1 : -1; dc = s * m; ds = -c * m; } else if (k === 6) { dc = -c; ds = -s; } } else if (t !== VELA && k === 6) { dc = -c; ds = -s; }
      const treme = fraca ? Math.sin(tempo * 30 + k) * 0.05 : 0, r = L(f + treme, z, 0.38), rec = t === CANHAO && v.cano[k] ? v.cano[k].r * 0.35 * e : 0; if (fraca && Math.random() < dt * 5) this.estoura(r[0], r[1] + 0.4, r[2], "#59606e", 1, 0.7, 1.5, -2);
      this.pecas[t].poe(r[0] - dc * rec, r[1], r[2] - ds * rec, dc, ds, E, t === VELA ? E * 0.92 : E, E, t === VELA ? cor : NIVEL[n], tx * (dc * c + ds * s), 0, (fraca ? 0.6 : 1) * (susto > 1 ? 1.4 : 1)); if (t === VELA) { const o = L(f, z, 0.38); this.bolas.poe(o[0], o[1] + 2.25 * E, o[2], 1, 0, 0.36 * E, 0.36 * E, 0.36 * E, NIVEL[n]); }
      if (t === IMA && Math.random() < dt * 4) { const a = Math.random() * 6.28; this.espuma.push({ x: r[0] + Math.cos(a) * 0.4, z: r[2] + Math.sin(a) * 0.4, r: 1.4, v: -1.1, t: 0, d: 0.6, k: ANEL }); }
    }
    if (j.t === BARCO) for (const [f, z, a] of [[0.7, 0, 0.35], [-0.5, 0.35, 0.35], [-0.5, -0.45, 0.35], [0.1, 0, 1.05]]) { const r = L(f, z, a); this.caix.poe(r[0], r[1], r[2], c, s, 0.8 * e, 0.8 * e, 0.8 * e, tom("#e0a35e"), tx, tz, susto); }
    { const r = L(j.pt[1] === NADA ? -0.05 : -0.62, 0, 0.4), pula = Math.abs(Math.sin(tempo * 5 + i)) * 0.06; const oc = c * 0.45, os = 1 + s * 0.45, ol = Math.hypot(oc, os); /* o capitão olha para quem joga, com a cabeça puxada para o rumo */ this.capit.poe(r[0], r[1] + pula, r[2], oc / ol, os / ol, e * 1.1, e * 1.1, e * 1.1, j.t === PIRATA ? tom("#8a6bd8") : cor, -0.35, 0, susto); if (j.t === PIRATA) this.chap.poe(r[0], r[1] + pula, r[2], oc / ol, os / ol, e * 1.1, e * 1.1, e * 1.1, BRANCO, -0.35, 0); }
    const topo = (j.pt[1] === VELA ? 3.4 : 2) * e; if (i === lider) this.coro.poe(q.x, topo + 0.5 + Math.sin(tempo * 3) * 0.12, q.z, Math.cos(tempo), Math.sin(tempo), 1.1, 1.1, 1.1, BRANCO);
    if (g?.nome && i !== eu) { const a = this.dist * (this.palco ? 0.034 : 0.03); g.nome.visible = true; g.nome.position.set(q.x, topo + (i === lider ? 1.6 : 0.5), q.z); g.nome.scale.set(a * g.nome.razao, a, 1); }
    if (j.vi < 9 && i !== eu) { const f = j.vi / 18; this.decal(ANEL, q.x, q.z, 2.6 * e, 2.6 * e, 1, 0, tom("#ff5a4f"), 0.4 + (1 - f) * 0.4); }
    if (i === eu) this.guia(w, j, q, e, tempo);
  }
  /** Uma seta na água aponta o caixote mais perto, enquanto a pessoa ainda não pegou nenhum ou quando não há nenhum por perto. */
  guia(w, j, q, e, tempo) { let m = null, d = 1e9; for (const c of w.x) if (c.em <= w.passo) { const x = (c.x - q.x) ** 2 + (c.z - q.z) ** 2; if (x < d) { d = x; m = c; } } if (!m || (j.cx >= 2 && !j.fac && d < 64) || d < 9) return; d = Math.sqrt(d); const c = (m.x - q.x) / d, s = (m.z - q.z) / d, r = 3.5 * e + Math.sin(tempo * 6) * 0.2; this.decal(SETA, q.x + c * r, q.z + s * r, 0.75, 0.75, c, s, tom("#ffe45c"), 0.95); }
  acontecimento(w, p, tempo) {
    const A = w.ac; if (!A) return; const k = p - A.em;
    if (A.t === BALEIA && k > 30) { const f = p - w.passo, x = A.x + A.dx * 0.1 * f, z = A.z + A.dz * 0.1 * f, y = Math.sin(tempo * 1.3) * 0.25 - Math.max(0, (90 - k) / 60) * 2; this.decal(ESPUMA, x, z, 3.6, 3.6, 1, 0, BRANCO, 0.5); this.bal.poe(x, y, z, A.dx, A.dz, 1.25, 1.25, 1.25, BRANCO, Math.cos(tempo * 1.3) * 0.08); if (Math.random() < 0.3) { const a = Math.random() * 6.28; this.onda(x + Math.cos(a), z + Math.sin(a), 2); } }
    if (A.t === POLVO) {
      const sobe = Math.min(1, Math.max(0, (k - 20) / 50)), vai = Math.min(1, Math.max(0, (900 - k) / 30)), y = -3 + 3 * Math.min(sobe, vai) + Math.sin(tempo * 2) * 0.12; this.decal(ALVO, A.x, A.z, 3.4, 3.4, Math.cos(tempo * 0.5), Math.sin(tempo * 0.5), tom("#7a35a8"), 0.7); this.pol.poe(A.x, y, A.z, 1, 0, 1.15, 1.15, 1.15, BRANCO, Math.sin(tempo * 1.5) * 0.06);
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + tempo * 0.15, b = Math.sin(tempo * 2 + i) * 0.15; this.bracos.poe(A.x + Math.cos(a) * 2, y - 0.9, A.z + Math.sin(a) * 2, Math.cos(a), Math.sin(a), 0.7, 0.62, 0.7, BRANCO, b, 0); }
      for (const t of A.te) { const f = t[2] - p, c = Math.cos(t[0]), s = Math.sin(t[0]); if (f > 0) { this.decal(ALVO, t[0], t[1], 1.9, 1.9, Math.cos(tempo * 2), Math.sin(tempo * 2), tom("#ff5a4f"), 0.85); } const h = f > 0 ? Math.min(1, (34 - f) / 14) : Math.max(0, 1 + f / 14), cai = f > 6 ? 0 : f > 0 ? (6 - f) / 6 : 1; this.bracos.poe(t[0] - c * 1.9, -3 + 3 * h, t[1] - s * 1.9, c, s, 1.15, 1.25 - cai * 0.45, 1.15, BRANCO, 0, 0); }
    }
  }
  /** O canhão k do navio i atirou na direção (c, s). */
  atirou(i, k, c, s, x, z) { const v = this.doNavio(i); v.cano[k] = { c, s, r: 1 }; this.estoura(x + c * 0.9, 1, z + s * 0.9, "#f4f1ea", 3, 1.1, 1.3, -1); }
  voando(dt) { let q = 0; for (const p of this.poeira) { p.t += dt; if (p.t >= p.d) continue; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const e = p.e * 2 * (1 - p.t / p.d); this.bolas.poe(p.x, p.y, p.z, 1, 0, e, e, e, p.c); this.poeira[q++] = p; } this.poeira.length = q; }
  /** Onde o toque (em pontos da tela) bate na água. */
  mar(px, py) { const v = new T.Vector3((px / this.larg) * 2 - 1, 1 - (py / this.alto) * 2, 0.5).unproject(this.cam).sub(this.cam.position), k = -this.cam.position.y / v.y; return k > 0 ? [this.cam.position.x + v.x * k, this.cam.position.z + v.z * k] : null; }
  camera(w, pos, dt, eu) {
    const { cam, alvo } = this, vf = Math.tan((cam.fov * Math.PI) / 360), hf = vf * cam.aspect, ang = this.palco ? 1.12 : 1.02; let x = 0, z = 0, d;
    if (eu >= 0) { const j = w.j[eu], q = pos[eu], e = 0.85 + 0.15 * escala(j); d = Math.max((7.4 * e) / hf, (8.2 * e) / vf); if (j.v) { x = q.x + j.vx * 9; z = q.z + j.vz * 9 + 0.4; } else { x = alvo.x; z = alvo.z; d *= 1.15; } } else { const r = w.P.R + 2.5; d = Math.max(r / hf, (r * Math.sin(ang)) / vf) + r * Math.cos(ang) * 0.62; z = 2.6; }
    const f = this.pulou ? 1 : Math.min(1, dt * 6); alvo.x += (x - alvo.x) * f; alvo.z += (z - alvo.z) * f; this.dist += (d - this.dist) * (this.pulou ? 1 : Math.min(1, dt * 2)); this.pulou = false; this.tremor = Math.max(0, this.tremor - dt * 2.5); const t = this.tremor * 0.35, a = Math.random() * 6.28;
    cam.position.set(alvo.x + Math.cos(a) * t, Math.sin(ang) * this.dist, alvo.z + Math.cos(ang) * this.dist + Math.sin(a) * t); cam.lookAt(alvo.x, 0, alvo.z);
  }
  soltar() { this.turma([]); for (const b of this.bandos) b.solta(); this.agua.geometry.dispose(); this.agua.material.dispose(); this.mat.dispose(); this.matChao.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
