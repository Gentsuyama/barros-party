// A fazenda em 3D. Só desenha: recebe a roça do motor e mostra. Uma malha por peça, repetida quantas vezes for preciso; planta fora da tela nem é mandada.
import * as T from "../../comum/tres/three.min.js?v=e68027fb61";
import { acaso } from "../ultimo/conta.js?v=e68027fb61";
import { AGUA, PLANTAS } from "./fazendas.js?v=e68027fb61";
import { bola, carretaCor, carretaFixo, celeiro, cenario, corpo, extra, molinete, monte, planta, rosto, telhado, toco, tratorCor, tratorFixo, trenzinho } from "./modelos.js?v=e68027fb61";
import { aberto, CRESCE, pedido, PODERES, TREM_LONGO, trem, U, UN } from "./motor.js?v=e68027fb61";

/** Do bom para o fraco: nitidez, plantas simples, bolinhas no ar. */
export const NIVEIS = [{ dpr: 2, leve: false, po: 90 }, { dpr: 1.5, leve: false, po: 60 }, { dpr: 1.1, leve: true, po: 36 }, { dpr: 0.85, leve: true, po: 18 }, { dpr: 0.65, leve: true, po: 0 }];
const DIA = { terra: ["#9a6238", "#875330"], chao: "#edd092", grama: "#8fcf5c", fundo: "#7dc24f", mato: ["#4fa845", "#74c350"], ceu: "#bfe8ff", luz: ["#fffdf2", "#9fb06a", 1.9, "#fff0cf", 2.2] };
const TEMAS = [DIA, { ...DIA, chao: "#f0dba0", grama: "#7fd07a", fundo: "#62bd72", mato: ["#3f9e6a", "#66c07a"] }, { ...DIA, chao: "#f5d7a8", terra: ["#a4603f", "#8f5236"], grama: "#a8d65c" }, { ...DIA, chao: "#d9c07c", terra: ["#84583a", "#704a30"], grama: "#7cb95a", fundo: "#62a350", mato: ["#3d8a4c", "#5ea650"] }, { ...DIA, chao: "#e6cda6", grama: "#9cc76a", fundo: "#83b45c", mato: ["#3f8f5a", "#5fa85f"] }, { ...DIA, chao: "#d8cf9a", grama: "#74c26c", fundo: "#58ad62", luz: ["#eef8ff", "#8fb08a", 2, "#e9f4ff", 1.9] }, { ...DIA, chao: "#f3cf95", terra: ["#a55a3a", "#904a31"], grama: "#b5cf5a", fundo: "#9cbc4a" }, { ...DIA, chao: "#8d86b8", terra: ["#5d4568", "#4f3a5c"], grama: "#4d6f8f", fundo: "#3f5f80", mato: ["#2f6a72", "#3f8282"], luz: ["#c9d2ff", "#5a5290", 1.7, "#dfe2ff", 1.3] }];
const cache = new Map(), tom = (c) => { let r = cache.get(c); if (!r) cache.set(c, r = new T.Color(c)); return r; }, BRANCO = tom("#ffffff");

/** Muitas cópias da mesma malha: só o que foi posto neste quadro aparece. */
class Bando {
  constructor(geo, mat, max, ordem = 0) { this.m = new T.InstancedMesh(geo, mat, max); this.m.setColorAt(0, BRANCO); this.m.frustumCulled = false; this.m.renderOrder = ordem; this.a = this.m.instanceMatrix.array; this.c = this.m.instanceColor.array; this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.m.instanceColor.setUsage(T.DynamicDrawUsage); this.max = max; this.n = 0; }
  /** Lugar, giro (0 olha para a câmera), tamanhos, cor, o quanto clareia, inclinação para a frente e para o lado. */
  poe(x, y, z, ang, ex, ey, ez, cor, k = 1, frente = 0, lado = 0) {
    if (this.n >= this.max) return; const i = this.n++, a = this.a, o = i * 16, s = Math.sin(ang), c = Math.cos(ang), sp = Math.sin(frente), cp = frente ? Math.cos(frente) : 1;
    a[o] = c * ex; a[o + 1] = lado * ex; a[o + 2] = -s * ex; a[o + 4] = (s * sp - lado * c) * ey; a[o + 5] = cp * ey; a[o + 6] = (c * sp + lado * s) * ey; a[o + 8] = s * cp * ez; a[o + 9] = -sp * ez; a[o + 10] = c * cp * ez; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; a[o + 3] = a[o + 7] = a[o + 11] = 0;
    const q = i * 3; this.c[q] = cor.r * k; this.c[q + 1] = cor.g * k; this.c[q + 2] = cor.b * k;
  }
  manda() { const { m, n } = this; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } }
  solta() { this.m.geometry.dispose(); this.m.dispose(); }
}
const figura = (f) => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.translate(64, 64); f(x); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };

/** O chão pintado: estrada, terra com sulcos, lama, água, ponte, trilho. É ele que aparece quando a planta é cortada. */
function pintarChao(M, t) {
  const n = M.n, S = Math.min(18, Math.floor(1536 / (n + 8))), B = 4, c = document.createElement("canvas"); c.width = c.height = (n + B * 2) * S; const x = c.getContext("2d"), roda = (q, z, r) => { x.beginPath(); x.arc((q + 0.5) * S, (z + 0.5) * S, r * S, 0, 7); x.fill(); };
  x.fillStyle = t.fundo; x.fillRect(0, 0, c.width, c.width); x.translate(B * S, B * S); for (let i = 0; i < 260; i++) { x.fillStyle = i % 2 ? t.grama : "#ffffff14"; roda(acaso(3, i, 1) * (n + 8) - 4, acaso(3, i, 2) * (n + 8) - 4, 0.3 + acaso(3, i, 3) * 0.8); }
  x.fillStyle = t.chao; x.beginPath(); x.roundRect(-0.1 * S, -0.1 * S, (n + 0.2) * S, (n + 0.2) * S, S); x.fill(); for (let i = 0; i < n * 9; i++) { x.fillStyle = i % 2 ? "#ffffff26" : "#00000010"; roda(acaso(4, i, 1) * n, acaso(4, i, 2) * n, 0.06 + acaso(4, i, 3) * 0.13); }
  const todas = (f) => { for (let z = 0; z < n; z++) for (let q = 0; q < n; q++) f(z * n + q, q, z); };
  x.fillStyle = t.terra[0]; todas((i, q, z) => { if (M.pl[i] >= 0) roda(q, z, 0.7); }); x.save(); x.beginPath(); todas((i, q, z) => { if (M.pl[i] >= 0) x.rect(q * S, z * S, S, S); }); x.clip(); x.strokeStyle = t.terra[1]; x.lineWidth = S * 0.2; x.beginPath(); for (let z = 0; z < n; z++) for (const d of [0.02, 0.52]) { x.moveTo(0, (z + d) * S); for (let q = 0; q <= n; q++) x.lineTo(q * S, (z + d + 0.05 * Math.sin(q * 1.3 + z)) * S); } x.stroke(); x.strokeStyle = "#ffffff1c"; x.lineWidth = S * 0.08; x.beginPath(); for (let z = 0; z < n; z++) for (const d of [0.2, 0.7]) { x.moveTo(0, (z + d) * S); x.lineTo(n * S, (z + d) * S); } x.stroke(); x.restore();
  x.fillStyle = "#4a3428"; todas((i, q, z) => { if (M.la[i]) roda(q, z, 0.75); }); x.fillStyle = "#5c4232"; todas((i, q, z) => { if (M.la[i]) roda(q, z, 0.5); }); x.fillStyle = "#8a6a52aa"; todas((i, q, z) => { if (M.la[i] && acaso(5, i) < 0.3) roda(q + acaso(5, i, 1) - 0.5, z, 0.12); });
  x.fillStyle = "#fff0c0"; todas((i, q, z) => { if (M.so[i] === AGUA) roda(q, z, 1); }); x.fillStyle = "#3fb4dc"; todas((i, q, z) => { if (M.so[i] === AGUA) roda(q, z, 0.74); }); x.strokeStyle = "#ffffff80"; x.lineWidth = S * 0.09; todas((i, q, z) => { if (M.so[i] === AGUA && acaso(6, i) < 0.3) { x.beginPath(); x.arc((q + 0.5) * S, (z + 0.8) * S, S * 0.35, 4, 5.4); x.stroke(); } });
  if (M.F.ponte) for (const p of [0.17, 0.5, 0.83]) for (let k = -11; k <= 11; k++) { x.fillStyle = k % 2 ? "#c98f55" : "#b57c45"; x.fillRect((p * n - 2.5) * S, (n / 2 + k * 0.25 - 0.12) * S, 5 * S, 0.23 * S); }
  if (M.F.trem) { x.fillStyle = "#b3a493"; x.fillRect(-4 * S, (n / 2 - 1.15) * S, (n + 8) * S, 2.3 * S); x.fillStyle = "#7a5238"; for (let k = -4; k < n + 4; k += 0.7) x.fillRect(k * S, (n / 2 - 0.95) * S, 0.32 * S, 1.9 * S); x.fillStyle = "#e4e6ee"; for (const s of [-0.65, 0.5]) x.fillRect(-4 * S, (n / 2 + s) * S, (n + 8) * S, 0.16 * S); }
  for (const q of M.cel) { x.fillStyle = "#fff0cc"; x.beginPath(); x.arc(q.x * S, q.z * S, 3.3 * S, 0, 7); x.fill(); x.strokeStyle = "#ffffff"; x.setLineDash([S * 0.8, S * 0.5]); x.lineWidth = S * 0.2; x.stroke(); x.setLineDash([]); }
  const u = new T.CanvasTexture(c); u.colorSpace = T.SRGBColorSpace; u.anisotropy = 4; return [u, n + B * 2];
}

