// O toboágua em 3D. Só desenha o que o motor diz. As peças repetidas são cópias da mesma malha; o toboágua vai em pedaços, e só o que aparece é desenhado.
import * as T from "../../comum/tres/three.min.js?v=76cacd76d3";
import { bolinha, corpo, crua, extra, membro, rosto } from "../ultimo/temas.js?v=76cacd76d3";
import { Massa } from "../ultimo/massa.js?v=76cacd76d3";
import { AGUA, AR, CHEGOU, daqui, feito, janelas, jatoLigado, mira, patoEm, VOLTANDO } from "./motor.js?v=76cacd76d3";
import { altura, BOIA, casa, JATO, PAD, PATO, R } from "./percursos.js?v=76cacd76d3";
import { boiaGeo, cenario, guardaSol, jatoGeo, molaGeo, padGeo, patoGeo, setaGeo, TEMAS } from "./enfeites.js?v=76cacd76d3";

/** Do bom para o fraco: nitidez, enfeites em volta, gotas no ar. */
export const NIVEIS = [{ dpr: 2, volta: true, po: 120 }, { dpr: 1.5, volta: true, po: 80 }, { dpr: 1.1, volta: true, po: 50 }, { dpr: 0.85, volta: true, po: 24 }, { dpr: 0.65, volta: false, po: 0 }];
const cor = (c) => new T.Color(c), cache = new Map(), tom = (c) => { let r = cache.get(c); if (!r) cache.set(c, r = cor(c)); return r; }, BRANCO = cor("#ffffff"), VERDE = "#35e06a", mist = (a, b, f) => a + (b - a) * f;

/** Muitas cópias da mesma malha. `poe` recebe a frente e o alto de cada uma. */
class Bando {
  constructor(geo, mat, max, ordem = 0) { this.m = new T.InstancedMesh(geo, mat, max); this.m.setColorAt(0, BRANCO); this.m.frustumCulled = false; this.m.renderOrder = ordem; this.a = this.m.instanceMatrix.array; this.c = this.m.instanceColor.array; this.max = max; this.n = 0; }
  poe(x, y, z, fx, fy, fz, ux, uy, uz, ex, ey, ez, c3, k = 1) { if (this.n >= this.max) return; const o = this.n++ * 16, a = this.a, lx = uy * fz - uz * fy, ly = uz * fx - ux * fz, lz = ux * fy - uy * fx; a[o] = lx * ex; a[o + 1] = ly * ex; a[o + 2] = lz * ex; a[o + 4] = ux * ey; a[o + 5] = uy * ey; a[o + 6] = uz * ey; a[o + 8] = fx * ez; a[o + 9] = fy * ez; a[o + 10] = fz * ez; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; const q = (o / 16) * 3; this.c[q] = c3.r * k; this.c[q + 1] = c3.g * k; this.c[q + 2] = c3.b * k; }
  reto(x, y, z, ex, ey, ez, c3, k) { this.poe(x, y, z, 0, 0, 1, 0, 1, 0, ex, ey, ez, c3, k); }
  manda() { const { m, n } = this; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } this.n = 0; }
  solta() { this.m.geometry.dispose(); this.m.dispose(); }
}
const Q = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 1, ux: 0, uy: 1, uz: 0 };
/** O ponto (s, u) com a frente e o alto dele, para apoiar coisas no toboágua. */
function apoio(P, s, u, r = Q) {
  s = Math.max(0, Math.min(P.L - 0.001, s)); const i = Math.floor(s), f = s - i, k = i + 1, tx = mist(P.tx[i], P.tx[k], f), tz = mist(P.tz[i], P.tz[k], f), kp = mist(P.kp[i], P.kp[k], f), inc = P.inc[i], dh = 0.2 * u - 2.6 * kp;
  r.x = mist(P.x[i], P.x[k], f) - tz * u; r.z = mist(P.z[i], P.z[k], f) + tx * u; r.y = mist(P.y[i], P.y[k], f) + altura(kp, u); let l = Math.hypot(1, inc); r.fx = tx / l; r.fy = -inc / l; r.fz = tz / l; l = Math.hypot(1, dh); const ax = -tz / l, ay = dh / l, az = tx / l;
  r.ux = ay * r.fz - az * r.fy; r.uy = az * r.fx - ax * r.fz; r.uz = ax * r.fy - ay * r.fx; l = Math.hypot(r.ux, r.uy, r.uz); r.ux /= l; r.uy /= l; r.uz /= l; return r;
}

