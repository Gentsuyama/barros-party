// O palco em 3D do Buraco Comilão. Só desenha: recebe o jogo do motor e mostra. Uma malha por tipo de coisa, repetida quantas vezes for preciso,
// então a tela inteira sai em 50 a 100 chamadas de desenho. O buraco é de verdade: o chão não é pintado ali, e a coisa cai lá dentro.
import * as T from "../../comum/tres/three.min.js";
import { BIOMAS } from "./biomas.js";
import { moldar } from "./formas.js";
import { Massa } from "./massa.js";
import { mistura, pintarChao } from "./chao.js";
import { CABE, cela, COS, escorrega, FINA, gerar, LADO, lugarDe, SEN, vao } from "./motor.js";

const SOL = new T.Vector3(-0.46, 1, 0.4).normalize(), G = 30, LIMITE = 16;
/** Do bom para o fraco: nitidez, sombra a partir de que tamanho (99 = sem), detalhe (pontos na tela para usar a malha cheia), coisas no ar, transparência do que tapa o buraco. */
export const NIVEIS = [{ dpr: 2, sombra: 0, cheio: 15, ar: 90, fura: true, some: 2 }, { dpr: 1.5, sombra: 0, cheio: 24, ar: 60, fura: true, some: 2.5 }, { dpr: 1.2, sombra: 0.6, cheio: 40, ar: 36, fura: true, some: 3 }, { dpr: 1, sombra: 1.2, cheio: 70, ar: 0, fura: false, some: 3.5 }, { dpr: 0.8, sombra: 99, cheio: 999, ar: 0, fura: false, some: 4 }];

// ---------- os materiais: a conta da luz é feita nos pontos da malha, e a cor sai pronta para a tela ----------
const LUGAR = /* glsl */ `
attribute vec4 lugar; attribute vec4 giro; attribute vec4 tom;
vec3 por(vec3 p) { p *= lugar.w; p = vec3(p.x * giro.x - p.z * giro.y, p.y, p.x * giro.y + p.z * giro.x); float a = length(giro.zw); if (a > .001) { vec2 d = giro.zw / a; float h = dot(p.xz, d), c = cos(a), s = sin(a), k = h * c + p.y * s; p.y = p.y * c - h * s; p.xz += d * (k - h); } return p; }`;
const LUZ = /* glsl */ `
uniform vec3 uSol, uCor, uAmb, uCeu; uniform float uForca, uLonge;
vec3 acender(vec3 base, vec3 n, float brilho) { float s = max(0., dot(n, uSol) * .72 + .28); vec3 l = mix(uAmb, vec3(1.), .5 + .42 * n.y) * .66 + uCor * uForca * s * .86; return mix(base * l, base * 1.06, brilho); }`;
const junta = (uniforms, vertexShader, fragmentShader, o = {}) => new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, vertexColors: true, ...o });

