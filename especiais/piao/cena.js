// O palco em 3D da Guerra de Piões. Só desenha: recebe a arena do motor e mostra. Uma malha por tipo de pião, repetida quantas vezes for preciso.
import * as T from "../../comum/tres/three.min.js?v=02de06fb7f";
import { enfeites, formaDaFieira, formaDaGude, formaDaMola, formaDoPiao } from "./modelos.js?v=02de06fb7f";
import { ANEIS, AVISO, CAINDO, FORA, GIRANDO, GUDE, longe, pinos, raio, RP, TOMBADO, UMA } from "./motor.js?v=02de06fb7f";
import { PIOES } from "./pioes.js?v=02de06fb7f";

/** Do bom para o fraco: nitidez, enfeites em volta, quantas faíscas. */
export const NIVEIS = [{ dpr: 2, volta: true, po: 130 }, { dpr: 1.5, volta: true, po: 90 }, { dpr: 1.1, volta: true, po: 60 }, { dpr: 0.85, volta: false, po: 36 }, { dpr: 0.65, volta: false, po: 20 }];
const cores = new Map(), tom = (c) => { let r = cores.get(c); if (!r) cores.set(c, r = new T.Color(c)); return r; }, BRANCO = tom("#ffffff");
const M = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), CIMA = new T.Vector3(0, 1, 0), N = new T.Vector3(), CAL = matchMedia("(prefers-reduced-motion: reduce)");
export const SOMBRA = 0, GIRO = 1, ONDA = 2, SETA = 3, BRILHO = 4;

/** Muitas cópias da mesma malha: só o que foi posto neste quadro aparece. */
class Bando {
  constructor(geo, mat, max, ordem) { this.m = new T.InstancedMesh(geo, mat, max); this.m.setColorAt(0, BRANCO); this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.m.frustumCulled = false; this.m.renderOrder = ordem; this.max = max; this.n = 0; }
  poe(m, cor, k = 1) { if (this.n >= this.max) return -1; const i = this.n++; m.toArray(this.m.instanceMatrix.array, i * 16); const c = this.m.instanceColor.array; c[i * 3] = cor.r * k; c[i * 3 + 1] = cor.g * k; c[i * 3 + 2] = cor.b * k; return i; }
  manda() { const { m, n } = this; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } this.n = 0; }
  solta() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.dispose(); }
}

/** A altura do chão em cada ponto (só para os olhos) e a ladeira ali. O desenho e a força contam a mesma história. */
const L = { y: 0, gx: 0, gz: 0 };
function chao(w, x, z) { const A = w.A, k = A.puxa > 0 ? 0.026 : A.puxa < 0 ? -0.02 : 0; L.y = k * (x * x + z * z); L.gx = 2 * k * x; L.gz = 2 * k * z; if (A.inclina) { L.gx -= w.ti[0] * 0.75; L.gz -= w.ti[1] * 0.75; L.y += x * L.gx + z * L.gz; } return L; }

/** Um anel do chão, de `a` até `b` (em partes do raio). */
function anel(A, R, k, b, a) {
  const n = 96, pos = [], cor = [], raios = [], fino = 0.34 / R, passos = A.puxa ? 4 : 1, U = []; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2, x = Math.cos(t), z = Math.sin(t), g = longe(A, x, z); U.push([(x / g) * R, (z / g) * R]); }
  for (let i = 0; i <= passos; i++) raios.push(a + ((b - fino - a) * i) / passos); raios.push(b - 0.03 / R);
  const c = A.cor.map((v) => new T.Color(v)), lado = new T.Color(A.lado), pt = (i, r, dy = 0) => { const x = U[i][0] * r, z = U[i][1] * r, h = A.puxa > 0 ? 0.026 : A.puxa < 0 ? -0.02 : 0; return [x, h * (x * x + z * z) + dy, z]; };
  const quad = (p, q, r, s, C, v = 1) => { for (const t of [p, q, r, p, r, s]) { pos.push(...t); cor.push(C.r * v, C.g * v, C.b * v); } };
  for (let i = 0; i < n; i++) {
    const v = 0.97 + 0.06 * (((i * 31 + k * 17) % 9) / 9), xadrez = c[((i >> 2) + k) % 2];
    for (let r = 0; r < raios.length - 1; r++) quad(pt(i, raios[r]), pt(i + 1, raios[r]), pt(i + 1, raios[r + 1]), pt(i, raios[r + 1]), r === raios.length - 2 ? c[2] : xadrez, v);
    const f = raios.at(-1); quad(pt(i, f), pt(i + 1, f), pt(i + 1, f * 0.985, -0.9), pt(i, f * 0.985, -0.9), lado, v); if (a > 0) quad(pt(i + 1, a), pt(i, a), pt(i, a * 1.02, -0.9), pt(i + 1, a * 1.02, -0.9), lado, v * 0.9);
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(cor, 3)); g.computeVertexNormals(); return g;
}

