// Barulhinhos da banheira, sintetizados na hora. Respeitam o botão de som do app.
import { estaMudo } from "../../comum/som.js?v=f77ef1637f";
let ctx = null; const ultimo = {};
function toca(f0, f1, dura, tipo, vol, atraso = 0) { const t = ctx.currentTime + atraso + 0.005, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.03); }
const SONS = {
  tiro: (v) => { toca(240, 70, 0.16, "sine", 0.22 * v); toca(700, 220, 0.07, "triangle", 0.06 * v); }, acerto: (v) => toca(420, 900, 0.09, "sine", 0.12 * v), ai: (v) => toca(260, 110, 0.18, "triangle", 0.2 * v), ricochete: (v) => toca(800, 500, 0.07, "square", 0.03 * v),
  pega: (v) => { toca(880, 880, 0.06, "triangle", 0.08 * v); toca(1320, 1320, 0.1, "triangle", 0.08 * v, 0.05); }, cavou: (v) => [523, 659, 784].forEach((f, i) => toca(f, f, 0.11, "triangle", 0.1 * v, i * 0.06)), guarda: (v) => [523, 659, 784, 1047, 1319].forEach((f, i) => toca(f, f, 0.13, "triangle", 0.1 * v, i * 0.06)), melhora: (v) => [392, 587, 784].forEach((f, i) => toca(f, f * 1.05, 0.14, "square", 0.035 * v, i * 0.08)),
  afundou: (v) => { toca(500, 90, 0.5, "sine", 0.16 * v); for (let i = 0; i < 4; i++) toca(260 + i * 90, 420 + i * 90, 0.08, "sine", 0.08 * v, 0.3 + i * 0.09); }, volta: (v) => { toca(392, 392, 0.1, "triangle", 0.09 * v); toca(587, 587, 0.16, "triangle", 0.09 * v, 0.1); }, gelo: (v) => toca(1500, 700, 0.09, "triangle", 0.07 * v), tchum: (v) => toca(130, 45, 0.28, "sine", 0.24 * v), polvo: (v) => { toca(180, 320, 0.2, "sawtooth", 0.04 * v); toca(320, 160, 0.3, "sawtooth", 0.04 * v, 0.2); },
  conta: (v) => toca(660, 660, 0.09, "triangle", 0.12 * v), vai: (v) => toca(990, 990, 0.3, "triangle", 0.14 * v),
};
export function barulho(nome, volume = 1) {
  if (estaMudo() || volume < 0.08 || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; const agora = performance.now(); if (agora - (ultimo[nome] ?? 0) < 45) return; ultimo[nome] = agora;
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); if (ctx.state === "running") SONS[nome]?.(Math.min(1, volume)); } catch { /* sem som */ }
}
export function calar() { ctx?.close().catch(() => {}); ctx = null; }