function materiais() {
  const u = { uSol: { value: SOL }, uCor: { value: new T.Color() }, uAmb: { value: new T.Color() }, uCeu: { value: new T.Color() }, uForca: { value: 0.6 }, uLonge: { value: 999 }, uSombra: { value: new T.Color() }, uFoco: { value: new T.Vector4(0, 0, 0, 0) }, uGrao: { value: null }, uCorte: { value: new T.Vector4(0, 0, 0, 0) }, uTela: { value: new T.Vector2(1, 1) }, uTempo: { value: 0 }, uAlvo: { value: new T.Vector3() } };
  const coisa = (fura) => junta(u, `${LUGAR}${LUZ} attribute vec2 modo; varying vec3 vC; varying float vF; uniform vec4 uFoco;
    void main() { vec3 p = por(position) + lugar.xyz, n = normalize(por(normal)); vec3 b = color * mix(vec3(1.), tom.rgb, modo.x);
      vC = acender(b, n, modo.y); vC *= clamp(1. + min(0., p.y) * .11, .16, 1.); vec4 q = viewMatrix * vec4(p, 1.); vC = mix(vC, uCeu, .3 * smoothstep(uLonge, uLonge * 1.9, -q.z)); gl_Position = projectionMatrix * q; vF = tom.a; }`,
  `varying vec3 vC; varying float vF; uniform vec4 uFoco; uniform vec2 uTela;
    void main() { ${fura ? "if (vF < .9) { vec2 d = (gl_FragCoord.xy - uFoco.xy) / uFoco.z; float r = dot(d, d); if (r < 1.) { vec2 g = mod(floor(gl_FragCoord.xy), 2.); float k = (g.x * 2. + g.y * 3. - g.x * g.y * 4.) * .25; if (k < .8 - r * .55) discard; } }" : ""} gl_FragColor = vec4(vC, 1.); }`);
  const est = { stencilWrite: true, stencilRef: 0, stencilFunc: T.EqualStencilFunc, stencilZPass: T.IncrementStencilOp, stencilFail: T.KeepStencilOp, stencilZFail: T.KeepStencilOp };
  const chaoV = `${LUZ} varying vec3 vC; varying vec2 vP; void main() { vP = position.xz; vec4 q = viewMatrix * vec4(position, 1.); vC = mix(color, uCeu, .34 * smoothstep(uLonge, uLonge * 1.9, -q.z)); gl_Position = projectionMatrix * q; }`;
  const chao = (corta) => junta(u, chaoV, `varying vec3 vC; varying vec2 vP; uniform sampler2D uGrao; uniform vec4 uCorte; void main() { ${corta ? "float d = distance(vP, uCorte.xy) - uCorte.z; if (d > 0.) discard; " : ""} vec3 c = vC * (.93 + .14 * texture2D(uGrao, vP * .043).r); ${corta ? "c = mix(c, vec3(1.), smoothstep(-1.1, 0., d) * .85);" : ""} gl_FragColor = vec4(c, 1.); }`, { depthFunc: T.AlwaysDepth, side: T.DoubleSide, stencilWrite: true, stencilRef: 2, stencilFunc: T.NotEqualStencilFunc });
  return {
    u, coisa: [coisa(false), coisa(true)], chao: chao(false), chaoCorta: chao(true),
    // A sombra é a própria coisa achatada no chão, para o lado oposto ao sol. O estêncil não deixa duas sombras somarem, nem sombra dentro do buraco.
    sombra: junta(u, `${LUGAR} uniform vec3 uSol; void main() { vec3 p = por(position) + lugar.xyz; float y = max(0., p.y); p.xz -= uSol.xz / uSol.y * y * .8; gl_Position = projectionMatrix * viewMatrix * vec4(p.x, .015, p.z, 1.); }`, "uniform vec3 uSombra; void main() { gl_FragColor = vec4(uSombra, 1.); }", { vertexColors: false, blending: T.MultiplyBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: T.DoubleSide, ...est }),
    boca: junta(u, `${LUGAR} void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position * lugar.w + lugar.xyz, 1.); }`, "void main() { gl_FragColor = vec4(0.); }", { vertexColors: false, colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 2, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp }),
    fundo: junta(u, `${LUGAR} varying float vY; varying vec3 vT; void main() { vec3 p = position * lugar.w; vY = -position.y; vT = tom.rgb; gl_Position = projectionMatrix * viewMatrix * vec4(p + lugar.xyz, 1.); }`, "varying float vY; varying vec3 vT; void main() { float f = clamp(vY / 1.7, 0., 1.); vec3 c = mix(vT * .62, vec3(.05, .035, .1), smoothstep(0., .5, f)); c *= 1. - .35 * step(.5, fract(vY * 3.2)) * (1. - f); gl_FragColor = vec4(c, 1.); }", { vertexColors: false, side: T.DoubleSide }),
    volta: junta(u, "attribute float g; uniform vec4 uAnel; varying float vG; varying vec2 vP; void main() { vG = g; vec3 p = position * uAnel.z; gl_Position = projectionMatrix * viewMatrix * vec4(p.x + uAnel.x, .06, p.z + uAnel.y, 1.); }", "uniform vec4 uAnel; varying float vG; void main() { gl_FragColor = vG < uAnel.w ? vec4(1., .85, .2, 1.) : vec4(.04, .06, .18, .5); }", { vertexColors: false, transparent: true, depthWrite: false, depthTest: false }),
    // Nomes, coroa e bônus: figurinhas sempre de frente e do mesmo tamanho na tela.
    selo: junta(u, "attribute vec4 lugar; attribute vec4 giro; attribute vec4 tom; attribute vec2 desvio; varying vec2 vU; varying vec4 vT; uniform vec2 uTela; uniform float uFolha; void main() { vU = giro.xy + vec2(position.x + .5, position.y + .5) * giro.zw; vT = tom; vec4 q = projectionMatrix * viewMatrix * vec4(lugar.xyz, 1.); q.xy += (position.xy * vec2(giro.z / giro.w * uFolha, 1.) * lugar.w + desvio) / uTela * 2. * q.w; gl_Position = q; }", "uniform sampler2D uSelos; varying vec2 vU; varying vec4 vT; void main() { vec4 c = texture2D(uSelos, vU); gl_FragColor = vec4(c.rgb * vT.rgb, c.a * vT.a); }", { vertexColors: false, transparent: true, depthTest: false, depthWrite: false }),
    ar: junta(u, `attribute vec4 s; attribute vec3 c; uniform float uTempo, uPonto; uniform vec3 uAlvo, uVento; uniform float uCaixa; varying vec3 vC; void main() { vec3 p = s.xyz * uCaixa + uVento * uTempo * (.7 + s.w * .6); p.x += sin(uTempo * 1.3 + s.w * 40.) * .7; p.z += cos(uTempo * .9 + s.w * 30.) * .5; vec3 o = uAlvo - vec3(.5, 0., .5) * uCaixa; p = vec3(mod(p.x - o.x, uCaixa) + o.x, mod(p.y, uCaixa * .5) + .3, mod(p.z - o.z, uCaixa) + o.z); vC = c; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = uPonto * (.6 + s.w * .8) / -q.z; }`, "varying vec3 vC; void main() { vec2 d = gl_PointCoord - .5; if (dot(d, d) > .24) discard; gl_FragColor = vec4(vC, .85); }", { vertexColors: false, transparent: true, depthWrite: false }),
  };
}

