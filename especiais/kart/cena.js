// O palco em 3D do Kart de Massinha: karts, rodas, poderes, faíscas e nomes. Recebe a corrida do motor e desenha; não decide nada.
import * as T from "../../comum/tres/three.min.js?v=76cacd76d3";
import { ABELHA, BOLOTA, CARGA, KARTS, LARGA, pista, PILOTOS, PUDIM, SABAO } from "./motor.js?v=76cacd76d3";
import { CORPOS, kartInteiro, malha, peca, roda } from "./modelos.js?v=76cacd76d3";
import { Massa } from "./massa.js?v=76cacd76d3";
import { materiais, Mundo, soltarGrao, Vivos } from "./mundo.js?v=76cacd76d3";

export const NIVEIS = [{ dpr: 2, po: 240 }, { dpr: 1.5, po: 200 }, { dpr: 1.2, po: 130 }, { dpr: 1, po: 80 }, { dpr: 0.75, po: 40 }]; // do bom para o fraco
const RAD = Math.PI / 32768, POEIRA = { 1: [0.93, 0.8, 0.55], 2: [0.85, 0.95, 1], 3: [0.75, 0.55, 0.36] }, COR_CARGA = [[1, 1, 1], [0.35, 0.75, 1], [1, 0.62, 0.15], [1, 0.4, 0.85]], TAM = 1.12;
const rgb = (c) => { const k = parseInt(c.slice(1), 16); return [(k >> 16 & 255) / 255, (k >> 8 & 255) / 255, (k & 255) / 255]; };

