// Bonecos de massinha em Canvas 2D: corpo de feijão, olhos grandes, cor do jogador.
import { esqueleto, P } from "./medidas.js?v=4ee0696329";

export const COR = { fundo: "#1d2b4f", cartao: "#2a3b68", amarelo: "#ffc83d", coral: "#ff6b5e", agua: "#5ed3b8", roxo: "#9b6bff", branco: "#ffffff", suave: "#cdd6ee" };
export const DAS_MARCAS = [COR.amarelo, COR.agua, COR.coral, COR.roxo];
const REPOUSO = esqueleto([-14, -8, 14, 8, -4, -3, 4, 3]);

const memoria = new Map();
/** Mistura com branco (f > 0) ou com azul-escuro (f < 0). */
export function tom(cor, f) {
  const k = cor + f;
  if (!memoria.has(k)) {
    const n = /^#[0-9a-f]{6}$/i.test(cor) ? parseInt(cor.slice(1), 16) : 0xffc83d, alvo = f > 0 ? [255, 255, 255] : [16, 20, 48], a = Math.abs(f);
    memoria.set(k, "rgb(" + [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v + (alvo[i] - v) * a)).join(",") + ")");
  }
  return memoria.get(k);
}
export function bola(ctx, x, y, rx, ry = rx, giro = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), giro, 0, 7); }
export function caixa(ctx, x, y, l, a, r) { ctx.beginPath(); ctx.roundRect(x, y, l, a, Math.min(r, l / 2, a / 2)); }
export function texto(ctx, s, x, y, tam, cor = COR.branco, { alinha = "center", largura, contorno = true } = {}) {
  ctx.font = `800 ${tam}px system-ui, sans-serif`; ctx.textAlign = alinha; ctx.textBaseline = "middle";
  if (contorno) { ctx.lineJoin = "round"; ctx.lineWidth = tam * 0.2; ctx.strokeStyle = COR.fundo; ctx.strokeText(s, x, y, largura); }
  ctx.fillStyle = cor; ctx.fillText(s, x, y, largura);
}
export function barra(ctx, x, y, l, a, f, cor) {
  caixa(ctx, x, y, l, a, a); ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.fill();
  if (f > 0.01) { caixa(ctx, x, y, Math.max(a, l * Math.min(1, f)), a, a); ctx.fillStyle = cor; ctx.fill(); }
}

function olho(ctx, x, y, r, olhar, fecha, palpebra) {
  bola(ctx, x, y, r, r * 1.12); ctx.fillStyle = "#fff"; ctx.fill();
  ctx.save(); ctx.clip();
  bola(ctx, x + olhar.x * r * 0.4, y + olhar.y * r * 0.4, r * 0.55); ctx.fillStyle = "#1a1f3c"; ctx.fill();
  bola(ctx, x + olhar.x * r * 0.4 - r * 0.18, y + olhar.y * r * 0.4 - r * 0.2, r * 0.17); ctx.fillStyle = "#fff"; ctx.fill();
  ctx.restore();
  if (fecha > 0.05) {
    ctx.save(); bola(ctx, x, y, r * 1.08, r * 1.2); ctx.clip(); ctx.fillStyle = palpebra; ctx.fillRect(x - r * 1.2, y - r * 1.25, r * 2.4, r * 2.5 * Math.min(1, fecha));
    ctx.restore();
    if (fecha > 0.85) { ctx.beginPath(); ctx.arc(x, y - r * 0.2, r * 0.8, 0.4, Math.PI - 0.4); ctx.lineWidth = r * 0.22; ctx.strokeStyle = "#1a1f3c"; ctx.stroke(); }
  }
}

/** Liga os pontos por riscos grossos: serve ao boneco e ao buraco do molde. */
function riscos(ctx, X, Y, s, listas, grossura) {
  ctx.lineCap = ctx.lineJoin = "round"; ctx.lineWidth = grossura * s;
  for (const l of listas) { ctx.beginPath(); l.forEach((q, i) => (i ? ctx.lineTo(X(q), Y(q)) : ctx.moveTo(X(q), Y(q)))); ctx.stroke(); }
}
function partes(corpo) {
  const p = (k) => (corpo[k].v >= 0.3 ? corpo[k] : REPOUSO[k]);
  const m = (a, b) => ({ x: (p(a).x + p(b).x) / 2, y: (p(a).y + p(b).y) / 2 });
  return {
    p, quadril: m(P.quadrilE, P.quadrilD), peito: m(P.ombroE, P.ombroD), cabeca: { x: p(P.nariz).x, y: p(P.nariz).y - 0.05 },
    bracos: [[P.ombroE, P.cotoveloE, P.punhoE], [P.ombroD, P.cotoveloD, P.punhoD]].map((l) => l.map(p)),
    pernas: [[P.quadrilE, P.joelhoE, P.pePE], [P.quadrilD, P.joelhoD, P.pePD]].map((l) => l.map(p)),
  };
}