export class Cena {
  constructor(tela, { palco = false, nivel = 0 } = {}) {
    this.r = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: "high-performance" }); this.palco = palco; this.nivel = nivel; this.cena = new T.Scene(); this.cam = new T.PerspectiveCamera(38, 1, 0.5, 260); this.alvo = new T.Vector3(); this.dist = 20; this.pulou = true; this.v = new T.Vector3();
    this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 2); this.sol = new T.DirectionalLight(0xffffff, 2); this.sol.position.set(-7, 13, 6); this.cena.add(this.hemi, this.sol); this.mat = new T.MeshLambertMaterial({ vertexColors: true });
    this.figs = [figura((x) => { const g = x.createRadialGradient(0, 0, 8, 0, 0, 62); g.addColorStop(0, "#000000c0"); g.addColorStop(0.6, "#00000066"); g.addColorStop(1, "#00000000"); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); }), figura((x) => { x.beginPath(); x.arc(0, 0, 54, 0, 7); x.lineWidth = 9; x.strokeStyle = "#fff"; x.stroke(); }), figura((x) => { x.beginPath(); for (const [a, b] of [[0, -46], [44, 6], [20, 6], [20, 44], [-20, 44], [-20, 6], [-44, 6]]) x.lineTo(a, b); x.closePath(); x.lineJoin = "round"; x.lineWidth = 9; x.strokeStyle = "#1c3a18"; x.stroke(); x.fillStyle = "#fff"; x.fill(); })];
    const chato = () => new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mf = (map) => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); this.matFig = this.figs.map(mf);
    this.B = { tc: this.bando(tratorCor(), 14), tf: this.bando(tratorFixo(), 14), mo: this.bando(molinete(), 14), cc: this.bando(carretaCor(), 250), cf: this.bando(carretaFixo(), 250), mt: this.bando(monte(), 420), co: this.bando(corpo(), 14), ro: this.bando(rosto(), 14), ce: this.bando(celeiro(), 6), te: this.bando(telhado(), 6), po: this.bando(bola(), 200), to: this.bando(toco(), 5000), so: this.bando(chato(), 420, 2, this.matFig[0]), an: this.bando(chato(), 60, 3, this.matFig[1]), se: this.bando(chato(), 16, 3, this.matFig[2]) };
    this.emoji = PODERES.map((p) => new T.SpriteMaterial({ map: figura((x) => { x.beginPath(); x.arc(0, 0, 58, 0, 7); x.fillStyle = "#fff"; x.fill(); x.lineWidth = 7; x.strokeStyle = "#2a1f4a"; x.stroke(); x.font = "68px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#000"; x.fillText(p.emoji, 0, 6); }), transparent: true })); this.itens = [0, 1, 2, 3].map(() => { const s = new T.Sprite(this.emoji[0]); this.cena.add(s); return s; });
    this.gente = []; this.poeira = []; this.voam = []; this.plantas = []; this.M = null; this.medir(tela.clientWidth || 300, tela.clientHeight || 300);
  }
  bando(g, max, ordem = 0, mat = this.mat) { const b = new Bando(g, mat, max, ordem); this.cena.add(b.m); return b; }
  medir(l, a) { this.larg = Math.max(2, l); this.alto = Math.max(2, a); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr)); this.r.setSize(this.larg, this.alto, false); this.cam.aspect = this.larg / this.alto; this.cam.updateProjectionMatrix(); this.pulou = true; }
  baixar() { if (this.nivel >= NIVEIS.length - 1) return false; const era = NIVEIS[this.nivel].leve; this.nivel++; this.medir(this.larg, this.alto); if (NIVEIS[this.nivel].leve !== era) this.semear(); return true; }
  turma(gente) { for (const g of this.gente) { this.cena.remove(g.extra); g.extra.geometry.dispose(); } this.gente = gente.map((g) => { const e = new T.Mesh(extra(g.boneco), this.mat); e.frustumCulled = false; e.matrixAutoUpdate = false; this.cena.add(e); return { cor: tom(g.cor), clara: tom(g.cor).clone().lerp(BRANCO, 0.35), extra: e, roda: 0, pulo: 0, tomba: 0, nEra: 0, novo: 0 }; }); }
  semear() { for (const b of this.plantas) { this.cena.remove(b.m); b.solta(); } const leve = this.palco || NIVEIS[this.nivel].leve; this.plantas = this.M.F.plantas.map((p, k) => this.bando(planta(p, leve), this.M.pl.reduce((s, v) => s + (v === k ? 1 : 0), 0) + 1)); }
  /** Monta a fazenda desta partida. */
  fazenda(w) {
    const M = (this.M = w.M), t = (this.t = TEMAS[w.cfg.fazenda]), n = M.n; for (const q of this.fixos ?? []) { this.cena.remove(q); q.geometry.dispose(); if (q.material !== this.mat) { q.material.map?.dispose(); q.material.dispose(); } }
    const [map, lado] = pintarChao(M, t), chao = new T.Mesh(new T.PlaneGeometry(lado, lado).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map })), longe = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: t.fundo })); chao.position.set(n / 2, 0, n / 2); longe.position.set(n / 2, -0.06, n / 2);
    this.fixos = [chao, longe, ...cenario(M, t).map((g) => new T.Mesh(g, this.mat))]; if (M.F.trem) { this.trem = new T.Mesh(trenzinho(TREM_LONGO), this.mat); this.fixos.push(this.trem); } else this.trem = null; this.cena.add(...this.fixos);
    this.hemi.color.set(t.luz[0]); this.hemi.groundColor.set(t.luz[1]); this.hemi.intensity = t.luz[2]; this.sol.color.set(t.luz[3]); this.sol.intensity = t.luz[4]; this.cena.background = tom(t.fundo); this.semear(); this.pulou = true;
    this.j = Float32Array.from({ length: n * n * 3 }, (_, i) => acaso(9, i)); // cada pé um pouco fora do lugar, virado e de um tamanho
  }
  estoura(x, y, z, cor, k, forca = 3, tam = 1) { const max = NIVEIS[this.nivel].po; for (let i = 0; i < k && this.poeira.length < max; i++) { const a = Math.random() * 6.28, v = forca * (0.4 + Math.random() * 0.6); this.poeira.push({ x, y, z, vx: Math.cos(a) * v, vy: forca * (0.6 + Math.random() * 0.8), vz: Math.sin(a) * v, t: 0, d: 0.45 + Math.random() * 0.35, c: cor, e: tam * (0.06 + Math.random() * 0.09) }); } }
  /** A carga entregue voa das carretinhas para dentro do celeiro. */
  descarrega(ev, M) { const q = M.cel[ev.k]; ev.ca.forEach((c, i) => this.voam.push({ x: ev.cx[i] / U, z: ev.cz[i] / U, X: q.x, Z: q.z, t: -i * 0.045, c: tom(PLANTAS[M.F.plantas[c & 7]].cor) })); }
  corDaCarga(M, c) { return tom(PLANTAS[M.F.plantas[c & 7]].cor); }

  /** Um quadro. pos: onde cada um aparece; dt em segundos; eu: o meu número (-1 na TV). */
  quadro({ w, pos, dt, tempo, eu }) {
    if (this.M !== w.M) this.fazenda(w); dt = Math.min(0.1, dt); const B = this.B; for (const b of [...Object.values(B), ...this.plantas]) b.n = 0;
    this.camera(w, pos, dt, eu); this.roca(w, tempo); this.predios(w, tempo, eu); this.tratores(w, pos, dt, tempo, eu); this.soltas(w, dt, tempo); for (const b of [...Object.values(B), ...this.plantas]) b.manda(); this.r.render(this.cena, this.cam);
  }
  camera(w, pos, dt, eu) {
    const { cam, alvo } = this, n = w.M.n, vf = Math.tan((cam.fov * Math.PI) / 360), hf = vf * cam.aspect; let x, z, d, ang = 1.02;
    if (eu >= 0) { const p = pos[eu], anda = w.p[eu].v / 100; x = p.x + Math.sin(p.a) * 1.6 * anda; z = p.z + Math.cos(p.a) * 1.6 * anda + 0.4; d = Math.max(6.7 / hf, 6 / vf) * (1 + 0.008 * w.p[eu].n); } else { ang = 1.12; d = Math.max((n * 0.5 + 1) / hf, (n * 0.5 * Math.sin(ang) + 0.5) / vf) + n * 0.17; x = n / 2 + (cam.aspect > 1.3 ? n * 0.165 : 0); z = n / 2 + 0.6; }
    if (eu >= 0) { const mx = Math.min(n / 2, d * hf * 0.5), mz = Math.min(n / 2, (d * vf * 0.5) / Math.sin(ang)); x = Math.max(mx, Math.min(n - mx, x)); z = Math.max(mz, Math.min(n - mz, z)); } // na beira, a tela mostra mais roça e menos mato
    const f = this.pulou ? 1 : Math.min(1, dt * 5); alvo.x += (x - alvo.x) * f; alvo.z += (z - alvo.z) * f; this.dist += (d - this.dist) * (this.pulou ? 1 : Math.min(1, dt * 2)); this.pulou = false; cam.position.set(alvo.x, Math.sin(ang) * this.dist, alvo.z + Math.cos(ang) * this.dist); cam.lookAt(alvo.x, 0, alvo.z); cam.updateMatrixWorld();
    // o pedaço do chão que aparece
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const v = this.v.set(a, b, 0.5).unproject(cam).sub(cam.position), k = -cam.position.y / v.y, X = cam.position.x + v.x * k, Z = cam.position.z + v.z * k; x0 = Math.min(x0, X); x1 = Math.max(x1, X); z0 = Math.min(z0, Z); z1 = Math.max(z1, Z); } this.ve = [Math.max(0, Math.floor(x0 - 1)), Math.min(n - 1, Math.ceil(x1 + 1)), Math.max(0, Math.floor(z0 - 1)), Math.min(n - 1, Math.ceil(z1 + 1.5))];
  }
  roca(w, tempo) {
    const { M, j } = this, n = M.n, [x0, x1, z0, z1] = this.ve, u = w.passo / UN, un = Math.floor(u), ped = pedido(w), brilho = 1.04 + 0.1 * Math.sin(tempo * 5), to = this.B.to, semToco = this.palco;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const c = z * n + x, k = M.pl[c]; if (k < 0) continue; const a = j[c * 3], b = j[c * 3 + 1], e = 0.88 + j[c * 3 + 2] * 0.28, X = x + 0.38 + a * 0.24, Z = z + 0.38 + b * 0.24, falta = w.g[c] - u;
      if (w.g[c] <= un) { const s = falta > -1.2 ? 1 + 0.25 * Math.sin(Math.min(1, -falta / 1.2) * 3.14) : 1; this.plantas[k].poe(X, 0, Z, a * 6.28, e * s, e * s, e * s, BRANCO, k === ped ? brilho : 1, 0, Math.sin(tempo * 1.7 + x * 0.6 + z * 0.4) * 0.05); continue; }
      const f = Math.max(0, 1 - falta / CRESCE); if (f < 0.35) { if (!semToco) to.poe(x + 0.5, 0, z + 0.5, a * 6.28, 1, 1 - f * 1.6, 1, BRANCO); continue; } const s = 0.12 + (f - 0.35) * 0.75; this.plantas[k].poe(X, 0, Z, a * 6.28, s, s, s, tom("#b7e07a"), 0.85);
    }
  }
  predios(w, tempo, eu) {
    const { M, B } = this, meu = eu >= 0 ? w.cfg.lados[eu] : -1, tr = trem(w); for (const [i, q] of M.cel.entries()) { const ok = aberto(w, i), serve = aberto(w, i, meu), acesa = ok && M.F.reveza, k = acesa ? 1.7 : ok ? 1 : 0.3, c = w.cfg.equipes ? this.times[q.lado] : tom(["#ffb02e", "#4aa8ff", "#7ddb6a", "#ff8fc0", "#a87bff"][i]); B.ce.poe(q.x, 0, q.z, 0, 1, 1, 1, BRANCO, k); B.te.poe(q.x, 0, q.z, 0, 1, 1, 1, c, k); B.so.poe(q.x, 0.02, q.z + 0.25, 0, 3.7, 1, 3.3, BRANCO); if (acesa) for (const e of [4.6, 5.4]) B.an.poe(q.x, 0.05, q.z, 0, e + 0.3 * Math.sin(tempo * 4 + e), 1, e + 0.3 * Math.sin(tempo * 4 + e), tom("#ffd84a")); if (serve) { const r = 6.6 + 0.35 * Math.sin(tempo * 4); B.an.poe(q.x, 0.03, q.z, 0, r, 1, r, eu >= 0 && w.p[eu].n ? tom("#fff27a") : BRANCO); } }
    if (this.trem) { this.trem.visible = !!tr && !tr.avisa; if (this.trem.visible) { const f = this.fr ?? 0; this.trem.position.set(tr.x + tr.s * 0.8 * (f - 1), 0.02 + Math.abs(Math.sin(tempo * 20)) * 0.03, M.n / 2); this.trem.rotation.y = tr.s > 0 ? 0 : Math.PI; if (Math.random() < 0.4) this.estoura(tr.x - tr.s * 0.6, 2.2, M.n / 2, tom("#ffffff"), 1, 1, 3); } if (tr?.avisa && Math.floor(tempo * 5) % 2) for (let x = 2; x < M.n; x += 5) B.se.poe(x, 0.04, M.n / 2, tr.s > 0 ? -Math.PI / 2 : Math.PI / 2, 2, 1, 2, tom("#ff4b3a")); }
    for (const [i, s] of this.itens.entries()) { const it = w.it[i]; s.visible = !!it && it[0] >= 0; if (!s.visible) continue; const [x, z] = M.sp[i]; s.material = this.emoji[it[0]]; s.position.set(x + 0.5, 1.1 + Math.sin(tempo * 3 + i) * 0.15, z + 0.5); s.scale.setScalar(this.palco ? 2.6 : 1.5); B.so.poe(x + 0.5, 0.02, z + 0.5, 0, 1.4, 1, 1.4, BRANCO); }
  }
  tratores(w, pos, dt, tempo, eu) {
    const { B, M } = this, ped = pedido(w), g = this.palco ? 1.35 : 1;
    for (const [i, q] of this.gente.entries()) {
      const p = w.p[i], o = pos[i]; if (!p) continue; const s = Math.sin(o.a), c = Math.cos(o.a), v = p.v / 100, zonzo = p.zz > 0 || p.ps > w.passo + 14; q.roda += dt * v * 9; q.tomba += ((zonzo ? 1 : 0) - q.tomba) * Math.min(1, dt * 10); if (p.n > q.nEra) q.novo = 1; q.nEra = p.n; q.novo = Math.max(0, q.novo - dt * 3.5);
      const pisca = p.pr > w.passo && p.pr - w.passo < 125 && Math.floor(tempo * 8) % 2 ? 1.35 : 1, y = Math.abs(Math.sin(tempo * 17 + i)) * 0.035 * (0.4 + v), lado = Math.sin(tempo * 24) * 0.14 * q.tomba, turbo = p.ef[0] > w.passo, larga = p.ef[1] > w.passo;
      B.so.poe(o.x + 0.05, 0.03, o.z + 0.1, o.a, 1.9 * g, 1, 2.5 * g, BRANCO); if (i === eu) B.an.poe(o.x, 0.04, o.z, 0, 3.3, 1, 3.3, q.cor); B.tc.poe(o.x, y, o.z, o.a, g, g, g, q.cor, pisca, 0, lado); B.tf.poe(o.x, y, o.z, o.a, larga ? g * 1.0 : g, g, g, BRANCO, 1, 0, lado);
      const fx = larga ? 1.75 : 1; B.mo.poe(o.x + s * 1.22 * g, 0.3 * g + y, o.z + c * 1.22 * g, o.a, fx * g, g, g, BRANCO, 1, q.roda);
      const e = 0.6 * g, bx = o.x - s * 0.3 * g, bz = o.z - c * 0.3 * g, by = y + 0.52 * g; B.co.poe(bx, by, bz, o.a, e, e, e, q.clara, 1, 0, lado); B.ro.poe(bx, by, bz, o.a, e, e, e, BRANCO, 1, 0, lado); q.extra.matrix.set(c * e, 0, s * e, bx, 0, e, 0, by, -s * e, 0, c * e, bz, 0, 0, 0, 1); q.extra.matrixWorldNeedsUpdate = true;
      if (turbo && Math.random() < 0.6) this.estoura(o.x - s * 0.8, 0.4, o.z - c * 0.8, tom("#ffd22e"), 1, 1.5, 1.6);
      const dura = p.ef[2] > w.passo; let ax = o.x, az = o.z; for (let k = 0; k < o.cx.length; k++) {
        const x = o.cx[k], z = o.cz[k], a = Math.atan2(ax - x, az - z), nova = k === o.cx.length - 1 ? q.novo : 0, onda = q.novo ? Math.max(0, Math.sin((q.novo * 1.4 - 0.4 + (1 - k / 20) * 0.4) * 3.14)) * 0.12 : 0, E = g * (1 + onda + nova * 0.2), eh = (p.ca[k] & 7) === ped; ax = x; az = z;
        B.cc.poe(x, y, z, a, E, E, E, dura ? tom("#dfe8ff") : q.cor, dura ? 1.1 + 0.2 * Math.sin(tempo * 9 - k) : pisca); B.cf.poe(x, y, z, a, E, E, E, BRANCO); const h = E * (eh ? 1.08 + 0.1 * Math.sin(tempo * 7 - k * 0.6) : 0.95); B.mt.poe(x, y + 0.42 * g, z, a, h, h, h, this.corDaCarga(M, p.ca[k] ?? 0), eh ? 1.15 : 1); B.so.poe(x + 0.04, 0.025, z + 0.08, a, 1.4 * g, 1, 1.4 * g, BRANCO);
      }
    }
  }
  soltas(w, dt, tempo) {
    const { B, M } = this, g = this.palco ? 1.3 : 1; for (const c of w.ch) { const resta = c[4] - w.passo; if (resta < 60 && Math.floor(tempo * 7) % 2) continue; const x = c[0] / U, z = c[1] / U; B.mt.poe(x, 0.14 + Math.abs(Math.sin(tempo * 3 + x)) * 0.12, z, tempo + x, g, g, g, this.corDaCarga(M, c[2]), 1.12); B.an.poe(x, 0.035, z, 0, 1.35 * g, 1, 1.35 * g, BRANCO); }
    for (let i = this.voam.length - 1; i >= 0; i--) { const v = this.voam[i]; v.t += dt * 1.9; if (v.t >= 1) { this.voam.splice(i, 1); this.estoura(v.X, 1.8, v.Z, v.c, 2, 2.5, 1.2); continue; } const f = Math.max(0, v.t); B.mt.poe(v.x + (v.X - v.x) * f, 0.4 + Math.sin(f * 3.14) * 2.6 + f * 1.2, v.z + (v.Z - v.z) * f, f * 6, g, g, g, v.c); }
    for (let i = this.poeira.length - 1; i >= 0; i--) { const q = this.poeira[i]; q.t += dt; if (q.t >= q.d) { this.poeira.splice(i, 1); continue; } q.vy -= 9 * dt; q.x += q.vx * dt; q.y = Math.max(0.05, q.y + q.vy * dt); q.z += q.vz * dt; const e = q.e * (1 - q.t / q.d); B.po.poe(q.x, q.y, q.z, 0, e, e, e, q.c); }
  }
  /** Onde um ponto do mundo aparece na tela, em pixels. */
  naTela(x, y, z) { const v = this.v.set(x, y, z).project(this.cam); return [(v.x * 0.5 + 0.5) * this.larg, (0.5 - v.y * 0.5) * this.alto]; }
  soltar() { for (const b of [...Object.values(this.B), ...this.plantas]) b.solta(); this.turma([]); for (const q of this.fixos ?? []) { q.geometry.dispose(); if (q.material !== this.mat) { q.material.map?.dispose(); q.material.dispose(); } } for (const m of [...this.matFig, ...this.emoji]) { m.map.dispose(); m.dispose(); } this.mat.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