export class Cena {
  constructor(tela, { palco = false, nivel = 0 } = {}) {
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: "high-performance" }); Object.assign(this, { tela, palco, nivel, cena: new T.Scene(), cam: new T.PerspectiveCamera(46, 1, 0.5, 260), alvo: new T.Vector3(), dist: 14, pulou: true, treme: 0, w: null, gente: [], faiscas: [], ondas: [], pisos: [], tipos: new Map(), molas: [] });
    this.cena.add(new T.HemisphereLight(0xffffff, 0xb8a8c8, 1.75)); const sol = new T.DirectionalLight(0xfff2dc, 2); sol.position.set(-6, 12, 5); this.cena.add(sol);
    // a massinha: só a peça marcada pega a cor da pessoa
    this.mat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 34, specular: 0x3a3a44 }); this.mat.onBeforeCompile = (s) => { s.vertexShader = "attribute vec2 modo;\n" + s.vertexShader.replace("#include <color_vertex>", "vColor = color * mix(vec3(1.), instanceColor, modo.x);"); };
    this.matVolta = new T.MeshLambertMaterial({ vertexColors: true }); this.matFaisca = new T.MeshBasicMaterial();
    // tudo o que é pintado no chão: sombra, anel do giro, onda da pancada, seta da mira e brilho. Vem depois do chão e antes dos piões, sem brigar com a ladeira.
    this.matFig = new T.ShaderMaterial({ depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: "attribute vec2 dado; varying vec2 vU; varying vec3 vC; varying vec2 vD; void main() { vU = uv * 2. - 1.; vC = instanceColor; vD = dado; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }",
      fragmentShader: `varying vec2 vU; varying vec3 vC; varying vec2 vD;
        void main() { float r = length(vU), a = 0.; vec3 c = vC; float k = vD.x, v = vD.y, e = fwidth(r) * 1.2;
          if (k < .5) { a = smoothstep(1., .25, r) * .5 * v; c = vec3(.05, .03, .12); }
          else if (k < 1.5) { float t = atan(vU.x, vU.y) / 6.28318; t = t < 0. ? t + 1. : t; float m = smoothstep(1., 1. - e, r) * smoothstep(.74, .74 + e, r), d = smoothstep(.96, .96 - e, r) * smoothstep(.79, .79 + e, r) * step(t, v); a = m * .55; c = mix(vec3(.07, .05, .16), vC, d); a = mix(a, 1., d * m); }
          else if (k < 2.5) { a = smoothstep(1., .93, r) * smoothstep(.62, .9, r) * v; }
          else if (k < 3.5) { float L = v, x = (vU.x + 1.) * .5 * L, y = abs(vU.y) * .5, h = L - .85, w = x < h ? .17 : .5 * (L - x) / .85; float s = w - y; a = smoothstep(0., .03, s) * smoothstep(0., .5, x); c = mix(vec3(1.), vC, smoothstep(.05, .08, s)); a *= .92; }
          else { a = smoothstep(1., 0., r) * v; }
          if (a < .01) discard; gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }` });
    const chato = new T.PlaneGeometry(1, 1); chato.rotateX(-Math.PI / 2); this.figs = this.bando(chato, this.matFig, 160, 1); this.dado = new T.InstancedBufferAttribute(new Float32Array(320), 2).setUsage(T.DynamicDrawUsage); chato.setAttribute("dado", this.dado);
    this.fieiras = this.bando(formaDaFieira(), this.mat, 8, 2); this.gudes = this.bando(formaDaGude(), this.mat, 16, 2); this.pinos = this.bando(formaDaMola(), this.mat, 6, 2); this.po = this.bando(new T.OctahedronGeometry(0.1), this.matFaisca, 140, 3);
    const bico = new T.CircleGeometry(0.36, 3, -Math.PI / 2); this.marca = new T.Mesh(bico, new T.MeshBasicMaterial({ color: 0xffffff })); this.marca.renderOrder = 4; this.marca.visible = false; this.cena.add(this.marca);
    const ceu = new T.SphereGeometry(120, 24, 14); ceu.setAttribute("color", new T.BufferAttribute(new Float32Array(ceu.attributes.position.count * 3), 3)); this.ceu = new T.Mesh(ceu, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, depthWrite: false })); this.ceu.renderOrder = -9; this.ceu.frustumCulled = false; this.cena.add(this.ceu);
    this.medir(tela.clientWidth || 300, tela.clientHeight || 300);
  }
  bando(g, m, max, ordem) { const b = new Bando(g, m, max, ordem); this.cena.add(b.m); return b; }
  tipo(k) { let b = this.tipos.get(k); if (!b) this.tipos.set(k, b = this.bando(formaDoPiao(k), this.mat, 16, 2)); return b; }
  medir(l, a) { this.larg = Math.max(2, l); this.alto = Math.max(2, a); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr)); this.r.setSize(this.larg, this.alto, false); this.cam.aspect = this.larg / this.alto; this.cam.updateProjectionMatrix(); this.pulou = true; }
  baixar() { if (this.nivel >= NIVEIS.length - 1) return false; this.nivel++; this.medir(this.larg, this.alto); if (this.volta) this.volta.visible = NIVEIS[this.nivel].volta; return true; }
  /** O retrato de um pião, para a tela de escolha: desenha aqui e copia para o quadradinho. */
  retrato(k, cor, c) {
    const lado = c.width, cena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 20), g = formaDoPiao(k), m = new T.InstancedMesh(g, this.mat, 1); m.setMatrixAt(0, M.identity()); m.setColorAt(0, tom(cor)); cena.add(m, new T.HemisphereLight(0xffffff, 0xb8a8c8, 1.9)); const s = new T.DirectionalLight(0xfff2dc, 2); s.position.set(-3, 5, 4); cena.add(s);
    cam.position.set(0, 1 + g.alto * 0.95, 4.9); cam.lookAt(0, g.alto * 0.48, 0); const pr = this.r.getPixelRatio(), f = Math.min(lado, this.larg * pr, this.alto * pr); this.r.setPixelRatio(1); this.r.setSize(f, f, false); this.r.setClearColor(0, 0); this.r.render(cena, cam);
    const x = c.getContext("2d"); x.clearRect(0, 0, lado, lado); x.drawImage(this.r.domElement, 0, 0, f, f, 0, 0, lado, lado); g.dispose(); m.dispose(); this.medir(this.larg, this.alto);
  }
  /** Quem joga: a cor de cada um, e o nome de quem é pessoa. */
  turma(gente) {
    for (const g of this.gente) if (g.nome) { this.cena.remove(g.nome); g.nome.material.map.dispose(); g.nome.material.dispose(); }
    this.gente = gente.map((g, i) => {
      let nome = null;
      if (g.nome) { const c = document.createElement("canvas"); let x = c.getContext("2d"); const f = "800 44px Baloo, sans-serif"; x.font = f; c.width = Math.ceil(x.measureText(g.nome).width) + 28; c.height = 62; x = c.getContext("2d"); x.font = f; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 11; x.strokeStyle = "#1a1433"; x.strokeText(g.nome, c.width / 2, 34); x.fillStyle = "#fff"; x.fillText(g.nome, c.width / 2, 34); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; nome = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); nome.razao = c.width / c.height; nome.renderOrder = 9; this.cena.add(nome); }
      return { cor: tom(g.cor), nome, giro: i, tx: 0, tz: 0, esc: 0, amassa: 0, vAm: 0, brilho: 0, tomba: 0, gx: 0, rola: new T.Quaternion() };
    });
  }
  arena(w) {
    this.w = w; const A = w.A; for (const p of this.pisos) { this.cena.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); }
    this.pisos = ANEIS.map((b, k) => { const m = new T.Mesh(anel(A, w.R, k, b, ANEIS[k + 1] ?? A.buraco), new T.MeshLambertMaterial({ vertexColors: true })); m.matrixAutoUpdate = false; m.frustumCulled = false; this.cena.add(m); return { m, caiu: 0 }; });
    if (this.volta) { this.cena.remove(this.volta); this.volta.geometry.dispose(); } const g = enfeites(w.cfg.arena, w.R); this.volta = new T.Mesh(g, this.matVolta); this.volta.scale.setScalar(g.escala); this.volta.position.y = g.pe; this.volta.frustumCulled = false; this.volta.visible = NIVEIS[this.nivel].volta; this.cena.add(this.volta);
    const [alto, baixo] = A.ceu.map(tom), p = this.ceu.geometry.attributes.position, c = this.ceu.geometry.attributes.color; for (let i = 0; i < p.count; i++) { const f = Math.max(0, Math.min(1, p.getY(i) / 120 + 1)); c.setXYZ(i, alto.r + (baixo.r - alto.r) * f * 0.75, alto.g + (baixo.g - alto.g) * f * 0.75, alto.b + (baixo.b - alto.b) * f * 0.75); } c.needsUpdate = true;
    this.faiscas = []; this.ondas = []; this.molas = pinos(w).map(() => 0); this.pulou = true; this.treme = 0; for (const x of this.gente) Object.assign(x, { esc: 0, tomba: 0, tx: 0, tz: 0, brilho: 0, amassa: 0 });
  }
  /** Um desenho no chão, deitado na ladeira. (c, s): para onde aponta. */
  figura(tipo, valor, x, z, ex, ez, cor = BRANCO, c = 1, s = 0, dy = 0) { const l = chao(this.w, x, z), a = M.elements; a[0] = c * ex; a[1] = (l.gx * c + l.gz * s) * ex; a[2] = s * ex; a[3] = 0; a[4] = 0; a[5] = 1; a[6] = 0; a[7] = 0; a[8] = -s * ez; a[9] = (l.gz * c - l.gx * s) * ez; a[10] = c * ez; a[11] = 0; a[12] = x; a[13] = l.y + 0.02 + dy; a[14] = z; a[15] = 1; const i = this.figs.poe(M, cor); if (i >= 0) { this.dado.array[i * 2] = tipo; this.dado.array[i * 2 + 1] = valor; } }
  /** Faíscas: riscos que voam da pancada. */
  estoura(x, z, cor, n, forca = 4, tam = 1, dx = 0, dz = 0, y = 0.5) { const max = NIVEIS[this.nivel].po, y0 = chao(this.w, x, z).y + y; for (let i = 0; i < n && this.faiscas.length < max; i++) { const a = Math.random() * 6.28, v = forca * (0.35 + Math.random() * 0.75); this.faiscas.push({ x, y: y0, z, vx: Math.cos(a) * v + dx, vy: forca * (0.3 + Math.random() * 0.8), vz: Math.sin(a) * v + dz, t: 0, d: 0.28 + Math.random() * 0.34, c: cor, e: tam * (0.6 + Math.random() * 0.8) }); } }
  onda(x, z, tam, cor = BRANCO, d = 0.3) { if (this.ondas.length < 14) this.ondas.push({ x, z, tam, cor, t: 0, d }); }
  /** A pancada: f de 0 a 1. perto: 1 se foi comigo. */
  pancada(e, w, f, comigo) {
    const cor = this.gente[e.por]?.cor ?? BRANCO, V = this.gente[e.i], B = this.gente[e.por]; this.estoura(e.x, e.z, tom("#ffe45c"), 4 + Math.round(f * 14), 3 + f * 7, 0.8 + f * 0.8); if (f > 0.35) this.estoura(e.x, e.z, tom("#ffffff"), Math.round(f * 8), 5 + f * 8, 1); if (f > 0.5) this.estoura(e.x, e.z, cor, 6, 4 + f * 4, 1.4);
    this.onda(e.x, e.z, 1.2 + f * 3.2, f > 0.5 ? tom("#fff2a0") : BRANCO, 0.22 + f * 0.16); if (V) { V.vAm -= 3 + f * 9; V.brilho = 0.12 + f * 0.1; } if (B) B.vAm -= 2 + f * 4; if (comigo && !CAL.matches) this.treme = Math.max(this.treme, 0.05 + f * 0.27); else if (this.palco && f > 0.6 && !CAL.matches) this.treme = Math.max(this.treme, f * 0.12);
  }

  /** Um quadro. pos: onde cada um aparece; dt em segundos; eu: o meu número (-1 na TV); mira: { a, f } enquanto o dedo puxa. */
  quadro({ w, pos, frac, dt, tempo, eu, mira = null, mostrando = false }) {
    if (!this.w || w.cfg !== this.w.cfg) this.arena(w); this.w = w; dt = Math.min(0.1, dt); const p = w.passo - 1 + frac;
    this.chaoTodo(w, p, dt, tempo); this.coisas(w, tempo, dt, eu); this.piaoTodos(w, pos, dt, tempo, eu, mira, mostrando); this.voando(dt);
    this.dado.needsUpdate = true; for (const b of [this.figs, this.fieiras, this.gudes, this.pinos, this.po, ...this.tipos.values()]) b.manda(); this.camera(w, pos, dt, eu, mostrando, tempo); this.r.render(this.cena, this.cam);
  }
  chaoTodo(w, p, dt, tempo) {
    const gira = w.A.gira * p / 30, c = Math.cos(gira), s = Math.sin(gira), gx = w.A.inclina ? -w.ti[0] * 0.75 : 0, gz = w.A.inclina ? -w.ti[1] * 0.75 : 0;
    this.pisos.forEach((q, k) => {
      const foi = k < 4 && w.an > k; q.caiu = foi ? q.caiu + dt : 0; q.m.visible = q.caiu < 1.1; if (!q.m.visible) return; const falta = k < 4 && k === w.an && w.q.length ? w.q[k + 1] - w.passo : 1e9, avisa = falta <= AVISO, y = foi ? -14 * q.caiu * q.caiu : avisa && !CAL.matches ? Math.sin(tempo * 45) * 0.035 : 0;
      q.m.matrix.set(c, 0, -s, 0, gx, 1, gz, y, s, 0, c, 0, 0, 0, 0, 1); q.m.matrixWorldNeedsUpdate = true; const v = avisa || foi ? (Math.sin(tempo * (avisa && falta < 30 ? 24 : 13)) > 0 ? 0.75 : 0.2) : 0; q.m.material.emissive.setRGB(v, v * 0.12, v * 0.08);
    });
  }
  coisas(w, tempo, dt, eu) {
    for (const [k, f] of w.fi.entries()) { if (f[2] < 0 || f[2] > w.passo) continue; const idade = Math.min(1, (w.passo - f[2]) / 8), quer = eu >= 0 && w.j[eu].vivo === GIRANDO && w.j[eu].g < 45; this.figura(BRILHO, (quer ? 0.65 + 0.3 * Math.sin(tempo * 8) : 0.5) * idade, f[0], f[1], 2.1, 2.1, tom("#fff2a0")); this.figura(SOMBRA, 0.8 * idade, f[0], f[1], 1.1, 1.1); const y = chao(w, f[0], f[1]).y + 0.12 + Math.sin(tempo * 3 + k) * 0.07; M.compose(P.set(f[0], y, f[1]), Q.setFromAxisAngle(CIMA, tempo * 1.6 + k), S.setScalar(idade * 1.1)); this.fieiras.poe(M, BRANCO); }
    const R = w.R * ANEIS[w.an]; for (const [k, q] of pinos(w).entries()) { if (longe(w.A, q[0], q[1]) >= R) continue; this.molas[k] = Math.max(0, this.molas[k] - dt * 3.5); const e = 1 + Math.sin(this.molas[k] * 9) * this.molas[k] * 0.35; this.figura(SOMBRA, 1, q[0], q[1], RP * 3, RP * 3); M.compose(P.set(q[0], 0, q[1]), Q.identity(), S.set(RP * e * 1.05, RP * (2 - e) * 1.1, RP * e * 1.05)); this.pinos.poe(M, BRANCO); }
  }
  piaoTodos(w, pos, dt, tempo, eu, mira, mostrando) {
    this.marca.visible = false; const sinal = w.fimEm > 0;
    for (const [i, g] of this.gente.entries()) {
      const j = w.j[i]; if (g.nome) g.nome.visible = false; if (!j || j.vivo === FORA) continue; const q = pos[i], l = chao(w, q.x, q.z), caindo = j.vivo === CAINDO, bola = j.era === GUDE && j.vivo !== GIRANDO, r = raio(j) * (this.palco ? 1.1 : 1), v = Math.sqrt(j.vx * j.vx + j.vz * j.vz), y = l.y + q.y, gx = l.gx, gz = l.gz;
      if (!g.esc) g.esc = r; g.esc += (r - g.esc) * Math.min(1, dt * 7); g.vAm += (-g.amassa * 260 - g.vAm * 13) * dt; g.amassa = Math.max(-0.35, Math.min(0.35, g.amassa + g.vAm * dt)); g.brilho = Math.max(0, g.brilho - dt); const pisca = j.prot > w.passo && Math.floor(tempo * 10) % 2 ? 0.86 : 1, claro = g.brilho > 0 ? 2.2 : 1, pr = g.esc * pisca;
      if (!caindo) { this.figura(SOMBRA, 1, q.x + 0.1, q.z + 0.06, g.esc * 2.9, g.esc * 2.7); }
      if (bola) { // bolinha de gude: rola de verdade
        if (v > 0.05) { N.set(j.vz / v, 0, -j.vx / v); Q2.setFromAxisAngle(N, (v * dt) / g.esc); g.rola.premultiply(Q2); } P.set(0, -pr, 0).applyQuaternion(g.rola); P.x += q.x; P.y += y + pr; P.z += q.z; M.compose(P, g.rola, S.setScalar(pr)); this.gudes.poe(M, g.cor, 1.15 * claro); if (i === eu && !caindo) this.figura(ONDA, 0.9, q.x, q.z, 1.5, 1.5, g.cor);
      } else {
        const giro = j.vivo === TOMBADO ? 0 : j.g / 100, fraco = Math.max(0, 0.5 - giro) * 2; g.giro += (j.vivo === TOMBADO ? 5 * (1 - g.tomba) : 7 + 21 * giro) * dt; g.tomba = j.vivo === TOMBADO ? Math.min(1, g.tomba + dt * 2.4) : 0;
        const b = 0.035 + fraco * fraco * 0.36, f = tempo * (6 + 3 * fraco) + i * 2, ax = Math.cos(f) * b + Math.max(-0.4, Math.min(0.4, j.vx * 0.032)), az = Math.sin(f) * b + Math.max(-0.4, Math.min(0.4, j.vz * 0.032)), k = Math.min(1, dt * 14); g.tx += (ax - g.tx) * k; g.tz += (az - g.tz) * k;
        N.set(g.tx - gx, 1, g.tz - gz); if (g.tomba) { const t = g.tomba * 7; N.x += Math.cos(i * 2.1) * t; N.z += Math.sin(i * 2.1) * t; } if (caindo) { N.x += j.vx * 0.12; N.z += j.vz * 0.12; } N.normalize(); Q.setFromUnitVectors(CIMA, N); Q2.setFromAxisAngle(CIMA, -g.giro); Q.multiply(Q2);
        const pula = sinal && j.vivo === GIRANDO ? Math.abs(Math.sin(tempo * 7)) * 0.45 : 0, am = g.amassa; M.compose(P.set(q.x, y + pula + g.tomba * pr * 0.55, q.z), Q, S.set(pr * (1 - am * 0.55), pr * (1 + am), pr * (1 - am * 0.55))); this.tipo(j.k).poe(M, g.cor, claro);
        if (j.vivo === GIRANDO && !mostrando) { const meu = i === eu, t = g.esc * (meu ? 3.7 : 3.2), alerta = giro < 0.25 && Math.floor(tempo * 6) % 2; if (meu) this.figura(BRILHO, 0.55, q.x, q.z, t * 1.45, t * 1.45, BRANCO); this.figura(GIRO, giro, q.x, q.z, t, t, alerta ? tom("#ff3b3b") : g.cor); }
        if (v > 5.5 && j.vivo === GIRANDO && Math.random() < dt * v * 2.2 && this.faiscas.length < NIVEIS[this.nivel].po * 0.6) this.faiscas.push({ x: q.x, y: y + 0.12, z: q.z, vx: -j.vx * 0.15, vy: 0.8, vz: -j.vz * 0.15, t: 0, d: 0.3, c: g.cor, e: 1 });
      }
      if (i === eu && !caindo && !mostrando && j.vivo !== TOMBADO) {
        this.marca.visible = true; this.marca.position.set(q.x, y + g.esc * (bola ? 2 : 2.2) + 0.55 + Math.sin(tempo * 5) * 0.1, q.z); this.marca.quaternion.copy(this.cam.quaternion);
        if (mira) { const P0 = PIOES[j.k], A = w.A, V = (bola ? 9 : P0.forca * (1 - 0.035 * j.n)) * A.impulso * (0.3 + 0.7 * mira.f), c = Math.min(6.5, Math.max(1.5, (V / (A.at * (w.cfg.mata ? UMA.ader : 1) * (bola ? 1.1 : P0.ader))) * 0.62)), dx = Math.cos(mira.a), dz = Math.sin(mira.a), pronto = w.passo >= j.rec; this.figura(SETA, c, q.x + dx * (g.esc + c / 2), q.z + dz * (g.esc + c / 2), c, 1, pronto ? tom(mira.f > 0.8 ? "#ff4b4b" : mira.f > 0.45 ? "#ff9f1c" : "#2fc46a") : tom("#8a86a0"), dx, dz); }
      }
      if (g.nome && !mostrando && !caindo) { const e = this.dist * (this.palco ? 0.04 : 0.028); g.nome.visible = true; g.nome.position.set(q.x, y + g.esc * (bola ? 2 : 2.1) + 0.5, q.z); g.nome.scale.set(e * g.nome.razao, e, 1); g.nome.material.opacity = bola ? 0.6 : 1; }
    }
  }
  voando(dt) {
    for (let i = this.faiscas.length - 1; i >= 0; i--) { const q = this.faiscas[i]; q.t += dt; if (q.t >= q.d) { this.faiscas.splice(i, 1); continue; } q.vy -= 13 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const e = q.e * (1 - q.t / q.d), v = Math.hypot(q.vx, q.vy, q.vz) || 1; Q.setFromUnitVectors(CIMA, N.set(q.vx / v, q.vy / v, q.vz / v)); M.compose(P.set(q.x, q.y, q.z), Q, S.set(e, e * (1 + v * 0.35), e)); this.po.poe(M, q.c); }
    for (let i = this.ondas.length - 1; i >= 0; i--) { const o = this.ondas[i]; o.t += dt; const f = o.t / o.d; if (f >= 1) { this.ondas.splice(i, 1); continue; } const t = o.tam * (0.35 + 0.65 * Math.sqrt(f)); this.figura(ONDA, 1 - f, o.x, o.z, t, t, o.cor); }
  }
  camera(w, pos, dt, eu, mostrando, tempo) {
    const { cam, alvo } = this, vf = Math.tan((cam.fov * Math.PI) / 360), hf = vf * cam.aspect, ang = 0.98, R = w.R * ANEIS[w.an] / (w.A.lados === 4 ? 0.78 : 1); let x = 0, y = 0, z = 0, d; // ang: quanto olha de cima
    const tudo = Math.max((R + 0.7) / hf, ((R + 0.4) * Math.sin(ang) + 0.7) / vf) + R * 0.3;
    if (eu >= 0 && !mostrando && w.j[eu].vivo !== FORA) { const q = pos[eu]; d = Math.min(tudo, Math.max(5.4 / hf, 5.6 / vf)); const s = 0.86 * Math.min(1, Math.max(0, (tudo - d) / 6 + 0.25)); x = q.x * s; z = q.z * s; y = w.j[eu].vivo === CAINDO ? alvo.y : chao(w, x, z).y; }
    else { d = tudo; z = this.palco ? 0.3 : 0; if (mostrando) { d *= this.palco ? 1.05 : 1.15; x = Math.sin(tempo * 0.3) * 1.5; } }
    const f = this.pulou ? 1 : Math.min(1, dt * 5.5); alvo.x += (x - alvo.x) * f; alvo.y += (y - alvo.y) * f; alvo.z += (z - alvo.z) * f; this.dist += (d - this.dist) * (this.pulou ? 1 : Math.min(1, dt * 2.2)); this.pulou = false; this.treme *= Math.exp(-dt * 13); const t = this.treme < 0.004 ? 0 : this.treme;
    cam.position.set(alvo.x + Math.sin(tempo * 83) * t, alvo.y + Math.sin(ang) * this.dist + Math.sin(tempo * 97) * t * 0.6, alvo.z + Math.cos(ang) * this.dist + Math.cos(tempo * 71) * t); cam.lookAt(alvo.x + Math.sin(tempo * 83) * t * 0.6, alvo.y, alvo.z); this.ceu.position.copy(cam.position);
  }
  soltar() { for (const p of this.pisos) { p.m.geometry.dispose(); p.m.material.dispose(); } for (const b of [this.figs, this.fieiras, this.gudes, this.pinos, this.po, ...this.tipos.values()]) b.solta(); this.turma([]); for (const m of [this.volta, this.ceu, this.marca]) m?.geometry.dispose(); for (const m of [this.ceu.material, this.marca.material, this.mat, this.matVolta, this.matFig, this.matFaisca]) m.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