/** Muitas cópias da mesma malha. O lugar de cada cópia são 8 números; só as que aparecem são escritas a cada quadro. */
class Bando {
  constructor(geos, mat, max, ordem = 0) {
    this.max = max; this.lugar = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage); this.giro = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage); this.tom = new T.InstancedBufferAttribute(new Uint8Array(max * 4), 4, true).setUsage(T.DynamicDrawUsage);
    this.geos = geos.map((g) => { const i = new T.InstancedBufferGeometry(); i.index = g.index; for (const [n, a] of Object.entries(g.attributes)) i.setAttribute(n, a); i.setAttribute("lugar", this.lugar); i.setAttribute("giro", this.giro); i.setAttribute("tom", this.tom); return i; });
    this.malha = new T.Mesh(this.geos[0], mat); this.malha.frustumCulled = false; this.malha.renderOrder = ordem; this.n = 0;
  }
  zera() { this.n = 0; }
  poe(x, y, z, e, c, s, ix, iz, r, g, b, a = 255) { if (this.n >= this.max) return; const k = this.n++ * 4, l = this.lugar.array, q = this.giro.array, t = this.tom.array; l[k] = x; l[k + 1] = y; l[k + 2] = z; l[k + 3] = e; q[k] = c; q[k + 1] = s; q[k + 2] = ix; q[k + 3] = iz; t[k] = r; t[k + 1] = g; t[k + 2] = b; t[k + 3] = a; }
  manda(...mais) { const n = this.n; this.malha.visible = n > 0; for (const g of this.geos) g.instanceCount = n; if (n) for (const a of [this.lugar, this.giro, this.tom, ...mais]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
  solta() { for (const g of this.geos) g.dispose(); }
}
const rgb = (c) => { const k = parseInt(c.slice(1), 16); return [k >> 16 & 255, k >> 8 & 255, k & 255]; }, BRANCO = [255, 255, 255];
const mola = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2); // cresce, passa um pouquinho e volta

/** A silhueta de uma coisa: o raio dela em cada fatia de altura. Quem tem pé fino e copa larga (árvore, moinho) afunda o pé e fica preso pela copa. */
const FATIAS = 16;
function silhueta(malha) { const p = malha.attributes.position.array, f = new Float32Array(FATIAS); for (let i = 0; i < p.length; i += 3) { const k = Math.min(FATIAS - 1, Math.max(0, Math.floor((p[i + 1] / malha.alto) * FATIAS))); f[k] = Math.max(f[k], Math.hypot(p[i], p[i + 2])); } return f; }
/** Até onde ela desce num buraco de raio R, com o meio a `d` do centro dele: a primeira fatia que não passa encosta na borda. */
const afunda = (B, R, d) => { let k = 0; while (k < FATIAS * 0.6 && B.fatias[k] + d <= R) k++; return (k / FATIAS) * B.alto; };

/** O tombo de uma coisa na borda, visto de lado: ela gira na borda de cá (a `p` do meio dela) até a lateral bater na borda de lá.
    Quem é bem maior que o vão fica presa, inclinada; quem tampa o buraco inteiro nem mexe. `T`: { a: inclinação, w: velocidade dela, s: quanto escorregou, ux, uz: para onde }. */
const MAX = 1.05, QUICA = 0.28;
function tombar(q, d, r, R, C, alto, dt, teto = MAX) {
  const solta = C > 0 && d < C, aperto = solta ? Math.max(0, 0.24 - 0.5 * Math.max(0, r / R - 1)) : 0, // apoiada dos dois lados ficaria reta: afunda um pouco assim mesmo, para se ver que não coube
    lim = solta ? Math.min(teto, Math.max(aperto, Math.acos(Math.min(1, (r * LADO + C - d) / (2 * C))))) : teto, peso = 24 / (0.8 + 0.28 * alto);
  q.w += (solta ? peso * (0.55 + 0.45 * Math.min(1, (C - d) / (r * LADO + 0.01))) : -peso * 1.25) * dt; q.w *= Math.exp(-dt * 1.4); q.a += q.w * dt;
  if (q.a > lim) { if (q.a - lim > 0.02) q.a = Math.max(lim, q.a - dt * 5); else q.a = lim; if (q.w > 0) q.w = q.w > 0.5 ? -q.w * QUICA : 0; } // bateu na lateral
  if (q.a < 0) { q.a = 0; q.w = q.w < -0.5 ? -q.w * QUICA : 0; } // bateu no chão: balança e para
  return solta || q.a > 0.004 || Math.abs(q.w) > 0.05;
}