// ---------- a malha do toboágua ----------
const DENTRO = Array.from({ length: 9 }, (_, i) => -R + (i * R) / 4), H0 = 0.1 * R * R;
const TIRAS = [DENTRO.map((u) => [u, 0.1 * u * u]), [[R, H0], [R + 0.1, H0 + 0.2], [R + 0.34, H0 + 0.2], [R + 0.42, H0 - 0.05], [R - 0.3, H0 - 0.75]], [[R - 0.3, H0 - 0.75], [0, -0.55], [-R + 0.3, H0 - 0.75]], [[-R + 0.3, H0 - 0.75], [-R - 0.42, H0 - 0.05], [-R - 0.34, H0 + 0.2], [-R - 0.1, H0 + 0.2], [-R, H0]]];
function pedaco(P, de, ate, tema, jan) {
  const pos = [], nor = [], tint = [], aux = [], idx = [], piso = tema.piso.map(tom), borda = tom(tema.borda), baixo = tom(tema.baixo), verde = tom(VERDE);
  for (const [t, tira] of TIRAS.entries()) {
    const n = tira.length, k0 = pos.length / 3, nn = tira.map((_, i) => { const a = tira[Math.max(0, i - 1)], b = tira[Math.min(n - 1, i + 1)], du = b[0] - a[0], dh = b[1] - a[1], l = Math.hypot(du, dh); return [-dh / l, du / l]; });
    for (let s = de; s <= ate; s++) {
      const kp = P.kp[s], tx = P.tx[s], tz = P.tz[s], abre = (f) => jan.some((q) => q[2] === f && s >= q[0] && s <= q[1]), R2 = Math.floor(s / 7) % 2, vd = t === 1 ? abre(1) : t === 3 ? abre(-1) : false, ve = t === 0 && abre(-1), vq = t === 0 && abre(1);
      for (let i = 0; i < n; i++) {
        const [u, h] = tira[i], [nu, nh] = nn[i]; pos.push(P.x[s] - tz * u, P.y[s] + h - 2.6 * kp * u, P.z[s] + tx * u); const nh2 = nh, nu2 = nu + 2.6 * kp * nh; nor.push(-tz * nu2, nh2, tx * nu2);
        let c = t === 0 ? piso[R2] : t === 2 ? baixo : borda, k = 1; if (vd) c = verde; else if ((ve && i < 2) || (vq && i > n - 3)) c = verde; if (t !== 0 && (t === 2 || (t === 1 ? i > 3 : i < 1))) { c = baixo; k = 0.9; } tint.push(c.r * k, c.g * k, c.b * k); aux.push(s, vd ? 20 : t === 0 ? u : 9);
      }
    }
    for (let q = 0; q < ate - de; q++) for (let i = 0; i < n - 1; i++) { const a = k0 + q * n + i, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new T.Float32BufferAttribute(tint, 3)); g.setAttribute("aux", new T.Float32BufferAttribute(aux, 2)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}

export class Cena {
  constructor(tela, { palco = false, nivel = 0 } = {}) {
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: "high-performance" }); this.palco = palco; this.nivel = nivel; this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 1, 0.3, 700); this.hora = { value: 0 };
    this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 2); this.sol = new T.DirectionalLight(0xfff4e0, 1.9); this.sol.position.set(-5, 12, 6); this.cena.add(this.hemi, this.sol); this.cena.fog = new T.Fog(0xffffff, 90, 420);
    this.mat = new T.MeshLambertMaterial({ vertexColors: true }); this.matAgua = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); // com riscos de água correndo
    this.matAgua.onBeforeCompile = (s) => { s.uniforms.uT = this.hora; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aux; varying vec2 vA;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvA = aux;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vA; uniform float uT;").replace("#include <color_fragment>", "#include <color_fragment>\nif (vA.y < 5.) { float u = vA.y * 2.4 + sin(vA.x * .3 + vA.y) * .5, f = floor(u), q = fract(vA.x * .055 - uT * (.8 + .25 * fract(f * .37)) + f * .381); float r = smoothstep(.0, .12, q) * (1. - smoothstep(.12, .5, q)) * smoothstep(.5, .15, abs(fract(u) - .5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.85, .97, 1.), r * .75); } else if (vA.y > 15.) diffuseColor.rgb *= 1.1 + .45 * sin(uT * 7. - vA.x * .9);"); };
    this.vidro = new T.MeshBasicMaterial({ transparent: true, opacity: 0.32, depthWrite: false, color: 0x101030, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); this.claro = new T.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthTest: false });
    const disco = new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), alvo = new T.RingGeometry(0.62, 1, 28).rotateX(-Math.PI / 2), anel = new T.RingGeometry(0.8, 1, 28).rotateX(-Math.PI / 2);
    const b = (g, m, n, o) => { const q = new Bando(g, m, n, o); this.cena.add(q.m); return q; }, crus = (f) => { const m = new Massa(); f(m); return crua(m); };
    this.b = { corpos: b(corpo(), this.mat, 32), rostos: b(rosto(), this.mat, 32), membros: b(membro(), this.mat, 80), boias: b(crus((m) => { m.an(0, 0, 0, 0.5, 0.2, "#ffffff", { rx: 1.5708, n: 18, k: 8 }); for (let i = 0; i < 4; i++) m.an(0, 0, 0, 0.5, 0.21, "#9a9ab0", { rx: 1.5708, n: 3, k: 8, a0: i * 1.571, arco: 0.4 }); }), this.mat, 32), sois: b(guardaSol(), this.mat, 32), po: b(membro(), this.mat, 130), pads: b(padGeo(), this.mat, 24), dons: b(boiaGeo(), this.mat, 24), patos: b(patoGeo(), this.mat, 16), jatos: b(jatoGeo(), this.mat, 16), molas: b(molaGeo(), this.mat, 12), setas: b(setaGeo(), this.mat, 40), bolas: b(bolinha(), this.mat, 60), pilares: b(new T.CylinderGeometry(0.42, 0.55, 1, 8).translate(0, 0.5, 0).deleteAttribute("uv"), new T.MeshLambertMaterial(), 80), sombras: b(disco, this.vidro, 40, 4), aneis: b(anel, this.claro, 3, 7), alvo: b(alvo, this.claro, 4, 8), pino: b(new T.ConeGeometry(0.62, 1.3, 14).rotateX(Math.PI).deleteAttribute("uv"), this.claro, 2, 8), pontos: b(new T.SphereGeometry(1, 8, 6).deleteAttribute("uv"), this.claro, 40, 8) };
    const ceu = new T.SphereGeometry(600, 24, 14); ceu.setAttribute("color", new T.BufferAttribute(new Float32Array(ceu.attributes.position.count * 3), 3)); this.ceu = new T.Mesh(ceu, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, depthWrite: false, fog: false })); this.ceu.renderOrder = -9; this.ceu.frustumCulled = false; this.cena.add(this.ceu);
    this.mar = new T.Mesh(new T.CircleGeometry(640, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial()); this.cena.add(this.mar);
    this.pedacos = []; this.gente = []; this.poeira = []; this.w = null; this.dir = { x: 0, z: -1 }; this.anc = new T.Vector3(); this.olho = new T.Vector3(); this.olha = new T.Vector3(); this.pulou = true; this.segue = -1; this.trocou = 0; this.caminho = []; this.medir(tela.clientWidth || 300, tela.clientHeight || 300);
  }
  medir(l, a) { this.larg = Math.max(2, l); this.alto = Math.max(2, a); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr)); this.r.setSize(this.larg, this.alto, false); this.cam.aspect = this.larg / this.alto; this.cam.updateProjectionMatrix(); }
  baixar() { if (this.nivel >= NIVEIS.length - 1) return false; this.nivel++; this.medir(this.larg, this.alto); if (this.volta) this.volta.visible = NIVEIS[this.nivel].volta; return true; }

  turma(gente) {
    for (const g of this.gente) { this.cena.remove(g.extra); g.extra.geometry.dispose(); if (g.nome) { this.cena.remove(g.nome); g.nome.material.map.dispose(); g.nome.material.dispose(); } }
    this.gente = gente.map((g, i) => {
      const e = new T.Mesh(extra(g.boneco), this.mat); e.frustumCulled = false; e.matrixAutoUpdate = false; this.cena.add(e); let nome = null;
      if (g.nome) { const c = document.createElement("canvas"); let x = c.getContext("2d"); const f = "800 44px Baloo, sans-serif"; x.font = f; c.width = Math.ceil(x.measureText(g.nome).width) + 28; c.height = 62; x = c.getContext("2d"); x.font = f; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 11; x.strokeStyle = "#1a1433"; x.strokeText(g.nome, c.width / 2, 34); x.fillStyle = "#fff"; x.fillText(g.nome, c.width / 2, 34); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; nome = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); nome.razao = c.width / c.height; nome.renderOrder = 9; this.cena.add(nome); }
      return { cor: cor(g.cor), extra: e, nome, fase: i * 1.7, f: [0, 0, -1], u: [0, 1, 0], sol: 0, gira: 0 };
    });
  }
  /** Monta um percurso. */
  percurso(w) {
    this.w = w; const { P } = w, tema = TEMAS[P.tema]; this.jan = janelas(P); for (const m of this.pedacos) { this.cena.remove(m); m.geometry.dispose(); } this.pedacos = [];
    for (let s = 0; s < P.n - 1; s += 60) { const m = new T.Mesh(pedaco(P, s, Math.min(P.n - 1, s + 60), tema, this.jan), this.matAgua); m.matrixAutoUpdate = false; this.pedacos.push(m); this.cena.add(m); }
    if (this.volta) { this.cena.remove(this.volta); this.volta.geometry.dispose(); } this.volta = new T.Mesh(cenario(P, (s, u) => apoio(P, s, u, {})), this.mat); this.volta.frustumCulled = false; this.volta.visible = NIVEIS[this.nivel].volta; this.cena.add(this.volta);
    // pilares: só onde não há outro trecho passando por baixo
    this.pil = []; for (let i = 6; i < P.n - 14; i += 13) { let livre = true; for (let k = i + 10; k < P.n && livre; k += 2) { const dx = P.x[k] - P.x[i], dz = P.z[k] - P.z[i]; if (dx * dx + dz * dz < 22) livre = false; } if (livre) this.pil.push([P.x[i], P.y[i] - 0.5, P.z[i]]); }
    const [alto, perto] = tema.ceu.map(tom), p = this.ceu.geometry.attributes.position, c = this.ceu.geometry.attributes.color; for (let i = 0; i < p.count; i++) { const f = Math.max(0, Math.min(1, p.getY(i) / 420 + 0.12)); c.setXYZ(i, mist(perto.r, alto.r, f), mist(perto.g, alto.g, f), mist(perto.b, alto.b, f)); } c.needsUpdate = true;
    this.cena.fog.color.copy(perto); this.hemi.color.set(tema.luz[0]); this.hemi.groundColor.set(tema.luz[1]); this.mar.material.color.set(tema.mar); this.poeira = []; this.pulou = true; this.segue = -1; this.b.pilares.m.material.color.set(tema.pilar);
  }
  estoura(x, y, z, cor3, n, forca = 3, tam = 1) { const max = NIVEIS[this.nivel].po; for (let i = 0; i < n && this.poeira.length < max; i++) { const a = Math.random() * 6.28, v = forca * (0.4 + Math.random() * 0.6); this.poeira.push({ x, y, z, vx: Math.cos(a) * v, vy: forca * (0.5 + Math.random() * 0.9), vz: Math.sin(a) * v, t: 0, d: 0.45 + Math.random() * 0.4, c: cor3, e: tam * (0.5 + Math.random() * 0.8) }); } }

  /** Um quadro. pos: onde cada um aparece; dt em segundos; eu: o meu número (-1 na TV); mostrando: passeio em volta da torre. */
  quadro({ w, pos, dt, tempo, eu, mostrando = false }) {
    if (!this.w || w.cfg !== this.w.cfg) this.percurso(w); this.w = w; dt = Math.min(0.1, dt); this.hora.value = tempo % 1000;
    const alvo = this.camera(w, pos, dt, eu, mostrando, tempo), s0 = alvo >= 0 ? feito(w, w.j[alvo]) : 0; this.coisas(w, s0, tempo, mostrando); if (!mostrando) this.bonecos(w, pos, dt, tempo, eu, alvo); else for (const g of this.gente) { g.extra.visible = false; if (g.nome) g.nome.visible = false; } this.voando(dt);
    for (const [x, y, z] of this.pil) this.b.pilares.reto(x, 0, z, 1, y, 1, BRANCO);
    for (const k in this.b) this.b[k].manda(); this.r.render(this.cena, this.cam);
  }
  coisas(w, s0, tempo, tudo) {
    const { P } = w, b = this.b, de = tudo ? 0 : s0 - 25, ate = tudo ? P.L : s0 + 190; if (tudo) return;
    const poe = (q, o, e, c = BRANCO, dy = 0) => q.poe(o.x + o.ux * dy, o.y + o.uy * dy, o.z + o.uz * dy, o.fx, o.fy, o.fz, o.ux, o.uy, o.uz, e, e, e, c);
    for (let i = daqui(w, de); i < w.coisas.length && w.coisas[i][1] < ate; i++) {
      const o = w.coisas[i]; if (o[0] === PAD) poe(b.pads, apoio(P, o[1], o[2]), 1, BRANCO, 0.05); else if (o[0] === BOIA) poe(b.dons, apoio(P, o[1], o[2]), 1, BRANCO, 0.08 + Math.sin(tempo * 3 + i) * 0.06); else if (o[0] === PATO) poe(b.patos, apoio(P, o[1], patoEm(o, w.passo)), 1, BRANCO, 0.05 + Math.sin(tempo * 4 + i) * 0.06);
      else if (o[0] === JATO) { const a = apoio(P, o[1], -o[2] * (R + 0.1)), l = o[2]; const lx = -P.tz[o[1]] * l, lz = P.tx[o[1]] * l; b.jatos.poe(a.x, a.y, a.z, lx, 0, lz, 0, 1, 0, 1, 1, 1, BRANCO); if (jatoLigado(o, w.passo)) for (let k = 0; k < 5; k++) { const f = (tempo * 1.9 + k / 5) % 1, q = apoio(P, o[1] + Math.sin(k * 9) * 0.8, l * (f * 5 - 2.6)); b.bolas.reto(q.x, q.y + 0.55 + Math.sin(f * 3.14) * 0.6, q.z, 0.3 - f * 0.1, 0.3 - f * 0.1, 0.3 - f * 0.1, tom("#9fe8ff")); } }
      else poe(b.molas, apoio(P, o[1], 0), 1, BRANCO, 0.02);
    }
    for (const [a, z, f] of this.jan) { if (z < s0 - 4 || a > s0 + 75) continue; for (let s = a + 3; s < z; s += 6) { if (s < s0 - 3 || s > s0 + 75) continue; const o = apoio(P, s, f * (R + 1.15)), i = Math.floor(s), bate = Math.sin(tempo * 7 - s * 0.4); b.setas.poe(o.x - P.tz[i] * f * bate * 0.25, o.y + 1.1, o.z + P.tx[i] * f * bate * 0.25, -P.tz[i] * f, 0, P.tx[i] * f, 0, 1, 0, 1, 1, 1, tom(VERDE), 1.15); } }
  }
  bonecos(w, pos, dt, tempo, eu, alvo) {
    const { P } = w, b = this.b, k6 = Math.min(1, dt * 10), azul = tom("#dff6ff");
    for (const [i, g] of this.gente.entries()) {
      const j = w.j[i], q = pos[i]; g.extra.visible = false; if (g.nome) g.nome.visible = false; if (!j || j.m === VOLTANDO) continue; if (i !== alvo && (q.x - this.cam.position.x) ** 2 + (q.y - this.cam.position.y) ** 2 + (q.z - this.cam.position.z) ** 2 < 27) continue; /* colado na câmera: não tapa a vista */ let o, y = q.y, x = q.x, z = q.z, m = this.palco ? 1.15 : 1;
      if (j.m === AGUA) { o = apoio(P, j.s, j.u); const a = j.g * 0.45 + (j.tt ? Math.sin(tempo * 24) * 0.6 : 0), lx = -o.uz * o.fy + o.uy * o.fz, ly = o.uz * o.fx - o.ux * o.fz, lz = o.ux * o.fy - o.uy * o.fx, c = Math.cos(a), s = Math.sin(a); o = { ...o, fx: o.fx * c - lx * s, fy: o.fy * c - ly * s, fz: o.fz * c - lz * s }; if (Math.random() < (j.tb ? 0.7 : 0.16) && i !== undefined) this.gota(x - o.fx * 0.5, y + 0.2, z - o.fz * 0.5, j, o, azul); }
      else if (j.m === AR) { const v = Math.min(0.5, Math.max(-0.5, j.vy * 0.05)), rx = -j.fz, rz = j.fx, l = j.g * 0.45; o = { fx: j.fx * Math.cos(v), fy: Math.sin(v), fz: j.fz * Math.cos(v), ux: rx * l, uy: 1, uz: rz * l }; }
      else { const n = w.j.filter((p) => p.m === CHEGOU && p.T < j.T).length, a = n * 2.4 + tempo * 0.12, r = Math.min(9, 1.6 + n * 0.75); x = P.pis.x + Math.cos(a) * r; z = P.pis.z + Math.sin(a) * r; y = 0.35 + Math.sin(tempo * 2.5 + i) * 0.12; const f = Math.hypot(this.cam.position.x - x, this.cam.position.z - z) || 1; o = { fx: (this.cam.position.x - x) / f, fy: 0, fz: (this.cam.position.z - z) / f, ux: Math.sin(tempo * 2 + i) * 0.06, uy: 1, uz: 0 }; }
      // gira macio, e o alto fica sempre em pé com a frente
      const F = g.f, U = g.u; F[0] += (o.fx - F[0]) * k6; F[1] += (o.fy - F[1]) * k6; F[2] += (o.fz - F[2]) * k6; U[0] += (o.ux - U[0]) * k6; U[1] += (o.uy - U[1]) * k6; U[2] += (o.uz - U[2]) * k6; let l = Math.hypot(...F) || 1; const fx = F[0] / l, fy = F[1] / l, fz = F[2] / l; let d = U[0] * fx + U[1] * fy + U[2] * fz, ux = U[0] - d * fx, uy = U[1] - d * fy, uz = U[2] - d * fz; l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
      const lx = uy * fz - uz * fy, ly = uz * fx - ux * fz, lz = ux * fy - uy * fx, V = (a, c, e) => [x + (lx * a + ux * c + fx * e) * m, y + (ly * a + uy * c + fy * e) * m, z + (lz * a + uz * c + fz * e) * m], solta = (B, a, c, e, ex, ey, ez, c3, k) => { const v = V(a, c, e); B.poe(v[0], v[1], v[2], fx, fy, fz, ux, uy, uz, ex * m, ey * m, ez * m, c3, k); };
      const pisca = j.prot && j.m === AGUA && Math.floor(tempo * 9) % 2 ? 1.5 : 1, bal = j.m === AGUA ? Math.sin(tempo * 9 + g.fase) * 0.03 : 0, e = j.tt ? 0.8 : 1;
      solta(b.boias, 0, 0.24 + bal, 0, 1.05, 1.05, 1.05, g.cor, pisca); solta(b.corpos, 0, 0.16 + bal, 0, 1, e, 1, g.cor, pisca); solta(b.rostos, 0, 0.16 + bal, 0, 1, e, 1, BRANCO); const no = V(0, 0.16 + bal, 0), M = g.extra; M.visible = true; M.matrix.set(lx * m, ux * m * e, fx * m, no[0], ly * m, uy * m * e, fy * m, no[1], lz * m, uz * m * e, fz * m, no[2], 0, 0, 0, 1); M.matrixWorldNeedsUpdate = true;
      const voa = j.m === AR; g.sol += ((voa && j.ar > 3 ? 1 : 0) - g.sol) * Math.min(1, dt * 12); if (g.sol > 0.05) solta(b.sois, 0, 1.15, 0, g.sol, g.sol, g.sol, g.cor);
      for (const s of [-1, 1]) { const ma = voa ? [s * 0.3, 1.05, 0.08] : j.m === CHEGOU || j.tb ? [s * 0.46, 0.95 + Math.sin(tempo * 13 + s) * 0.1, 0.05] : [s * 0.5, 0.5, 0.1 + j.g * s * 0.2]; solta(b.membros, ma[0], ma[1] + bal, ma[2], 1, 1, 1, g.cor, 0.86); solta(b.membros, s * 0.17, voa ? 0.05 : 0.3, voa ? -0.15 : 0.66, 1.1, 0.9, 1.4, g.cor, 0.75); }
      // a sombra: no toboágua que passar embaixo
      if (j.m === AGUA) { const a = apoio(P, j.s, j.u); b.sombras.poe(x + a.ux * 0.03, y + a.uy * 0.03, z + a.uz * 0.03, a.fx, a.fy, a.fz, a.ux, a.uy, a.uz, 0.8, 1, 0.8, BRANCO); }
      else if (voa) { let mk = -1, my = -1e9; for (const k of P.casas.get(casa(x, z)) ?? []) { const dx = P.x[k] - x, dz = P.z[k] - z; if (dx * dx + dz * dz < 9 && P.y[k] < y && P.y[k] > my) { my = P.y[k]; mk = k; } } if (mk >= 0) { const a = apoio(P, mk, (z - P.z[mk]) * P.tx[mk] - (x - P.x[mk]) * P.tz[mk]); b.sombras.poe(a.x + a.ux * 0.06, a.y + a.uy * 0.06, a.z + a.uz * 0.06, a.fx, a.fy, a.fz, a.ux, a.uy, a.uz, 0.9, 1, 0.9, BRANCO); } }
      if (i === eu && voa) this.mirar(w, j, tempo);
      if (g.nome && i !== eu) { const v = V(0, voa ? 2.5 : 1.75, 0), dist = Math.hypot(v[0] - this.cam.position.x, v[1] - this.cam.position.y, v[2] - this.cam.position.z); if (dist < 90) { const e = dist * (this.palco ? 0.036 : 0.028) + 0.15; g.nome.visible = true; g.nome.position.set(...v); g.nome.scale.set(e * g.nome.razao, e, 1); } }
    }
  }
  /** O arco de bolinhas e o alvo: verde pousa, vermelho erra. */
  mirar(w, j, tempo) {
    const c = this.caminho; c.length = 0; const m = mira(w.P, j, j.aj >= 0 ? j.aj : j.c, c), ok = m.r !== 2, c3 = tom(ok ? "#2dff6e" : "#ff4a4a"), b = this.b; this.mirou = ok; this.cai = { x: m.x, y: m.y, z: m.z, ok }; for (let i = 0; i + 2 < c.length && i < 108; i += 3) b.pontos.reto(c[i], c[i + 1] + 0.3, c[i + 2], 0.13, 0.13, 0.13, c3);
    const longe = Math.hypot(m.x - this.cam.position.x, m.y - this.cam.position.y, m.z - this.cam.position.z), e = Math.max(1.5, longe * 0.05) + Math.sin(tempo * 8) * 0.15, p = Math.max(0.9, longe * 0.034); b.pino.reto(m.x, m.y + p * (1.5 + Math.sin(tempo * 8) * 0.3), m.z, p, p, p, c3); if (m.r === 1) { const a = apoio(w.P, m.s, (m.z - w.P.z[Math.floor(m.s)]) * w.P.tx[Math.floor(m.s)] - (m.x - w.P.x[Math.floor(m.s)]) * w.P.tz[Math.floor(m.s)]); b.alvo.poe(a.x, a.y + 0.15, a.z, a.fx, a.fy, a.fz, a.ux, a.uy, a.uz, e, 1, e, c3); b.alvo.poe(a.x, a.y + 0.15, a.z, a.fx, a.fy, a.fz, a.ux, a.uy, a.uz, e * 0.45, 1, e * 0.45, c3); } else b.alvo.reto(m.x, m.y + 0.2, m.z, e, 1, e, c3);
  }
  gota(x, y, z, j, o, c) { if (this.poeira.length < NIVEIS[this.nivel].po * 0.6) this.poeira.push({ x, y, z, vx: o.fx * j.v * 0.5 + (Math.random() - 0.5) * 3, vy: 1.5 + Math.random() * 2, vz: o.fz * j.v * 0.5 + (Math.random() - 0.5) * 3, t: 0, d: 0.4, c: j.tb ? tom("#ffe45c") : c, e: 0.7 }); }
  voando(dt) { for (let i = this.poeira.length - 1; i >= 0; i--) { const q = this.poeira[i]; q.t += dt; if (q.t >= q.d) { this.poeira.splice(i, 1); continue; } q.vy -= 12 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const e = q.e * (1 - q.t / q.d); this.b.po.reto(q.x, q.y, q.z, e, e, e, q.c); } }
  /** Volta quem a câmera segue. */
  camera(w, pos, dt, eu, mostrando, tempo) {
    const { cam, anc, dir } = this, { P } = w, empe = cam.aspect < 1; let fov = empe ? 66 : 55;
    if (mostrando) { const a = tempo * 0.16, d = (P.raio + 55) * (empe ? 1.55 : 1.1), h = P.y[0]; cam.position.set(Math.cos(a) * d, h * 0.95, Math.sin(a) * d); cam.lookAt(0, h * 0.42, 0); this.pulou = true; this.fim(fov); return -1; }
    let k = eu; if (k < 0 || w.j[k].m === CHEGOU) { // a TV, e quem já chegou, assiste a quem está na frente entre os que ainda descem
      const vale = (i) => w.j[i].m !== CHEGOU, lista = w.j.map((_, i) => i).filter(vale), pess = lista.filter((i) => w.cfg.gente[i]), l = pess.length || eu < 0 ? pess : lista /* na TV, chegaram todas as pessoas: mostra a piscina, e não os robôs */, fixo = eu < 0 ? this.fixo?.() ?? -1 : -1, melhor = l.sort((a, b) => feito(w, w.j[b]) - feito(w, w.j[a]))[0] ?? -1; if (fixo >= 0) { if (this.segue !== fixo) { this.pulou = true; this.segue = fixo; } this.trocou = tempo; } else if (this.segue < 0 || !vale(this.segue) || (eu < 0 && !w.cfg.gente[this.segue]) || (melhor !== this.segue && tempo - this.trocou > 5)) { if (this.segue !== melhor) { this.trocou = tempo; if (melhor >= 0 && this.segue >= 0) this.pulou = true; } this.segue = melhor; } k = this.segue;
      if (k < 0) { cam.position.set(P.pis.x + Math.cos(tempo * 0.2) * 20, 11, P.pis.z + Math.sin(tempo * 0.2) * 20); cam.lookAt(P.pis.x, 1, P.pis.z); this.fim(fov); return -1; }
    } else this.segue = k;
    const j = w.j[k], q = pos[k], voa = j.m === AR, longe = eu < 0 ? 1.55 : 1; let tx, tz; if (j.m === AGUA) { const i = Math.min(P.n - 1, Math.floor(j.s) + 7); tx = P.tx[i]; tz = P.tz[i]; } else { tx = j.fx; tz = j.fz; }
    const cai = voa && k === eu ? this.cai : null; if (!cai && !voa) this.cai = null; // no ar, a câmera se vira para mostrar o boneco e o alvo juntos
    if (cai) { const ax = cai.x - q.x, az = cai.z - q.z, d = Math.hypot(ax, az); if (d > 4) { const v = Math.min(0.75, d / 24); tx += (ax / d - tx) * v; tz += (az / d - tz) * v; } }
    if (j.m === VOLTANDO) { cam.lookAt(this.olha); this.fim(fov); return k; }
    const f = this.pulou ? 1 : Math.min(1, dt * (voa ? 5 : 4.2)); dir.x += (tx - dir.x) * f; dir.z += (tz - dir.z) * f; const l = Math.hypot(dir.x, dir.z) || 1, dx = dir.x / l, dz = dir.z / l; const far = Math.hypot(q.x - anc.x, q.y - anc.y, q.z - anc.z), fa = this.pulou ? 1 : far > 3 ? Math.min(1, dt * 9) : Math.min(1, dt * 26); anc.x += (q.x - anc.x) * fa; anc.y += (q.y - anc.y) * fa; anc.z += (q.z - anc.z) * fa;
    const alvo = voa ? [empe ? 11.5 : 10, 9, 7, empe ? -5 : -6] : [empe ? 8 : 7, empe ? 5.2 : 4.1, empe ? 7 : 6, empe ? -1.9 : -0.9], C = (this.C ??= [...alvo]), fc = this.pulou ? 1 : Math.min(1, dt * 3.2); for (let i = 0; i < 4; i++) C[i] += (alvo[i] - C[i]) * fc; if (j.tb) fov += 9; this.pulou = false;
    cam.position.set(anc.x - dx * C[0] * longe, anc.y + C[1] * longe, anc.z - dz * C[0] * longe); this.olha.set(anc.x + dx * C[2], anc.y + C[3], anc.z + dz * C[2]); cam.lookAt(this.olha); this.fim(fov); return k;
  }
  fim(fov) { const { cam } = this; this.fv = (this.fv ?? fov) + (fov - (this.fv ?? fov)) * 0.1; if (Math.abs(cam.fov - this.fv) > 0.05) { cam.fov = this.fv; cam.updateProjectionMatrix(); } this.ceu.position.copy(cam.position); }
  soltar() { for (const k in this.b) this.b[k].solta(); this.b.pilares.m.material.dispose(); this.turma([]); for (const m of [...this.pedacos, this.volta, this.ceu, this.mar]) m?.geometry.dispose(); for (const m of [this.ceu.material, this.mar.material, this.mat, this.matAgua, this.vidro, this.claro]) m.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
