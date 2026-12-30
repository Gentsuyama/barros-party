// A tela da partida, em canvas: carimba o fundo e as figurinhas. Só desenha; o que acontece vem do motor.
import { claro, escuro, figura, limpar, nitidezDasFiguras, UNI } from "./arte.js?v=33adc944dd";
import { BEIRA, CAIXA, coisa, fundo, limparCoisas, TINTAS } from "./cenario.js?v=33adc944dd";
import { alcance, enxerga, escondido, RAIOS, relacao, seguro, tipoDe, usando, vale } from "./motor.js?v=33adc944dd";

const TAU = Math.PI * 2, NIVEIS = [{ dpr: 2, po: 70, fig: 200 }, { dpr: 1.5, po: 50, fig: 170 }, { dpr: 1.1, po: 30, fig: 130 }, { dpr: 0.85, po: 14, fig: 110 }, { dpr: 0.65, po: 0, fig: 90 }];
export const VERDE = "#2fd37a", VERMELHO = "#ff3b4e";
/** O sinal que diz tudo sem depender da cor: boca aberta (posso comer), triângulo com ! (perigo), = (igual). */
export function sinal(x, tipo, cx, cy, r) {
  x.save(); x.translate(cx, cy); x.scale(r, r); x.lineJoin = "round"; x.lineCap = "round";
  if (tipo > 0) { x.fillStyle = "#fff"; x.beginPath(); x.arc(0, 0, 1.12, 0, TAU); x.fill(); x.fillStyle = "#12a457"; x.beginPath(); x.arc(0, 0, 0.94, 0, TAU); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.moveTo(-0.12, 0); x.arc(-0.12, 0, 0.62, 0.62, TAU - 0.62); x.closePath(); x.fill(); x.beginPath(); x.arc(0.52, 0, 0.17, 0, TAU); x.fill(); }
  else if (tipo < 0) { x.beginPath(); x.moveTo(0, -1); x.lineTo(1.02, 0.8); x.lineTo(-1.02, 0.8); x.closePath(); x.lineWidth = 0.75; x.strokeStyle = "#fff"; x.stroke(); x.lineWidth = 0.42; x.strokeStyle = x.fillStyle = "#e01f38"; x.stroke(); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 0.28; x.beginPath(); x.moveTo(0, -0.45); x.lineTo(0, 0.18); x.moveTo(0, 0.56); x.lineTo(0, 0.57); x.stroke(); }
  else { x.fillStyle = "#ffffffd0"; x.beginPath(); x.arc(0, 0, 0.8, 0, TAU); x.fill(); x.strokeStyle = "#5b5470"; x.lineWidth = 0.2; x.beginPath(); x.moveTo(-0.38, -0.2); x.lineTo(0.38, -0.2); x.moveTo(-0.38, 0.22); x.lineTo(0.38, 0.22); x.stroke(); }
  x.restore();
}

