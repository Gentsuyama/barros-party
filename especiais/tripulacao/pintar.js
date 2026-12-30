// Desenho de massinha visto de cima: o mapa inteiro uma vez só, num quadro guardado; depois, só os bonecos e a sombra da vista por cima.
import { MAPAS, TAREFAS } from "./mapas.js?v=f77ef1637f";
import { EMOJI } from "./tarefas.js?v=f77ef1637f";

const claro = (hex, k) => { const n = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return `rgb(${n.map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))).join()})`; };
const EMO = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
export function emoji(x, e, cx, cy, t) { x.font = `${t}px ${EMO}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#000"; x.fillText(e, cx, cy + t * 0.06); }
const red = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
/** Um bloco de massinha: sombra, corpo e brilho em cima. */
export function bloco(x, a, b, w, h, r, cor, alto = 0.12) { const p = Math.min(w, h) * alto; x.fillStyle = "#0004"; red(x, a + p * 0.3, b + p * 1.3, w, h, r); x.fill(); x.fillStyle = claro(cor, -0.3); red(x, a, b + p, w, h, r); x.fill(); x.fillStyle = cor; red(x, a, b, w, h, r); x.fill(); x.strokeStyle = "#ffffff55"; x.lineWidth = Math.max(1, p * 0.5); x.beginPath(); x.moveTo(a + r, b + p * 0.7); x.lineTo(a + w - r, b + p * 0.7); x.stroke(); }

/** O mapa inteiro. `s`: pontos por casa. */
export function pintarMapa(T, s, nomes = 1) {
  const { W, H, chao, sala, M } = T, c = document.createElement("canvas"); c.width = W * s; c.height = H * s; const x = c.getContext("2d"); let sem = 7; const ale = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
  const por = () => { x.textAlign = "center"; x.textBaseline = "middle"; M.s.forEach(([n, a, b, w, h]) => { const t = Math.min(0.95, (w * 1.55) / n.length); x.font = `800 ${t * s}px Baloo,sans-serif`; if (nomes === 2) { x.font = `800 ${t * 1.25 * s}px Baloo,sans-serif`; x.lineWidth = 0.3 * s; x.lineJoin = "round"; x.strokeStyle = "#0b1330d0"; x.strokeText(n, (a + w / 2) * s, (b + h - 1.3) * s); } x.fillStyle = nomes === 2 ? "#fff" : "#ffffff70"; x.fillText(n, (a + w / 2) * s, (b + h - (nomes === 2 ? 1.3 : 1.15)) * s); }); };
  x.fillStyle = M.fora; x.fillRect(0, 0, c.width, c.height);
  // Fora: bolinhas de massinha (estrela, bolha, floco, folha), conforme o mapa.
  for (let i = 0; i < W * 5; i++) { x.fillStyle = claro(M.fora, 0.12 + ale() * 0.3); x.beginPath(); x.arc(ale() * c.width, ale() * c.height, (0.03 + ale() * (T.k ? 0.13 : 0.06)) * s, 0, 7); x.fill(); }
  const casas = []; for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if (chao[b * W + a]) casas.push([a, b]);
  const contorno = (larg, cor, dy = 0) => { x.strokeStyle = cor; x.lineJoin = "round"; x.lineWidth = larg * s; x.beginPath(); for (const [a, b] of casas) x.rect(a * s, (b + dy) * s, s, s); x.stroke(); };
  contorno(1.5, "#0005", 0.16); contorno(1.36, claro(M.parede, -0.42), 0.1); contorno(1.3, M.parede); contorno(0.95, claro(M.parede, 0.18), -0.05); contorno(0.6, M.parede);
  // Marcas de dedo na parede.
  for (const [a, b] of casas) { x.fillStyle = "#ffffff10"; if (ale() < 0.5) { x.beginPath(); x.ellipse((a + ale()) * s, (b - 0.4) * s, 0.16 * s, 0.08 * s, ale() * 3, 0, 7); x.fill(); } }
  for (const [a, b] of casas) { const q = sala[b * W + a], cor = q >= 0 ? M.s[q][5] : M.via; x.fillStyle = (a + b) % 2 ? cor : claro(cor, 0.05); x.fillRect(a * s - 0.5, b * s - 0.5, s + 1, s + 1); }
  for (let i = 0; i < casas.length * 1.2; i++) { const [a, b] = casas[Math.floor(ale() * casas.length)]; x.fillStyle = ale() < 0.5 ? "#ffffff12" : "#0000000f"; x.beginPath(); x.ellipse((a + 0.2 + ale() * 0.6) * s, (b + 0.3 + ale() * 0.4) * s, (0.08 + ale() * 0.13) * s, (0.05 + ale() * 0.09) * s, ale() * 3, 0, 7); x.fill(); }
  // Parede de cima vista de frente, e a sombra que ela faz.
  for (const [a, b] of casas) { const cima = chao[(b - 1) * W + a] === 0, esq = chao[b * W + a - 1] === 0; if (cima) { x.fillStyle = claro(M.parede, -0.3); x.fillRect(a * s - 0.5, b * s - 1, s + 1, s * 0.3); x.fillStyle = "#ffffff22"; x.fillRect(a * s - 0.5, b * s - 1, s + 1, s * 0.05); x.fillStyle = "#0002"; x.fillRect(a * s - 0.5, (b + 0.3) * s, s + 1, s * 0.14); } if (esq) { x.fillStyle = "#0002"; x.fillRect(a * s, b * s, s * 0.12, s); } }
  if (nomes === 1) por();
  M.moveis.forEach(([a, b, w, h]) => { bloco(x, (a + 0.08) * s, (b + 0.05) * s, (w - 0.16) * s, (h - 0.2) * s, 0.22 * s, "#a9703f"); for (let i = 0; i < w * h; i++) emoji(x, ["📦", "🪴", "📚", "🧸", "🍪"][Math.floor(ale() * 5)], (a + 0.5 + (i % w)) * s, (b + 0.42 + Math.floor(i / w)) * s, 0.5 * s); });
  // A mesa da reunião, com o sino.
  { const { x: a, y: b } = T.mesa; x.fillStyle = "#0004"; x.beginPath(); x.ellipse(a * s, (b + 0.22) * s, 1.32 * s, 0.86 * s, 0, 0, 7); x.fill(); x.fillStyle = "#b9c4ea"; x.beginPath(); x.ellipse(a * s, (b + 0.12) * s, 1.25 * s, 0.8 * s, 0, 0, 7); x.fill(); x.fillStyle = "#eef1ff"; x.beginPath(); x.ellipse(a * s, b * s, 1.25 * s, 0.78 * s, 0, 0, 7); x.fill(); emoji(x, "🔔", a * s, (b - 0.05) * s, 0.85 * s); }
  for (const t of T.tuneis) { x.fillStyle = "#0b1330"; x.beginPath(); x.ellipse(t.x * s, t.y * s, 0.42 * s, 0.33 * s, 0, 0, 7); x.fill(); x.strokeStyle = "#8d94ad"; x.lineWidth = 0.09 * s; x.stroke(); x.lineWidth = 0.05 * s; x.beginPath(); for (const d of [-0.18, 0, 0.18]) { x.moveTo((t.x + d) * s, (t.y - 0.27) * s); x.lineTo((t.x + d) * s, (t.y + 0.27) * s); } x.stroke(); }
  for (const p of T.postos) maquina(x, p, s, "#e9edfb", EMOJI[TAREFAS[p.k]]);
  for (const [t, e] of [["luz", "💡"], ["ar", M.ar[2]], ["radio", "📻"]]) for (const p of T.paineis[t]) maquina(x, p, s, "#ffb3a8", e);
  if (nomes === 2) por();
  return c;
}
function maquina(x, p, s, cor, e) { const a = p.x - 0.4, b = p.y - 0.46; bloco(x, a * s, b * s, 0.8 * s, 0.74 * s, 0.2 * s, cor); emoji(x, e, p.x * s, (p.y - 0.09) * s, 0.54 * s); }

/** Um boneco: pés, sombra e o busto de massinha do projeto. `modo`: 0 andando, 1 fantasma, 2 no gelo. `v` pisca os pés. */
export function boneco(x, img, cor, px, py, s, { anda = 0, vira = 1, modo = 0, t = 0, nome = "", eu = false, claroNome = "#fff" } = {}) {
  const pulo = anda ? Math.abs(Math.sin(t * 11)) * 0.07 : Math.sin(t * 2.4) * 0.012, l = 1.06 * s, boia = modo === 1 ? Math.sin(t * 2.2 + px) * 0.07 - 0.1 : 0; x.save(); x.translate(px, py);
  x.fillStyle = "#0004"; x.beginPath(); x.ellipse(0, 0.27 * s, 0.36 * s, 0.14 * s, 0, 0, 7); x.fill();
  if (modo === 1) x.globalAlpha = 0.55; else { x.fillStyle = claro(cor, -0.35); const d = anda ? Math.sin(t * 11) * 0.09 : 0; for (const k of [-1, 1]) { x.beginPath(); x.ellipse(k * 0.16 * s, (0.24 + (k > 0 ? d : -d)) * s, 0.13 * s, 0.09 * s, 0, 0, 7); x.fill(); } }
  x.save(); x.translate(0, (-pulo + boia) * s); if (anda) x.rotate(Math.sin(t * 11) * 0.05); x.scale(vira, 1);
  if (img?.complete && img.naturalWidth) x.drawImage(img, -l / 2, -l * 0.78, l, l); else { x.fillStyle = cor; x.beginPath(); x.ellipse(0, -0.22 * s, 0.36 * s, 0.46 * s, 0, 0, 7); x.fill(); } x.restore(); x.globalAlpha = 1;
  if (modo === 2) { x.fillStyle = "#a9e4ffb0"; x.strokeStyle = "#e9faff"; x.lineWidth = 0.06 * s; x.beginPath(); x.roundRect(-0.58 * s, -0.9 * s, 1.16 * s, 1.26 * s, 0.24 * s); x.fill(); x.stroke(); x.strokeStyle = "#ffffffcc"; x.beginPath(); x.moveTo(-0.38 * s, -0.5 * s); x.lineTo(-0.14 * s, -0.74 * s); x.moveTo(-0.36 * s, -0.24 * s); x.lineTo(0.08 * s, -0.7 * s); x.stroke(); }
  if (nome) { x.font = `800 ${Math.max(11, 0.33 * s)}px Baloo,sans-serif`; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.lineWidth = 0.1 * s; x.lineJoin = "round"; x.strokeStyle = "#0b1330cc"; const y = (modo === 2 ? -0.98 : -0.84) * s; x.strokeText(nome, 0, y); x.fillStyle = eu ? "#ffd23d" : claroNome; x.fillText(nome, 0, y); }
  x.restore();
}