/** Um mapa montado: o chão, e um bando por tipo. */
class Lugar {
  constructor(cena, mapa) {
    this.cena = cena; this.mapa = mapa; this.B = BIOMAS[mapa.b]; this.era = null; this.quedas = new Map(); this.tortas = new Map(); this.bandos = null; this.grupo = new T.Group(); this.fila = mapa.nomes.map((_, i) => i); this.moldes = [];
    this.quantos = new Uint16Array(mapa.nomes.length); for (const t of mapa.t) this.quantos[t]++;
  }
  /** Faz um pedaço da montagem por vez. Devolve true quando acabou. */
  montar(tudo = false) {
    while (this.fila.length) { const t = this.fila.pop(); if (this.quantos[t]) { const cheio = moldar(this.mapa.b, this.mapa.nomes[t]), leve = moldar(this.mapa.b, this.mapa.nomes[t], true).malha; this.moldes[t] = { geos: [cheio.malha, leve], alto: cheio.malha.alto, fatias: silhueta(cheio.malha), tons: cheio.tons?.map(rgb) ?? null }; } if (!tudo) return false; }
    if (this.bandos) return true;
    this.chao = new T.Mesh(pintarChao(this.mapa), this.cena.mat.chao); this.chao.frustumCulled = false; this.chao.renderOrder = -20; this.grupo.add(this.chao);
    this.bandos = this.moldes.map((m, t) => { if (!m) return null; const b = new Bando(m.geos, this.cena.mat.coisa[1], this.quantos[t], 0), s = new T.Mesh(b.geos[1], this.cena.mat.sombra); s.frustumCulled = false; s.renderOrder = -10; this.grupo.add(b.malha, s); return { ...m, b, s, r: this.mapa.R[t] }; });
    return true;
  }
  /** O que o motor já comeu desde o quadro passado começa a cair; o que ele desfez volta para o lugar. */
  comparar(foi, tempo, passo) {
    if (!this.era) { this.era = foi.slice(); return; }
    const { era, mapa } = this;
    for (let o = 0; o < foi.length; o++) if (foi[o] !== era[o]) {
      if (foi[o] && !era[o] && foi[o] !== 255) { const a = mapa.anda[o], l = a < 0 ? null : lugarDe(mapa, a, passo); this.quedas.set(o, { i: foi[o] - 1, x: l ? l.x : mapa.x[o], z: l ? l.y : mapa.y[o], g: l ? l.g : mapa.g[o] * 16, T: this.tortas.get(o) ?? null, y: 0, v: 0, nova: true }); this.tortas.delete(o); }
      else if (!foi[o]) this.quedas.delete(o);
      era[o] = foi[o];
    }
  }
  desenhar(j, vis, corte, dt = 0) {
    const { mapa, bandos, tortas } = this, { buracos } = j, N = NIVEIS[this.cena.nivel], perto = [], L = {};
    for (const b of bandos) b?.b.zera();
    for (const h of buracos) if (h.r > 0.05) perto.push(h);
    const minimo = (N.some * (j.jogo ? 1 : 0.8)) / vis.ponto, { x0, x1, z0, z1 } = vis;
    const um = (o, x, z, g) => {
      const t = mapa.t[o], B = bandos[t], r = B.r; if (r < minimo && !corte) return;
      const folga = r + B.alto * 0.55; if (z < z0 - r || z > z1 + folga) return; const f = (z - z0) / (z1 - z0), a = vis.a0 + (vis.a1 - vis.a0) * f; if (x < vis.cx - a - folga || x > vis.cx + a + folga) return;
      let e = 1, ix = 0, iz = 0, y = 0;
      if (corte) { const d = corte.r - Math.hypot(x - corte.x, z - corte.z); if (corte.novo) { if (d < 0) return; e = mola(d / 9); } else if (d > 0) return; }
      let T = tortas.get(o), boca = null, melhor = 1e9;
      for (const h of perto) { const dx = h.x - x, dz = h.z - z, d2 = dx * dx + dz * dz, m = h.r + r; if (d2 < m * m && d2 < melhor) { melhor = d2; boca = h; } }
      if (boca || T) {
        const R = boca ? boca.r : 0, cabe = r <= R * CABE, rp = cabe ? r : Math.max(B.fatias[0], B.fatias[1]), C = boca ? vao(R, rp) : 0, d = Math.sqrt(melhor), pega = j.pend?.get(o);
        if (!T && C > 0 && d < C) tortas.set(o, T = { a: 0, w: 0.3, s: 0, ux: 0, uz: 1, p: 0, f: 0, em: 0 });
        if (T) {
          if (T.em !== j.tempo) { // uma conta por quadro
            T.em = j.tempo; if (C > 0 && d < C) { if (d > 0.02) { T.ux = (boca.x - x) / d; T.uz = (boca.z - z) / d; } T.p = C - d; }
            const s = pega && boca ? Math.min(d, escorrega(R, pega[1])) : 0; T.s += (s - T.s) * (1 - Math.exp(-dt / (s > T.s ? 0.04 : 0.12))); const f = boca && !cabe ? afunda(B, R, d) : 0; T.f += (f - T.f) * (1 - Math.exp(-dt / (f > T.f ? 0.16 : 0.07))); T.vivo = tombar(T, d, rp, R, C, B.alto, dt, f > 0 ? 0.24 : rp < r * 0.8 ? 0.4 : MAX) || T.f > 0.01;
          }
          if (!T.vivo && T.s < 0.01) tortas.delete(o); else { ix = T.ux * T.a; iz = T.uz * T.a; const v = T.s + T.p * (Math.cos(T.a) - 1); x += T.ux * v; z += T.uz * v; y = -T.p * Math.sin(T.a) - T.f; }
        } else if (boca.v > 0.02 && r > R * CABE) { const q = Math.sin(j.tempo * 38 + o) * 0.018 * Math.min(1, boca.v * 3); ix = q; iz = q * 0.6; } // tampa o buraco: só treme com ele raspando embaixo
      }
      const c = B.tons ? B.tons[mapa.c[o] % B.tons.length] : BRANCO, k = Math.round(g) & (FINA - 1), tapa = N.fura && j.foco && z > j.foco.z && z - j.foco.z < B.alto * 1.1 + r && Math.abs(x - j.foco.x) < j.foco.r + r && B.alto > j.foco.r * 0.5;
      B.b.poe(x, y, z, e, COS[k], SEN[k], ix, iz, c[0], c[1], c[2], tapa ? 128 : 255);
    };
    const i0 = cela(mapa, x0 - 4), i1 = cela(mapa, x1 + 4), k0 = cela(mapa, z0 - 8), k1 = cela(mapa, z1 + 14), { era } = this;
    for (let b = k0; b <= k1; b++) for (let a = i0; a <= i1; a++) for (const o of mapa.celas[b * mapa.lado + a]) if (!era[o]) um(o, mapa.x[o], mapa.y[o], mapa.g[o] * 16);
    for (let a = 0; a < mapa.mv.length; a++) { const o = mapa.mv[a].o; if (era[o]) continue; const l = lugarDe(mapa, a, j.passo, L); if (Math.abs(l.x) > mapa.meia + 3 || Math.abs(l.y) > mapa.meia + 3) continue; um(o, l.x, l.y, l.g); }
    // As que estão caindo: descem presas entre as laterais. Quem entra justo desce quase em pé, raspando; quem é miúda tomba à vontade. Se o buraco anda, a parede leva junto.
    for (const [o, q] of this.quedas) {
      const h = buracos[q.i], B = bandos[mapa.t[o]]; if (!h || !B || h.r < 0.1) { this.quedas.delete(o); continue; }
      const r = B.r, w = r * LADO, C = Math.max(w, vao(h.r, r));
      if (q.nova) {
        q.nova = false; const dx = h.x - q.x, dz = h.z - q.z, d = Math.hypot(dx, dz); q.T ??= { a: 0, w: 0, s: 0, p: Math.max(0, C - d), ux: d > 0.02 ? dx / d : 0, uz: d > 0.02 ? dz / d : 1 };
        const T = q.T, v = T.s + T.p * (Math.cos(T.a) - 1); q.dx = q.x + T.ux * v - h.x; q.dz = q.z + T.uz * v - h.z; q.y = -T.p * Math.sin(T.a) - (T.f ?? 0); q.a = T.a; q.w = Math.max(T.w, 6 / (1 + 0.5 * B.alto)); q.roda = ((o % 7) - 3) * 14;
      }
      const T = q.T, fundo = Math.min(B.alto, Math.max(0.05, -q.y)), sobra = 2 * (C - w * Math.cos(q.a)), lim = Math.min(1.35, Math.asin(Math.min(1, Math.max(0, sobra) / fundo))), preso = q.a >= lim - 0.001;
      q.v -= G * (0.75 + 0.1 * r) * (preso ? 0.6 : 1) * dt; q.y += q.v * dt; q.w *= Math.exp(-dt * 0.6); q.a += q.w * dt; if (q.a > lim) { q.a += (lim - q.a) * (1 - Math.exp(-dt / 0.03)); q.w = q.w > 0 ? -q.w * QUICA : q.w; } if (q.a < 0) { q.a = 0; q.w = Math.abs(q.w) * QUICA; }
      const cabe = Math.max(0, C - w), fora = Math.hypot(q.dx, q.dz); if (fora > cabe) { const k = 1 - (1 - cabe / fora) * (1 - Math.exp(-dt / 0.05)); q.dx *= k; q.dz *= k; }
      if (q.y < -B.alto - 2.2 * Math.max(1.2, h.r)) { this.quedas.delete(o); continue; }
      const g = Math.round(q.g + (r < h.r * 0.6 ? q.roda * -q.y * 0.4 : 0)) & (FINA - 1), c = B.tons ? B.tons[mapa.c[o] % B.tons.length] : BRANCO; B.b.poe(h.x + q.dx, q.y, h.z + q.dz, 1, COS[g], SEN[g], T.ux * q.a, T.uz * q.a, c[0], c[1], c[2]);
    }
    if (tortas.size > 40) for (const [o, T] of tortas) if (j.tempo - T.em > 1) tortas.delete(o); // saiu da tela tombando
    for (const B of bandos) if (B) { const g = B.r * vis.ponto > N.cheio ? 0 : 1; B.b.malha.geometry = B.b.geos[g]; B.b.malha.material = this.cena.mat.coisa[N.fura && j.jogo ? 1 : 0]; B.b.manda(); B.s.visible = B.b.n > 0 && B.r >= N.sombra && B.r * vis.ponto > 3; }
  }
  solta() { this.cena.palco.remove(this.grupo); this.chao?.geometry.dispose(); for (const B of this.bandos ?? []) B?.b.solta(); for (const m of this.moldes) for (const g of m?.geos ?? []) g.dispose(); this.bandos = null; this.moldes = []; this.fila = []; }
}

