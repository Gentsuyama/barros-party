// Barulhinhos de massinha, sintetizados na hora. Respeitam o botão de som do app.
import { estaMudo } from "../../comum/som.js?v=76cacd76d3";
let ctx = null; const ultimo = {};
function toca(f0, f1, dura, tipo, vol, atraso = 0) { const t = ctx.currentTime + atraso + 0.005, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.03); }
const SONS = {
  tiro: (v) => toca(300 + Math.random() * 40, 130, 0.07, "sine", 0.1 * v), poc: (v) => toca(520, 180, 0.06, "sine", 0.05 * v), acerta: (v) => toca(700, 380, 0.05, "triangle", 0.09 * v), ai: (v) => toca(210, 90, 0.13, "triangle", 0.18 * v), bloco: (v) => { toca(240, 480, 0.09, "sine", 0.12 * v); toca(480, 720, 0.08, "sine", 0.07 * v, 0.05); }, quica: (v) => toca(420, 640, 0.05, "sine", 0.05 * v), tromba: (v) => toca(130, 60, 0.12, "triangle", 0.14 * v),
  ploft: (v) => { toca(380, 60, 0.35, "sine", 0.2 * v); toca(190, 45, 0.3, "triangle", 0.12 * v, 0.03); }, volta: (v) => [392, 587].forEach((f, i) => toca(f, f, 0.12, "triangle", 0.09 * v, i * 0.09)), nivel: (v) => [523, 784].forEach((f, i) => toca(f, f, 0.1, "triangle", 0.09 * v, i * 0.06)), canhao: (v) => [523, 659, 784, 1047].forEach((f, i) => toca(f, f, 0.12, "triangle", 0.1 * v, i * 0.06)), golpe: (v) => toca(110, 55, 0.3, "sine", 0.22 * v), dono: (v) => [659, 880].forEach((f, i) => toca(f, f, 0.14, "triangle", 0.09 * v, i * 0.1)), conta: (v) => toca(660, 660, 0.09, "triangle", 0.12 * v), vai: (v) => toca(990, 990, 0.3, "triangle", 0.14 * v),
};
const ESPERA = { tiro: 70, poc: 60, acerta: 60, quica: 90, tromba: 200 };
export function barulho(nome, volume = 1) {
  if (estaMudo() || volume < 0.08 || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; const agora = performance.now(); if (agora - (ultimo[nome] ?? 0) < (ESPERA[nome] ?? 45)) return; ultimo[nome] = agora;
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); if (ctx.state === "running") SONS[nome]?.(Math.min(1, volume)); } catch { /* sem som */ }
}
export function calar() { ctx?.close().catch(() => {}); ctx = null; }
