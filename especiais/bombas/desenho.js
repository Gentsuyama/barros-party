// Os desenhos de massinha do labirinto: tudo feito aqui, em código, no tamanho exato da casa (um carimbo por peça).
export const PALETA = [
  { fundo: "#2c5a34", a: "#9bd46b", b: "#8ac95c", pilar: "#8d8f9c", bloco: "#d98a4e", folha: "#4fae4b" }, // jardim
  { fundo: "#7a3f2c", a: "#ffe3b0", b: "#ffd798", pilar: "#e2574c", bloco: "#c98645", folha: "#6b3f22" }, // cozinha
  { fundo: "#1f7f9c", a: "#ffe9a8", b: "#fbdf94", pilar: "#d8a24a", bloco: "#f3c25e", folha: "#ff7f6b" }, // praia
  { fundo: "#3d6aa8", a: "#eaf5ff", b: "#d9ebfb", pilar: "#3f9c74", bloco: "#a9d8f5", folha: "#ffffff" }, // neve
  { fundo: "#141636", a: "#4c4a86", b: "#434179", pilar: "#a7a3cf", bloco: "#7ad0c9", folha: "#ffd23d" }, // espaço
  { fundo: "#0d3b66", a: "#4bb3c8", b: "#42a7bd", pilar: "#ff7f8f", bloco: "#f7d9b0", folha: "#ff9f6e" }, // mar
  { fundo: "#3b3f52", a: "#c9ced9", b: "#bcc2cf", pilar: "#5f6b86", bloco: "#d9a066", folha: "#ffc83d" }, // fábrica
  { fundo: "#2a2140", a: "#a99bc4", b: "#9d8eb9", pilar: "#5d5277", bloco: "#ff9a3d", folha: "#5ea351" }, // castelo
];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const tom = (h, k) => { const [r, g, b] = rgb(h).map((x) => Math.round(k > 0 ? x + (255 - x) * k : x * (1 + k))); return `rgb(${r},${g},${b})`; };
export const folha = (l, a = l) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(l)); c.height = Math.max(1, Math.ceil(a)); return c; };
/** Uma peça de massinha: cor, luz de cima, sombra de baixo e umas marquinhas de dedo. */
export function massa(x, faz, cor, z, marcas = true) {
  x.save(); x.beginPath(); faz(x); x.fillStyle = tom(cor, -0.32); x.save(); x.translate(0, z * 0.07); x.fill(); x.restore();
  x.beginPath(); faz(x); x.fillStyle = cor; x.fill(); x.clip();
  x.lineWidth = z * 0.12; x.strokeStyle = tom(cor, 0.42); x.save(); x.translate(z * 0.02, z * 0.05); x.beginPath(); faz(x); x.stroke(); x.restore();
  x.strokeStyle = tom(cor, -0.16); x.lineWidth = z * 0.1; x.save(); x.translate(-z * 0.02, -z * 0.06); x.beginPath(); faz(x); x.stroke(); x.restore();
  if (marcas) { x.strokeStyle = tom(cor, -0.1); x.lineWidth = Math.max(0.6, z * 0.025); for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(z * 0.62, z * 0.6, z * (0.08 + k * 0.06), 0.3, 1.9); x.stroke(); } }
  x.restore();
}
const bola = (cx, cy, r, r2 = r) => (x) => x.ellipse(cx, cy, r, r2, 0, 0, 7), caixa = (a, b, l, h, r) => (x) => x.roundRect(a, b, l, h, r);
const olho = (x, a, b, r, px = 0, py = 0) => { x.fillStyle = "#fff"; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.fillStyle = "#1d2b4f"; x.beginPath(); x.arc(a + px * r * 0.4, b + py * r * 0.4, r * 0.55, 0, 7); x.fill(); };

