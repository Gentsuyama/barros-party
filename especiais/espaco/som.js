// Barulhinhos do Naves de Papel, sintetizados na hora. Respeitam o botão de som do app.
import { estaMudo } from "../../comum/som.js?v=02de06fb7f";
let ctx = null; const ultimo = {};
function toca(f0, f1, dura, tipo, vol, atraso = 0) { const t = ctx.currentTime + atraso + 0.005, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.03); }
const SONS = {
  tiro: (v) => toca(760, 380, 0.07, "triangle", 0.06 * v), acerta: (v) => toca(1150, 900, 0.05, "sine", 0.1 * v), levou: (v) => toca(240, 130, 0.12, "triangle", 0.2 * v),
  caiu: (v) => { toca(620, 120, 0.45, "sine", 0.16 * v); toca(200, 90, 0.2, "triangle", 0.12 * v, 0.1); }, derrubei: (v) => [523, 784].forEach((f, i) => toca(f, f, 0.12, "triangle", 0.15 * v, i * 0.08)), sobe: (v) => [523, 659, 784, 1047].forEach((f, i) => toca(f, f, 0.14, "triangle", 0.13 * v, 0.12 + i * 0.07)),
  cura: (v) => { toca(660, 880, 0.12, "sine", 0.12 * v); toca(880, 1175, 0.14, "sine", 0.1 * v, 0.1); }, arco: (v) => toca(440, 1050, 0.2, "sine", 0.13 * v), volta: (v) => toca(330, 660, 0.2, "sine", 0.1 * v), cometa: (v) => { toca(170, 60, 0.35, "triangle", 0.22 * v); }, corre: (v) => toca(240, 560, 0.25, "sine", 0.07 * v),
  conta: (v) => toca(660, 660, 0.09, "triangle", 0.12 * v), vai: (v) => toca(990, 990, 0.3, "triangle", 0.14 * v), fim: (v) => [523, 659, 784, 1047].forEach((f, i) => toca(f, f, 0.22, "triangle", 0.15 * v, i * 0.11)),
};
export function barulho(nome, volume = 1) {
  if (estaMudo() || volume < 0.08 || !navigator.userActivation?.hasBeenActive && navigator.userActivation) return; const agora = performance.now(); if (agora - (ultimo[nome] ?? 0) < 45) return; ultimo[nome] = agora;
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); if (ctx.state === "running") SONS[nome]?.(Math.min(1, volume)); } catch { /* sem som */ }
}
export function calar() { ctx?.close().catch(() => {}); ctx = null; }