/** Desenha um corpo normalizado com o quadril em (x, y) e `s` pixels por tronco. */
export function boneco(ctx, corpo, { x, y, s, cor = COR.amarelo, apagado = false, humor = "feliz", olhar = { x: 0, y: 0 }, sombra = true, agora = 0 }) {
  const X = (q) => x + q.x * s, Y = (q) => y + q.y * s, k = partes(corpo ?? REPOUSO);
  ctx.save();
  if (apagado) ctx.globalAlpha = 0.35;
  if (sombra) { bola(ctx, X(k.quadril), y + 1.95 * s, 0.95 * s, 0.16 * s); ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fill(); }
  const cheio = ctx.createLinearGradient(x - s, y - 2 * s, x + s, y + 1.8 * s);
  cheio.addColorStop(0, tom(cor, 0.28)); cheio.addColorStop(0.45, cor); cheio.addColorStop(1, tom(cor, -0.28));
  const escuro = tom(cor, -0.18);
  ctx.strokeStyle = escuro; riscos(ctx, X, Y, s, k.pernas, 0.36);
  for (const l of k.pernas) { bola(ctx, X(l[2]), Y(l[2]) + 0.06 * s, 0.27 * s, 0.17 * s); ctx.fillStyle = tom(cor, -0.34); ctx.fill(); }
  ctx.strokeStyle = cheio; riscos(ctx, X, Y, s, [[k.quadril, k.peito, k.cabeca]], 0.98);
  // brilho de massinha
  ctx.strokeStyle = "rgba(255,255,255,.22)"; riscos(ctx, (q) => X(q) - 0.27 * s, (q) => Y(q) - 0.04 * s, s, [[k.peito, k.cabeca]], 0.12);
  ctx.strokeStyle = escuro; riscos(ctx, X, Y, s, k.bracos, 0.3);
  for (const l of k.bracos) { bola(ctx, X(l[2]), Y(l[2]), 0.23 * s); ctx.fillStyle = tom(cor, 0.2); ctx.fill(); }
  const cx = X(k.cabeca), cy = Y(k.cabeca), giro = Math.atan2(k.cabeca.x - k.peito.x, k.peito.y - k.cabeca.y) * 0.8;
  ctx.translate(cx, cy); ctx.rotate(giro);
  const palpebra = tom(cor, -0.12);
  const pisca = (agora + x * 7) % 4100 < 140 ? 1 : 0;
  olho(ctx, -0.2 * s, -0.08 * s, 0.17 * s, olhar, pisca, palpebra); olho(ctx, 0.2 * s, -0.08 * s, 0.17 * s, olhar, pisca, palpebra);
  ctx.lineWidth = 0.055 * s; ctx.strokeStyle = "#1a1f3c"; ctx.lineCap = "round"; ctx.beginPath();
  if (humor === "susto") { ctx.ellipse(0, 0.24 * s, 0.08 * s, 0.11 * s, 0, 0, 7); ctx.fillStyle = "#1a1f3c"; ctx.fill(); }
  else if (humor === "reto") { ctx.moveTo(-0.13 * s, 0.24 * s); ctx.lineTo(0.13 * s, 0.24 * s); }
  else ctx.arc(0, 0.12 * s, 0.17 * s, 0.35, Math.PI - 0.35);
  ctx.stroke();
  ctx.restore();
}

/** O contorno cheio de uma pose, na cor corrente de `ctx.strokeStyle`: é o buraco da parede. */
export function silhueta(ctx, corpo, { x, y, s, folga = 0.25 }) {
  const X = (q) => x + q.x * s, Y = (q) => y + q.y * s, k = partes(corpo);
  riscos(ctx, X, Y, s, [...k.pernas, ...k.bracos], 0.42 + folga);
  riscos(ctx, X, Y, s, [[k.quadril, k.peito, k.cabeca]], 1 + folga);
}

