// O céu em 3D. Só desenha: recebe o céu do motor e mostra. Cópias da mesma malha para tudo o que se repete: umas 25 a 45 chamadas de desenho.
// A câmera nunca inclina para os lados: o horizonte fica sempre deitado, e isso é o que mais evita o enjoo.
import * as T from "../../comum/tres/three.min.js?v=4ee0696329";
import { acaso } from "./conta.js?v=4ee0696329";
import * as F from "./formas.js?v=4ee0696329";
import { arcoEm, cometa, COMETAS, coracao, CORACOES, POR_VOLTA, raioDoCeu } from "./motor.js?v=4ee0696329";

/** Do bom para o fraco: nitidez, papelzinho no ar, nuvens soltas. */
export const NIVEIS = [{ dpr: 2, po: 90, ar: 46, nuvens: 1 }, { dpr: 1.5, po: 60, ar: 34, nuvens: 1 }, { dpr: 1.1, po: 36, ar: 22, nuvens: 0.7 }, { dpr: 0.85, po: 20, ar: 12, nuvens: 0.45 }, { dpr: 0.65, po: 8, ar: 0, nuvens: 0.3 }];
const cor = (c) => new T.Color(c), cache = new Map(), tom = (c) => { let r = cache.get(c); if (!r) cache.set(c, r = cor(c)); return r; }, BRANCO = cor("#ffffff"), OURO = cor("#ffc928"), volta = (d) => d - Math.PI * 2 * Math.round(d / (Math.PI * 2));
const CORES = [
  { alto: "#3f9fe0", meio: "#ffe9c7", baixo: "#8fd0ec", faixas: ["#9fd6ee", "#7cc3e6", "#c9ecf5"], nuvem: "#eafaff", estrela: "#ffd45c", luz: ["#ffffff", "#9cc6df"], sol: "#fff3d8" },
  { alto: "#5a55b8", meio: "#ffc58a", baixo: "#e58f8b", faixas: ["#f0a08a", "#d9788a", "#ffc9a0"], nuvem: "#ffe3cf", estrela: "#fff0a8", luz: ["#fff2e4", "#b77a9c"], sol: "#ffe2b0" },
  { alto: "#1b1f55", meio: "#7f78d8", baixo: "#3a3a8c", faixas: ["#5a58b4", "#45459c", "#7d7ad0"], nuvem: "#b9b8f2", estrela: "#fff3b0", luz: ["#f1efff", "#6a66b8"], sol: "#dfe3ff" },
];
/** Muitas cópias da mesma malha: só o que foi posto neste quadro aparece. */
class Bando {
  constructor(geo, mat, max) { this.m = new T.InstancedMesh(geo, mat, max); this.m.setColorAt(0, BRANCO); this.m.frustumCulled = false; this.a = this.m.instanceMatrix.array; this.c = this.m.instanceColor.array; this.max = max; this.n = 0; }
  /** Frente em (a, b), tombo r, tamanhos por eixo. */
  poe(x, y, z, a, b, r, ex, ey, ez, c, k = 1) {
    if (this.n >= this.max) return; const o = this.n * 16, m = this.a, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), sr = Math.sin(r), cr = Math.cos(r), ux = -sb * sa, uy = cb, uz = -sb * ca;
    m[o] = (ca * cr + ux * sr) * ex; m[o + 1] = uy * sr * ex; m[o + 2] = (-sa * cr + uz * sr) * ex; m[o + 3] = 0; m[o + 4] = (ux * cr - ca * sr) * ey; m[o + 5] = uy * cr * ey; m[o + 6] = (uz * cr + sa * sr) * ey; m[o + 7] = 0; m[o + 8] = sa * cb * ez; m[o + 9] = sb * ez; m[o + 10] = ca * cb * ez; m[o + 11] = 0; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
    const q = this.n++ * 3; this.c[q] = c.r * k; this.c[q + 1] = c.g * k; this.c[q + 2] = c.b * k;
  }
  manda() { const { m, n } = this; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } this.n = 0; }
  solta() { this.m.geometry.dispose(); this.m.dispose(); }
}
const tinge = (m) => { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float tinta;").replace("#include <color_vertex>", "vColor = color;\n#ifdef USE_INSTANCING_COLOR\nvColor = mix(color, color * instanceColor.xyz, tinta);\n#endif"); }; return m; };

export class Cena {
  /** gente: [{ nome, cor }]. */
  constructor(tela, { palco = false, nivel = 0, cfg, gente }) {
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: "high-performance" }); Object.assign(this, { palco, nivel, cfg }); const q = (this.q = CORES[cfg.ceu]); this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 1, 0.5, 420); this.pulou = true; this.ca = 0; this.cb = 0; this.v = new T.Vector3(); this.olho = new T.Vector3(); this.para = new T.Vector3(); this.perto = 0;
    this.cena.fog = new T.Fog(cor(q.meio), palco ? 170 : 70, palco ? 480 : 210); this.cena.add(new T.HemisphereLight(q.luz[0], q.luz[1], 2)); const sol = new T.DirectionalLight(q.sol, 1.7); sol.position.set(-5, 9, 4); this.cena.add(sol);
    this.mat = tinge(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); this.liso = tinge(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); this.longe = new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide });
    this.ceu = new T.Mesh(new T.SphereGeometry(300, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: cor(q.alto) }, m: { value: cor(q.meio) }, b: { value: cor(q.baixo) } }, vertexShader: "varying float h; void main() { h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform vec3 a, m, b; varying float h; void main() { gl_FragColor = vec4(h > 0. ? mix(m, a, smoothstep(0., .62, h)) : mix(m, b, smoothstep(0., .25, -h)), 1.);\n#include <colorspace_fragment>\n }" })); this.ceu.renderOrder = -9; this.ceu.frustumCulled = false;
    this.volta = new T.Mesh(F.horizonte(q.faixas), this.longe); this.volta.frustumCulled = false; this.volta.renderOrder = -8; this.cena.add(this.ceu, this.volta);
    const n = cfg.n; this.naves = F.NAVES.map((f) => this.bando(f(), this.mat, n)); this.pipas = this.bando(F.pipa(), this.mat, n); this.bolas = this.bando(F.bolinha(), this.mat, 220); this.nuvens = this.bando(F.nuvem(), this.liso, 90); this.estrelas = this.bando(F.estrela(), this.liso, 60); this.coracoes = this.bando(F.coracao(), this.liso, 20); this.arcos = this.bando(F.arco(), this.mat, POR_VOLTA); this.cometas = this.bando(F.cometa(), this.mat, COMETAS); this.po = this.bando(F.papel([[[-0.5, 0, 0], [0.5, 0, 0], [0.5, 0, 1], 0], [[-0.5, 0, 0], [0.5, 0, 1], [-0.5, 0, 1], 0]], false), this.liso, 170);
    this.bandos = [...this.naves, this.pipas, this.bolas, this.nuvens, this.estrelas, this.coracoes, this.arcos, this.cometas, this.po];
    this.muro = new T.Mesh(new T.CylinderGeometry(1, 1, 60, 72, 1, true), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { olho: { value: this.olho }, t: { value: 0 }, c: { value: cor(q.estrela) }, r: { value: 1 } }, vertexShader: "varying vec3 p; varying vec2 u; void main() { vec4 w = modelMatrix * vec4(position, 1.); p = w.xyz; u = uv; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: "uniform vec3 olho, c; uniform float t, r; varying vec3 p; varying vec2 u; void main() { float d = distance(p, olho), k = smoothstep(26., 8., d); vec2 q = fract(vec2(u.x * floor(r * 1.6), u.y * 15. + t)) - .5; float s = step(abs(q.x) + abs(q.y) * .7, .2); gl_FragColor = vec4(mix(vec3(1.), c, .5), s * k * .75);\n#include <colorspace_fragment>\n }" })); this.muro.frustumCulled = false; this.muro.visible = cfg.modo !== "arcos"; this.cena.add(this.muro);
    const s = cfg.semente, R = cfg.raio + 22; this.soltas = Array.from({ length: 70 }, (_, i) => { const baixo = i < 44, a = acaso(s, 200, i, 1) * 6.2832, d = Math.sqrt(acaso(s, 200, i, 2)) * (baixo ? R + 30 : R); return [Math.sin(a) * d, baixo ? -23 - acaso(s, 200, i, 3) * 7 : -14 + acaso(s, 200, i, 3) * 40, Math.cos(a) * d, (baixo ? 4 : 1.8) + acaso(s, 200, i, 4) * (baixo ? 3.5 : 2)]; }); this.penduradas = Array.from({ length: 34 }, (_, i) => { const a = acaso(s, 201, i, 1) * 6.2832, d = Math.sqrt(acaso(s, 201, i, 2)) * R; return [Math.sin(a) * d, 19 + acaso(s, 201, i, 3) * 20, Math.cos(a) * d, 0.8 + acaso(s, 201, i, 4) * 1.1]; });
    this.ar = Array.from({ length: 46 }, () => [Math.random() * 30, Math.random() * 20, Math.random() * 30]); this.poeira = [];
    this.gente = gente.map((g) => ({ cor: cor(g.cor), nome: g.nome ? this.placa(g.nome) : null, r: 0, passo: Math.random() * 6, pop: 0, leva: 0 })); this.medir(tela.clientWidth || 300, tela.clientHeight || 300);
  }
  bando(g, m, max) { const b = new Bando(g, m, max); this.cena.add(b.m); return b; }
  /** Todos os planetas numa malha só. */
  planetas(M) { if (!M.planetas.length) return; this.planeta = new T.Mesh(F.massa((m) => { for (const p of M.planetas) F.planeta(m, p.x, p.y, p.z, p.r * 0.97, p.v); }), this.mat); this.planeta.frustumCulled = false; this.cena.add(this.planeta); }
  placa(nome) { const c = document.createElement("canvas"); let x = c.getContext("2d"); const f = "800 44px Baloo, sans-serif"; x.font = f; c.width = Math.ceil(x.measureText(nome).width) + 28; c.height = 62; x = c.getContext("2d"); x.font = f; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 11; x.strokeStyle = "#1c2850"; x.strokeText(nome, c.width / 2, 34); x.fillStyle = "#fff"; x.fillText(nome, c.width / 2, 34); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); s.razao = c.width / c.height; s.renderOrder = 9; s.visible = false; this.cena.add(s); return s; }
  medir(l, a) { this.larg = Math.max(2, l); this.alto = Math.max(2, a); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr)); this.r.setSize(this.larg, this.alto, false); const p = this.larg / this.alto; this.cam.aspect = p; this.cam.fov = this.palco ? 46 : p < 1 ? 74 : 56; this.cam.updateProjectionMatrix(); this.pulou = true; }
  baixar() { if (this.nivel >= NIVEIS.length - 1) return false; this.nivel++; this.medir(this.larg, this.alto); return true; }
  estoura(x, y, z, c, n, forca = 6, tam = 0.4) { const max = NIVEIS[this.nivel].po; c = typeof c === "string" ? tom(c) : c; for (let i = 0; i < n && this.poeira.length < max; i++) { const a = Math.random() * 6.28, b = Math.random() * 2 - 1, v = forca * (0.4 + Math.random() * 0.6), h = Math.sqrt(1 - b * b); this.poeira.push({ x, y, z, vx: Math.cos(a) * h * v, vy: b * v + 1, vz: Math.sin(a) * h * v, t: 0, d: 0.5 + Math.random() * 0.5, c, e: tam * (0.6 + Math.random() * 0.8), g: Math.random() * 6 }); } }
  /** Onde um lugar do céu aparece na tela: { x, y } em pontos, `frente`, e a direção para quem está fora da tela. */
  tela(x, y, z) { const v = this.v.set(x, y, z).applyMatrix4(this.cam.matrixWorldInverse), frente = v.z < -0.5, l = Math.hypot(v.x, v.y) || 1, dx = v.x / l, dy = -v.y / l; if (!frente) return { frente, x: 0, y: 0, dx, dy, d: v.length() }; const d = v.length(); v.applyMatrix4(this.cam.projectionMatrix); return { frente: true, x: ((v.x + 1) / 2) * this.larg, y: ((1 - v.y) / 2) * this.alto, dx, dy, d }; }

  /** Um quadro. pos: onde cada um aparece; dt em segundos; eu: o meu número (-1 na TV). */
  quadro({ w, pos, fracao = 1, dt, tempo, eu }) {
    dt = Math.min(0.1, dt); if (!this.pronto) { this.pronto = true; this.planetas(w.M); } this.camera(w, pos, dt, eu);
    this.pilotos(w, pos, dt, tempo, eu); this.voam(w, fracao, eu); this.cenario(w, tempo, eu); this.papelzinho(dt, tempo, pos[eu]);
    for (const b of this.bandos) b.manda(); this.r.render(this.cena, this.cam); this.chamadas = this.r.info.render.calls;
  }
  camera(w, pos, dt, eu) {
    const { cam } = this; if (eu < 0) { // a TV olha o céu inteiro, de cima e de lado
      const R = raioDoCeu(w) * (this.cfg.modo === "arcos" ? 0.86 : 1) + 2, vf = Math.tan((cam.fov * Math.PI) / 360), d = Math.max(R / (vf * cam.aspect), (R * 0.78) / vf) + R * 0.22; this.dist = this.pulou ? d : this.dist + (d - this.dist) * Math.min(1, dt); this.pulou = false; cam.position.set(0, Math.sin(0.78) * this.dist, -Math.cos(0.78) * this.dist); cam.lookAt(0, -3, 0); this.olho.copy(cam.position); this.ceu.position.copy(cam.position); this.volta.position.set(0, -40, 0); cam.updateMatrixWorld(); return;
    }
    const p = pos[eu], j = w.j[eu], k = this.pulou ? 1 : 1 - Math.exp(-dt * 6.5), empe = this.larg < this.alto, D = (empe ? 9 : 7.6), H = empe ? 2.7 : 2.3; if (this.eraVivo === 0 && j.vivo !== 0) this.pulou = true; this.eraVivo = j.vivo; const q = this.pulou ? 1 : k;
    if (j.vivo !== 0) { this.ca += volta(p.a - this.ca) * q; this.cb += (p.b * 0.7 - this.cb) * q; const v = Math.max(0, (j.v - 12) * 0.09); this.rec = this.pulou ? v : (this.rec ?? 0) + (v - (this.rec ?? 0)) * Math.min(1, dt * 3); const f = Math.cos(this.cb), d = D + this.rec; this.olho.set(p.x - Math.sin(this.ca) * f * d, p.y - Math.sin(this.cb) * d + H, p.z - Math.cos(this.ca) * f * d); this.para.set(p.x + Math.sin(this.ca) * f * 9, p.y + Math.sin(this.cb) * 9 + (empe ? 0.4 : 0.8), p.z + Math.cos(this.ca) * f * 9); } else this.para.lerp(this.v.set(p.x, p.y, p.z), Math.min(1, dt * 2)); // caiu: a câmera fica parada e olha a bolinha descer
    this.pulou = false; cam.position.copy(this.olho); cam.lookAt(this.para); cam.updateMatrixWorld(); this.ceu.position.copy(this.olho); this.volta.position.set(this.olho.x, this.olho.y * 0.6, this.olho.z);
  }
  pilotos(w, pos, dt, tempo, eu) {
    const p = w.passo, E = this.palco ? 3.1 : 1.35;
    for (const [i, g] of this.gente.entries()) {
      const j = w.j[i], q = pos[i]; if (g.nome) g.nome.visible = false; if (!j || j.vivo === 3) continue; const alvo = Math.max(-0.75, Math.min(0.75, -j.g * 0.42)); g.r += (alvo - g.r) * Math.min(1, dt * 8); g.pop = Math.max(0, g.pop - dt * 2); g.leva = Math.max(0, g.leva - dt * 5);
      if (i !== eu && !this.palco && this.colado(q.x, q.y, q.z, 7.2)) continue; // quem vem atrás de mim não tampa a câmera
      if (j.vivo === 0) { const t = tempo * 7; this.bolas.poe(q.x, q.y, q.z, t, t * 0.7, 0, E * 0.62, E * 0.62, E * 0.62, g.cor); if (Math.random() < 0.3) this.estoura(q.x, q.y, q.z, g.cor, 1, 1.5, 0.35); continue; }
      if (j.vivo === 2) { this.pipas.poe(q.x, q.y + Math.sin(tempo * 3 + i) * 0.15, q.z, q.a, q.b - 0.5, g.r + Math.sin(tempo * 2.4 + i) * 0.12, E, E, E, g.cor, 1); if (g.nome && i !== eu) this.nome(g, q, 2.2); continue; }
      g.passo += dt * (j.corre ? 15 : 9); const bate = j.n >= 3 ? 1 + 0.7 * Math.sin(g.passo) : 1, tonto = j.tonto > p, e = E * (1 + 0.35 * Math.sin(g.pop * Math.PI)), pisca = j.prot > p ? 0.75 + 0.35 * Math.sin(tempo * 14) : 1 + g.leva * 0.8, r = g.r + (tonto ? tempo * 11 : 0);
      this.naves[j.n].poe(q.x, q.y, q.z, q.a, q.b, r, e, e * bate, e, g.cor, pisca);
      const rapido = j.corre || j.arco > p; if (rapido && this.nivel < 4 && Math.random() < 0.5) { const s = Math.sin(q.a), c = Math.cos(q.a), l = Math.random() < 0.5 ? 0.9 : -0.9; this.poeira.length < NIVEIS[this.nivel].po && this.poeira.push({ x: q.x - s * 1.6 + c * l, y: q.y, z: q.z - c * 1.6 - s * l, vx: 0, vy: 0, vz: 0, t: 0, d: 0.45, c: j.arco > p ? OURO : BRANCO, e: 0.3, g: q.a, reto: 1 }); }
      if (j.lento > p && Math.random() < 0.2) this.estoura(q.x, q.y, q.z, "#ff8fd0", 1, 2, 0.3);
      if (g.nome && i !== eu) this.nome(g, q, 1.8);
    }
  }
  colado(x, y, z, d) { const o = this.olho, a = x - o.x, b = y - o.y, c = z - o.z; return a * a + b * b + c * c < d * d; }
  /** A câmera está encostando no aro? Então ele some por um instante. */
  noAro(a) { const o = this.olho, x = o.x - a.x, y = o.y - a.y, z = o.z - a.z, s = x * a.nx + y * a.ny + z * a.nz, r = Math.sqrt(Math.max(0, x * x + y * y + z * z - s * s)); return !this.palco && Math.hypot(s, r - 4.6) < 4.3; }
  nome(g, q, sobe) { const d = Math.hypot(q.x - this.olho.x, q.y - this.olho.y, q.z - this.olho.z); if (d > 75 && !this.palco) return; const e = d * Math.tan((this.cam.fov * Math.PI) / 360) * 2 * ((this.palco ? 26 : 19) / this.alto), n = g.nome; n.visible = true; n.position.set(q.x, q.y + sobe * (this.palco ? 1.7 : 1) + e * 0.6, q.z); n.scale.set(e * n.razao, e, 1); }
  voam(w, fracao, eu) { const f = (fracao - 1) / 30, e = this.palco ? 0.6 : 0.27; for (const t of w.t) { const g = this.gente[t[6]]; if (!this.palco && this.colado(t[0], t[1], t[2], 3.5)) continue; if (t[9]) this.po.poe(t[0] + t[3] * f, t[1] + t[4] * f, t[2] + t[5] * f, t[8] + t[0], t[1], 0, 0.6, 0.6, 0.6, tom("#ff8fd0")); else this.bolas.poe(t[0] + t[3] * f, t[1] + t[4] * f, t[2] + t[5] * f, t[0], t[1], 0, e, e, e, t[6] === eu ? BRANCO : g.cor); } }
  cenario(w, tempo, eu) {
    const p = w.passo, o = this.olho, N = NIVEIS[this.nivel], corrida = this.cfg.modo === "arcos", vira = (x, z) => Math.atan2(o.x - x, o.z - z), s = this.palco ? 1.7 : 1; const nuv = tom(this.q.nuvem);
    for (let i = 0; i < this.soltas.length * N.nuvens; i++) { const n = this.soltas[(i * 27) % 70]; if (this.palco ? n[1] > -20 : this.colado(n[0], n[1], n[2], n[3] * 2 + 3)) continue; this.nuvens.poe(n[0], n[1], n[2], this.palco ? Math.PI : vira(n[0], n[2]), this.palco ? 0.7 : 0, 0, n[3], n[3], n[3], nuv); }
    if (!this.palco) for (const n of this.penduradas) this.estrelas.poe(n[0], n[1] + Math.sin(tempo * 0.8 + n[0]) * 0.3, n[2], vira(n[0], n[2]) + Math.sin(tempo * 0.6 + n[2]) * 0.5, 0, 0, n[3], n[3], 1, tom(this.q.estrela));
    const secou = w.cfg.dura && p >= w.cfg.dura, c = tom("#ff4f6d"), bate = 1 + 0.12 * Math.sin(tempo * 6); if (!secou) for (let k = 0; k < CORACOES; k++) if (w.cv[k] <= p) { const h = coracao(w, k); this.coracoes.poe(h.x, h.y, h.z, vira(h.x, h.z), 0, 0, bate * s, bate * s, 1, c); } for (const q of w.q) this.coracoes.poe(q[0], q[1], q[2], vira(q[0], q[2]), 0, 0, bate * 0.85 * s, bate * 0.85 * s, 1, c);
    if (corrida) { const na = eu >= 0 ? w.j[eu].na : -1, fim = w.cfg.arcos; for (let i = 0; i < POR_VOLTA; i++) { const a = w.M.arcos[i], falta = na < 0 ? 9 : (i - (na % POR_VOLTA) + POR_VOLTA) % POR_VOLTA, tem = na < 0 || na + falta < fim, e = falta === 0 ? 1.08 + 0.06 * Math.sin(tempo * 8) : 1; if (!tem || this.noAro(a)) continue; this.arcos.poe(a.x, a.y, a.z, Math.atan2(a.nx, a.nz), Math.asin(a.ny), 0, e, e, e, falta === 0 && na >= 0 ? OURO : falta === 1 ? tom("#ffa24a") : tom("#7fc4ff"), falta < 2 ? 1 : 0.9); } }
    else for (let i = 0; i < w.M.arcos.length; i++) { const a = arcoEm(w, i); if (!this.noAro(a)) this.arcos.poe(a.x, a.y, a.z, Math.atan2(a.nx, a.nz), 0, tempo * 0.4, 1, 1, 1, tom("#4fd0e0")); }
    for (let k = 0; k < COMETAS; k++) { const q = cometa(w, k); if (q) this.cometas.poe(q.x, q.y, q.z, Math.atan2(q.dx, q.dz), 0, Math.sin(tempo * 3) * 0.2, 1.1 * s, 1.1 * s, 1.1 * s, BRANCO); }
    if (this.muro.visible) { const R = raioDoCeu(w); this.muro.scale.set(R, 1, R); this.muro.material.uniforms.t.value = tempo * 0.6; this.muro.material.uniforms.r.value = this.cfg.raio; }
  }
  /** Pedacinhos de papel: os que estouram e os que ficam parados no ar, para dar para sentir a velocidade. */
  papelzinho(dt, tempo, eu) {
    for (let i = this.poeira.length - 1; i >= 0; i--) { const q = this.poeira[i]; q.t += dt; if (q.t >= q.d) { this.poeira.splice(i, 1); continue; } if (!q.reto) { q.vx *= 1 - dt * 2.5; q.vz *= 1 - dt * 2.5; q.vy -= 5 * dt; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const e = q.e * (1 - (q.t / q.d) * 0.7); q.reto ? this.po.poe(q.x, q.y, q.z, q.g, 0, 0, 0.12, 1, 1.3 * (1 - q.t / q.d), q.c) : this.po.poe(q.x, q.y, q.z, q.g + q.t * 7, q.t * 9, q.g, e, e, e, q.c); }
    if (!eu || this.palco) return; const o = this.olho, g = (v, c, L) => c + ((((v - c) % L) + L) % L) - L / 2; for (let i = 0; i < NIVEIS[this.nivel].ar; i++) { const f = this.ar[i]; this.po.poe(g(f[0], o.x, 30), g(f[1] - tempo * 0.4, o.y, 20), g(f[2], o.z, 30), tempo * 0.8 + i, i + tempo, 0, 0.13, 0.13, 0.13, BRANCO); }
  }
  soltar() { for (const g of this.gente) if (g.nome) { g.nome.material.map.dispose(); g.nome.material.dispose(); } for (const b of this.bandos) b.solta(); for (const m of [this.ceu, this.volta, this.planeta, this.muro]) m?.geometry.dispose(); for (const m of [this.mat, this.liso, this.longe, this.ceu.material, this.muro.material]) m.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
