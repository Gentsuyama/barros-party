// Barulhinhos de massinha, sintetizados na hora. Respeitam o botão de som do app.
import { estaMudo } from "../../comum/som.js?v=2917761bb5";
let ctx = null; const ultimo = {};
function toca(f0, f1, dura, tipo, vol, atraso = 0) { const t = ctx.currentTime + atraso + 0.005, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.03); }
const SONS = {
  lance: (v) => toca(340 + Math.random() * 60, 150, 0.08, "sine", 0.07 * v), poc: (v) => { toca(420, 120, 0.09, "sine", 0.06 * v); toca(180, 90, 0.07, "triangle", 0.05 * v, 0.01); }, ai: (v) => toca(230, 100, 0.12, "triangle", 0.14 * v), muro: (v) => toca(170, 110, 0.06, "triangle", 0.05 * v), caixa: (v) => { toca(220, 90, 0.12, "square", 0.05 * v); toca(150, 60, 0.16, "triangle", 0.1 * v, 0.04); },
  entrou: (v) => [523, 784].forEach((f, i) => toca(f, f * 1.06, 0.1, "triangle", 0.11 * v, i * 0.07)), grudou: (v) => { toca(500, 160, 0.16, "sine", 0.14 * v); toca(160, 240, 0.1, "sine", 0.08 * v, 0.12); }, cura: (v) => toca(880, 1175, 0.12, "sine", 0.05 * v), bonus: (v) => [659, 880, 1175].forEach((f, i) => toca(f, f, 0.1, "triangle", 0.1 * v, i * 0.06)),
  venceu: (v) => [523, 659, 784, 1047].forEach((f, i) => toca(f, f, 0.13, "triangle", 0.12 * v, i * 0.08)), ploft: (v) => { toca(380, 60, 0.35, "sine", 0.2 * v); toca(190, 45, 0.3, "triangle", 0.12 * v, 0.03); }, volta: (v) => [392, 587].forEach((f, i) => toca(f, f, 0.12, "triangle", 0.09 * v, i * 0.09)), salto: (v) => toca(140, 420, 0.4, "sine", 0.14 * v), golpe: (v) => toca(110, 55, 0.3, "sine", 0.2 * v), dobro: (v) => [784, 784, 1047].forEach((f, i) => toca(f, f, 0.12, "triangle", 0.13 * v, i * 0.13)), conta: (v) => toca(660, 660, 0.09, "triangle", 0.12 * v), vai: (v) => toca(990, 990, 0.3, "triangle", 0.14 * v),
};
const ESPERA = { lance: 75, poc: 55, ai: 90, muro: 90, cura: 250, caixa: 90 };
export function barulho(nome, volume = 1) {
  if (estaMudo() || volume < 0.08 || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; const agora = performance.now(); if (agora - (ultimo[nome] ?? 0) < (ESPERA[nome] ?? 45)) return; ultimo[nome] = agora;
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); if (ctx.state === "running") SONS[nome]?.(Math.min(1, volume)); } catch { /* sem som */ }
}
export function calar() { ctx?.close().catch(() => {}); ctx = null; }
