// A cena em três dimensões: monta o percurso em poucas malhas (o parado vira uma só; o que se mexe, uma por tipo) e põe cada peça no lugar a cada quadro.
import * as T from "../../comum/tres/three.min.js?v=e68027fb61";
import { BATE, CHAO, DISCO, memoriaEm, NADA, noPasso, pose, pressa, solida, ZONA } from "./motor.js?v=e68027fb61";
import { Massa } from "./massa.js?v=e68027fb61";
import { BATES, COISAS, PISOS, rgb, tom } from "./formas.js?v=e68027fb61";
import { ENFEITES, TEMAS } from "./temas.js?v=e68027fb61";

const TAU = Math.PI * 2, m4 = new T.Matrix4(), aux = new T.Matrix4(), O = new Float64Array(8), ZERO = new T.Matrix4().makeScale(0, 0, 0), V = new T.Vector3(), Q = new T.Quaternion(), EIXO = new T.Vector3(), CIMA = new T.Vector3(0, 1, 0), UM = new T.Vector3(1, 1, 1), COR = new T.Color();
export const CORES4 = ["#ff5a5f", "#4aa8ff", "#ffd23d", "#58cf7d", "#b07bff"];
const fr = (v) => v - Math.floor(v);

/** O barro: cor em cada ponto, um pouco de luz na beirada e a superfície levemente amassada. */
export function barro(o = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: o.dois ? T.DoubleSide : T.FrontSide }), pad = o.pad ?? 0;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 modo; varying float vBri; varying vec3 vLoc; varying float vCima;")
      .replace("#include <color_vertex>", "vColor = color;\n#ifdef USE_INSTANCING_COLOR\nvColor = mix(color, color * instanceColor, modo.x);\n#endif\nvBri = modo.y; vLoc = position; vCima = normal.y;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vBri; varying vec3 vLoc; varying float vCima;")
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + (pad ? `float xz = ${["0.", "mod(floor(vLoc.x / 1.5) + floor(vLoc.z / 1.5), 2.)", "step(.5, fract((vLoc.x + vLoc.z) / 2.6))", "1. - smoothstep(.2, .25, length(fract(vLoc.xz / 1.5) - .5))"][pad]}; diffuseColor.rgb *= 1. - .085 * xz * smoothstep(.8, .95, vCima);` : ""))
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + (o.liso ? "" : "normal = normalize(normal + .07 * vec3(sin(vLoc.x * 5.1 + sin(vLoc.z * 4.3) * 1.7), sin(vLoc.y * 5.7 + sin(vLoc.x * 3.9) * 1.6), sin(vLoc.z * 4.9 + sin(vLoc.y * 5.3) * 1.5)));"))
      .replace("#include <opaque_fragment>", "float bei = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.); outgoingLight += diffuseColor.rgb * bei * .3; outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.12, vBri);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "barro" + pad + (o.liso ? 1 : 0); return m;
}
const cruza = (o, sai) => sai.set(o[4], 0, -o[5], o[1], o[6], 1, -o[7], o[2], o[5], 0, o[4], o[3], 0, 0, 0, 1);
/** De A até B, com o eixo y apontando para B. */
function daVara(ax, ay, az, bx, by, bz, sai, escala = 1, larg = 1) { V.set(bx - ax, by - ay, bz - az); const l = V.length() || 1; V.multiplyScalar(1 / l); Q.setFromUnitVectors(CIMA, V); EIXO.set(larg, escala === "len" ? l : escala, larg); V.set(ax, ay, az); return sai.compose(V, Q, EIXO); }

