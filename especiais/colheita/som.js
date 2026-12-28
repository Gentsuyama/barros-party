// Barulhinhos da fazenda, sintetizados na hora. Respeitam o botão de som do app.
import { estaMudo } from "../../comum/som.js?v=e68027fb61";
let ctx = null; const ultimo = {};
function toca(f0, f1, dura, tipo, vol, atraso = 0) { const t = ctx.currentTime + atraso + 0.005, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.03); }
const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], nota = (k) => 330 * 2 ** (ESCALA[Math.min(ESCALA.length - 1, k)] / 12);
const SONS = {
  corta: (v) => toca(240 + Math.random() * 120, 110, 0.05, "triangle", 0.07 * v), engata: (v, n) => toca(nota((n - 1) >> 1), nota((n - 1) >> 1) * 1.02, 0.12, "triangle", 0.12 * v), entrega: (v, n) => { for (let i = 0; i < Math.min(8, 2 + (n >> 1)); i++) toca(nota(i), nota(i), 0.13, "triangle", 0.12 * v, i * 0.06); },
  cortou: (v) => { toca(700, 250, 0.12, "square", 0.05 * v); toca(420, 840, 0.16, "triangle", 0.12 * v, 0.08); }, perdeu: (v) => { toca(420, 130, 0.32, "triangle", 0.16 * v); }, bum: (v) => toca(170, 70, 0.16, "sine", 0.2 * v), poder: (v) => [523, 659, 988].forEach((f, i) => toca(f, f, 0.12, "triangle", 0.1 * v, i * 0.06)),
  pedido: (v) => { toca(1046, 1040, 0.25, "sine", 0.09 * v); toca(1318, 1310, 0.35, "sine", 0.09 * v, 0.14); }, apito: (v) => { for (const a of [0, 0.3]) { toca(440, 436, 0.22, "square", 0.035 * v, a); toca(554, 550, 0.22, "square", 0.035 * v, a); } }, chuva: (v) => { for (let i = 0; i < 7; i++) toca(1400 - i * 90, 700, 0.07, "sine", 0.04 * v, i * 0.08); }, dobro: (v) => [523, 784, 1046, 1568].forEach((f, i) => toca(f, f, 0.16, "triangle", 0.12 * v, i * 0.09)), conta: (v) => toca(660, 660, 0.09, "triangle", 0.12 * v), vai: (v) => toca(990, 990, 0.3, "triangle", 0.14 * v),
};
export function barulho(nome, volume = 1, n = 1) {
  if (estaMudo() || volume < 0.08 || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; const agora = performance.now(); if (agora - (ultimo[nome] ?? 0) < (nome === "corta" ? 90 : 45)) return; ultimo[nome] = agora;
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); if (ctx.state === "running") SONS[nome]?.(Math.min(1, volume), n); } catch { /* sem som */ }
}
export function calar() { ctx?.close().catch(() => {}); ctx = null; }
