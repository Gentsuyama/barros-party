// Barulhinhos da arena, sintetizados na hora. Respeitam o botão de som do app.
import { estaMudo } from "../../comum/som.js?v=f77ef1637f";
let ctx = null; const ultimo = {};
function toca(f0, f1, dura, tipo, vol, atraso = 0) { const t = ctx.currentTime + atraso + 0.005, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.03); }
const SONS = {
  pulo: (v) => toca(330, 620, 0.13, "sine", 0.09 * v), quica: (v) => toca(220, 520, 0.16, "sine", 0.09 * v), pousa: (v) => toca(150, 70, 0.1, "sine", 0.14 * v), empurra: (v) => toca(260, 180, 0.1, "triangle", 0.12 * v), bate: (v) => { toca(200, 80, 0.18, "triangle", 0.2 * v); },
  agarra: (v) => toca(500, 420, 0.08, "square", 0.04 * v), subiu: (v) => toca(420, 700, 0.12, "sine", 0.09 * v), racha: (v) => toca(900, 300, 0.06, "square", 0.05 * v), foi: (v) => toca(170, 60, 0.2, "sine", 0.1 * v), caiu: (v) => toca(620, 130, 0.45, "sine", 0.13 * v), volta: (v) => { toca(392, 392, 0.1, "triangle", 0.09 * v); toca(587, 587, 0.16, "triangle", 0.09 * v, 0.1); },
  poder: (v) => [523, 659, 988].forEach((f, i) => toca(f, f, 0.12, "triangle", 0.1 * v, i * 0.06)), gelatina: (v) => toca(140, 420, 0.25, "sine", 0.14 * v), ponte: (v) => toca(440, 660, 0.25, "sine", 0.07 * v), sopro: (v) => toca(520, 260, 0.35, "sine", 0.05 * v), tchum: (v) => toca(120, 45, 0.25, "sine", 0.22 * v), apito: (v) => { toca(1500, 1480, 0.12, "square", 0.05 * v); toca(1500, 1460, 0.25, "square", 0.05 * v, 0.16); }, conta: (v) => toca(660, 660, 0.09, "triangle", 0.12 * v), vai: (v) => toca(990, 990, 0.3, "triangle", 0.14 * v),
};
export function barulho(nome, volume = 1) {
  if (estaMudo() || volume < 0.08 || !navigator.userActivation?.hasBeenActive && navigator.userActivation) return; const agora = performance.now(); if (agora - (ultimo[nome] ?? 0) < 45) return; ultimo[nome] = agora;
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); if (ctx.state === "running") SONS[nome]?.(Math.min(1, volume)); } catch { /* sem som */ }
}
export function calar() { ctx?.close().catch(() => {}); ctx = null; }