export class Cena {
  constructor(tela, { palco = false, nivel = 0, mundo, cfg, gente }) {
    Object.assign(this, { tela, palco, nivel, mundo, cfg, gente }); this.x = tela.getContext("2d", { alpha: false }); if (!this.x) throw new Error("sem canvas");
    nitidezDasFiguras(NIVEIS[nivel].fig); this.fundo = fundo(mundo, cfg); this.cam = { x: cfg.larg / 2, y: cfg.alto / 2, z: 20, S: 0 }; this.b = gente.map((_, i) => ({ lado: 1, incl: 0, anda: i * 1.7, pop: 0, vis: 0, boca: 0 })); this.ef = []; this.po = []; this.setas = []; this.nomes = new Map(); this.tempo = 0; this.medir(tela.clientWidth || 300, tela.clientHeight || 300); this.chamadas = 0;
  }
  medir(l, a) { this.l = Math.max(2, l); this.a = Math.max(2, a); this.d = Math.min(devicePixelRatio || 1, NIVEIS[this.nivel].dpr); this.tela.width = Math.round(this.l * this.d); this.tela.height = Math.round(this.a * this.d); }
  baixar() { if (this.nivel >= NIVEIS.length - 1) return false; this.nivel++; nitidezDasFiguras(NIVEIS[this.nivel].fig); this.medir(this.l, this.a); return true; }
  soltar() { this.fundo = null; this.nomes.clear(); this.ef = this.po = []; limpar(); limparCoisas(); this.tela.width = this.tela.height = 1; }
  /** Um efeito que dura `d` segundos. */
  efeito(t, o, d = 0.5) { this.ef.push({ t, ...o, em: this.tempo, d }); if (this.ef.length > 40) this.ef.shift(); }
  estoura(x, y, cor, n, forca = 5, r = 0.16) { for (let i = 0; i < n && this.po.length < NIVEIS[this.nivel].po; i++) { const a = Math.random() * TAU, v = forca * (0.35 + Math.random() * 0.65); this.po.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: 0.35 + Math.random() * 0.4, cor, r: r * (0.6 + Math.random() * 0.8) }); } }
  carimba(c, cx, cy, w, h = w) { this.chamadas++; this.x.drawImage(c, cx - w / 2, cy - h / 2, w, h); }
  nome(texto, cor) { const k = texto + cor; let c = this.nomes.get(k); if (c) return c; c = document.createElement("canvas"); let x = c.getContext("2d"); const f = "800 30px Baloo, sans-serif"; x.font = f; c.width = Math.ceil(x.measureText(texto).width) + 30; c.height = 42; x = c.getContext("2d"); x.fillStyle = cor; x.strokeStyle = "#1a1433"; x.lineWidth = 4; x.beginPath(); x.roundRect(3, 3, c.width - 6, 36, 18); x.fill(); x.stroke(); x.font = f; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#1a1433"; x.fillText(texto, c.width / 2, 23); this.nomes.set(k, c); return c; }

  /** pos: onde cada um aparece; dt em segundos; eu: o meu número (-1 na TV); certo: o que a sala já confirmou. */
  quadro({ w, pos, dt, eu, parado = false, fora = false }) {
    const { x, cam, cfg, palco } = this; dt = Math.min(0.1, dt); this.tempo += dt; const T = this.tempo; this.chamadas = 0; const meu = eu >= 0 ? w.j[eu] : null;
    // câmera: sobe junto com o tamanho do bicho, e mais ainda para quem saiu do mata-mata; na TV cabe o mundo inteiro
    const S = palco ? 0 : 13.5 + RAIOS[meu.n] * 5 + (fora ? 9 : 0); cam.S += ((S || 0) - cam.S) * (cam.S ? Math.min(1, dt * 1.6) : 1);
    if (palco) { cam.z = Math.min(this.l / (cfg.larg + 3), this.a / (cfg.alto + 3)); const sobra = this.l / cam.z - cfg.larg; cam.x = cfg.larg / 2 + (sobra > 12 ? Math.max(0, Math.min(sobra / 2 - 2, BEIRA - sobra / 2)) : 0); cam.y = cfg.alto / 2; } // na TV deitada o mundo encosta à esquerda e a lista fica no canto livre
    else { cam.z = Math.sqrt(this.l * this.a) / cam.S; const p = pos[eu], f = meu.vivo && !parado ? Math.min(1, dt * 9) : 0; if (!cam.ja) { cam.ja = 1; cam.x = p.x; cam.y = p.y; } const longe = Math.hypot(p.x - cam.x, p.y - cam.y) > 12; cam.x += (p.x - cam.x) * (longe && meu.vivo ? Math.min(1, dt * 14) : f); cam.y += (p.y - cam.y) * (longe && meu.vivo ? Math.min(1, dt * 14) : f); }
    const z = cam.z, ml = this.l / z / 2, ma = this.a / z / 2; let cx = cam.x, cy = cam.y; if (!palco) { const lim = (v, m, t) => { const f = 13; return t + 2 * f < 2 * m ? t / 2 : Math.max(m - f, Math.min(t + f - m, v)); }; cx = lim(cx, ml, cfg.larg); cy = lim(cy, ma, cfg.alto); } this.cx = cx; this.cy = cy;
    x.setTransform(this.d, 0, 0, this.d, 0, 0); const F = this.fundo, X = (v) => (v - cx) * z + this.l / 2, Y = (v) => (v - cy) * z + this.a / 2, dentroDaTela = (a, b, r) => a > cx - ml - r && a < cx + ml + r && b > cy - ma - r && b < cy + ma + r;
    x.fillStyle = TINTAS[this.mundo].borda; x.fillRect(0, 0, this.l, this.a); x.drawImage(F.c, X(-BEIRA), Y(-BEIRA), (F.c.width / F.e) * z, (F.c.height / F.e) * z); this.chamadas++;
    x.strokeStyle = "#ffffff66"; x.lineWidth = Math.max(2, z * 0.14); x.setLineDash([z * 0.8, z * 0.6]); x.strokeRect(X(0), Y(0), cfg.larg * z, cfg.alto * z); x.setLineDash([]);
    this.vento(w, T, X, Y, z, dentroDaTela);
    for (const [tipo, l, k] of [["toca", w.P.tocas, 1], ["pedra", w.P.pedras, 1.04]]) for (const o of l) if (dentroDaTela(o.x, o.y, o.r * 1.4)) this.carimba(coisa(tipo, this.mundo, o.v, 220), X(o.x), Y(o.y), o.r * k * 2 * CAIXA * z);
    this.comida(w, T, X, Y, z, dentroDaTela); this.nuvens(w, T, X, Y, z);
    const ordem = w.j.map((_, i) => i).sort((a, b) => w.j[b].n - w.j[a].n); for (const i of ordem) this.bicho(w, i, pos[i], dt, T, eu, X, Y, z, dentroDaTela);
    for (const o of w.P.moitas) if (dentroDaTela(o.x, o.y, o.r * 1.4)) { const nela = meu?.vivo && (pos[eu].x - o.x) ** 2 + (pos[eu].y - o.y) ** 2 < o.r * o.r * 1.2; x.globalAlpha = nela ? 0.45 : palco ? 0.7 : 0.93; const m = Math.sin(T * 1.4 + o.x) * 0.02; this.carimba(coisa("moita", this.mundo, o.v, 220), X(o.x), Y(o.y), o.r * 2 * CAIXA * z * (1 + m), o.r * 2 * CAIXA * z * (1 - m)); x.globalAlpha = 1; }
    this.efeitos(w, pos, T, X, Y, z); this.voando(dt, X, Y, z); this.letreiros(w, pos, eu, X, Y, z, dentroDaTela); if (meu?.vivo) this.avisos(w, pos, eu, X, Y, z); else this.setas = [];
  }
  vento(w, T, X, Y, z, na) { // as correntes: risquinhos que correm para o lado que empurram
    const { x } = this; x.lineCap = "round"; for (const [q, o] of w.P.correntes.entries()) { if (!na(o.x, o.y, o.r)) continue; x.fillStyle = TINTAS[this.mundo].vento + "26"; x.beginPath(); x.arc(X(o.x), Y(o.y), o.r * z, 0, TAU); x.fill(); const v = Math.hypot(o.dx, o.dy), ux = o.dx / v, uy = o.dy / v; x.strokeStyle = TINTAS[this.mundo].vento; x.lineWidth = z * 0.16; for (let i = 0; i < 9; i++) { const l = ((i * 0.618) % 1) * 1.6 - 0.8, t = ((T * 0.45 + i * 0.37 + q) % 1) * 2 - 1, m = Math.sqrt(1 - l * l), a = o.x - uy * l * o.r + ux * t * m * o.r, b = o.y + ux * l * o.r + uy * t * m * o.r; x.globalAlpha = 0.7 * (1 - t * t); x.beginPath(); x.moveTo(X(a - ux * 0.7), Y(b - uy * 0.7)); x.lineTo(X(a + ux * 0.7), Y(b + uy * 0.7)); x.lineTo(X(a + ux * 0.35 - uy * 0.3), Y(b + uy * 0.35 + ux * 0.3)); x.stroke(); } x.globalAlpha = 1; }
  }
  /** Onde, no mundo, fica este ponto da tela. */
  chaoEm(px, py) { return [(px - this.l / 2) / this.cam.z + this.cx, (py - this.a / 2) / this.cam.z + this.cy]; }
  comida(w, T, X, Y, z, na) { for (const [ex, ey] of w.ex) if (na(ex, ey, 2)) { this.x.fillStyle = "#ffe14a55"; this.x.beginPath(); this.x.arc(X(ex), Y(ey), (1.25 + Math.sin(T * 5) * 0.15) * z, 0, TAU); this.x.fill(); this.carimba(coisa("comida", this.mundo, 3, 96), X(ex), Y(ey), 2.2 * z * CAIXA); }
     for (let i = 0; i < w.g.length; i++) { const f = w.v[i] - w.passo; if (f > 0 || !na(w.fx[i], w.fy[i], 1)) continue; const nasce = w.g[i] ? Math.min(1, 0.2 - f / 12) : 1, g = vale(i) > 1, t = (g ? 1.75 : 0.95) * z * nasce * (1 + Math.sin(T * 3 + i) * 0.07); this.carimba(coisa("comida", this.mundo, g ? 3 : i % 3, g ? 96 : 64), X(w.fx[i]), Y(w.fy[i] + Math.sin(T * 2 + i * 1.3) * 0.08), t * CAIXA); } }
  nuvens(w, T, X, Y, z) { const { x } = this, cor = ["#3b2a5a", "#6b5a3a", "#ff8fd6"][this.mundo]; for (const n of w.nu) { const f = Math.min(1, (n[2] - w.passo) / 25); for (let i = 0; i < 9; i++) { const a = i * 0.698 + T * 0.25, d = i ? n[4] * 0.6 : 0; x.globalAlpha = 0.42 * f; x.fillStyle = i % 3 ? cor : claro(cor, 0.2); x.beginPath(); x.arc(X(n[0] + Math.cos(a) * d), Y(n[1] + Math.sin(a) * d), n[4] * 0.5 * z, 0, TAU); x.fill(); } x.globalAlpha = 1; } }

  bicho(w, i, p, dt, T, eu, X, Y, z, na) {
    const { x, palco } = this, j = w.j[i], g = this.b[i]; if (!j.vivo) { g.vis = 0; return; } const r0 = RAIOS[j.n], u = usando(w, j), v = Math.hypot(j.vx, j.vy);
    g.vis += (1 - g.vis) * Math.min(1, dt * 8); g.pop = Math.max(0, g.pop - dt * 1.8); g.boca = Math.max(0, g.boca - dt * 5); g.anda += dt * (2 + v * (1.9 / (0.5 + r0 * 0.5))); const alvo = j.fx < -0.05 ? -1 : j.fx > 0.05 ? 1 : Math.sign(g.lado) || 1; g.lado += (alvo - g.lado) * Math.min(1, dt * 13);
    const inc = Math.atan2(j.fy, Math.abs(j.fx) + 0.25) * (this.mundo === 1 ? 0.22 : 0.62) * (v > 1 ? 1 : 0.3); g.incl += (inc - g.incl) * Math.min(1, dt * 9); if (!na(p.x, p.y, r0 * 2.4)) return;
    const minha = i === eu, e = escondido(w, j); let alfa = 1; if (minha) alfa = e ? 0.55 : 1; else if (palco) alfa = e ? 0.6 : 1; else if (e === 2 && u === "some") alfa = 0.05; else if (e === 1 && !enxerga(w, eu, i)) alfa = 0.0; if (alfa <= 0) return; x.globalAlpha = alfa;
    let r = r0 * (palco ? 1.6 : 1) * (0.4 + 0.6 * g.vis) * (1 + Math.sin(Math.min(1, g.pop) * Math.PI) * 0.35 + g.boca * 0.12), a = X(p.x), b = Y(p.y); if (palco && this.gente[i].id) r = Math.max(r, 21 / z);
    if (u === "cavar") { const k = this.mundo === 1 ? "#9b6b3f" : "#e2c48d"; x.fillStyle = escuro(k, 0.35); x.beginPath(); x.ellipse(a, b, r * 1.15 * z, r * 0.62 * z, 0, 0, TAU); x.fill(); x.fillStyle = k; x.beginPath(); x.ellipse(a, b - r * 0.12 * z, r * 0.95 * z, r * 0.48 * z, 0, 0, TAU); x.fill(); x.globalAlpha = 1; if (minha) this.eu = [a, b, r]; return; }
    const rel = eu >= 0 && !minha ? relacao(w.j[eu], j) : 0, prot = seguro(w, j); let sobe = 0; if (u === "salto" || u === "plana") { const f = Math.min(1, (j.hab - w.passo) / 6), d = u === "salto" ? 0.75 : 0.45; sobe = r * d * f; r *= 1 + 0.15 * f; } if (u === "infla") r *= 1.42;
    if (sobe || this.mundo === 1) { x.fillStyle = "#1a14333c"; x.beginPath(); x.ellipse(a, b + r0 * (this.mundo === 1 ? 0.86 : 1.2) * z, r0 * 0.95 * z, r0 * 0.28 * z, 0, 0, TAU); x.fill(); }
    b -= sobe * z; if (this.mundo === 1) b -= Math.abs(Math.sin(g.anda * 1.57)) * r * 0.1 * z * Math.min(1, v / 3);
    if (rel && alfa > 0.5) { x.strokeStyle = rel > 0 ? VERDE : VERMELHO; x.lineWidth = Math.max(2.5, r * 0.12 * z); x.setLineDash(rel > 0 ? [] : [r * 0.42 * z, r * 0.24 * z]); x.lineDashOffset = -T * 18; x.globalAlpha = alfa * (prot ? 0.35 : 0.95); x.beginPath(); x.arc(a, b, r * 1.34 * z, 0, TAU); x.stroke(); x.setLineDash([]); x.globalAlpha = alfa; }
    if (u === "corre" || u === "bote" || u === "plana") { x.strokeStyle = "#ffffffb0"; x.lineCap = "round"; x.lineWidth = Math.max(2, r * 0.09 * z); for (const d of [-0.6, 0, 0.6]) { const q = r * (1.5 + ((T * 7 + d) % 1) * 0.6); x.beginPath(); x.moveTo(a - (j.fx * q - j.fy * d * r) * z, b - (j.fy * q + j.fx * d * r) * z); x.lineTo(a - (j.fx * (q + r) - j.fy * d * r) * z, b - (j.fy * (q + r) + j.fx * d * r) * z); x.stroke(); } }
    if (u === "infla") { x.fillStyle = "#fff4c0"; x.strokeStyle = "#a06a1c"; x.lineWidth = 1.5; for (let q = 0; q < 14; q++) { const t = (q / 14) * TAU + T * 0.4; x.beginPath(); x.moveTo(a + Math.cos(t - 0.13) * r * 0.85 * z, b + Math.sin(t - 0.13) * r * 0.85 * z); x.lineTo(a + Math.cos(t) * r * 1.22 * z, b + Math.sin(t) * r * 1.22 * z); x.lineTo(a + Math.cos(t + 0.13) * r * 0.85 * z, b + Math.sin(t + 0.13) * r * 0.85 * z); x.fill(); x.stroke(); } }
    const pose = u === "casco" ? 0 : Math.floor(g.anda) % 4, s = r * 0.86 * UNI * 2 * z, tonto = j.tonto > w.passo, amassa = 1 + Math.sin(g.anda * 1.57) * 0.03; x.save(); x.translate(a, b); x.scale(Math.abs(g.lado) < 0.12 ? 0.12 * alvo : g.lado, 1); x.rotate(u === "plana" ? T * 13 : g.incl + (tonto ? Math.sin(T * 22) * 0.18 : 0)); if (u === "casco") x.scale(0.86, 0.86); this.carimba(figura(this.mundo, j.n, pose), 0, 0, s * amassa, s / amassa); x.restore();
    if (u === "casco") { x.fillStyle = "#8fe9ff40"; x.strokeStyle = "#e8fbff"; x.lineWidth = Math.max(3, r * 0.14 * z); x.beginPath(); x.arc(a, b, r * 1.25 * z, 0, TAU); x.fill(); x.stroke(); }
    else if (j.prot > w.passo) { x.globalAlpha = alfa * (0.45 + Math.sin(T * 9) * 0.25); x.strokeStyle = "#fff"; x.lineWidth = Math.max(2, r * 0.08 * z); x.beginPath(); x.arc(a, b, r * 1.5 * z, 0, TAU); x.stroke(); x.globalAlpha = alfa; }
    if (tonto) for (let q = 0; q < 3; q++) { const t = T * 6 + q * 2.09; x.fillStyle = "#ffe14a"; x.strokeStyle = "#8a5a10"; x.lineWidth = 1.5; x.beginPath(); for (let k = 0; k < 10; k++) { const m = (k * Math.PI) / 5, h = (k % 2 ? 0.13 : 0.27) * Math.max(0.9, r) * z; x.lineTo(a + Math.cos(t) * r * 0.9 * z + Math.cos(m) * h, b - r * 1.15 * z + Math.sin(t) * r * 0.25 * z + Math.sin(m) * h); } x.closePath(); x.fill(); x.stroke(); }
    if (w.rei === i) this.coroa(a, b - r * 1.45 * z, r * 0.55 * z); x.globalAlpha = 1; if (minha) this.eu = [a, b, r];
  }
  coroa(a, b, r) { const { x } = this; x.fillStyle = "#ffd23d"; x.strokeStyle = "#8a5a10"; x.lineWidth = Math.max(1.5, r * 0.12); x.lineJoin = "round"; x.beginPath(); for (const [p, q] of [[-1, 0.5], [-1.1, -0.5], [-0.5, 0], [0, -0.85], [0.5, 0], [1.1, -0.5], [1, 0.5]]) x.lineTo(a + p * r, b + q * r); x.closePath(); x.fill(); x.stroke(); }
  /** Nomes de gente e o sinal de cada bicho, por cima de tudo. */
  letreiros(w, pos, eu, X, Y, z, na) {
    const { x, palco } = this; for (const [i, g] of this.gente.entries()) {
      const j = w.j[i], p = pos[i]; if (!j.vivo || i === eu || !na(p.x, p.y, 1) || (!palco && !enxerga(w, eu, i))) continue; const r = Math.max(RAIOS[j.n] * (palco ? 1.6 : 1), palco && g.id ? 21 / z : 0), a = X(p.x), b = Y(p.y) - r * 1.42 * z; let cima = 0;
      if (!palco) { const t = Math.max(8, Math.min(14, r * 0.42 * z)); sinal(x, relacao(w.j[eu], j), a, b - t * 0.7, t); cima = t * 2; }
      if (g.id) { const c = this.nome(g.nome, g.cor), h = palco ? Math.max(20, this.a * 0.033) : 17, q = (c.width / c.height) * h; this.carimba(c, a, b - cima - h * 0.55, q, h); }
    }
  }
  /** Setas na beirada: o perigo que vem de fora da tela e, sem comida viva à vista, para que lado ela está. */
  avisos(w, pos, eu, X, Y, z) {
    const { x } = this, me = pos[eu], j = w.j[eu], l = []; let presa = null, dp = 1e9, temPresa = false; const ml = this.l / z / 2, ma = this.a / z / 2;
    for (const [i, o] of w.j.entries()) { if (i === eu || !o.vivo || !enxerga(w, eu, i)) continue; const rel = relacao(j, o); if (!rel) continue; const dx = pos[i].x - this.cx, dy = pos[i].y - this.cy, fora = Math.abs(dx) > ml + RAIOS[o.n] * 0.5 || Math.abs(dy) > ma + RAIOS[o.n] * 0.5 || (rel < 0 && dy * z + this.a / 2 < 84), /* atrás dos botões do alto também conta */ d = Math.hypot(pos[i].x - me.x, pos[i].y - me.y); if (rel < 0) { if (fora && d < Math.max(ml, ma) + 7) l.push([dx, dy, -1, d]); } else if (!fora) temPresa = true; else if (d < dp) { dp = d; presa = [dx, dy, 1, d]; } }
    if (presa && !temPresa) l.push(presa); this.setas = l; for (const [dx, dy, t] of l) { const m = 24, k = Math.min((this.l / 2 - m) / Math.abs(dx * z || 1e-6), (this.a / 2 - m) / Math.abs(dy * z || 1e-6)), a = Math.max(m, Math.min(this.l - m, this.l / 2 + dx * z * k)), b = Math.max(m + 70, Math.min(this.a - m, this.a / 2 + dy * z * k)), g = Math.atan2(dy, dx); x.fillStyle = t < 0 ? VERMELHO : VERDE; x.beginPath(); x.moveTo(a + Math.cos(g) * 23, b + Math.sin(g) * 23); x.lineTo(a + Math.cos(g + 1) * 17, b + Math.sin(g + 1) * 17); x.lineTo(a + Math.cos(g - 1) * 17, b + Math.sin(g - 1) * 17); x.fill(); sinal(x, t, a, b, 11); }
  }
  efeitos(w, pos, T, X, Y, z) {
    const { x } = this; x.lineCap = "round"; for (const e of this.ef) {
      const f = (T - e.em) / e.d; if (f >= 1 || f < 0) continue; const p = e.i >= 0 ? pos[e.i] : e, a = X(p.x), b = Y(p.y), j = e.i >= 0 ? w.j[e.i] : null; x.globalAlpha = Math.min(1, (1 - f) * 1.6);
      if (e.t === "choque") { x.strokeStyle = "#fff27a"; x.lineWidth = z * 0.2; const R = e.r * z * Math.min(1, f * 2.2); x.beginPath(); for (let i = 0; i <= 32; i++) { const t = (i / 32) * TAU, q = R * (i % 2 ? 0.86 : 1.05); x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q); } x.stroke(); }
      else if (e.t === "rugido") { x.strokeStyle = this.mundo === 2 && j.n === 10 ? "#ff8a3d" : "#ffffff"; for (const d of [0, 0.22, 0.44]) { const q = f * 1.4 - d; if (q <= 0 || q > 1) continue; x.lineWidth = z * 0.28 * (1 - q * 0.6); x.beginPath(); x.arc(a, b, e.r * q * z, 0, TAU); x.stroke(); } }
      else if (e.t === "lingua" && j) { const L = e.r * Math.sin(Math.min(1, f * 1.1) * Math.PI) * z; x.strokeStyle = "#b8285a"; x.lineWidth = z * 0.42; x.beginPath(); x.moveTo(a + j.fx * z * 0.6, b + j.fy * z * 0.6); x.lineTo(a + j.fx * L, b + j.fy * L); x.stroke(); x.strokeStyle = "#ff7fa8"; x.lineWidth = z * 0.28; x.stroke(); x.fillStyle = "#ff7fa8"; x.beginPath(); x.arc(a + j.fx * L, b + j.fy * L, z * 0.34, 0, TAU); x.fill(); }
      else if (e.t === "suga") { x.strokeStyle = "#ffffffc0"; x.lineWidth = z * 0.13; for (let i = 0; i < 10; i++) { const t = i * 0.628 + T * 3, q = (1 - ((T * 1.6 + i * 0.31) % 1)) * e.r; x.beginPath(); x.arc(a, b, q * z, t, t + 0.5); x.stroke(); } }
      else if (e.t === "sobe") { x.strokeStyle = "#ffe14a"; x.lineWidth = z * 0.22 * (1 - f); for (let i = 0; i < 12; i++) { const t = i * 0.5236; x.beginPath(); x.moveTo(a + Math.cos(t) * e.r * (1 + f) * z, b + Math.sin(t) * e.r * (1 + f) * z); x.lineTo(a + Math.cos(t) * e.r * (1.3 + f * 1.8) * z, b + Math.sin(t) * e.r * (1.3 + f * 1.8) * z); x.stroke(); } }
      else if (e.t === "texto") { x.font = `800 ${e.g ?? 20}px Baloo, sans-serif`; x.textAlign = "center"; x.lineJoin = "round"; x.lineWidth = 5; x.strokeStyle = "#1a1433"; x.strokeText(e.v, a, b - f * 34); x.fillStyle = e.cor ?? "#fff"; x.fillText(e.v, a, b - f * 34); }
      x.globalAlpha = 1;
    } this.ef = this.ef.filter((e) => T - e.em < e.d);
  }
  voando(dt, X, Y, z) { const { x } = this; this.po = this.po.filter((p) => (p.t += dt) < p.d); for (const p of this.po) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; const f = 1 - p.t / p.d; x.fillStyle = p.cor; x.beginPath(); x.arc(X(p.x), Y(p.y), p.r * f * z, 0, TAU); x.fill(); } }
}
export const alcanceDe = (w, j) => alcance(tipoDe(w, j), j.n);