class Po {
  constructor(max) {
    this.max = max; this.i = 0; this.v = new Float32Array(max * 3); this.t = new Float32Array(max * 2); this.pos = new Float32Array(max * 3); this.cor = new Float32Array(max * 4); this.tam = new Float32Array(max); this.g = new T.BufferGeometry();
    for (const [n, a, k] of [["position", this.pos, 3], ["tom", this.cor, 4], ["tam", this.tam, 1]]) this.g.setAttribute(n, new T.BufferAttribute(a, k).setUsage(T.DynamicDrawUsage));
    this.m = new T.ShaderMaterial({ uniforms: { uPonto: { value: 600 } }, vertexShader: "attribute vec4 tom; attribute float tam; varying vec4 vT; uniform float uPonto; void main() { vT = tom; vec4 q = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; gl_PointSize = min(uPonto * .05, tam * uPonto / max(.5, -q.z)); }", fragmentShader: "varying vec4 vT; void main() { vec2 d = gl_PointCoord - .5; float r = dot(d, d); if (r > .25 || vT.a < .01) discard; gl_FragColor = vec4(vT.rgb * (1.05 - r * 1.2), vT.a); }", transparent: true, depthWrite: false });
    this.o = new T.Points(this.g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 20; this.vivos = 0;
  }
  solta(x, y, z, vx, vy, vz, cor, tam, dura, a = 1) { const i = this.i; this.i = (i + 1) % this.max; this.pos.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.t[i * 2] = dura; this.t[i * 2 + 1] = dura; this.cor.set([cor[0], cor[1], cor[2], a], i * 4); this.tam[i] = tam; }
  anda(dt) { for (let i = 0; i < this.max; i++) { if (this.t[i * 2] <= 0) { if (this.cor[i * 4 + 3]) this.cor[i * 4 + 3] = 0; continue; } this.t[i * 2] -= dt; const k = i * 3; this.v[k + 1] -= 7 * dt; for (let q = 0; q < 3; q++) this.pos[k + q] += this.v[k + q] * dt; this.cor[i * 4 + 3] = Math.max(0, Math.min(1, (this.t[i * 2] / this.t[i * 2 + 1]) * 1.6)); } for (const a of Object.values(this.g.attributes)) a.needsUpdate = true; }
  solta_tudo() { this.g.dispose(); this.m.dispose(); }
}

export class Cena {
  constructor(tela) {
    this.gestao = T.ColorManagement.enabled; T.ColorManagement.enabled = false;
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: "high-performance", stencil: false }); this.r.outputColorSpace = T.LinearSRGBColorSpace; this.r.info.autoReset = true;
    this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(68, 1, 0.3, 620); this.mat = materiais(); this.nivel = 0; this.lixo = []; this.karts = []; this.t = 0; this.tam = [1, 1];
    this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.Q2 = new T.Quaternion(); this.E = new T.Vector3(); this.V = new T.Vector3(); this.W = new T.Vector3(); this.EU = new T.Euler(); this.cor = new T.Color();
  }
  tamanho(w, h, nivel = this.nivel) { this.nivel = nivel; this.tam = [w, h]; this.r.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, NIVEIS[nivel].dpr)); this.r.setSize(w, h, false); this.cam.aspect = w / Math.max(1, h); this.cam.updateProjectionMatrix(); }
  limpar() { this.mundo?.soltar(); this.vivos?.soltar(); this.mundo = this.vivos = null; for (const x of this.lixo.splice(0)) x.dispose(); this.cena.clear(); this.karts = []; this.selos = null; this.po?.solta_tudo(); this.po = null; }
  guarda(o) { this.lixo.push(o); return o; }
  bando(geo, mat, n, cor = false) { const im = new T.InstancedMesh(this.guarda(geo), mat, n); im.instanceMatrix.setUsage(T.DynamicDrawUsage); if (cor) im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(T.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; this.guarda(im); this.cena.add(im); return im; }
  poeEm(im, x, y, z, q, ex, ey = ex, ez = ex, cor = null) { if (im.count >= im.instanceMatrix.count) return; im.setMatrixAt(im.count, this.M.compose(this.V.set(x, y, z), q, this.E.set(ex, ey, ez))); if (cor) im.instanceColor.array.set(cor, im.count * 3); im.count++; }
  /** gente: [{ k, p, cor, nome, aro }]. aro: a cor da equipe, se houver. */
  porKarts(gente) {
    this.gente = gente; this.karts = gente.map((g) => { const o = new T.Mesh(this.guarda(kartInteiro(KARTS[g.k].id, PILOTOS[g.p].id, g.cor)), g.vulto ? this.mat.vulto : this.mat.massa); if (g.vulto) o.renderOrder = 12; o.frustumCulled = false; this.cena.add(o); return o; });
    this.rodas = this.bando(roda(), this.mat.massa, gente.length * 4); const s = new T.CircleGeometry(1, 18); s.rotateX(-Math.PI / 2); this.sombras = this.bando(s, this.mat.sombra, gente.length + 40, true); this.sombras.renderOrder = 5;
  }
  abrir(qual, gente, batalha) {
    this.limpar(); this.p = pista(qual); this.mundo = new Mundo(this.p, this.mat); this.vivos = new Vivos(this.p, this.mat); this.cena.add(this.mundo.grupo, this.vivos.grupo); this.porKarts(gente); const m = this.mat.massa;
    this.caixas = this.bando(peca("caixa"), m, this.p.caixas.length); this.coisas = { [SABAO]: this.bando(peca("sabao"), m, 40), [BOLOTA]: this.bando(peca("bolota"), m, 24), [ABELHA]: this.bando(peca("abelha"), m, 24), [PUDIM]: this.bando(peca("pudim"), m, 24) };
    this.chamas = this.bando(peca("chama"), m, gente.length * 2); this.bolhas = this.bando(new T.SphereGeometry(1, 18, 12), this.mat.bolha, gente.length + 4, true); this.bolhas.renderOrder = 15; this.baloes = batalha ? this.bando(peca("balao"), m, gente.length * 3, true) : null;
    this.po = new Po(NIVEIS[0].po); this.cena.add(this.po.o); this.nomes(gente); this.passou = 0;
  }
  /** Os nomes em cima dos karts: uma folha só de letras, desenhada uma vez. */
  nomes(gente) {
    const L = 256, A = 48, c = document.createElement("canvas"); c.width = L * 2; c.height = A * Math.ceil(gente.length / 2 + 0.5); const x = c.getContext("2d"); x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
    gente.forEach((g, i) => { const a = (i % 2) * L + L / 2, b = ((i >> 1) + 0.5) * A; let t = 32; do x.font = `800 ${t}px Baloo, sans-serif`; while (x.measureText(g.nome).width > L - 16 && --t > 12); x.lineWidth = 8; x.strokeStyle = "#0b1330"; x.strokeText(g.nome, a, b); x.fillStyle = g.aro ?? "#fff"; x.fillText(g.nome, a, b); });
    const tx = this.guarda(new T.CanvasTexture(c)); tx.colorSpace = T.NoColorSpace; tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; const g = this.guarda(new T.InstancedBufferGeometry()), P = new T.PlaneGeometry(1, 1); g.index = P.index; g.setAttribute("position", P.attributes.position); g.setAttribute("uv", P.attributes.uv); g.setAttribute("lugar", new T.InstancedBufferAttribute(new Float32Array(gente.length * 4), 4).setUsage(T.DynamicDrawUsage)); g.setAttribute("folha", new T.InstancedBufferAttribute(Float32Array.from(gente.flatMap((_, i) => [(i % 2) / 2, 1 - (((i >> 1) + 1) * A) / c.height])), 2));
    const m = this.guarda(new T.ShaderMaterial({ uniforms: { uF: { value: tx }, uE: { value: new T.Vector2(1, 1) }, uH: { value: A / c.height } }, vertexShader: "attribute vec4 lugar; attribute vec2 folha; varying vec2 vU; varying float vA; uniform vec2 uE; uniform float uH; void main() { vU = folha + uv * vec2(.5, uH); vec4 q = projectionMatrix * viewMatrix * vec4(lugar.xyz, 1.); vA = lugar.w; q.xy += position.xy * uE * q.w * clamp(16. / q.w, .55, 1.3); gl_Position = q; }", fragmentShader: "uniform sampler2D uF; varying vec2 vU; varying float vA; void main() { vec4 c = texture2D(uF, vU); if (c.a * vA < .02) discard; gl_FragColor = vec4(c.rgb, c.a * vA); }", transparent: true, depthWrite: false }));
    this.selos = new T.Mesh(g, m); this.selos.frustumCulled = false; this.selos.renderOrder = 30; this.cena.add(this.selos);
  }
  rodasDe(i, m, giro, vira) { // m: a matriz do kart
    const c = CORPOS[KARTS[this.gente[i].k].id].rodas; for (let k = 0; k < 4; k++) { const frente = k < 2, r = frente ? c[3] : c[4], lado = k & 1 ? 1 : -1; this.EU.set(giro / r, frente ? vira : 0, 0, "YXZ"); this.Q2.setFromEuler(this.EU); this.M.compose(this.V.set(lado * (c[0] + (frente ? 0 : 0.05)), r, frente ? c[1] : c[2]), this.Q2, this.E.set(r, r, r)); this.M.premultiply(m); this.rodas.setMatrixAt(this.rodas.count++, this.M); }
  }
  /**
   * est: { v: a corrida (para as caixas e coisas), pos: [{ x, y, z, a, k }], passo: com fração, eu, tv, tempo }. pos.a: rumo em voltas de 65536; pos.k: o kart do motor.
   */
  desenhar(est, dt) {
    const { v, pos, passo, eu } = est, t = (this.t += dt), N = NIVEIS[this.nivel], p = this.p, corre = passo >= LARGA; this.mat.u.uTempo.value = t; this.vivos.mexer(passo, t);
    this.rodas.count = this.sombras.count = this.chamas.count = this.bolhas.count = this.caixas.count = 0; if (this.baloes) this.baloes.count = 0; for (const k in this.coisas) this.coisas[k].count = 0; const S = this.selos.geometry.attributes.lugar.array, cam = this.cam.position;
    for (let i = 0; i < pos.length; i++) {
      const o = pos[i], k = o.k, m = this.karts[i], hid = o.some; m.visible = !hid; S[i * 4 + 3] = 0; if (hid) continue;
      const d = Math.hypot(o.x - cam.x, o.z - cam.z), noAr = k.ar > 1;
      o.incl = (o.incl ?? 0) + ((k.dr ? -k.dr * 0.12 : -k.g * 0.07) - (o.incl ?? 0)) * Math.min(1, dt * 9); o.lado = (o.lado ?? 0) + ((k.dr ? -k.dr * 0.42 : 0) - (o.lado ?? 0)) * Math.min(1, dt * 10);
      const sobe = noAr ? Math.max(-0.35, Math.min(0.4, -k.vy * 0.035)) : -Math.max(-0.3, Math.min(0.3, k.vy / Math.max(8, k.v))); o.pitch = (o.pitch ?? 0) + (sobe - (o.pitch ?? 0)) * Math.min(1, dt * 10); o.giro = (o.giro ?? 0) + k.v * dt;
      const gira = k.gi ? (k.gi / (22)) * Math.PI * 4 : k.pi && corre ? t * 13 : k.tr ? (o.trique = (o.trique ?? 0) + dt * 11) : (o.trique = 0), pul = corre && k.v > 1 ? Math.sin(t * 34 + i) * 0.012 : Math.sin(t * 7 + i) * 0.012, e = TAM * (k.so ? 0.78 : 1), sq = o.amassa = Math.max(0, (o.amassa ?? 0) - dt * 5); if (o.eraAr && !noAr) o.amassa = 1; o.eraAr = noAr;
      this.EU.set(o.pitch, o.a * RAD + o.lado + gira, o.incl, "YXZ"); m.position.set(o.x, o.y + pul, o.z); m.quaternion.setFromEuler(this.EU); m.scale.set(e * (1 + sq * 0.12), e * (1 - sq * 0.18), e * (1 + sq * 0.08)); m.updateMatrix(); m.matrixAutoUpdate = false; m.matrixWorldNeedsUpdate = true;
      if (!this.gente[i].vulto) this.rodasDe(i, m.matrix, o.giro, -k.g * 0.42);
      const chao = p.arena ? 0 : o.chao ?? o.y, alt = Math.max(0, o.y - chao); this.poeEm(this.sombras, o.x, chao + 0.07, o.z, this.Q.identity(), 1.35 * e, 1, 1.35 * e, [Math.max(0.25, 1 - alt * 0.25), 0, 0]);
      const fx = Math.sin(o.a * RAD), fz = Math.cos(o.a * RAD);
      if ((k.tu || k.fg) && corre) for (const s of [-1, 1]) { const f = 0.8 + Math.random() * 0.5 + (k.fg ? 0.8 : 0); this.Q.setFromAxisAngle(this.W.set(0, 1, 0), o.a * RAD + o.lado); this.poeEm(this.chamas, o.x - fx * 1.05 + fz * s * 0.3, o.y + 0.42, o.z - fz * 1.05 - fx * s * 0.3, this.Q, f, f, f); }
      if (k.es) this.poeEm(this.bolhas, o.x, o.y + 0.75, o.z, this.Q.identity(), 1.7 + Math.sin(t * 5) * 0.05, undefined, undefined, [0.6, 0.9, 1]); if (k.pi) this.poeEm(this.bolhas, o.x, o.y + 0.75, o.z, this.Q.identity(), 1.65, undefined, undefined, [0.5 + 0.5 * Math.sin(t * 9), 0.5 + 0.5 * Math.sin(t * 9 + 2), 0.5 + 0.5 * Math.sin(t * 9 + 4)]);
      if (this.baloes) for (let b = 0; b < k.bal; b++) { const s = (b - 1) * 0.55; this.poeEm(this.baloes, o.x - fx * 1.1 + fz * s, o.y + 2.25 + Math.sin(t * 3 + b * 2 + i) * 0.08 - Math.abs(b - 1) * 0.18, o.z - fz * 1.1 - fx * s, this.Q.setFromAxisAngle(this.W.set(0, 0, 1), -s * 0.3), 1, 1, 1, rgb(this.gente[i].cor)); }
      if (d < 45 && corre && !k.res) this.fumaca(o, k, fx, fz, dt, N);
      if (i !== eu && !est.semNomes) { S[i * 4] = o.x; S[i * 4 + 1] = o.y + (this.baloes ? 3.15 : 2.2); S[i * 4 + 2] = o.z; S[i * 4 + 3] = d < (est.tv ? 90 : 48) * (this.gente[i].robo ? 0.4 : 1) ? (d < 5 && !est.tv ? 0.25 : 1) : 0; }
    }
    const f = 0.036 * (this.tam[1] < this.tam[0] ? 1 : 0.62); this.selos.material.uniforms.uE.value.set((f * 2 * 5.33 * this.tam[1]) / this.tam[0], f * 2); this.selos.geometry.attributes.lugar.needsUpdate = true;
    for (let j = 0; j < p.caixas.length; j++) { const c = p.caixas[j]; if (v.cx[j] > 8) continue; const e = (v.cx[j] ? 1 - v.cx[j] / 9 : 1) * Math.min(1, (Math.hypot(c.x - cam.x, c.y + 1 - cam.y, c.z - cam.z) - 2.2) / 2.5); if (e <= 0) continue; this.EU.set(0.18, t * 1.6 + j, 0); this.poeEm(this.caixas, c.x, c.y + 1.05 + Math.sin(t * 2.5 + j) * 0.12, c.z, this.Q.setFromEuler(this.EU), e); }
    for (const c of v.coisas) { const o = est.coisas?.get(c.id) ?? c, y = o.y; if (c.t === BOLOTA) { this.EU.set(t * 14, c.b * RAD, 0, "YXZ"); this.Q.setFromEuler(this.EU); this.W.set(0, -0.6, 0).applyQuaternion(this.Q); this.poeEm(this.coisas[c.t], o.x + this.W.x, y + 0.62 + this.W.y, o.z + this.W.z, this.Q, 1); } else this.poeEm(this.coisas[c.t], o.x, y + (c.t === ABELHA ? Math.sin(t * 9) * 0.12 : 0), o.z, this.Q.setFromAxisAngle(this.W.set(0, 1, 0), c.t === ABELHA ? c.b * RAD : c.id), 1); this.poeEm(this.sombras, o.x, y + 0.07, o.z, this.Q.identity(), c.t === PUDIM ? 2.1 : 0.8, 1, c.t === PUDIM ? 2.1 : 0.8, [0.8, 0, 0]); }
    for (const im of [this.rodas, this.sombras, this.chamas, this.bolhas, this.caixas, this.baloes, ...Object.values(this.coisas)]) if (im) { im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    this.po.m.uniforms.uPonto.value = this.tam[1] * this.r.getPixelRatio() * 0.8; this.po.anda(dt); if (this.mundo.C.neve || this.mundo.C.cinza || this.mundo.C.bolhas) this.ar(dt, N);
    if (this.mundo.nuvens) this.mundo.nuvens.rotation.y = t * 0.004; if ((this.passou++ & 7) === 0 || est.corte) { this.cam.updateMatrixWorld(); this.mundo.enxergar(this.cam, this.nivel); }
    this.r.render(this.cena, this.cam);
  }
  fumaca(o, k, fx, fz, dt, N) {
    const P = this.po, r = Math.random, tras = (s) => [o.x - fx * 0.85 + fz * s * 0.75, o.y + 0.15, o.z - fz * 0.85 - fx * s * 0.75], chance = (n) => r() < n * dt * (N.po / 240); if (k.ar > 1) return;
    if (k.dr) { const n = k.ca >= CARGA[2] ? 3 : k.ca >= CARGA[1] ? 2 : k.ca >= CARGA[0] ? 1 : 0; for (const s of [-1, 1]) if (chance(n ? 55 : 25)) { const [x, y, z] = tras(s); P.solta(x, y, z, -fx * 3 + (r() - 0.5) * 4, 1.5 + r() * 3, -fz * 3 + (r() - 0.5) * 4, COR_CARGA[n], n ? 0.17 + n * 0.03 : 0.3, 0.3 + r() * 0.2); } }
    if (k.v > 6 && !this.p.arena) { const w = this.p.vias[k.via], fora = Math.abs(k.d) > w.l, c = fora ? rgb(this.mundo.C.beira).map((q) => q * 0.86) : POEIRA[w.piso[k.i]]; if (c && chance(fora ? 45 : 14)) { const [x, y, z] = tras(r() < 0.5 ? -1 : 1); P.solta(x, y, z, (r() - 0.5) * 2, 1 + r() * 2, (r() - 0.5) * 2, c, 0.26 + r() * 0.24, 0.4 + r() * 0.3); } }
    if (k.fg && chance(60)) P.solta(o.x - fx * 1.6, o.y + 0.5, o.z - fz * 1.6, (r() - 0.5) * 2, r() * 2, (r() - 0.5) * 2, [1, 0.8, 0.5], 0.7, 0.5); if (k.so && chance(5)) P.solta(o.x, o.y + 1.8, o.z, 0.4, 3.4, 0, [0.7, 0.8, 1], 0.3, 0.8);
  }
  /** Neve, cinza ou bolhinhas em volta da câmera. */
  ar(dt, N) { const c = this.cam.position, C = this.mundo.C, r = Math.random; if (r() < dt * 26 * (N.po / 240)) { const a = r() * 6.28, d = 5 + r() * 22; if (C.bolhas) this.po.solta(c.x + Math.cos(a) * d, c.y - 2 + r() * 4, c.z + Math.sin(a) * d, 0, 7 + r() * 2, 0, [0.85, 0.97, 1], 0.14 + r() * 0.12, 1.3); else this.po.solta(c.x + Math.cos(a) * d, c.y + 5 + r() * 3, c.z + Math.sin(a) * d, (r() - 0.5) * 2, C.neve ? 1 : 2, (r() - 0.5) * 2, C.neve ? [1, 1, 1] : [1, 0.62, 0.35], C.neve ? 0.13 : 0.1, 1.8); } }
  estouro(x, y, z, cor, n = 14, f = 6) { const k = Math.ceil(n * (NIVEIS[this.nivel].po / 240)), r = Math.random; for (let i = 0; i < k; i++) { const a = r() * 6.28; this.po.solta(x, y + 0.6, z, Math.cos(a) * f * (0.4 + r()), 2 + r() * f * 0.8, Math.sin(a) * f * (0.4 + r()), Array.isArray(cor[0]) ? cor[i % cor.length] : cor, 0.22 + r() * 0.22, 0.5 + r() * 0.4); } }

  // ---------- fora da corrida: a vitrine (escolher o kart) e o pódio ----------
  vitrine(gente, podio = false) {
    this.limpar(); const u = this.mat.u, n = gente.length; u.uCeu.value.setRGB(0.99, 0.87, 0.72); u.uAlto.value.setRGB(0.45, 0.62, 0.98); u.uCor.value.setRGB(1, 0.95, 0.82); u.uAmb.value.setRGB(0.74, 0.77, 0.97); u.uForca.value = 0.6; u.uLonge.value = 400;
    const c = new T.Mesh(this.guarda(new T.SphereGeometry(300, 16, 10)), this.mat.ceu); c.frustumCulled = false; c.renderOrder = -50; this.cena.add(c); this.porKarts(gente); const b = new Massa(), col = podio ? n : n <= 1 ? 1 : n <= 4 ? n : Math.ceil(n / 2); this.lugares = gente.map((_, i) => { if (podio) { const x = [0, -2.9, 2.9][i] + (n === 2 ? 1.45 : 0), h = [1.7, 1.1, 0.7][i]; b.cx(x, 0, 0, 2.7, h, 2.7, ["#ffc93c", "#d5dbe8", "#e0965a"][i], { b: 0.15 }); return [x, h, 0]; } const l = (i / col) | 0, m = l ? n - col : col; return [((i % col) - (m - 1) / 2) * 2.9, 0.3, l * -3.4]; });
    if (!podio) for (const [x, , z] of this.lugares) b.ci(x, 0, z, 1.35, 0.3, "#fff3dc", { n: 24, b: 0.08 }).an(x, 0.3, z, 1.3, 0.06, "#ff6b5e", { rx: 1.5708, n: 24 }); b.ci(0, -0.5, -1, 60, 0.5, "#ffc98a", { n: 40 }); const chao = new T.Mesh(this.guarda(malha(b)), this.mat.massa); chao.frustumCulled = false; this.cena.add(chao); this.larg = podio ? (n > 2 ? 8.6 : 6.6) : Math.max(1, col) * 2.9 + 0.6; this.podio = podio; this.filas = podio ? 1 : Math.ceil(n / col);
  }
  desenharVitrine(dt, tapa = 0) { // tapa: que fração de baixo da tela está coberta
    const t = (this.t += dt), a = this.cam.aspect, livre = 1 - tapa, alt = (this.podio ? 4.6 : 3) + (this.filas - 1) * 1.6, fov = 32, tg = Math.tan((fov * Math.PI) / 360), d = Math.max((this.larg / 2) / (tg * a), alt / 2 / (tg * livre)) + 2.2; this.cam.fov = fov; this.cam.updateProjectionMatrix(); this.rodas.count = this.sombras.count = 0;
    const alvo = this.podio ? 1.7 : 1.05, desce = d * tg * tapa; this.cam.position.set(Math.sin(t * 0.25) * 0.5, alvo + d * 0.24 - desce, d); this.cam.lookAt(0, alvo - desce, 0);
    this.lugares.forEach(([x, y, z], i) => { const m = this.karts[i], g = this.podio ? 0.35 * Math.sin(t * 0.9 + i) : t * 0.8 + i * 0.5, s = this.podio ? Math.abs(Math.sin(t * 4 + i)) * 0.22 : 0; m.position.set(x, y + s, z); m.rotation.set(0, g, 0); m.updateMatrix(); m.matrixAutoUpdate = false; m.matrixWorldNeedsUpdate = true; this.rodasDe(i, m.matrix, t * 2, Math.sin(t) * 0.3); this.poeEm(this.sombras, x, y + 0.04, z, this.Q.identity(), 1.3, 1, 1.3, [0.8, 0, 0]); });
    for (const im of [this.rodas, this.sombras]) { im.visible = true; im.instanceMatrix.needsUpdate = true; } this.sombras.instanceColor.needsUpdate = true; this.r.render(this.cena, this.cam);
  }
  soltar() { this.limpar(); for (const [k, m] of Object.entries(this.mat)) if (k !== "u") m.dispose(); soltarGrao(); this.r.dispose(); this.r.forceContextLoss(); T.ColorManagement.enabled = this.gestao; }
}
