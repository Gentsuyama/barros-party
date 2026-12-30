// A arena desenhada em 2D: chão, manchas, blocos, tanques com olhos e tiros de massinha. No aparelho segue o próprio tanque; na TV enquadra as pessoas.
import { CANHOES } from "./canhoes.js?v=4ee0696329";
import { azulejo, clarear, Massa, TEMAS } from "./massa.js?v=4ee0696329";
import { BLOCOS, MEIO, RAIO_MEIO, raio, vidaCheia } from "./motor.js?v=4ee0696329";
const TAU = Math.PI * 2, NITIDEZ = [2, 1.5, 1.1, 0.8], AREA = 620_000;

export class Cena {
  constructor(tela, { palco, nivel, tema, cores, nomes, gente }) {
    Object.assign(this, { tela, palco, nivel, tema, cores, nomes, gente }); this.x = tela.getContext("2d", { alpha: false }); if (!this.x) throw new Error("sem canvas");
    this.manchas = []; this.bits = []; this.sujos = cores.map(() => []); this.pulo = cores.map(() => 0); this.coice = cores.map(() => 0); this.gira = cores.map(() => 0); this.cam = null; this.zoom = 1; this.massa = null; this.assou = 0; this.sorte = 1; this.colas = 0; this.treme = 0; this.w = this.a = 0;
  }
  medir(w, a) { this.w = w; this.a = a; const e = (this.e = Math.min(devicePixelRatio || 1, NITIDEZ[this.nivel])); this.tela.width = Math.round(w * e); this.tela.height = Math.round(a * e); }
  baixar() { if (this.nivel >= NITIDEZ.length - 1) return false; this.nivel++; this.medir(this.w, this.a); return true; }
  rnd() { this.sorte = (Math.imul(this.sorte, 1103515245) + 12345) >>> 0; return (this.sorte >>> 8) / 16777216; }
  manchar(x, y, cor, s) { const max = [110, 80, 45, 25][this.nivel]; if (this.manchas.length >= max) this.manchas.shift(); this.manchas.push({ x: x + (this.rnd() - 0.5) * 14, y: y + (this.rnd() - 0.5) * 14, cor, s, v: Math.floor(this.rnd() * 3), g: this.rnd() * TAU, t: 0 }); }
  espirrar(x, y, cor, n, forca) { if (this.nivel > 1) n = Math.ceil(n / 2); for (let i = 0; i < n && this.bits.length < 160; i++) { const g = this.rnd() * TAU, v = forca * (0.4 + this.rnd()); this.bits.push({ x, y, vx: Math.cos(g) * v, vy: Math.sin(g) * v, cor, r: 3 + this.rnd() * 5, t: 0, d: 0.3 + this.rnd() * 0.3 }); } }
  sujar(i, cor) { const l = this.sujos[i]; if (l.length > 4) l.shift(); l.push({ cor, g: this.rnd() * TAU, d: 0.2 + this.rnd() * 0.5, v: Math.floor(this.rnd() * 3) }); }
  cola(f, x, y, r, g = 0, sx = 1, sy = sx) { // cola a figura `f` com o meio em (x, y); r: quantas vezes o tamanho dela
    const { x: c } = this, z = this.z, m = f.m * r; if (Math.abs(x - this.cam.x) * z > this.tela.width / 2 + m * z * 1.5 || Math.abs(y - this.cam.y) * z > this.tela.height / 2 + m * z * 1.5) return; this.colas++;
    const px = (x - this.cam.x) * z + this.tela.width / 2, py = (y - this.cam.y) * z + this.tela.height / 2; if (g || sx !== 1 || sy !== 1) { const co = Math.cos(g), se = Math.sin(g); c.setTransform(co * sx, se * sx, -se * sy, co * sy, px, py); c.drawImage(f.c, -m * z, -m * z, 2 * m * z, 2 * m * z); c.setTransform(1, 0, 0, 1, 0, 0); } else c.drawImage(f.c, px - m * z, py - m * z, 2 * m * z, 2 * m * z);
  }
  sx(x) { return (x - this.cam.x) * this.z + this.tela.width / 2; } sy(y) { return (y - this.cam.y) * this.z + this.tela.height / 2; }
  olhar(q, dt) { // para onde a câmera vai
    const { w, pos } = q, eu = q.olho ?? q.eu; let ax, ay, z; // `olho`: quem saiu do mata-mata vê a partida de outro tanque, um pouco mais de longe
    if ((!this.palco || q.olho !== undefined) && eu >= 0) { const v = CANHOES[w.j[eu].cl]?.visao ?? 1; ax = pos[eu].x; ay = pos[eu].y; z = Math.sqrt((this.w * this.a) / AREA) / (q.olho === undefined ? v : 1.45); }
    else { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [i, j] of w.j.entries()) if (j.vivo && this.gente[i]) { a = Math.min(a, pos[i].x); c = Math.max(c, pos[i].x); b = Math.min(b, pos[i].y); d = Math.max(d, pos[i].y); } if (a > c) { a = b = 0; c = d = w.L; } const mz = Math.min(this.w, this.a) / 1900, M = 330; z = Math.max(mz, Math.min(0.8, this.w / (c - a + 2 * M), this.a / (d - b + 2 * M))); ax = (a + c) / 2; ay = (b + d) / 2; const fx = this.w / z / 2, fy = this.a / z / 2; ax = fx * 2 > w.L + 120 ? w.L / 2 : Math.max(fx - 60, Math.min(w.L + 60 - fx, ax)); ay = fy * 2 > w.L + 120 ? w.L / 2 : Math.max(fy - 60, Math.min(w.L + 60 - fy, ay)); }
    if (!this.cam || Math.abs(this.cam.x - ax) + Math.abs(this.cam.y - ay) > 900) { this.cam = { x: ax, y: ay }; this.zoom = z; } const f = q.olho !== undefined ? 1 - Math.exp(-dt * 5) : this.palco ? 1 - Math.exp(-dt * 2) : 1; this.cam.x += (ax - this.cam.x) * f; this.cam.y += (ay - this.cam.y) * f; this.zoom += (z - this.zoom) * (1 - Math.exp(-dt * 3));
    this.z = this.zoom * this.e; const pede = Math.max(0.35, this.z) * (this.palco ? 1.4 : 1); if (!this.massa || pede > this.assou * 1.45 || pede < this.assou * 0.5) { this.assou = pede; this.massa = new Massa(pede); this.chao = azulejo(this.tema, Math.min(1.5, Math.max(0.5, pede))); this.papel = null; }
  }
  quadro(q) {
    const { w, certo, pos, frac, dt, tempo, eu } = q, { x: c, tela } = this, T = TEMAS[this.tema], W = tela.width, A = tela.height; this.olhar(q, dt); this.colas = 0; const z = this.z, M = this.massa; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = T.fora; c.fillRect(0, 0, W, A);
    if (this.treme > 0) { this.treme = Math.max(0, this.treme - dt * 3); this.cam.x += Math.sin(tempo * 71) * 5 * this.treme; this.cam.y += Math.cos(tempo * 63) * 5 * this.treme; }
    // chão
    const x0 = this.sx(0), y0 = this.sy(0), l = w.L * z; c.save(); c.beginPath(); c.roundRect(x0, y0, l, l, 50 * z); c.clip(); this.papel ??= c.createPattern(this.chao, "repeat"); const k = (200 * z) / this.chao.width; c.setTransform(k, 0, 0, k, x0, y0); c.fillStyle = this.papel; c.fillRect(-x0 / k, -y0 / k, W / k, A / k); c.setTransform(1, 0, 0, 1, 0, 0);
    if (w.cfg.modo === 1) for (const t of [0, 1]) { c.fillStyle = this.corTime[t] + "2e"; c.fillRect(x0 + (t ? l * 0.72 : 0), y0, l * 0.28, l); }
    if (w.cfg.modo === MEIO) { const d = w.dono, cor = d >= 0 ? this.cores[d] : "#ffffff"; c.beginPath(); c.arc(this.sx(w.L / 2), this.sy(w.L / 2), RAIO_MEIO * z, 0, TAU); c.fillStyle = cor + "59"; c.fill(); c.lineWidth = 12 * z; c.strokeStyle = cor; c.setLineDash([42 * z, 24 * z]); c.lineDashOffset = -tempo * 40 * z; c.stroke(); c.setLineDash([]); }
    for (const m of this.manchas) { m.t += dt; const a = Math.min(1, m.t * 14 + 0.3); if (m.t > 13) continue; c.globalAlpha = Math.min(0.8, (13 - m.t) / 5); this.cola(M.mancha(m.cor, m.v), m.x, m.y, m.s * a, m.g); } c.globalAlpha = 1; if (this.manchas[0]?.t > 13) this.manchas.shift(); c.restore();
    c.lineWidth = 26 * z; c.strokeStyle = T.corda; c.beginPath(); c.roundRect(x0 - 8 * z, y0 - 8 * z, l + 16 * z, l + 16 * z, 56 * z); c.stroke(); c.lineWidth = 5 * z; c.strokeStyle = "#0000001f"; c.beginPath(); c.roundRect(x0 + 5 * z, y0 + 5 * z, l - 10 * z, l - 10 * z, 46 * z); c.stroke();
    const sombra = M.sombra(), som = this.nivel < 3;
    for (const t of w.t) { const r = BLOCOS[t.k].r; if (som) this.cola(sombra, t.x + 5, t.y + 8, r * 1.35); const v = (t.x * 7 + t.y) % 3; this.cola(M.bloco(t.k, v), t.x, t.y, 0.82 + (0.18 * t.hp) / BLOCOS[t.k].hp + (t.k === 2 ? Math.sin(tempo * 2 + t.x) * 0.015 : 0)); }
    for (const b of w.b) if (b.t === 1) this.tiro(b, w, frac, tempo);
    for (const m of w.m) { if (som) this.cola(sombra, m.x + 10, m.y + 16, m.r * 1.3); this.cola(M.monte(m.r, T.monte), m.x, m.y, 1); }
    // tanques
    for (const [i, j] of w.j.entries()) { const vivo = certo ? certo.j[i].vivo && j.vivo : j.vivo; if (vivo && i !== eu) this.tanque(i, j, w, pos[i], q); } if (eu >= 0 && w.j[eu].vivo && (!certo || certo.j[eu].vivo)) this.tanque(eu, w.j[eu], w, pos[eu], q);
    for (const b of w.b) if (b.t !== 1) this.tiro(b, w, frac, tempo);
    for (const b of this.bits) { b.t += dt; const f = 1 - b.t / b.d; if (f <= 0) continue; const s = Math.exp(-b.t * 5); b.x += b.vx * dt * s; b.y += b.vy * dt * s; c.fillStyle = b.cor; c.beginPath(); c.arc(this.sx(b.x), this.sy(b.y), Math.max(0.5, b.r * z * f), 0, TAU); c.fill(); } if (this.bits.length && this.bits.every((b) => b.t > b.d)) this.bits = []; else if (this.bits.length > 100) this.bits = this.bits.filter((b) => b.t < b.d);
    this.etiquetas(q); if (eu >= 0 && !this.palco && q.olho === undefined) this.setas(q); if (this.palco) this.mapinha(q);
  }
  tiro(b, w, f, tempo) {
    const ax = b.ax ?? b.x - b.vx, ay = b.ay ?? b.y - b.vy, x = ax + (b.x - ax) * f, y = ay + (b.y - ay) * f, cor = this.cores[b.o], fig = this.massa.tiro(b.t === 4 || b.t === 5 ? 0 : b.t, cor); let g = 0, sx = 1, sy = 1; if (b.t === 3) g = Math.atan2(b.vy, b.vx); else if (b.t === 2) { sx = 1 + Math.sin(tempo * 7 + b.fim) * 0.05; sy = 2 - sx; this.x.globalAlpha = Math.min(0.88, (b.fim - w.passo) / 6); }
    if (this.nivel < 2) { const a = this.x.globalAlpha; this.cola(this.massa.sombra(), x + 3, y + 6, b.r * 1.3); this.x.globalAlpha = a; } this.cola(fig, x, y, b.r / fig.r, g, sx, sy); this.x.globalAlpha = 1;
  }
  tanque(i, j, w, p, { dt, tempo, eu, facil }) {
    const giga = i === w.cfg.giga, R = raio(w, i), cor = this.cores[i], M = this.massa, alvo = (j.mira * TAU) / 256; let d = ((alvo - this.gira[i] + Math.PI * 3) % TAU) - Math.PI; this.gira[i] += d * (i === eu && !facil ? 1 : Math.min(1, dt * 16)); const g = this.gira[i]; this.pulo[i] = Math.max(0, this.pulo[i] - dt * 5); this.coice[i] = Math.max(0, this.coice[i] - dt * 9);
    const s = R / 36, a = this.pulo[i], anda = Math.min(1, Math.hypot(j.vx, j.vy) / 13), bal = Math.sin(tempo * 13 + i) * 0.03 * anda, sx = 1 + a * 0.12 + bal, sy = 1 - a * 0.1 - bal; if (this.nivel < 3) this.cola(M.sombra(), p.x + 6, p.y + 10, R * 1.45);
    if (j.prot > w.passo) { this.x.globalAlpha = 0.35 + 0.2 * Math.sin(tempo * 9); this.x.fillStyle = "#ffffff"; this.x.beginPath(); this.x.arc(this.sx(p.x), this.sy(p.y), R * 1.55 * this.z, 0, TAU); this.x.fill(); this.x.globalAlpha = 1; }
    if (giga) { const falta = w.golpe - w.passo, inc = falta < 14 ? 1 + (14 - falta) * 0.009 : 1; this.cola(M.chefe(cor), p.x, p.y, inc, 0, sx, sy); }
    else { const C = CANHOES[j.cl]; if (C.corpo > 2) this.cola(M.rolo(j.cl), p.x, p.y, s * 1.12, tempo * (3 + anda * 5)); if (C.canos.length) { const r = this.coice[i] * 5; this.cola(M.canos(j.cl), p.x - Math.cos(g) * r, p.y - Math.sin(g) * r, s * 1.28, g); } this.cola(M.corpo(cor), p.x, p.y, s, 0, sx, sy); }
    for (const q of this.sujos[i]) this.cola(M.mancha(q.cor, q.v), p.x + Math.cos(q.g) * q.d * R, p.y + Math.sin(q.g) * q.d * R, s * (giga ? 0.5 : 0.24), q.g);
    const o = M.olho(), co = Math.cos(g), se = Math.sin(g), e = giga ? 0.75 : 1, pisca = (tempo * 0.7 + i * 0.37) % 3 < 0.09 ? 0.15 : 1; for (const l of [-1, 1]) { const ox = p.x + (co * 9 - se * 11 * l) * s * e, oy = p.y + (se * 9 + co * 11 * l) * s * e; this.cola(o, ox, oy, s * e * 0.95, 0, 1, a > 0.5 ? 0.4 : pisca); if (pisca === 1 && a <= 0.5) { this.x.fillStyle = "#2a1f4a"; this.x.beginPath(); this.x.arc(this.sx(ox + co * 3.6 * s * e), this.sy(oy + se * 3.6 * s * e), 4.6 * s * e * this.z, 0, TAU); this.x.fill(); } }
  }
  etiquetas({ w, certo, pos, eu }) {
    const c = this.x, z = this.z, px = Math.max(11 * this.e, 21 * z) * (this.palco ? 1.25 : 1); c.font = `800 ${px}px "Baloo 2 Variable", sans-serif`; c.textAlign = "center"; c.textBaseline = "top"; c.lineJoin = "round";
    for (const [i, j] of w.j.entries()) {
      if (!j.vivo || (certo && !certo.j[i].vivo)) continue; const R = raio(w, i), x = this.sx(pos[i].x), y = this.sy(pos[i].y + R + 9); if (x < -99 || x > this.tela.width + 99 || y < -40 || y > this.tela.height + 60) continue; const cheio = vidaCheia(w, i), f = j.hp / cheio, l = R * 2.1 * z, h = Math.max(4 * this.e, 8 * z); let yy = y;
      if (f < 0.995 || i === eu) { c.fillStyle = "#1a1433b8"; c.beginPath(); c.roundRect(x - l / 2 - 2, y - 2, l + 4, h + 4, h); c.fill(); c.fillStyle = f > 0.5 ? "#4fd07a" : f > 0.25 ? "#ffc93d" : "#ff5f57"; c.beginPath(); c.roundRect(x - l / 2, y, Math.max(h, l * f), h, h / 2); c.fill(); yy += h + 4; }
      if (i !== eu) { c.strokeStyle = "#1a1433d0"; c.lineWidth = px * 0.24; c.fillStyle = i === w.dono ? "#ffe27a" : "#fff"; const t = `${i === w.dono ? "👑 " : ""}${this.nomes[i]} ${i === w.cfg.giga ? "" : j.nv}`; c.strokeText(t, x, yy); c.fillText(t, x, yy); }
    }
  }
  setas({ w, pos, eu }) { // na beira da tela: onde estão o meio, o Bolotão, os amigos e quem está na frente
    const alvos = [], c = this.x, m = 26 * this.e; if (w.cfg.modo === MEIO) alvos.push([w.L / 2, w.L / 2, "👑", "#ffd23d"]); if (w.cfg.giga >= 0) alvos.push([pos[w.cfg.giga].x, pos[w.cfg.giga].y, "👾", this.cores[w.cfg.giga]]); else if (w.cfg.modo !== MEIO) { let k = -1, d = 1e12; for (const [i, j] of w.j.entries()) if (i !== eu && j.vivo && w.cfg.lados[i] !== w.cfg.lados[eu]) { const q = (pos[i].x - pos[eu].x) ** 2 + (pos[i].y - pos[eu].y) ** 2; if (q < d) { d = q; k = i; } } if (k >= 0) alvos.push([pos[k].x, pos[k].y, "", this.cores[k]]); }
    const H = this.tela.height, W = this.tela.width, topo = 60 * this.e; for (const [x, y, e, cor] of alvos) { const a = this.sx(x), b = this.sy(y); if (a > 0 && a < W && b > 0 && b < H) continue; const g = Math.atan2(b - H / 2, a - W / 2), co = Math.cos(g), se = Math.sin(g), r = Math.min((W / 2 - m) / Math.max(0.001, Math.abs(co)), (H / 2 - (se < 0 ? topo : m)) / Math.max(0.001, Math.abs(se))), px = W / 2 + co * r, py = H / 2 + se * r, s = (e ? 17 : 11) * this.e; c.globalAlpha = 0.9; c.fillStyle = cor; c.strokeStyle = "#1a1433"; c.lineWidth = 3 * this.e; c.beginPath(); c.arc(px, py, s, g + 0.6, g - 0.6); c.lineTo(px + co * s * 1.6, py + se * s * 1.6); c.closePath(); c.stroke(); c.fill(); c.globalAlpha = 1; if (e) { c.font = `${s * 1.15}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(e, px, py + s * 0.08); } }
  }
  mapinha({ w, pos }) { const c = this.x, l = Math.min(this.tela.width, this.tela.height) * 0.24, x = 14 * this.e, y = this.tela.height - l - 14 * this.e, k = l / w.L; if (this.tela.width / this.z > w.L * 0.98 && this.tela.height / this.z > w.L * 0.98) return; c.fillStyle = "#1a1433b0"; c.beginPath(); c.roundRect(x - 5, y - 5, l + 10, l + 10, 10); c.fill(); for (const m of w.m) { c.fillStyle = "#ffffff38"; c.beginPath(); c.arc(x + m.x * k, y + m.y * k, m.r * k, 0, TAU); c.fill(); } for (const [i, j] of w.j.entries()) if (j.vivo) { c.fillStyle = this.cores[i]; c.beginPath(); c.arc(x + pos[i].x * k, y + pos[i].y * k, (i === w.cfg.giga ? 9 : this.gente[i] ? 5.5 : 3.5) * this.e, 0, TAU); c.fill(); } c.strokeStyle = "#ffffffb0"; c.lineWidth = 2 * this.e; const vw = this.tela.width / this.z, vh = this.tela.height / this.z, a = Math.max(0, this.cam.x - vw / 2), b = Math.max(0, this.cam.y - vh / 2); c.strokeRect(x + a * k, y + b * k, (Math.min(w.L, this.cam.x + vw / 2) - a) * k, (Math.min(w.L, this.cam.y + vh / 2) - b) * k); }
  /** O ponto da arena debaixo do dedo (em pixels da página, a partir do canto da tela do jogo). */
  ponto(px, py) { return [this.cam.x + (px * this.e - this.tela.width / 2) / this.z, this.cam.y + (py * this.e - this.tela.height / 2) / this.z]; }
  /** O desenho de um canhão, para a carta de escolha. */
  retrato(tela, cl, cor) { const e = Math.min(2, devicePixelRatio || 1), l = 72; tela.width = tela.height = l * e; const x = tela.getContext("2d"), M = (this.cartas ??= new Massa(1.2)), C = CANHOES[cl], k = (0.5 * l * e) / Math.max(48, ...C.canos.map((q) => q[2] * 1.18 + 5)), pe = (f, r, g = 0) => { x.setTransform(Math.cos(g), Math.sin(g), -Math.sin(g), Math.cos(g), (l * e) / 2, (l * e) / 2); const m = f.m * r * k; x.drawImage(f.c, -m, -m, 2 * m, 2 * m); }; const g = -Math.PI / 2; if (C.corpo > 2) pe(M.rolo(cl), 1); if (C.canos.length) pe(M.canos(cl), 1.15, g); pe(M.corpo(cor), 0.8); }
  soltar() { this.massa = this.cartas = this.papel = this.chao = null; this.tela.width = this.tela.height = 1; this.manchas = []; this.bits = []; }
}
void clarear;
