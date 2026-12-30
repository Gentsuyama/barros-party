// O palco em 3D do Futebol de Carros. Só desenha: recebe os lugares prontos. A forma do campo sai da mesma conta da física (campos.js).
// Umas 25 a 40 chamadas de desenho: o que se repete (rodas, sombras, pastilhas) é uma malha só, e os enfeites de fora são todos juntos numa.
import * as T from "../../comum/tres/three.min.js?v=02de06fb7f";
import { ALTO_RODA, FUNDO_GOL } from "./medidas.js?v=02de06fb7f";
import { carro, disco, enfeites, pele, roda, TEMAS } from "./modelos.js?v=02de06fb7f";

T.ColorManagement.enabled = false;
const V = () => new T.Vector3(), UM = new T.Vector3(1, 1, 1), m4 = new T.Matrix4(), ex = V(), ey = V(), ez = V(), pp = V(), q4 = new T.Quaternion(), q5 = new T.Quaternion(), ZERO = new T.Matrix4().makeScale(0, 0, 0), Y = new T.Vector3(0, 1, 0);
const cor = (c) => new T.Color(c);
export const NIVEIS = [{ dpr: 2, po: 260, fora: true }, { dpr: 1.5, po: 200, fora: true }, { dpr: 1.15, po: 130, fora: true }, { dpr: 0.9, po: 80, fora: true }, { dpr: 0.7, po: 40, fora: false }, { dpr: 0.5, po: 20, fora: false }];