const FIGURAS = ["👑", "⚡", "🧲", "🍞", "VOCÊ", "🛡️"];
export class Cena {
  /** Lança um erro se o aparelho não tiver 3D. */
  constructor(tela, { cores, nomes, eu, jogo, nivel = 0 }) {
    this.tela = tela; this.cores = cores.map(rgb); this.nomes = nomes; this.eu = eu; this.jogo = jogo; this.nivel = nivel;
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, stencil: true, alpha: false, powerPreference: "high-performance" });
    this.r.outputColorSpace = T.LinearSRGBColorSpace; T.ColorManagement.enabled = false; this.r.sortObjects = true; this.r.info.autoReset = true;
    this.palco = new T.Scene(); this.palco.matrixWorldAutoUpdate = false; this.cam = new T.PerspectiveCamera(36, 1, 1, 900); this.mat = materiais(); this.lugar = this.velho = null; this.prontos = new Map(); this.corte = null; this.larg = this.alto = 0; this.tempo = 0; this.olhar = null;
    const g = document.createElement("canvas"), t = (g.width = g.height = 128), x = g.getContext("2d"); x.fillStyle = "#808080"; x.fillRect(0, 0, t, t); for (let i = 0; i < 260; i++) { const r = 4 + ((i * 7919) % 17), a = (i * 5167) % t, b = (i * 3571) % t; for (const u of [0, t, -t]) for (const v of [0, t, -t]) { const s = x.createRadialGradient(a + u, b + v, 0, a + u, b + v, r); s.addColorStop(0, i % 2 ? "#ffffff30" : "#00000030"); s.addColorStop(1, i % 2 ? "#ffffff00" : "#00000000"); x.fillStyle = s; x.fillRect(a + u - r, b + v - r, r * 2, r * 2); } }
    const grao = new T.CanvasTexture(g); grao.wrapS = grao.wrapT = T.RepeatWrapping; grao.colorSpace = T.NoColorSpace; this.mat.u.uGrao.value = grao; this.grao = grao;
    const n = nomes.length, molde = (f, r) => { const m = new Massa(); f(m); return m.pronta(r); }, disco = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), tubo = new T.LatheGeometry([[1.01, 0.01], [0.99, -0.3], [0.96, -0.8], [0.86, -1.7], [0, -1.72]].map((q) => new T.Vector2(...q)), 36);
    // O buraco: a boca (só marca onde o chão não entra), a garganta, a beirada de massinha e dois olhos na beirada de trás.
    this.boca = new Bando([disco], this.mat.boca, n, -30); this.garganta = new Bando([tubo], this.mat.fundo, n, -5);
    this.beira = new Bando([molde((m) => m.an(0, 0, 0, 1.075, 0.1, "#ffffff", { rx: 1.5708, n: 40, k: 8, t: 1 }), 1.175)], this.mat.coisa[0], n, 1);
    this.olho = new Bando([molde((m) => m.bo(0, 0, 0, 1, "#ffffff", { m: 8, n: 14, l: 0.35 }), 1)], this.mat.coisa[0], n * 2, 1); this.pupila = new Bando([molde((m) => m.bo(0, 0, 0, 1, "#1b1830", { m: 6, n: 10 }), 1)], this.mat.coisa[0], n * 2, 1); this.brilho = new Bando([molde((m) => m.bo(0, 0, 0, 1, "#ffffff", { m: 4, n: 6, l: 1 }), 1)], this.mat.coisa[0], n * 2, 1);
    this.partes = [this.boca, this.garganta, this.beira, this.olho, this.pupila, this.brilho];
    { const a = new T.RingGeometry(1.24, 1.36, 64, 1, Math.PI / 2, -Math.PI * 2), q = a.attributes.position, gs = new Float32Array(q.count); for (let i = 0; i < q.count; i++) gs[i] = (i % 65) / 64; a.deleteAttribute("uv"); a.deleteAttribute("normal"); a.rotateX(-Math.PI / 2); a.setAttribute("g", new T.BufferAttribute(gs, 1)); this.mat.volta.uniforms = { ...this.mat.u, uAnel: { value: new T.Vector4() } }; this.mat.volta.side = T.DoubleSide; this.anel = new T.Mesh(a, this.mat.volta); this.anel.frustumCulled = false; this.anel.renderOrder = 5; this.anel.visible = false; }
    this.selar(); this.arejar();
    this.palco.add(...this.partes.map((b) => b.malha), this.anel, this.selos.malha, this.pontos);
  }
  /** Os nomes e as figurinhas numa imagem só: desenhar letra a cada quadro custa caro. */
  selar() {
    const n = this.nomes.length, c = document.createElement("canvas"), linhas = Math.ceil(n / 2) + 1; c.width = 1024; c.height = linhas * 80; const x = c.getContext("2d"); this.folha = c; x.textBaseline = "middle"; x.lineJoin = "round"; this.uv = [];
    const escreve = (v, a, y, larg) => { x.font = "800 50px Baloo, sans-serif"; const w = Math.min(larg - 24, x.measureText(v).width); x.lineWidth = 13; x.strokeStyle = "#0b1330"; x.strokeText(v, a + 12, y + 42, larg - 24); x.fillStyle = "#fff"; x.fillText(v, a + 12, y + 42, larg - 24); return w + 24; };
    for (let i = 0; i < n; i++) { const a = (i % 2) * 512, y = (i >> 1) * 80, w = escreve(this.nomes[i], a, y, 512); this.uv.push([a / 1024, 1 - (y + 80) / c.height, w / 1024, 80 / c.height, w / 80]); }
    let a = 0; const y = (linhas - 1) * 80; for (const f of FIGURAS) { if (f === "VOCÊ") { const w = escreve(f, a, y, 220); this.uv.push([a / 1024, 0, w / 1024, 80 / c.height, w / 80]); a += 224; continue; } x.font = "62px sans-serif"; x.fillStyle = "#fff"; x.textAlign = "center"; x.fillText(f, a + 40, y + 44); x.textAlign = "left"; this.uv.push([a / 1024, 0, 80 / 1024, 80 / c.height, 1]); a += 84; }
    if (!this.selos) { this.figura = new T.CanvasTexture(c); this.figura.colorSpace = T.NoColorSpace; this.figura.generateMipmaps = false; this.figura.minFilter = T.LinearFilter; this.mat.selo.uniforms = { ...this.mat.u, uSelos: { value: this.figura }, uFolha: { value: 1024 / c.height } }; const q = new T.PlaneGeometry(1, 1); q.deleteAttribute("uv"); q.deleteAttribute("normal"); this.selos = new Bando([q], this.mat.selo, n * 4 + 24, 20); this.desvio = new T.InstancedBufferAttribute(new Float32Array(this.selos.max * 2), 2).setUsage(T.DynamicDrawUsage); this.selos.geos[0].setAttribute("desvio", this.desvio); }
    else this.figura.needsUpdate = true;
  }
  /** `alto` em pontos da tela; dy: quanto acima do lugar, também em pontos. */
  selo(k, x, y, z, alto, dx, dy, cor = BRANCO, alfa = 255) { const [u, v, w, h] = this.uv[k], s = this.selos, i = s.n; if (i >= s.max) return; s.poe(x, y, z, alto, u, v, w, h, cor[0], cor[1], cor[2], alfa); this.desvio.array[i * 2] = dx * 2; this.desvio.array[i * 2 + 1] = dy * 2; }
  arejar() { const n = 90, g = new T.BufferGeometry(), s = new Float32Array(n * 4), c = new Float32Array(n * 3); for (let i = 0; i < s.length; i++) s[i] = (Math.sin(i * 127.1) * 43758.5453) % 1; for (let i = 0; i < s.length; i++) s[i] = Math.abs(s[i]); g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("s", new T.BufferAttribute(s, 4)); g.setAttribute("c", new T.BufferAttribute(c, 3)); this.mat.ar.uniforms = { ...this.mat.u, uPonto: { value: 10 }, uVento: { value: new T.Vector3() }, uCaixa: { value: 40 } }; this.pontos = new T.Points(g, this.mat.ar); this.pontos.frustumCulled = false; this.pontos.renderOrder = 10; }
  /** Troca a luz e o que voa no ar. */
  ambiente(b) {
    const B = BIOMAS[b], u = this.mat.u, [ceu, sol, amb, f, s] = B.luz, cor = (c, k = 1) => new T.Color(...rgb(c).map((v) => (v / 255) * k));
    u.uCeu.value = cor(ceu); u.uCor.value = cor(sol); u.uAmb.value = cor(amb); u.uForca.value = f; const q = rgb(amb).map((v) => 1 - s * (1.25 - (v / 255) * 0.75)); u.uSombra.value = new T.Color(...q); this.r.setClearColor(cor(B.cores.fora));
    const ar = { petala: [["#ffc4dc", "#ff9fc4", "#ffe4ee"], [1.6, -1.3, 0.8], 5], petalaLaranja: [["#ff9f43", "#ffc93c", "#ff7a2f"], [1.2, -1, 0.6], 4.5], neve: [["#ffffff", "#f4faff"], [0.7, -2.2, 0.5], 4.5], folha: [["#8ac653", "#e8a53c", "#c9d84a"], [1.5, -1.1, 0.9], 5], poeira: [["#fff0c8", "#ffe2a0"], [3.2, -0.15, 0.5], 2.4], estrela: [["#ffffff", "#c9b8ff", "#8fe8ff"], [0.15, 0.1, 0.1], 2.6], bolha: [["#c9f4ff", "#ffffff", "#9fe4ff"], [0.2, 1.7, 0.1], 5], confeito: [["#ff5f8a", "#ffc93c", "#4aa8ff", "#58c96b", "#a87bff"], [0.5, -1.2, 0.3], 4], faisca: [["#3ff0e0", "#ff5fd0", "#ffe04a"], [0.2, 1.1, 0.1], 3] }[B.ar];
    this.temAr = !!ar; if (ar) { const c = this.pontos.geometry.attributes.c; for (let i = 0; i < c.count; i++) { const [r, g, k] = rgb(ar[0][i % ar[0].length]); c.setXYZ(i, r / 255, g / 255, k / 255); } c.needsUpdate = true; this.mat.ar.uniforms.uVento.value.set(...ar[1]); this.tamAr = ar[2]; }
  }
  /** Vai montando o cenário que vem depois, um tipo por quadro, para a troca não engasgar. */
  adiantar(b, semente, meia) { const k = b + "/" + semente; if (this.lugar?.chave === k) return; let l = this.prontos.get(k); if (!l) { l = new Lugar(this, gerar(b, semente, meia)); l.chave = k; this.prontos.set(k, l); return; } l.montar(); }
  /** Este é o mapa de agora. Se já havia outro, o novo se abre em roda a partir de (x, z). */
  mudar(mapa, chave, x, z) {
    if (this.lugar?.chave === chave) return false;
    const pronto = this.prontos.get(chave), l = pronto ?? new Lugar(this, mapa); this.prontos.delete(chave); l.chave = chave; l.montar(true); this.velho?.solta(); this.velho = this.lugar; this.lugar = l; this.palco.add(l.grupo); this.ambiente(mapa.b);
    if (this.velho) { this.corte = { x, z, r: 0, em: this.tempo }; l.chao.material = this.mat.chaoCorta; l.chao.renderOrder = -19; }
    return true;
  }
  tamanho(w, h) { const d = Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr); if (this.larg === w && this.alto === h && this.dpr === d) return; this.larg = w; this.alto = h; this.dpr = d; this.r.setPixelRatio(d); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.mat.u.uTela.value.set(w * d, h * d); }
  /** olhar: { x, z, alto: quantos metros cabem de alto a baixo, sobe: inclinação } */
  mirar(o) {
    const { cam } = this, meio = Math.tan((cam.fov * Math.PI) / 360), d = o.alto / 2 / meio, s = Math.sin(o.sobe), c = Math.cos(o.sobe);
    cam.position.set(o.x, d * s, o.z + d * c); cam.lookAt(o.x, 0, o.z); cam.near = d * 0.25; cam.far = d * 5; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.mat.u.uLonge.value = d * 1.15; this.mat.u.uAlvo.value.set(o.x, 0, o.z);
    const chao = (v) => { const y = s - meio * v * c, a = c + meio * v * s; return y <= 0.05 ? 1e3 : { z: o.z + d * c - (d * s * a) / y, t: (d * s) / y }; }, cima = chao(1), baixo = chao(-1); // onde a beira de cima e a de baixo da tela tocam o chão
    return { cx: o.x, z0: cima.z, z1: baixo.z, a0: cima.t * meio * cam.aspect, a1: baixo.t * meio * cam.aspect, x0: o.x - cima.t * meio * cam.aspect, x1: o.x + cima.t * meio * cam.aspect, ponto: (this.alto * this.dpr) / o.alto };
  }
  /** Um quadro. j: { mapa, chave, foi, passo, itens, buracos: [{x, z, r, dir, v, pisca, imune, marca}], anel, olhar, destaque } */
  quadro(j, dt) {
    this.tempo += dt; const u = this.mat.u, eu = this.eu >= 0 ? j.buracos[this.eu] : null; u.uTempo.value = this.tempo; j.tempo = this.tempo; j.jogo = this.jogo;
    this.mudar(j.mapa, j.chave, j.olhar.x, j.olhar.z); const vis = this.mirar(j.olhar), d = this.dpr;
    if (this.jogo && eu) { const p = new T.Vector3(eu.x, 0, eu.z).project(this.cam); u.uFoco.value.set((p.x + 1) / 2 * this.larg * d, (p.y + 1) / 2 * this.alto * d, Math.max(1, eu.r * 1.9 * vis.ponto), 0); j.foco = eu.r > 0.1 ? eu : null; }
    if (this.corte) { const t = this.tempo - this.corte.em; this.corte.r = t * t * 34 * (j.olhar.alto / 20) + t * 9; u.uCorte.value.set(this.corte.x, this.corte.z, this.corte.r, 0); if (t > 1.7) { this.corte = null; this.velho?.solta(); this.velho = null; this.lugar.chao.material = this.mat.chao; } }
    this.lugar.comparar(j.foi, this.tempo, j.passo); this.lugar.desenhar(j, vis, this.corte && { ...this.corte, novo: true }, dt); if (this.velho) this.velho.desenhar({ ...j, pend: null, buracos: [] }, vis, this.corte, dt);
    // os buracos
    for (const p of this.partes) p.zera(); this.selos.zera(); const letra = j.letra * d;
    for (const [i, h] of j.buracos.entries()) {
      if (h.r < 0.06) continue; const [r, g, b] = this.cores[i], R = h.r, s = h.pisca && Math.sin(this.tempo * 16) > 0.2 ? 0.55 : 1, cr = r + (255 - r) * (1 - s), cg = g + (255 - g) * (1 - s), cb = b + (255 - b) * (1 - s);
      this.boca.poe(h.x, 0, h.z, R, 1, 0, 0, 0, 0, 0, 0); this.garganta.poe(h.x, 0, h.z, R, 1, 0, 0, 0, r, g, b); this.beira.poe(h.x, -0.05 * R, h.z, R * (1 + h.bate * 0.05), 1, 0, 0, 0, cr, cg, cb);
      const o = R * 0.27 * (1 + h.bate * 0.12), lx = COS[h.dir * 16 & 1023], lz = SEN[h.dir * 16 & 1023];
      for (const q of [-1, 1]) { const x = h.x + q * R * 0.36, z = h.z - R * 1.1; this.olho.poe(x, R * 0.03, z, o, 1, 0, 0, 0, 255, 255, 255); const nx = lx * 0.62, ny = 0.56 - lz * 0.12, nz = 0.62 + lz * 0.42, l = Math.hypot(nx, ny, nz), e = o * 0.52; this.pupila.poe(x + (nx / l) * o * 0.64, R * 0.03 + o + (ny / l) * o * 0.64 - e, z + (nz / l) * o * 0.64, e, 1, 0, 0, 0, 255, 255, 255); this.brilho.poe(x + (nx / l) * o * 1.02 - o * 0.16, R * 0.03 + o + (ny / l) * o * 1.05 + o * 0.08, z + (nz / l) * o * 1.02, e * 0.32, 1, 0, 0, 0, 255, 255, 255); }
      const alto = letra * (i === this.eu ? 0 : 1), topo = R * 1.9; let dy = 0; if (alto && h.nome !== false) { this.selo(i, h.x, R * 0.5, h.z - topo * 0.8, alto, 0, alto * 0.5, h.marca ?? BRANCO); dy = alto * 1.7; }
      if (h.coroa) this.selo(this.nomes.length, h.x, R * 0.5, h.z - topo * 0.8, letra * 1.25, 0, dy + letra * 0.35);
      if (h.voce) this.selo(this.nomes.length + 4, h.x, 0, h.z + R * 1.2, letra * 1.35, 0, -letra);
    }
    for (const it of j.itens) { const y = 1.1 + Math.sin(this.tempo * 3 + it.x) * 0.25; this.brilho.poe(it.x, 0.02, it.y, 0.6 + 0.05 * Math.sin(this.tempo * 5), 1, 0, 0, 0, 255, 255, 255); this.selo(this.nomes.length + 1 + it.t, it.x, y, it.y, Math.max(letra * 1.5, vis.ponto * 2), 0, vis.ponto * 0.4); }
    for (const p of this.partes) p.manda(); this.selos.manda(this.desvio);
    this.anel.visible = !!eu && j.anel !== null && eu.r > 0.1; if (this.anel.visible) this.mat.volta.uniforms.uAnel.value.set(eu.x, eu.z, eu.r, j.anel);
    const N = NIVEIS[this.nivel]; this.pontos.visible = this.temAr && N.ar > 0; if (this.pontos.visible) { this.pontos.geometry.setDrawRange(0, N.ar); const c = this.mat.ar.uniforms; c.uCaixa.value = j.olhar.alto * 1.8; c.uPonto.value = ((this.alto * d) / 100) * this.tamAr * (j.olhar.alto / 20); }
    this.r.render(this.palco, this.cam);
  }
  conta() { const i = this.r.info; return { chamadas: i.render.calls, triangulos: i.render.triangles, malhas: i.memory.geometries, texturas: i.memory.textures, programas: i.programs?.length ?? 0 }; }
  solta() {
    this.lugar?.solta(); this.velho?.solta(); for (const l of this.prontos.values()) l.solta(); this.prontos.clear(); for (const p of [...this.partes, this.selos]) p.solta(); this.anel.geometry.dispose(); this.pontos.geometry.dispose(); this.grao.dispose(); this.figura.dispose();
    for (const m of Object.values(this.mat).flat()) m.dispose?.(); this.r.dispose(); this.r.forceContextLoss();
  }
}
export { mistura };