/** O contorno de onde ficar: só a borda da silhueta. `guarda` é um canvas de rascunho, do tamanho de `ctx`. */
export function contorno(ctx, guarda, corpo, onde, cor) {
  if (guarda.width !== ctx.canvas.width || guarda.height !== ctx.canvas.height) { guarda.width = ctx.canvas.width; guarda.height = ctx.canvas.height; }
  const g = guarda.getContext("2d");
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, guarda.width, guarda.height); g.setTransform(ctx.getTransform());
  g.strokeStyle = cor; silhueta(g, corpo, { ...onde, folga: 0.2 });
  g.globalCompositeOperation = "destination-out"; silhueta(g, corpo, { ...onde, folga: 0.08 }); g.globalCompositeOperation = "source-over";
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(guarda, 0, 0); ctx.restore();
}

/** Uma cabeçona que copia os canais do rosto. */
export function cabeca(ctx, c, { x, y, r, cor = COR.amarelo, apagado = false }) {
  const v = (k) => Math.min(1, Math.max(0, c?.[k] ?? 0));
  ctx.save();
  if (apagado) ctx.globalAlpha = 0.35;
  bola(ctx, x, y + r * 1.12, r * 0.8, r * 0.12); ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fill();
  ctx.translate(x, y); ctx.rotate(((v("tombaD") - v("tombaE")) * 25 * Math.PI) / 180);
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.15);
  g.addColorStop(0, tom(cor, 0.35)); g.addColorStop(0.55, cor); g.addColorStop(1, tom(cor, -0.3));
  bola(ctx, 0, v("boca") * r * 0.06, r, r * (1 + v("boca") * 0.08)); ctx.fillStyle = g; ctx.fill();
  const palpebra = tom(cor, -0.12);
  const meio = { x: 0, y: 0 };
  const fecha = (k) => (v(k) > 0.4 ? 1 : v(k) * 0.8);
  olho(ctx, -r * 0.36, -r * 0.18, r * 0.27, meio, fecha("piscaE"), palpebra); olho(ctx, r * 0.36, -r * 0.18, r * 0.27, meio, fecha("piscaD"), palpebra);
  // sobrancelhas
  ctx.lineCap = "round"; ctx.lineWidth = r * 0.1; ctx.strokeStyle = "#1a1f3c";
  const alto = -r * (0.56 + 0.2 * v("sobe") - 0.16 * v("desce")), torto = r * 0.2 * v("desce");
  for (const l of [-1, 1]) { ctx.beginPath(); ctx.moveTo(l * r * 0.58, alto - torto); ctx.quadraticCurveTo(l * r * 0.36, alto - r * 0.08 * (1 + v("sobe")), l * r * 0.16, alto + torto); ctx.stroke(); }
  // boca
  const bico = v("bico"), larga = r * (0.3 + 0.24 * v("sorriso")) * (1 - 0.62 * bico), curva = r * 0.34 * v("sorriso"), abre = r * (0.62 * v("boca") + 0.16 * bico), by = r * 0.42;
  ctx.beginPath();
  if (bico > 0.3) ctx.ellipse(0, by, Math.max(larga, r * 0.1), Math.max(abre * 0.6, r * 0.1), 0, 0, 7);
  else { ctx.moveTo(-larga, by - curva * 0.5); ctx.quadraticCurveTo(0, by + curva * 0.9 - abre * 0.15, larga, by - curva * 0.5); if (abre > r * 0.08) { ctx.quadraticCurveTo(larga * 0.7, by + curva + abre, 0, by + curva * 0.5 + abre); ctx.quadraticCurveTo(-larga * 0.7, by + curva + abre, -larga, by - curva * 0.5); } }
  if (bico > 0.3 || abre > r * 0.08) { ctx.fillStyle = "#5a1f3a"; ctx.fill(); }
  ctx.lineWidth = r * (0.07 + 0.08 * (bico > 0.3 ? 1 : 0)); ctx.strokeStyle = bico > 0.3 ? COR.coral : "#1a1f3c"; ctx.stroke();
  ctx.restore();
}

export function estrela(ctx, x, y, r, cheia) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.48 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath(); ctx.lineJoin = "round"; ctx.lineWidth = r * 0.3; ctx.strokeStyle = ctx.fillStyle = cheia ? COR.amarelo : "rgba(255,255,255,.18)"; ctx.stroke(); ctx.fill();
}
