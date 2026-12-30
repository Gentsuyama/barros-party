// Barulhinhos do Bicho Cresce, sintetizados na hora. Respeitam o botão de som do app.
import { estaMudo } from "../../comum/som.js?v=4ee0696329";
let ctx = null; const ultimo = {};
function toca(f0, f1, dura, tipo, vol, atraso = 0) { const t = ctx.currentTime + atraso + 0.005, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.03); }
let nota = 0, notaEm = 0; const ESCALA = [392, 440, 523, 587, 659, 784, 880, 1047];
const SONS = {
  nham: (v) => { const a = performance.now(); nota = a - notaEm < 900 ? Math.min(7, nota + 1) : 0; notaEm = a; toca(ESCALA[nota], ESCALA[nota] * 1.25, 0.08, "sine", 0.08 * v); }, // comer em seguida sobe a escala
  comeu: (v) => { toca(180, 420, 0.12, "triangle", 0.2 * v); toca(520, 700, 0.1, "sine", 0.1 * v, 0.1); }, foi: (v) => { toca(500, 110, 0.4, "sine", 0.17 * v); }, volta: (v) => toca(300, 600, 0.18, "sine", 0.1 * v),
  sobe: (v) => [392, 523, 659, 784].forEach((f, i) => toca(f, f, 0.16, "triangle", 0.13 * v, i * 0.07)), topo: (v) => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => toca(f, f, 0.2, "triangle", 0.15 * v, i * 0.11)),
  corre: (v) => toca(260, 700, 0.2, "sawtooth", 0.04 * v), bote: (v) => toca(700, 180, 0.18, "triangle", 0.14 * v), salto: (v) => toca(300, 680, 0.16, "sine", 0.12 * v), plana: (v) => toca(420, 640, 0.5, "sine", 0.07 * v), cavar: (v) => { toca(140, 70, 0.2, "triangle", 0.18 * v); toca(120, 60, 0.2, "triangle", 0.16 * v, 0.14); }, casco: (v) => toca(240, 160, 0.09, "square", 0.07 * v), infla: (v) => toca(130, 460, 0.35, "sine", 0.15 * v), tinta: (v) => toca(320, 90, 0.35, "sine", 0.14 * v), lingua: (v) => toca(260, 900, 0.12, "sine", 0.1 * v), choque: (v) => { for (let i = 0; i < 4; i++) toca(900 - i * 120, 500, 0.05, "square", 0.04 * v, i * 0.05); }, rugido: (v) => toca(150, 75, 0.5, "sawtooth", 0.1 * v), some: (v) => toca(800, 300, 0.3, "sine", 0.06 * v), suga: (v) => toca(110, 300, 1.1, "sine", 0.12 * v),
  conta: (v) => toca(660, 660, 0.09, "triangle", 0.12 * v), vai: (v) => toca(990, 990, 0.3, "triangle", 0.14 * v), perigo: (v) => { toca(233, 220, 0.12, "triangle", 0.1 * v); toca(233, 220, 0.12, "triangle", 0.1 * v, 0.17); },
};
export function barulho(nome, volume = 1) {
  if (estaMudo() || volume < 0.08 || !navigator.userActivation?.hasBeenActive && navigator.userActivation) return; const agora = performance.now(); if (agora - (ultimo[nome] ?? 0) < 45) return; ultimo[nome] = agora;
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); if (ctx.state === "running") SONS[nome]?.(Math.min(1, volume)); } catch { /* sem som */ }
}
export function calar() { ctx?.close().catch(() => {}); ctx = null; }