export function pilar(tema, z) {
  const c = folha(z), x = c.getContext("2d"), P = PALETA[tema];
  if (tema === 0) { massa(x, bola(z * 0.5, z * 0.54, z * 0.45, z * 0.4), P.pilar, z); massa(x, bola(z * 0.4, z * 0.3, z * 0.2, z * 0.1), P.folha, z, false); }
  else if (tema === 1) { massa(x, caixa(z * 0.08, z * 0.2, z * 0.84, z * 0.7, z * 0.2), P.pilar, z); massa(x, bola(z * 0.5, z * 0.24, z * 0.44, z * 0.15), "#ffb3a8", z, false); massa(x, bola(z * 0.5, z * 0.14, z * 0.1), "#5a2a22", z, false); }
  else if (tema === 2) { massa(x, caixa(z * 0.08, z * 0.3, z * 0.84, z * 0.6, z * 0.1), P.pilar, z); for (const k of [0.08, 0.38, 0.68]) massa(x, caixa(z * k, z * 0.12, z * 0.24, z * 0.3, z * 0.06), P.pilar, z, false); }
  else if (tema === 3) { massa(x, (q) => { q.moveTo(z * 0.5, z * 0.02); q.lineTo(z * 0.95, z * 0.86); q.quadraticCurveTo(z * 0.5, z * 1.02, z * 0.05, z * 0.86); q.closePath(); }, P.pilar, z, false); x.fillStyle = "#fff"; x.beginPath(); x.moveTo(z * 0.5, z * 0.02); x.lineTo(z * 0.68, z * 0.36); x.quadraticCurveTo(z * 0.5, z * 0.28, z * 0.32, z * 0.36); x.fill(); }
  else if (tema === 4) { massa(x, bola(z * 0.5, z * 0.5, z * 0.45), P.pilar, z, false); x.fillStyle = "#7f7ab0"; for (const [a, b, r] of [[0.35, 0.36, 0.1], [0.63, 0.55, 0.13], [0.4, 0.7, 0.07]]) { x.beginPath(); x.arc(z * a, z * b, z * r, 0, 7); x.fill(); } }
  else if (tema === 5) { for (const [a, b, r] of [[0.27, 0.62, 0.22], [0.72, 0.62, 0.22], [0.5, 0.36, 0.27]]) massa(x, bola(z * a, z * b, z * r), P.pilar, z, false); massa(x, bola(z * 0.5, z * 0.72, z * 0.26, z * 0.2), P.pilar, z, false); }
  else if (tema === 6) { massa(x, (q) => { for (let k = 0; k < 16; k++) { const g = (k * 6.2832) / 16, r = z * (k % 4 < 2 ? 0.47 : 0.36); q[k ? "lineTo" : "moveTo"](z * 0.5 + Math.cos(g) * r, z * 0.5 + Math.sin(g) * r); } q.closePath(); }, P.pilar, z, false); x.fillStyle = "#39415a"; x.beginPath(); x.arc(z * 0.5, z * 0.5, z * 0.13, 0, 7); x.fill(); }
  else { massa(x, caixa(z * 0.05, z * 0.08, z * 0.9, z * 0.84, z * 0.08), P.pilar, z, false); x.strokeStyle = tom(P.pilar, -0.3); x.lineWidth = z * 0.05; x.beginPath(); for (const [a, b, c2, d] of [[0.05, 0.36, 0.95, 0.36], [0.05, 0.64, 0.95, 0.64], [0.5, 0.08, 0.5, 0.36], [0.3, 0.36, 0.3, 0.64], [0.7, 0.36, 0.7, 0.64], [0.5, 0.64, 0.5, 0.92]]) { x.moveTo(z * a, z * b); x.lineTo(z * c2, z * d); } x.stroke(); }
  return c;
}
export function bloco(tema, z, duro = false) {
  const c = folha(z), x = c.getContext("2d"), P = PALETA[tema], cor = duro ? tom2(P.bloco) : P.bloco;
  if (tema === 1) { massa(x, bola(z * 0.5, z * 0.5, z * 0.42), cor, z, false); x.fillStyle = P.folha; for (const [a, b] of [[0.35, 0.36], [0.62, 0.32], [0.5, 0.56], [0.3, 0.62], [0.68, 0.64]]) { x.beginPath(); x.arc(z * a, z * b, z * 0.07, 0, 7); x.fill(); } }
  else if (tema === 7) { massa(x, bola(z * 0.5, z * 0.55, z * 0.42, z * 0.36), cor, z, false); massa(x, caixa(z * 0.44, z * 0.08, z * 0.14, z * 0.18, z * 0.05), P.folha, z, false); x.fillStyle = "#5a2a10"; for (const a of [0.34, 0.66]) { x.beginPath(); x.moveTo(z * a, z * 0.4); x.lineTo(z * (a + 0.09), z * 0.55); x.lineTo(z * (a - 0.09), z * 0.55); x.fill(); } x.beginPath(); x.arc(z * 0.5, z * 0.64, z * 0.15, 0.1, 3.04); x.fill(); }
  else if (tema === 5) { massa(x, (q) => { q.moveTo(z * 0.5, z * 0.9); q.quadraticCurveTo(z * -0.08, z * 0.5, z * 0.24, z * 0.16); q.quadraticCurveTo(z * 0.5, z * 0.02, z * 0.76, z * 0.16); q.quadraticCurveTo(z * 1.08, z * 0.5, z * 0.5, z * 0.9); }, cor, z, false); x.strokeStyle = tom(P.folha, 0.1); x.lineWidth = z * 0.05; for (const a of [0.24, 0.42, 0.58, 0.76]) { x.beginPath(); x.moveTo(z * 0.5, z * 0.84); x.lineTo(z * a, z * 0.22); x.stroke(); } }
  else {
    massa(x, caixa(z * 0.07, z * 0.09, z * 0.86, z * 0.8, z * (tema === 3 ? 0.24 : 0.14)), cor, z, tema !== 6 && tema !== 4);
    if (tema === 0) { x.fillStyle = tom(cor, -0.25); x.fillRect(z * 0.12, z * 0.34, z * 0.76, z * 0.07); massa(x, bola(z * 0.5, z * 0.24, z * 0.13), "#ff8fab", z, false); }
    if (tema === 4) { x.fillStyle = "#e9fffd"; x.beginPath(); x.roundRect(z * 0.25, z * 0.28, z * 0.5, z * 0.2, z * 0.08); x.fill(); x.fillStyle = "#ff6b5e"; x.beginPath(); x.arc(z * 0.32, z * 0.68, z * 0.06, 0, 7); x.fill(); x.fillStyle = "#ffd23d"; x.beginPath(); x.arc(z * 0.52, z * 0.68, z * 0.06, 0, 7); x.fill(); }
    if (tema === 6) { x.fillStyle = tom(cor, 0.35); x.fillRect(z * 0.43, z * 0.1, z * 0.14, z * 0.78); x.strokeStyle = tom(cor, -0.3); x.lineWidth = z * 0.04; x.strokeRect(z * 0.18, z * 0.6, z * 0.16, z * 0.16); }
  }
  if (duro) { x.strokeStyle = "#0005"; x.lineWidth = z * 0.07; x.strokeRect(z * 0.2, z * 0.22, z * 0.6, z * 0.54); }
  return c;
}
const tom2 = (h) => { const [r, g, b] = rgb(h); return "#" + [r * 0.75, g * 0.72, b * 0.8].map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""); };