export class Cena {
  constructor(tela, { leve = false } = {}) {
    T.ColorManagement.enabled = false; this.r = new T.WebGLRenderer({ canvas: tela, antialias: !leve, powerPreference: "high-performance" }); this.r.outputColorSpace = T.LinearSRGBColorSpace; this.r.shadowMap.enabled = !leve; this.r.shadowMap.type = T.PCFShadowMap;
    this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(56, 1, 0.3, 420); this.hemi = new T.HemisphereLight(0xffffff, 0x8899bb, 2); this.sol = new T.DirectionalLight(0xffffff, 1.9); this.sol.castShadow = !leve; const s = this.sol.shadow; s.mapSize.set(1024, 1024); s.bias = -0.0012; s.normalBias = 0.04; const c = s.camera; c.left = c.bottom = -21; c.right = c.top = 21; c.near = 1; c.far = 90; this.cena.add(this.hemi, this.sol, this.sol.target);
    this.mats = [0, 1, 2, 3].map((pad) => barro({ pad })); this.lixo = []; this.lotes = []; this.itens = []; this.P = null; this.w = this.h = 1; this.foco = new T.Vector3();
    this.sombra = new T.MeshBasicMaterial({ color: 0x1a2040, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.sopro = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
  }
  tamanho(w, h, nitidez) { this.w = w; this.h = h; this.r.setPixelRatio(nitidez); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 68 : 52; this.cam.updateProjectionMatrix(); }
  guarda(x) { this.lixo.push(x); return x; }
  malha(f, leve) { const m = new Massa(leve); f(m); return m.i.length ? this.guarda(m.crua()) : null; }
  limpar() { for (const x of this.lixo) x.dispose(); for (const l of this.grupo?.children ?? []) l.dispose?.(); if (this.grupo) this.cena.remove(this.grupo); this.lixo = []; this.lotes = []; this.itens = []; this.grupo = null; this.P = null; }
  fechar() { this.limpar(); for (const m of this.mats) m.dispose(); this.sombra.dispose(); this.sopro.dispose(); this.sol.shadow.map?.dispose(); this.r.dispose(); this.r.forceContextLoss?.(); T.ColorManagement.enabled = true; }

  /** Um lote: a mesma malha repetida n vezes. cores: cada cópia com a sua. */
  lote(geo, n, { cores, mat, sombra = true, recebe = true } = {}) { const l = new T.InstancedMesh(geo, mat ?? this.mats[0], n); l.instanceMatrix.setUsage(T.DynamicDrawUsage); l.frustumCulled = false; l.castShadow = sombra; l.receiveShadow = recebe; if (cores) l.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); for (let i = 0; i < n; i++) l.setMatrixAt(i, ZERO); this.grupo.add(l); this.lixo.push({ dispose: () => l.dispose() }); return l; }
  corDaPeca(p) { const C = this.tema.cores; return C[p.cor] ?? "#ffffff"; }

  abrir(P, nomeTema, cores = null) {
    this.limpar(); this.P = P; const Tm = (this.tema = TEMAS[nomeTema] ?? TEMAS.doces); this.nomeTema = nomeTema; this.grupo = new T.Group(); this.cena.add(this.grupo); this.times = cores;
    const nev = COR.setRGB(...rgb(Tm.ceu[1]).map((v) => v / 255)).clone(); this.cena.fog = new T.FogExp2(nev, Tm.nevoa); this.r.setClearColor(nev, 1); this.hemi.color.setRGB(1, 1, 1); this.hemi.groundColor.setRGB(...rgb(Tm.ceu[1]).map((v) => (v / 255) * 0.72)); this.hemi.intensity = Tm.estrelas ? 2.1 : 2; this.sol.color.setRGB(1, 0.96, 0.88);
    const fixo = new Massa(), soltos = new Map(), junta = (chave, faz, p, tipo, o = {}) => { let l = soltos.get(chave); if (!l) soltos.set(chave, (l = { faz, tipo, ps: [], ...o })); l.ps.push(p); };
    const d2 = (v) => Math.round(v * 20) / 20;
    for (const p of P.pecas) {
      if (p.k === NADA) {
        if (!COISAS[p.vis]) continue; if (p.pega) { junta(p.vis, (m) => COISAS[p.vis](m, p, Tm), p, "pega"); continue; } if (p.vis === "roda") { junta("roda", (m) => COISAS.roda(m, p, Tm), p, "roda"); continue; }
        this.poe(fixo, p, () => COISAS[p.vis](fixo, p, Tm)); if (p.vis === "ventilador") junta("pas", (m) => { for (let i = 0; i < 3; i++) m.g(0, 0, -0.05, { rz: (i * TAU) / 3 }, () => m.bo(0, 0.55, 0, 0.26, "#6fb8ff", { sy: 1.9, sz: 0.3, m: 4, n: 7 })); }, p, "pas"); if (p.vis === "ventilao") junta("ventilao", (m) => { for (let i = 0; i < 4; i++) m.g(0, 0, 0, { ry: (i * TAU) / 4 }, () => m.bo(1.2, 0, 0, 0.45, "#6fb8ff", { sx: 2.2, sy: 0.25, m: 4, n: 7 })); }, p, "ventilao"); continue;
      }
      if (p.k === ZONA) { if (p.vis === "vento" || p.vis === "sopro") junta(p.vis, null, p, p.vis); else if (p.vis === "pipoca") junta("pipoca" + d2(p.hw), (m) => COISAS.pipoca(m, p, Tm), p, "pipoca"); else if (COISAS[p.vis]) this.poe(fixo, p, () => COISAS[p.vis](fixo, p, Tm)); continue; }
      const cor = this.corDaPeca(p);
      if (p.k === BATE) { const len = d2(Math.hypot(p.bx - p.ax, p.by - p.ay, p.bz - p.az)), f = BATES[p.vis] ?? BATES.bola; if (!p.m && !len) { junta(p.vis + p.R, (m) => f(m, p, cor, Tm, len), p, "bate"); continue; } junta([p.vis, d2(p.R), len, p.cor, p.vira ?? 0, p.m?.L ?? 0].join(), (m) => f(m, p, cor, Tm, len), p, "bate"); if (p.vis === "corrente") junta("elos", (m) => { for (let i = 0; i < 9; i++) m.an(0, (i + 0.5) / 9, 0, 0.13, 0.05, "#ffd23d", { ry: (i % 2) * 1.57, n: 8, k: 4, ey: 1 }); }, p, "elos"); if (p.vis === "luva") junta("braco", (m) => m.ci(0, 0, 0, 0.2, 1, "#8089a8", { n: 8 }), p, "braco"); if (p.vis === "fruta") junta("alvo", (m) => m.ci(0, 0, 0, 1, 0.02, "#1a2040", { n: 18 }), p, "alvo"); continue; }
      const f = PISOS[p.vis] ?? (p.k === DISCO ? PISOS.disco : PISOS.bloco), parado = !p.m && !p.muda && !p.gang && !p.pinta && !p.cu && !p.cv && !p.botao, pinta = p.mem !== undefined || p.pinta || p.sec || p.cai || p.botao;
      if (parado) { this.poe(fixo, p, () => f(fixo, p, cor, Tm)); if (p.numero) this.numero(p); } else junta([p.vis, p.k, d2(p.hw ?? p.r), d2(p.hl ?? 0), d2(p.h), p.cor, p.time ?? 0, p.vira ?? 0].join(), (m) => f(m, p, cor, Tm, pinta ? { t: 1 } : undefined), p, "piso", { cores: pinta });
      if (p.vis === "esteira") { const c = p.bu ? p.hw : p.hl, w = p.bu ? p.hl : p.hw, n = Math.max(1, Math.round((c * 2) / 1.5)); for (let i = 0; i < n; i++) junta("seta" + d2(w), (m) => { for (const s of [-1, 1]) m.cx(s * w * 0.26, 0.012, 0, w * 0.62, 0.03, 0.26, "#fff0b8", { ry: s * -0.6, b: 0.01, l: 0.25 }); }, { p, i, n }, "seta"); }
      if (p.botao && p.numero) this.numero(p);
    }
    for (const q of P.placas ?? []) { const c = CORES4[q.cor]; fixo.g(q.x, q.y - 4.4, q.z, { ry: -q.a }, () => { for (const s of [-1, 1]) fixo.ci(s * 4.4, -0.4, 0, 0.18, 5, "#8089a8", { n: 7 }); fixo.cx(0, 3.4, 0, 7, 1.7, 0.4, "#fff6e0"); fixo.bo(0, 4.25, 0.15, 0.72, c, { sz: 0.5, l: 0.5 }); fixo.bo(-2.2, 4.25, 0.15, 0.5, c, { sz: 0.5, l: 0.5 }); fixo.bo(2.2, 4.25, 0.15, 0.5, c, { sz: 0.5, l: 0.5 }); }); }
    if (fixo.i.length) { const g = this.guarda(fixo.crua()), x = new T.Mesh(g, this.mats[Tm.desenho]); x.castShadow = x.receiveShadow = true; this.grupo.add(x); }
    for (const l of soltos.values()) { if (l.faz) { const g = this.malha(l.faz); if (!g) continue; const mole = ["alvo"].includes(l.tipo); l.malha = this.lote(g, l.ps.length, { cores: l.cores, mat: mole ? this.sombra : undefined, sombra: !mole && !["seta", "roda", "pipoca"].includes(l.tipo), recebe: !mole }); l.era = new Array(l.ps.length); } else { const g = this.guarda(new T.CapsuleGeometry(0.035, 0.9, 2, 5)); if (l.tipo === "vento") g.rotateX(Math.PI / 2); l.malha = this.lote(g, l.ps.length * 7, { mat: this.sopro, sombra: false, recebe: false }); } this.lotes.push(l); }
    if (P.mem) this.figuras(P.mem);
    this.mundo(P, Tm); this.cor = new Float32Array(3);
  }
  /** Desenha dentro da malha parada, no lugar da peça. */
  poe(m, p, f) { pose(p, 0, O); m.pilha.push(m.mat.clone().multiply(cruza(p.k === ZONA || p.k === NADA ? [1, p.x, p.y, p.z, Math.cos(p.a), Math.sin(p.a), 0, 0] : O, aux))); if (p.k === BATE) f(); else f(); m.pilha.pop(); }
  /** Um texto (ou figurinha) deitado: o número de um botão, a figura do tabuleiro. */
  letra(txt, cor = "#ffffff", fundo = null) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); if (fundo) { x.fillStyle = fundo; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); } x.font = `800 ${txt.length > 2 ? 52 : 92}px Baloo, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 12; x.lineJoin = "round"; if (/\d/.test(txt)) { x.strokeStyle = "#2f3654"; x.strokeText(txt, 64, 70); } x.fillStyle = cor; x.fillText(txt, 64, 70); const t = this.guarda(new T.CanvasTexture(c)); t.anisotropy = 4; return this.guarda(new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); }
  numero(p) { const g = this.guarda(new T.PlaneGeometry(1.5, 1.5)); g.rotateX(-Math.PI / 2); const x = new T.Mesh(g, this.letra(String(p.numero))); x.position.set(p.x, p.y + 0.16, p.z); x.rotation.y = -p.a; this.grupo.add(x); }
  figuras(mem) { this.fig = null; if (mem.tipo === "cores") return; const S = this.P.pecas.find((p) => p.mem !== undefined).hw * 1.7, g = this.guarda(new T.PlaneGeometry(S, S)); g.rotateX(-Math.PI / 2); const n = this.P.pecas.filter((p) => p.mem !== undefined).length; this.fig = Array.from({ length: mem.q }, (_, q) => this.lote(g, n, { mat: this.letra(simbolo(mem, q)), sombra: false, recebe: false })); }

  /** O céu, o chão lá embaixo e os enfeites dos lados. */
  mundo(P, Tm) {
    const c = P.caixa, cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, chao = c.y0 - Tm.fundo, mat = this.guarda(new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: V.set(...rgb(Tm.ceu[0]).map((v) => v / 255)).clone() }, b: { value: V.set(...rgb(Tm.ceu[1]).map((v) => v / 255)).clone() }, e: { value: Tm.estrelas ?? 0 } }, vertexShader: "varying vec3 d; void main(){ d = position; vec4 q = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = q.xyww; }", fragmentShader: "uniform vec3 a, b; uniform float e; varying vec3 d; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); } void main(){ vec3 n = normalize(d); vec3 c = mix(b, a, smoothstep(-.02, .6, n.y)); if (e > 0.) { vec3 g = floor(n * 60.); vec3 f = fract(n * 60.) - .5; c += step(.985, h(g)) * smoothstep(.35, .05, length(f)) * .9; } gl_FragColor = vec4(c, 1.); }" }));
    const ceu = new T.Mesh(this.guarda(new T.SphereGeometry(100, 20, 12)), mat); ceu.frustumCulled = false; ceu.renderOrder = -5; this.grupo.add(ceu);
    const terra = new Massa(), K = rgb(Tm.chao); terra.to(cx, chao, cz, [[320, -0.2], [90, 0], [0, 0.02]], Tm.chao, { n: 40, l: Tm.acesa ? 0.5 : 0 }); void K; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 12 + ((i * 37) % 70); terra.ci(cx + Math.cos(a) * r, chao + 0.03, cz + Math.sin(a) * r, 3 + (i % 5) * 1.6, 0.05, tom(Tm.chao, i % 2 ? 1.12 : 0.93), { n: 14, l: Tm.acesa ? 0.5 : 0 }); }
    const x = new T.Mesh(this.guarda(terra.crua()), this.mats[0]); x.frustumCulled = false; this.grupo.add(x);
    const livre = (X, Z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (P.perto(X + i * r, Z + j * r).length) return false; return true; }, lugares = []; let s = P.def.id * 77 + 5; const real = () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
    if (P.arena) for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU + real() * 0.2, r = P.arena.r + 7 + (i % 3) * 7 + real() * 4; lugares.push([Math.sin(a) * r, Math.cos(a) * r, P.caixa.y0]); } else for (const [i, q] of P.rota.entries()) { if (i % 2) continue; for (const l of [-1, 1]) { const D = l * (11 + real() * 17); lugares.push([q.x + Math.cos(q.a) * D, q.z + Math.sin(q.a) * D, q.y]); } }
    const tipos = [...new Set(Tm.enfeites)], grupos = tipos.map(() => []); for (const [i, [X, Z, y]] of lugares.entries()) { if (lugares.length > 70 && real() < 0.35) continue; const k = tipos.indexOf(Tm.enfeites[Math.floor(real() * Tm.enfeites.length)]), e = 1.15 + real() * 0.95; if (!livre(X, Z, ENFEITES[tipos[k]][0] * e + 2.5)) continue; void i; grupos[k].push([X, Z, e, real() * TAU, Tm === TEMAS.ceu || Tm.estrelas ? chao + 1 + real() * 8 : chao + Math.max(0, (y - P.caixa.y0) * 0.5)]); }
    this.enf = []; for (const [k, l] of grupos.entries()) { if (!l.length) continue; const lo = this.lote(this.malha(ENFEITES[tipos[k]][1]), l.length, { sombra: false }); for (const [i, [X, Z, e, a, y]] of l.entries()) lo.setMatrixAt(i, m4.compose(V.set(X, y, Z), Q.setFromAxisAngle(CIMA, a), EIXO.set(e, e, e))); lo.instanceMatrix.setUsage(T.StaticDrawUsage); this.enf.push(lo); }
    this.poeira = null; if (Tm.cai) { const n = 130, g = this.guarda(new T.BufferGeometry()), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random() * 40 - 20; g.setAttribute("position", new T.BufferAttribute(p, 3)); this.poeira = new T.Points(g, this.guarda(new T.PointsMaterial({ color: { neve: 0xffffff, bolha: 0xe0fbff, brasa: 0xffc04a }[Tm.cai], size: { neve: 0.2, bolha: 0.16, brasa: 0.14 }[Tm.cai], transparent: true, opacity: 0.85, depthWrite: false }))); this.poeira.frustumCulled = false; this.poeira.sobe = Tm.cai === "neve" ? -2 : 1.6; this.grupo.add(this.poeira); }
  }

  /** Um quadro: t é o passo (com fração), M o mundo visto daqui. dt em segundos. */
  pecas(t, M, dt) {
    const P = this.P; if (!P) return; const ti = Math.floor(t), mem = P.mem ? memoriaEm(P.mem, t) : null, cham = mem ? M.cham[mem.k] : undefined; let nf = this.fig ? this.fig.map(() => 0) : null;
    for (const l of this.lotes) {
      const L = l.malha; let mudou = false;
      if (l.tipo === "vento" || l.tipo === "sopro") { this.ventos(l, t); continue; }
      for (let i = 0; i < l.ps.length; i++) {
        const p = l.ps[i];
        if (l.tipo === "piso") {
          let ok = true, some = 0, treme = 0, e;
          if (p.muda && p.mem === undefined) {
            e = M.est[p.i]; const est = e === undefined ? 0 : p.volta && ti - e >= p.volta + 12 ? 0 : 1; if (!p.m && !est && l.era[i] === 0) continue; if (!est) l.era[i] = 0; else l.era[i] = 1;
            if (est) { const q = t - Math.abs(e); if (p.cai) { if (q < p.cai) treme = 0.05; else some = p.volta && q > p.volta ? -1 : (q - p.cai) / 14; if (some > 1.6) ok = false; if (some < 0) { some = 0; } } else if (p.sec) { if (e > 0) { some = q / 12; if (some > 1.6) ok = false; } } else if (p.porta) { if (e > 0) { some = q / 10; if (some > 2) ok = false; } else treme = q < 14 ? 0.08 : 0; } else if (p.espuma) { some = q / 5; if (some > 1) ok = false; } }
            if (p.trava) { let abre = 0; for (const b of p.trava) if (M.est[b] === undefined) { abre = 0; break; } else abre = Math.max(abre, M.est[b]); if (abre) { some = (t - abre) / 14; if (some > 2.4) ok = false; } l.era[i] = 1; }
          }
          const tp = pressa(p, t); pose(p, tp, O); if (p.gang) O[7] = M.din[p.i]?.[0] ?? 0;
          let esc = 1; if (p.m?.t === "pisca") { const f = fr(tp / p.m.T + p.m.f), d = p.m.d, sai = 9 / p.m.T; if (f < d) { if (f > d - 0.16) treme = 0.04; if (f > d - sai) esc = (d - f) / sai; } else { const volta = (1 - f) * p.m.T; esc = volta < 14 ? 0.45 * (1 - volta / 14) : 0; } O[0] = 1; } else if (p.m?.t === "acaba") { const f = p.m.em - tp; if (f < 0) { some = -f / 14; ok = some < 1.8; } else if (f < 50) treme = 0.06; O[0] = 1; }
          if (!ok || !O[0] || esc <= 0) { L.setMatrixAt(i, ZERO); mudou = true; continue; }
          if (treme) { O[1] += Math.sin(t * 2.9 + i) * treme; O[3] += Math.cos(t * 3.3 + i) * treme; O[2] -= treme * 0.5; }
          if (some) { if (p.porta) { const a = Math.min(1, some) * 1.5; aux.makeRotationX(-a).setPosition(0, -p.h * (1 - Math.cos(a)), -p.h * Math.sin(a) * 0.9); } else if (p.trava) O[2] -= Math.min(2.4, some) * 1.4; else if (p.espuma) esc = 1 + some * 0.4; else O[2] -= some * some * 4; }
          if (mem && p.mem !== undefined) { const quer = P.mem.rot[Math.min(mem.k, P.mem.voltas - 1)][p.mem], certo = cham === undefined || (quer === cham) !== !!P.mem.nao, x = mem.x / 30; if (mem.fase === 2 && !certo) O[2] -= Math.min(9, x * x * 26); else if (mem.fase === 1 && !certo && mem.dura - mem.x < 30) { O[1] += Math.sin(t * 3 + i) * 0.05; } this.corMem(L, i, P.mem, quer, mem, certo); if (nf && (mem.fase !== 1 || !P.mem.esconde) && !(mem.fase === 2 && !certo)) { const F = this.fig[quer]; if (F) { aux.makeTranslation(O[1], O[2] + 0.03, O[3]); F.setMatrixAt(nf[quer]++, aux); } } }
          cruza(O, m4); if (p.porta && some) m4.multiply(aux); if (esc !== 1) m4.multiply(aux.makeScale(esc, p.espuma ? 1 - some * 0.8 : 1, esc));
          if (p.cu) m4.multiply(aux.makeTranslation(0, -p.cu, 0)).multiply(aux.makeRotationZ((-(p.bu ?? 0) * t) / 30 / p.cu)); else if (p.cv) { const g = p.bac ? (p.bv * (t + (p.bac * t * t) / 2)) / 30 : (p.bv * t) / 30; m4.multiply(aux.makeTranslation(0, -p.cv, 0)).multiply(aux.makeRotationX(-g / p.cv)); }
          L.setMatrixAt(i, m4); mudou = true;
          if (l.cores && p.mem === undefined) { let c = null; if (p.pinta) { const q = M.dono?.[p.i]; c = q === undefined ? null : this.times?.[q]; } else if (p.sec) c = e === undefined ? null : e > 0 ? "#ff6b5e" : "#7be08f"; else if (p.cai) c = e !== undefined && t - e < p.cai ? "#ffb0a0" : null; else if (p.botao) c = M.est[p.i] !== undefined ? "#58cf7d" : p.antes !== undefined && M.est[p.antes] === undefined ? "#9aa3bd" : "#ff5a4f"; const k = c ?? this.corDaPeca(p); if (l["c" + i] !== k) { l["c" + i] = k; this.pinta(L, i, k); } }
          continue;
        }
        mudou = true;
        if (l.tipo === "bate") this.bate(p, pressa(p, t), t, L, i);
        else if (l.tipo === "elos") { pose(p, pressa(p, t), O); L.setMatrixAt(i, daVara(O[1], O[2] + p.R, O[3], p.x, p.y + 3.6, p.z, m4, "len", 1.3)); }
        else if (l.tipo === "braco") { pose(p, pressa(p, t), O); L.setMatrixAt(i, daVara(p.x - p.m.dx * 0.25, p.y, p.z - p.m.dz * 0.25, O[1], O[2], O[3], m4, "len")); }
        else if (l.tipo === "alvo") { pose(p, pressa(p, t), O); if (!O[0]) L.setMatrixAt(i, ZERO); else { const y = p.y + p.m.dy - 0.46, k = 1 - Math.min(1, (O[2] - y) / 15), e = p.R * (0.5 + k * 0.8); L.setMatrixAt(i, m4.makeScale(e, 1, e).setPosition(O[1], y, O[3])); } }
        else if (l.tipo === "seta") { const b = p.p.bu ?? p.p.bv, c = p.p.bu ? p.p.hw : p.p.hl, q = (fr((p.i + 0.5) / p.n + (b * t) / 30 / (2 * c)) - 0.5) * 2 * c, a = p.p.a, u = p.p.bu ? q : 0, v = p.p.bu ? 0 : q, cs = Math.cos(a), sn = Math.sin(a), g = p.p.bu ? (b > 0 ? -1.5708 : 1.5708) : b > 0 ? 0 : Math.PI; O[1] = p.p.x + u * cs + v * sn; O[3] = p.p.z + u * sn - v * cs; O[2] = p.p.y + p.p.su * u + p.p.sv * v + 0.01; O[4] = cs; O[5] = sn; O[6] = p.p.su; O[7] = p.p.sv; const e = Math.min(1, (c - Math.abs(q)) * 1.6); L.setMatrixAt(i, cruza(O, m4).multiply(aux.makeRotationY(g)).multiply(aux.makeScale(e, 1, e))); }
        else if (l.tipo === "pas") { const r = p.rumo !== undefined ? -p.rumo : (-p.vira * Math.PI) / 2, liga = this.ligado(p, t); l["g" + i] = (l["g" + i] ?? 0) + dt * (liga ? 22 : 3); m4.makeRotationY(-p.a + r).setPosition(p.x, p.y + 0.6, p.z); L.setMatrixAt(i, m4.multiply(aux.makeRotationZ(l["g" + i]))); }
        else if (l.tipo === "ventilao") L.setMatrixAt(i, m4.makeRotationY(t * 0.5).setPosition(p.x, p.y + 0.05, p.z));
        else if (l.tipo === "pipoca") { const f = fr(t / p.m.T + p.m.f), falta = (1 - f) * p.m.T, k = f < p.m.d + 0.06 ? 1.25 : falta < 22 ? 0.85 + 0.25 * Math.abs(Math.sin(t * 0.9)) : 0.72, y = f < p.m.d + 0.06 ? 0.5 : 0; L.setMatrixAt(i, m4.makeScale(k, k + y, k).setPosition(p.x, p.y + 0.01, p.z)); }
        else if (l.tipo === "pega") { const e = M.est[p.i]; if (e !== undefined && t - e < p.volta) L.setMatrixAt(i, ZERO); else { pose(p, t, O); const k = Math.min(1, e !== undefined ? (t - e - p.volta) / 8 : 1); m4.makeRotationY(t * 0.07 + i).setPosition(O[1], O[2] + Math.sin(t * 0.12 + i) * 0.1, O[3]); L.setMatrixAt(i, m4.multiply(aux.makeScale(k * 1.25, k * 1.25, k * 1.25))); } }
        else if (l.tipo === "roda") { const Z = P.arena.zonas, q = Z.qual(t) === p, falta = Z.cada - (t % Z.cada), k = q ? Math.min(1, (t % Z.cada) / 8, falta / 8) * (1 + (falta < 60 ? Math.sin(t) * 0.05 : 0)) : 0; L.setMatrixAt(i, k > 0 ? m4.makeScale(k, k, k).setPosition(p.x, p.y, p.z) : ZERO); }
      }
      if (mudou) L.instanceMatrix.needsUpdate = true;
    }
    if (nf) for (const [q, F] of this.fig.entries()) { F.count = nf[q]; F.instanceMatrix.needsUpdate = true; }
  }
  pinta(L, i, cor) { const [r, g, b] = rgb(cor); L.instanceColor.setXYZ(i, r / 255, g / 255, b / 255); L.instanceColor.needsUpdate = true; }
  corMem(L, i, mem, q, e, certo) { const mostra = mem.tipo === "cores" ? (e.fase === 1 && mem.esconde ? "#cfd6ea" : CORES4[q]) : (i + (i >> 2)) % 2 ? "#8fb8f0" : "#a9c8f6", c = e.fase === 2 && certo && mem.tipo !== "cores" ? "#7be08f" : mostra; const k = "k" + i; if (this[k] !== c || this.kp !== this.P) { this[k] = c; this.pinta(L, i, c); } }
  ligado(p, t) { for (const z of this.P.pecas) if (z.k === ZONA && z.vis === "vento" && (p.rumo !== undefined ? z.rumo === p.rumo : Math.hypot(z.x - p.x, z.z - p.z) < 7)) return fr(pressa(z, t) / z.m.T + z.m.f) < z.m.d; return true; }
  bate(p, t, t0, L, i) {
    pose(p, t, O); if (!O[0]) { L.setMatrixAt(i, ZERO); return; } const [, ax, ay, az, bx, by, bz] = O, m = p.m;
    if (p.cipo) daVara(bx, by, bz, p.x, p.y + p.by + m.L, p.z, m4); else if (p.vis === "martelo") { daVara(ax, ay, az, p.x, p.y + p.ay + m.L, p.z, m4); m4.multiply(aux.makeRotationY(-Math.atan2(m.dx, -m.dz))); }
    else if (Math.hypot(p.bx - p.ax, p.by - p.ay, p.bz - p.az) > 0.05) { daVara(ax, ay, az, bx, by, bz, m4); if (m?.t === "lanca") { const q = Math.hypot(ax - p.x - p.ax, az - p.z - p.az) / p.R; m4.multiply(aux.makeRotationY(q * (m.dx * (bz - az) - m.dz * (bx - ax) > 0 ? -1 : 1))); } }
    else if (m?.t === "lanca") { const X = ax - p.x, Z = az - p.z, q = Math.hypot(X, Z); if (Math.hypot(m.dx, m.dz) > 0.1) { EIXO.set(-m.dz, 0, m.dx).normalize().negate(); Q.setFromAxisAngle(EIXO, -q / p.R); } else Q.setFromAxisAngle(EIXO.set(0.6, 0.8, 0), t * 0.12); m4.compose(V.set(ax, ay, az), Q, UM); }
    else if (p.vis === "piao") { m4.makeRotationZ(Math.sin(t0 * 0.13) * 0.16).setPosition(ax, ay, az); m4.multiply(aux.makeRotationY(t0 * 0.55)); }
    else m4.makeRotationY(p.vis === "cavalinho" ? -p.a - (m ? m.w * t : 0) - Math.atan2(-(m?.px ?? 0), m?.pz ?? 1) - 1.57 : p.vis === "luva" ? -p.a : 0).setPosition(ax, ay + (p.vis === "cavalinho" ? Math.sin(t0 * 0.1 + i) * 0.16 : 0), az);
    if (p.vis === "pino" && this.bateu?.[p.i] !== undefined) { const q = performance.now() - this.bateu[p.i]; if (q < 260) { const k = 1 + Math.sin((q / 260) * Math.PI) * 0.28; m4.multiply(aux.makeScale(k, 2 - k, k)); } }
    L.setMatrixAt(i, m4);
  }
  ventos(l, t) { const L = l.malha; let n = 0; for (const p of l.ps) { const liga = p.m ? fr(pressa(p, t) / p.m.T + p.m.f) < p.m.d : true, alto = l.tipo === "sopro"; for (let i = 0; i < 7; i++, n++) { if (!liga) { L.setMatrixAt(n, ZERO); continue; } const f = fr(t / (alto ? 34 : 22) + i * 0.143), a = fr(i * 0.618) - 0.5, b = fr(i * 0.377 + 0.2), k = Math.sin(f * Math.PI); if (alto) { const c = Math.cos(p.a), s = Math.sin(p.a), u = a * p.hw * 1.8, v = (b - 0.5) * p.hl * 1.8; m4.makeScale(k, k * 1.4, k).setPosition(p.x + u * c + v * s, p.y + f * p.h, p.z + u * s - v * c); } else { const g = Math.atan2(p.vx, -p.vz), D = (p.rumo !== undefined ? p.hw * 0.9 : p.hw) * 2, u = a * 2 * (p.rumo !== undefined ? p.hw * 0.8 : p.hl), v = (f - 0.5) * D; m4.makeRotationY(-g).multiply(aux.makeScale(k, k, k)); m4.setPosition(p.x + Math.cos(g) * u + Math.sin(g) * v, p.y + 0.4 + b * 2.2, p.z + Math.sin(g) * u - Math.cos(g) * v); } L.setMatrixAt(n, m4); } } L.instanceMatrix.needsUpdate = true; }
  quadro(foco, dt) {
    this.foco.copy(foco); this.sol.position.set(foco.x + 14, foco.y + 34, foco.z + 12); this.sol.target.position.copy(foco); if (this.poeira) { const a = this.poeira.geometry.attributes.position, s = this.poeira.sobe * dt; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + s * (0.6 + (i % 5) * 0.2); if (y < -20) y += 40; if (y > 20) y -= 40; a.setY(i, y); } a.needsUpdate = true; this.poeira.position.copy(foco); }
    this.r.render(this.cena, this.cam); this.kp = this.P;
  }
}
/** O que aparece em cada casa do tabuleiro: figura, número da conta ou quantidade. */
export const FIGURAS = ["🐶", "🍓", "⭐", "🚗", "🌵"];
export const simbolo = (mem, q) => (mem.tipo === "figuras" ? FIGURAS[q] : mem.tipo === "soma" ? String(q + 5) : String(q + 3));
/** A altura do piso logo abaixo de um ponto: onde cai a sombra. */
export function chaoEm(M, x, y, z, t) { const P = M.pista; let m = -1e9; for (const p of P.perto(x, z)) { if (p.k > DISCO || p.h === undefined) continue; const o = noPasso(p, t), q = p.q; if (!q[o] || !solida(p, M, t)) continue; const dx = x - q[o + 1], dz = z - q[o + 3], u = dx * q[o + 4] + dz * q[o + 5], v = dx * q[o + 5] - dz * q[o + 4]; if (p.k === DISCO ? u * u + v * v > p.r * p.r : Math.abs(u) > p.hw || Math.abs(v) > p.hl) continue; let h = q[o + 2] + (p.gang ? 0 : q[o + 6]) * u + (p.gang ? (M.din[p.i]?.[0] ?? 0) : q[o + 7]) * v; if (p.cu) h += Math.sqrt(Math.max(0.01, p.cu * p.cu - u * u)) - p.cu; if (p.cv) h += Math.sqrt(Math.max(0.01, p.cv * p.cv - v * v)) - p.cv; if (h <= y + 0.35 && h > m) m = h; } return m; }
void CHAO;