function tela(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
/** O chão pintado: faixas, linhas e a cor de cada time no lado que ele defende. */
function pintar(M, tema, cores) {
  const w = 1024, h = Math.round((w * M.L) / M.W / 4) * 4, k = w / 2 / M.W; return tela(w, h, (x) => {
    const X = (a) => w / 2 + a * k, Z = (a) => h / 2 + a * k, n = 12; // z cresce para baixo: o lado do time 1
    for (let i = 0; i < n; i++) if (tema.xadrez) for (let j = 0; j < 8; j++) { x.fillStyle = tema.chao[(i + j) % 2]; x.fillRect((j * w) / 8, (i * h) / n, w / 8 + 1, h / n + 1); } else { x.fillStyle = tema.chao[i % 2]; x.fillRect(0, (i * h) / n, w, h / n + 1); }
    for (const [t, s] of [[0, -1], [1, 1]]) { const g = x.createLinearGradient(0, Z(s * M.L * 0.35), 0, Z(s * M.L)); g.addColorStop(0, cores[t] + "00"); g.addColorStop(1, cores[t] + "88"); x.fillStyle = g; x.fillRect(0, s < 0 ? 0 : h / 2, w, h / 2); }
    x.strokeStyle = tema.linha; x.lineWidth = 0.38 * k; x.globalAlpha = 0.9; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 6.5 * k, 0, 7); x.stroke(); x.fillStyle = tema.linha; x.beginPath(); x.arc(w / 2, h / 2, 0.8 * k, 0, 7); x.fill();
    for (const s of [-1, 1]) { if (M.cesta) { x.beginPath(); x.arc(X(0), Z(s * M.zc), M.aro + 3, 0, 7); x.stroke(); continue; } const a = M.gx + 4, b = 9; x.strokeRect(X(-a), s < 0 ? Z(-M.L) : Z(M.L - b), a * 2 * k, b * k); }
    x.globalAlpha = 0.06; for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? "#000" : "#fff"; x.beginPath(); x.arc((i * 7919) % w, (i * 104729) % h, 2 + (i % 5) * 2, 0, 7); x.fill(); }
  });
}
function malha(pos, uv, cores, idx) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); if (cores) g.setAttribute("color", new T.Float32BufferAttribute(cores, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }

export class Cena {
  constructor(canvas, M, gente, cores) {
    this.M = M; this.cores = cores; this.gente = gente; this.t = 0; this.nivel = 0;
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); this.r.outputColorSpace = T.LinearSRGBColorSpace;
    const tema = this.tema = TEMAS[M.C.id], c = this.c = new T.Scene(); c.background = tela(2, 256, (x) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, tema.ceu[0]); g.addColorStop(0.75, tema.ceu[1]); x.fillStyle = g; x.fillRect(0, 0, 2, 256); }); c.fog = new T.Fog(tema.ceu[1], 70, 210);
    this.cam = new T.PerspectiveCamera(65, 1, 0.15, 260); const k = tema.noite ? 0.92 : 1; c.add(new T.HemisphereLight("#ffffff", tema.noite ? "#7a6fb0" : "#b8a58f", 1.8 * k)); const sol = new T.DirectionalLight(tema.noite ? "#cfd8ff" : "#fff3d6", 1.4 * k); sol.position.set(-0.45, 1, -0.3); c.add(sol);
    this.massa = new T.MeshLambertMaterial({ vertexColors: true }); this.campo(tema); this.bolas(); this.carros = gente.map((g, i) => { const m = new T.Mesh(carro(g.carro, this.corDe(i)), this.massa); m.matrixAutoUpdate = false; m.frustumCulled = false; c.add(m); return { m, k: g.carro, giro: 0, vira: 0, f: V(), u: V(), selo: null, seloAte: 0 }; });
    this.rodas = this.muitos(roda(), this.massa, gente.length * 4); const som = new T.MeshBasicMaterial({ map: tela(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 6, 32, 32, 31); g.addColorStop(0, "#000000aa"); g.addColorStop(0.6, "#00000066"); g.addColorStop(1, "#00000000"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const chapa = new T.PlaneGeometry(1, 1); chapa.rotateX(-Math.PI / 2); this.sombras = this.muitos(chapa, som, gente.length + 1); this.sombras.renderOrder = 2;
    this.pastilhas(); this.faiscas(); gente.forEach((g, i) => this.nome(i));
  }
  corDe(i) { return this.cores[this.M.cfg.lados[i]]; }
  muitos(g, mat, n) { const m = new T.InstancedMesh(g, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.c.add(m); return m; }
  trocarCarro(i, k) { const c = this.carros[i]; if (c.k === k) return; c.k = k; c.m.geometry.dispose(); c.m.geometry = carro(k, this.corDe(i)); }

  // ---------- o campo ----------
  campo(tema) {
    const { M, c } = this, R = 4, P = cor(tema.parede), B = cor("#ffffff"), t0 = cor(this.cores[0]), t1 = cor(this.cores[1]);
    // Raios a partir do meio até a parede. Dois raios quase juntos em cada trave deixam a boca do gol reta.
    const ang = []; for (let i = 0; i < 132; i++) ang.push((i / 132) * Math.PI * 2); if (!M.cesta) for (const s of [-1, 1]) for (const x of [-M.gx, M.gx]) for (const e of [-0.02, 0.02]) ang.push((Math.atan2(s * M.L, x + e) + Math.PI * 2) % (Math.PI * 2)); ang.sort((a, b) => a - b); const n = ang.length;
    const ate = (dx, dz, w) => { let a = 3, b = 70; for (let r = 4; r < 70; r += 1) if (M.contorno(dx * r, dz * r) < w) { b = r; break; } else a = r; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (M.contorno(dx * m, dz * m) < w) b = m; else a = m; } return a; };
    const pos = [], uv = [], co = [], idx = [], aneis = 12, sobe = 7, larg = aneis + sobe + 1, borda = []; const ponto = (x, z, rampa) => { const y = M.chaoEm(x, z); pos.push(x, y, z); uv.push((x / M.W + 1) / 2, 1 - (z / M.L + 1) / 2); const q = cor(B).lerp(cor(P).lerp(z > 0 ? t1 : t0, Math.max(0, Math.min(1, (Math.abs(z) / M.L - 0.3) * 1.8)) * 0.75), rampa); co.push(q.r, q.g, q.b); };
    for (const a of ang) { const dx = Math.cos(a), dz = Math.sin(a), rw = ate(dx, dz, 0.001), rr = ate(dx, dz, R); borda.push([dx * rw, dz * rw]); for (let i = 0; i <= aneis; i++) ponto(dx * rr * (i / aneis), dz * rr * (i / aneis), 0); for (let i = 1; i <= sobe; i++) { const f = i / sobe, r = ate(dx, dz, Math.max(0.001, R * (1 - Math.sin((f * Math.PI) / 2)))); ponto(dx * r, dz * r, Math.min(1, f * 1.6) * (M.chaoEm(dx * rw * 0.999, dz * rw * 0.999) > 0.4 ? 1 : 0)); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < larg - 1; i++) { const a = j * larg + i, b = ((j + 1) % n) * larg + i; idx.push(a, b + 1, a + 1); if (i) idx.push(a, b, b + 1); }
    const chao = new T.Mesh(malha(pos, uv, co, idx), new T.MeshLambertMaterial({ map: pintar(M, tema, this.cores), vertexColors: true })); c.add(chao);
    // A parede de vidro: só se vê por dentro, para a câmera nunca ficar atrás de um muro.
    const vp = [], vu = [], vc = [], vi = []; let anda = 0; const boca = (a, b) => !M.cesta && Math.abs(a[0]) < M.gx + 0.01 && Math.abs(b[0]) < M.gx + 0.01 && Math.abs(a[1]) > M.L - 0.6 && Math.abs(b[1]) > M.L - 0.6;
    for (let j = 0; j < n; j++) { const a = borda[j], b = borda[(j + 1) % n], l = Math.hypot(a[0] - b[0], a[1] - b[1]), y0 = boca(a, b) ? M.gy : R - 0.02, k = vp.length / 3; for (const [q, y, s] of [[a, y0, 0], [b, y0, l], [b, M.H, l], [a, M.H, 0]]) { vp.push(q[0], y, q[1]); vu.push((anda + s) / 3, y / 3); const z = cor("#ffffff").lerp(q[1] > 0 ? t1 : t0, Math.max(0, (Math.abs(q[1]) / M.L - 0.4) * 1.5)); vc.push(z.r, z.g, z.b); } anda += l; vi.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const grade = tela(64, 64, (x) => { x.fillStyle = "#ffffff18"; x.fillRect(0, 0, 64, 64); x.strokeStyle = "#ffffff88"; x.lineWidth = 3; x.strokeRect(0, 0, 64, 64); }); grade.wrapS = grade.wrapT = T.RepeatWrapping; this.grade = grade; const g = malha(vp, vu, vc, vi); const vidro = new T.Mesh(g, new T.MeshBasicMaterial({ map: grade, vertexColors: true, transparent: true, opacity: tema.noite ? 0.45 : 0.6, depthWrite: false, side: T.FrontSide })); vidro.renderOrder = 5; c.add(vidro);
    const aro = new T.LineLoop(new T.BufferGeometry().setFromPoints(borda.map(([x, z]) => new T.Vector3(x, M.H, z))), new T.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.7 })); c.add(aro);
    if (tema.fora) { const f = new T.Mesh(new T.CircleGeometry(230, 40), new T.MeshBasicMaterial({ color: tema.fora })); f.rotation.x = -Math.PI / 2; f.position.y = -0.3; c.add(f); }
    this.fora = new T.Mesh(enfeites(M), this.massa); c.add(this.fora); for (const s of [-1, 1]) M.cesta ? this.cesta(s) : this.gol(s);
  }
  gol(s) {
    const { M, c } = this, k = this.cores[s > 0 ? 1 : 0], z = s * M.L, F = FUNDO_GOL, tubo = (a, b, r, mat) => { const d = b.clone().sub(a), m = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 10), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); c.add(m); };
    const mat = new T.MeshLambertMaterial({ color: k, emissive: k, emissiveIntensity: 0.35 }), p = (x, y, q) => new T.Vector3(x, y, z + s * q); tubo(p(-M.gx - 0.2, 0, 0.1), p(-M.gx - 0.2, M.gy + 0.2, 0.1), 0.34, mat); tubo(p(M.gx + 0.2, 0, 0.1), p(M.gx + 0.2, M.gy + 0.2, 0.1), 0.34, mat); tubo(p(-M.gx - 0.4, M.gy + 0.2, 0.1), p(M.gx + 0.4, M.gy + 0.2, 0.1), 0.34, mat);
    const pos = [], uv = [], idx = [], co = [], q1 = cor(k), n = 14, l = 6; for (let j = 0; j <= l; j++) for (let i = 0; i <= n; i++) { const x = (i / n) * 2 * (M.gx - 0.01) - M.gx + 0.01, q = (j / l) * (F - 0.01), y = Math.min(M.gy, M.chaoEm(x, z + s * q)); pos.push(x, y, z + s * q); uv.push(0, 0); co.push(q1.r, q1.g, q1.b); } for (let j = 0; j < l; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; s > 0 ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); } c.add(new T.Mesh(malha(pos, uv, co, idx), this.massa));
    const w = M.gx, h = M.gy, rp = [], ru = [], ri = [], face = (vs, a, b) => { const e = rp.length / 3; for (const v of vs) rp.push(v[0], v[1], z + s * v[2]); ru.push(0, 0, a, 0, a, b, 0, b); ri.push(e, e + 1, e + 2, e, e + 2, e + 3); }; face([[-w, 0, F], [w, 0, F], [w, h, F], [-w, h, F]], w * 1.6, h * 0.8); face([[-w, h, 0], [w, h, 0], [w, h, F], [-w, h, F]], w * 1.6, F * 0.8); for (const x of [-w, w]) face([[x, 0, 0], [x, 0, F], [x, h, F], [x, h, 0]], F * 0.8, h * 0.8);
    const rede = new T.Mesh(malha(rp, ru, null, ri), new T.MeshBasicMaterial({ map: this.grade, color: k, transparent: true, opacity: 0.95, side: T.DoubleSide, depthWrite: false })); rede.renderOrder = 4; c.add(rede);
  }
  cesta(s) {
    const { M, c } = this, k = this.cores[s > 0 ? 1 : 0], mat = new T.MeshLambertMaterial({ color: k, emissive: k, emissiveIntensity: 0.4 }), a = new T.Mesh(new T.TorusGeometry(M.aro, 0.24, 8, 32), mat); a.rotation.x = Math.PI / 2; a.position.set(0, M.yc, s * M.zc); c.add(a);
    const rede = new T.Mesh(new T.CylinderGeometry(M.aro, M.aro * 0.62, 2.6, 20, 3, true), new T.MeshBasicMaterial({ map: this.grade, transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false })); rede.position.set(0, M.yc - 1.3, s * M.zc); rede.renderOrder = 4; c.add(rede);
    const placa = new T.Mesh(new T.BoxGeometry(8.4, 5, 0.2), new T.MeshLambertMaterial({ color: "#ffffff", transparent: true, opacity: 0.75 })); placa.position.set(0, M.yc + 2.6, s * (M.L - 0.15)); c.add(placa); const q = new T.Mesh(new T.BoxGeometry(3.4, 2.2, 0.24), mat); q.position.set(0, M.yc + 2, s * (M.L - 0.17)); c.add(q); const h = new T.Mesh(new T.BoxGeometry(0.4, 0.3, 1.8), mat); h.position.set(0, M.yc, s * (M.zc + M.aro + 0.9)); c.add(h);
  }
  // ---------- a bola ----------
  bolas() {
    const { P } = this.M; this.bola = P.disco ? new T.Mesh(disco(), this.massa) : new T.Mesh(new T.SphereGeometry(P.r, 28, 18), new T.MeshLambertMaterial({ map: pele(P.id), emissive: "#ffffff", emissiveIntensity: 0.08 })); this.bola.frustumCulled = false; this.c.add(this.bola);
    this.marca = new T.Mesh(new T.RingGeometry(0.82, 1, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.marca.renderOrder = 3; this.c.add(this.marca);
    this.gelo = new T.Mesh(new T.IcosahedronGeometry(P.r * 1.25, 0), new T.MeshLambertMaterial({ color: "#aeeaff", transparent: true, opacity: 0.55 })); this.gelo.visible = false; this.c.add(this.gelo);
  }
  pastilhas() {
    const { M } = this, g = new T.CylinderGeometry(0.62, 0.78, 0.16, 12), b = new T.SphereGeometry(0.72, 14, 10); this.pPeq = this.muitos(g, new T.MeshLambertMaterial({ color: "#ffb703", emissive: "#ff8c00", emissiveIntensity: 0.6 }), M.pastilhas.length); this.pGra = this.muitos(b, new T.MeshLambertMaterial({ color: "#ffe066", emissive: "#ff9500", emissiveIntensity: 0.75 }), M.pastilhas.length); this.pBase = this.muitos(new T.CylinderGeometry(1.5, 1.7, 0.12, 18), new T.MeshLambertMaterial({ color: "#5c5470" }), M.pastilhas.length);
    M.pastilhas.forEach(([x, z, k], i) => this.pBase.setMatrixAt(i, m4.makeScale(k ? 1 : 0.62, 1, k ? 1 : 0.62).setPosition(x, M.chaoEm(x, z) + 0.03, z))); this.pBase.instanceMatrix.needsUpdate = true;
  }
  // ---------- faíscas, fumaça e confete: uma nuvem de pontos só ----------
  faiscas() {
    const n = 420; this.fa = { n, i: 0, p: new Float32Array(n * 3), c: new Float32Array(n * 3), s: new Float32Array(n), v: new Float32Array(n * 3), vida: new Float32Array(n), de: new Float32Array(n), t: new Float32Array(n), g: new Float32Array(n) }; const g = new T.BufferGeometry(); for (const [k, a, t] of [["position", this.fa.p, 3], ["cor", this.fa.c, 3], ["tam", this.fa.s, 1]]) g.setAttribute(k, new T.BufferAttribute(a, t).setUsage(T.DynamicDrawUsage));
    this.pontos = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { alto: { value: 700 } }, vertexShader: "attribute vec3 cor; attribute float tam; varying vec3 vC; uniform float alto; void main() { vC = cor; vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; gl_PointSize = min(90., tam * alto / max(.5, -q.z)); }", fragmentShader: "varying vec3 vC; void main() { vec2 d = gl_PointCoord - .5; float r = dot(d, d); if (r > .25) discard; gl_FragColor = vec4(vC, .92 - r * 1.4); }" })); this.pontos.frustumCulled = false; this.pontos.renderOrder = 6; this.c.add(this.pontos);
  }
  solta(x, y, z, vx, vy, vz, k, tam, vida, g = 0) { const f = this.fa, i = (f.i = (f.i + 1) % Math.min(f.n, NIVEIS[this.nivel].po + 60)), q = typeof k === "string" ? cor(k) : k; f.p.set([x, y, z], i * 3); f.v.set([vx, vy, vz], i * 3); f.c.set([q.r, q.g, q.b], i * 3); f.vida[i] = f.de[i] = vida; f.t[i] = tam; f.g[i] = g; }
  estouro(x, y, z, k, n = 26, forca = 9, tam = 0.5) { n = Math.round(n * [1, 1, 0.7, 0.5, 0.3, 0.2][this.nivel]); const lista = Array.isArray(k) ? k.map(cor) : [cor(k)]; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, b = Math.random() * 2 - 0.6, s = forca * (0.4 + Math.random() * 0.8); this.solta(x, y, z, Math.cos(a) * s, b * s, Math.sin(a) * s, lista[i % lista.length], tam * (0.5 + Math.random()), 0.5 + Math.random() * 0.7, 12); } }

  // ---------- nomes e sinais ----------
  letreiro(texto, fundo, tinta = "#14213d") { const t = tela(256, 64, (x) => { x.font = "800 34px Baloo, sans-serif"; const w = Math.min(248, x.measureText(texto).width + 30); x.fillStyle = fundo; x.beginPath(); x.roundRect(128 - w / 2, 6, w, 52, 24); x.fill(); x.fillStyle = tinta; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(texto, 128, 34, 226); }); const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false, sizeAttenuation: false })); s.renderOrder = 9; this.c.add(s); return s; }
  nome(i) { this.carros[i].placa = this.letreiro(this.gente[i].nome, this.corDe(i)); }
  sinal(i, texto) { const c = this.carros[i]; this.apaga(c.selo); c.selo = this.letreiro(texto, "#ffffff"); c.seloAte = this.t + 2.6; }
  apaga(s) { if (!s) return; this.c.remove(s); s.material.map.dispose(); s.material.dispose(); }

  /** e: { bola, bw, some, cs: [{ p, f, u, v, turbo, gig, ima, ton }], past, gelo }. dt em segundos. */
  desenhar(e, dt, op) {
    const { M } = this; this.t += dt; const { P } = M, b = this.bola, [bx, by, bz] = e.bola;
    b.visible = !e.some; b.position.set(bx, by, bz); if (P.disco) { const n = [0, 1, 0], d = M.longe(bx, by, bz); if (d < P.r + 1) M.normal(bx, by, bz, d, n); ex.set(...n); q4.setFromUnitVectors(Y, ex); q5.setFromAxisAngle(Y, (this.gd = (this.gd ?? 0) + dt * 3)); b.quaternion.slerp(q4.multiply(q5), 1); b.position.addScaledVector(ex, -P.r + 0.6); }
    else if (!e.parado) { const [wx, wy, wz] = e.bw, w = Math.hypot(wx, wy, wz); if (w > 0.01) { q4.setFromAxisAngle(ex.set(wx / w, wy / w, wz / w), w * dt); b.quaternion.premultiply(q4).normalize(); } }
    this.gelo.visible = !!e.gelo && !e.some; if (e.gelo) this.gelo.position.copy(b.position);
    const chao = M.chaoEm(bx, bz), alt = Math.max(0, by - chao - P.r); this.marca.visible = !e.some; this.marca.position.set(bx, chao + 0.05, bz); this.marca.scale.setScalar(P.r * (1 + Math.min(1, alt / 12) * 0.7)); this.marca.material.opacity = Math.min(0.95, 0.25 + alt * 0.12);
    const s = P.r * 2.3 * (1 - Math.min(0.5, alt / 30)); this.sombras.setMatrixAt(M.n, e.some ? ZERO : m4.makeScale(s, 1, s).setPosition(bx, chao + 0.04, bz));
    for (let i = 0; i < M.n; i++) {
      const c = this.carros[i], q = e.cs[i], g = q.gig ? 1.5 : 1; ez.set(...q.f).normalize(); ey.set(...q.u).normalize(); ex.crossVectors(ey, ez).normalize(); ey.crossVectors(ez, ex); pp.set(...q.p);
      m4.makeBasis(ex, ey, ez).scale(UM.set(g, g, g)).setPosition(pp); c.m.matrix.copy(m4); c.m.visible = i !== op?.esconde; const vf = q.v[0] * ez.x + q.v[1] * ez.y + q.v[2] * ez.z; c.giro += (vf * dt) / 0.36; c.vira += ((q.vira ?? 0) * 0.45 - c.vira) * Math.min(1, dt * 12);
      for (let k = 0; k < 4; k++) { const lx = (k % 2 ? 1 : -1) * 0.78, lz = k < 2 ? 0.86 : -0.86; q4.setFromAxisAngle(ey.set(0, 1, 0), k < 2 ? -c.vira : 0); q5.setFromAxisAngle(ez.set(1, 0, 0), c.giro); const w = MR.compose(PR.set(lx, -ALTO_RODA, lz), q4.multiply(q5), UM.set(1, 1, 1)); this.rodas.setMatrixAt(i * 4 + k, c.m.visible ? w.premultiply(c.m.matrix) : ZERO); }
      const cy = M.chaoEm(q.p[0], q.p[2]), h = q.p[1] - cy; ey.set(...q.u); if (h < 1.6 * g && ey.y > 0.6) { ez.set(...q.f); ex.crossVectors(ey, ez); m4.makeBasis(ex, ey, ez).scale(UM.set(2.3 * g, 1, 3.5 * g)).setPosition(pp.addScaledVector(ey, -0.57 * g)); } else m4.makeScale(2.6 * g, 1, 2.6 * g).setPosition(q.p[0], cy + 0.05, q.p[2]); this.sombras.setMatrixAt(i, m4);
      if (q.turbo && !e.parado) for (let k = 0; k < (this.nivel > 2 ? 1 : 2); k++) { const a = 1.4 * g; this.solta(q.p[0] - q.f[0] * a + (Math.random() - 0.5) * 0.5, q.p[1] - q.f[1] * a + 0.05, q.p[2] - q.f[2] * a + (Math.random() - 0.5) * 0.5, q.v[0] * 0.35 - q.f[0] * 5, q.v[1] * 0.3 + 0.6, q.v[2] * 0.35 - q.f[2] * 5, k ? "#ff7b00" : "#ffe066", 0.5, 0.28); }
      const lim = op?.nomes ?? 0.05; c.placa.visible = i !== op?.eu && !op?.semNomes; if (c.placa.visible) { c.placa.position.set(q.p[0], q.p[1] + 1.9 * g, q.p[2]); c.placa.scale.set(lim * 4, lim, 1); } if (c.selo) { if (this.t > c.seloAte) { this.apaga(c.selo); c.selo = null; } else { c.selo.position.set(q.p[0], q.p[1] + 3.1 * g, q.p[2]); c.selo.scale.set(lim * 6, lim * 1.5, 1); } }
    }
    const pul = 0.5 + 0.12 * Math.sin(this.t * 4); M.pastilhas.forEach(([x, z, k], i) => { const y = M.chaoEm(x, z), vale = !e.past[i]; this.pPeq.setMatrixAt(i, vale && !k ? m4.makeScale(1, 1, 1).setPosition(x, y + 0.16, z) : ZERO); this.pGra.setMatrixAt(i, vale && k ? m4.makeScale(1, 1, 1).setPosition(x, y + 0.9 + pul * 0.5, z) : ZERO); }); for (const m of [this.pPeq, this.pGra, this.rodas, this.sombras]) m.instanceMatrix.needsUpdate = true;
    const f = this.fa; for (let i = 0; i < f.n; i++) { if (f.vida[i] <= 0) { f.s[i] = 0; continue; } f.vida[i] -= dt; const k = Math.max(0, f.vida[i] / f.de[i]); f.v[i * 3 + 1] -= f.g[i] * dt; for (let q = 0; q < 3; q++) f.p[i * 3 + q] += f.v[i * 3 + q] * dt; if (f.g[i] && f.p[i * 3 + 1] < 0.1) f.p[i * 3 + 1] = 0.1; f.s[i] = f.t[i] * k; } for (const k of ["position", "cor", "tam"]) this.pontos.geometry.attributes[k].needsUpdate = true;
    this.fora.visible = NIVEIS[this.nivel].fora; this.r.render(this.c, this.cam);
  }
  tamanho(w, h) { this.w = w; this.h = h; const d = Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr); this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.pontos.material.uniforms.alto.value = (h * d) / 1.3; }
  soltar() { this.c.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); this.c.background?.dispose?.(); this.r.dispose(); this.r.forceContextLoss(); }
}
const MR = new T.Matrix4(), PR = V();