/** O chão inteiro, com pilares e as peças paradas da fase. `z`: pontos por casa. */
export function chao(m, z) {
  const n = m.n, P = PALETA[m.F.tema], c = folha(n * z), x = c.getContext("2d"), pi = pilar(m.F.tema, z);
  for (let k = 0; k < n * n; k++) {
    const i = k % n, j = (k / n) | 0, X = i * z, Y = j * z, l = m.chao[k]; x.fillStyle = (i + j) & 1 ? P.a : P.b; x.fillRect(X, Y, z + 1, z + 1);
    x.save(); x.translate(X, Y);
    if (l === "#") { x.fillStyle = "#0002"; x.fillRect(0, 0, z, z); x.drawImage(pi, 0, 0); }
    else if (l === "m") { x.fillStyle = "#8a5a33"; x.beginPath(); x.roundRect(z * 0.03, z * 0.03, z * 0.94, z * 0.94, z * 0.3); x.fill(); x.fillStyle = "#a8744a"; for (const [a, b, r] of [[0.3, 0.35, 0.12], [0.66, 0.6, 0.16], [0.3, 0.75, 0.07]]) { x.beginPath(); x.ellipse(z * a, z * b, z * r, z * r * 0.6, 0, 0, 7); x.fill(); } }
    else if (l === "~") { x.fillStyle = "#a6e3ff"; x.fillRect(0, 0, z + 1, z + 1); x.strokeStyle = "#e9faff"; x.lineWidth = z * 0.07; x.beginPath(); x.moveTo(z * 0.2, z * 0.6); x.lineTo(z * 0.6, z * 0.2); x.moveTo(z * 0.5, z * 0.8); x.lineTo(z * 0.8, z * 0.5); x.stroke(); }
    else if (l === "P") { for (const [r, k2] of [[0.46, "#7a4bff"], [0.36, "#b48cff"], [0.24, "#e7dcff"]]) { x.fillStyle = k2; x.beginPath(); x.arc(z / 2, z / 2, z * r, 0, 7); x.fill(); } }
    else if (l === "J") { massa(x, bola(z / 2, z / 2, z * 0.38), "#5b5148", z, false); x.fillStyle = "#2b2420"; for (const a of [0.34, 0.5, 0.66]) { x.beginPath(); x.roundRect(z * a - z * 0.05, z * 0.3, z * 0.1, z * 0.4, z * 0.05); x.fill(); } }
    else if (l === "S") { massa(x, bola(z / 2, z * 0.56, z * 0.42, z * 0.34), "#ff6fa8", z, false); x.fillStyle = "#ffd0e4"; x.beginPath(); x.ellipse(z * 0.42, z * 0.42, z * 0.16, z * 0.08, -0.3, 0, 7); x.fill(); }
    else if (l === "w") { x.fillStyle = "#e9c76f"; x.fillRect(0, 0, z + 1, z + 1); x.fillStyle = "#d9b45a"; for (const [a, b] of [[0.25, 0.3], [0.7, 0.55], [0.4, 0.8]]) { x.beginPath(); x.arc(z * a, z * b, z * 0.05, 0, 7); x.fill(); } }
    else if ("1234".includes(l)) seta(x, z, Number(l), "#ff7f6b");
    else if (l === "O") { x.fillStyle = "#1b1530"; x.fillRect(0, 0, z + 1, z + 1); x.fillStyle = "#3a5f9c"; x.fillRect(0, z * 0.2, z + 1, z * 0.8); x.strokeStyle = "#7fb0e8"; x.lineWidth = z * 0.06; x.beginPath(); x.moveTo(z * 0.15, z * 0.5); x.quadraticCurveTo(z * 0.35, z * 0.35, z * 0.5, z * 0.5); x.quadraticCurveTo(z * 0.7, z * 0.65, z * 0.85, z * 0.5); x.stroke(); }
    else if (l === "T") { x.fillStyle = "#8a6a4a"; for (const a of [0.1, 0.43, 0.76]) x.fillRect(z * a, z * 0.12, z * 0.14, z * 0.76); x.fillStyle = "#59617a"; x.fillRect(0, z * 0.24, z + 1, z * 0.1); x.fillRect(0, z * 0.66, z + 1, z * 0.1); }
    else if ("><^v".includes(l)) { x.fillStyle = "#6a7086"; x.fillRect(0, 0, z + 1, z + 1); }
    x.restore();
  }
  return c;
}
export function seta(x, z, d, cor) { x.save(); x.translate(z / 2, z / 2); x.rotate([0, 0, Math.PI / 2, Math.PI, -Math.PI / 2][d]); x.fillStyle = cor; x.beginPath(); x.moveTo(0, -z * 0.34); x.lineTo(z * 0.3, 0); x.lineTo(z * 0.11, 0); x.lineTo(z * 0.11, z * 0.3); x.lineTo(-z * 0.11, z * 0.3); x.lineTo(-z * 0.11, 0); x.lineTo(-z * 0.3, 0); x.closePath(); x.fill(); x.restore(); }
export function moita(z) { const c = folha(z * 1.2), x = c.getContext("2d"); for (const [a, b, r] of [[0.3, 0.72, 0.28], [0.88, 0.72, 0.28], [0.6, 0.42, 0.34], [0.6, 0.8, 0.34]]) massa(x, bola(z * a, z * b, z * r), "#3f9c46", z, false); return c; }
export function parede(z) { const c = folha(z), x = c.getContext("2d"); massa(x, caixa(z * 0.02, z * 0.02, z * 0.96, z * 0.9, z * 0.12), "#4a5578", z); return c; }
/** Três jeitos de bomba, um para cada pessoa: massinha, balão de tinta e bola de confete. */
export function bomba(cor, tipo, z, remota) {
  const c = folha(z * 1.2, z * 1.3), x = c.getContext("2d"); x.translate(z * 0.1, z * 0.2);
  massa(x, bola(z * 0.5, z * 0.58, z * 0.38), tipo === 0 ? "#3a4266" : cor, z, false);
  if (tipo === 0) { x.fillStyle = cor; x.beginPath(); x.ellipse(z * 0.5, z * 0.62, z * 0.37, z * 0.09, 0, 0, 7); x.fill(); }
  if (tipo === 1) { x.fillStyle = "#fff9"; x.beginPath(); x.ellipse(z * 0.36, z * 0.42, z * 0.08, z * 0.13, 0.6, 0, 7); x.fill(); }
  if (tipo === 2) for (const [a, b, k] of [[0.34, 0.5, "#fff"], [0.6, 0.42, "#1d2b4f"], [0.5, 0.7, "#fff"], [0.7, 0.62, "#ffd23d"], [0.3, 0.7, "#1d2b4f"]]) { x.fillStyle = k; x.fillRect(z * a, z * b, z * 0.1, z * 0.07); }
  massa(x, caixa(z * 0.42, z * 0.1, z * 0.16, z * 0.16, z * 0.05), "#8d93ad", z, false);
  if (remota) { x.strokeStyle = "#fff"; x.lineWidth = z * 0.05; x.beginPath(); x.moveTo(z * 0.5, z * 0.12); x.lineTo(z * 0.68, z * -0.08); x.stroke(); x.fillStyle = "#ff4d4d"; x.beginPath(); x.arc(z * 0.7, z * -0.09, z * 0.09, 0, 7); x.fill(); }
  return c;
}
const FIGURA = { 1: "💣", 2: "💥", 3: "👟", 4: "🦶", 5: "🧤", 6: "👻", 7: "📡", 8: "🛡️", 9: "🎭", 10: "💎" };
export const figura = (b) => FIGURA[b];
export function bonus(b, z) {
  const c = folha(z), x = c.getContext("2d"); if (b !== 10) massa(x, caixa(z * 0.09, z * 0.08, z * 0.82, z * 0.8, z * 0.22), b === 9 ? "#8b5cd6" : "#fff4d6", z, false);
  x.font = `${Math.round(z * (b === 10 ? 0.8 : 0.56))}px sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(FIGURA[b], z / 2, z * 0.52); return c;
}
const CORM = { 0: "#7fd65b", 1: "#ff9f43", 2: "#4aa8ff", 3: "#e6e0ff", 4: "#d94fd5", 5: "#ff6b8e", 10: "#5ee08a", 11: "#a05be0", 12: "#ffb02e" };
export function monstro(t, z) {
  const g = t >= 10 ? 3 : 1, w = z * g * 1.1, c = folha(w), x = c.getContext("2d"), q = w, cor = CORM[t];
  if (t === 3) massa(x, (p) => { p.arc(q * 0.5, q * 0.42, q * 0.34, Math.PI, 0); p.lineTo(q * 0.84, q * 0.86); for (const k of [0.7, 0.5, 0.3, 0.16]) p.quadraticCurveTo(q * (k + 0.07), q * 0.7, q * k, q * 0.86); p.closePath(); }, cor, q, false);
  else { massa(x, bola(q * 0.5, q * 0.56, q * 0.4, q * (t === 0 || t === 10 ? 0.32 : 0.36)), cor, q, false); if (t === 11) for (const a of [0.14, 0.32, 0.68, 0.86]) massa(x, bola(q * a, q * 0.84, q * 0.1), cor, q, false); if (t === 1) massa(x, (p) => { p.moveTo(q * 0.3, q * 0.3); p.lineTo(q * 0.4, q * 0.06); p.lineTo(q * 0.5, q * 0.28); p.lineTo(q * 0.6, q * 0.06); p.lineTo(q * 0.7, q * 0.3); p.closePath(); }, cor, q, false); if (t === 2) massa(x, bola(q * 0.5, q * 0.16, q * 0.09), "#ffd23d", q, false); if (t === 12) massa(x, (p) => { p.moveTo(q * 0.26, q * 0.3); p.lineTo(q * 0.22, q * 0.04); p.lineTo(q * 0.4, q * 0.17); p.lineTo(q * 0.5, 0); p.lineTo(q * 0.6, q * 0.17); p.lineTo(q * 0.78, q * 0.04); p.lineTo(q * 0.74, q * 0.3); p.closePath(); }, "#ff6b5e", q, false); }
  if (t === 2) olho(x, q * 0.5, q * 0.48, q * 0.17); else for (const a of [0.36, 0.64]) olho(x, q * a, q * 0.48, q * 0.1);
  x.fillStyle = "#1d2b4f"; if (t === 4) { x.beginPath(); x.arc(q * 0.5, q * 0.64, q * 0.17, 0, Math.PI); x.fill(); x.fillStyle = "#fff"; for (const a of [0.38, 0.5]) x.fillRect(q * a, q * 0.64, q * 0.08, q * 0.06); } else { x.beginPath(); x.lineWidth = q * 0.04; x.strokeStyle = "#1d2b4f"; x.arc(q * 0.5, q * 0.62, q * 0.1, 0.2, 2.94); x.stroke(); }
  return c;
}
