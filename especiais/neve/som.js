// Barulhinhos de neve, sintetizados na hora. Respeitam o botão de som do app.
import { estaMudo } from "../../comum/som.js?v=4dcc2e86f7";
let ctx = null, chiado = null; const ultimo = {};
function toca(f0, f1, dura, tipo, vol, atraso = 0) { const t = ctx.currentTime + atraso + 0.005, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.03); }
/** Neve amassando: um chiado curto e abafado. */
function neve(freq, dura, vol) {
  if (!chiado) { chiado = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + 0.005, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = chiado; f.type = "lowpass"; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.3), t + dura); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); s.connect(f).connect(g).connect(ctx.destination); s.start(t); s.stop(t + dura + 0.02);
}
const SONS = {
  tiro: (v) => { neve(1800, 0.16, 0.16 * v); toca(420, 190, 0.14, "sine", 0.09 * v); }, bate: (v) => { neve(1100, 0.22, 0.3 * v); toca(190, 70, 0.2, "triangle", 0.2 * v); }, escudo: (v) => neve(2600, 0.14, 0.18 * v), bolas: (v) => { neve(900, 0.2, 0.24 * v); toca(150, 80, 0.14, "sine", 0.14 * v); }, puf: (v) => neve(2000, 0.12, 0.12 * v), ombro: (v) => toca(240, 170, 0.08, "sine", 0.08 * v),
  passo: (v) => neve(700, 0.07, 0.05 * v), racha: (v) => { toca(1300, 500, 0.05, "triangle", 0.06 * v); toca(900, 300, 0.07, "triangle", 0.05 * v, 0.06); }, foi: (v) => { toca(160, 55, 0.3, "sine", 0.13 * v); neve(500, 0.3, 0.08 * v); }, caiu: (v) => toca(640, 130, 0.5, "sine", 0.13 * v), salvo: (v) => { toca(392, 392, 0.1, "triangle", 0.09 * v); toca(587, 587, 0.16, "triangle", 0.09 * v, 0.1); },
  ploft: (v) => neve(1200, 0.25, 0.22 * v), tabela: (v) => toca(300, 520, 0.12, "sine", 0.11 * v), cheia: (v) => [523, 784].forEach((f, i) => toca(f, f, 0.12, "triangle", 0.09 * v, i * 0.07)), vento: (v) => neve(900, 0.45, 0.1 * v), derrubou: (v) => [523, 659, 988].forEach((f, i) => toca(f, f, 0.12, "triangle", 0.11 * v, i * 0.06)), conta: (v) => toca(660, 660, 0.09, "triangle", 0.12 * v), vai: (v) => toca(990, 990, 0.3, "triangle", 0.14 * v),
};
export function barulho(nome, volume = 1) {
  if (estaMudo() || volume < 0.08 || !navigator.userActivation?.hasBeenActive && navigator.userActivation) return; const agora = performance.now(); if (agora - (ultimo[nome] ?? 0) < 45) return; ultimo[nome] = agora;
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); if (ctx.state === "running") SONS[nome]?.(Math.min(1, volume)); } catch { /* sem som */ }
}
export function calar() { ctx?.close().catch(() => {}); ctx = null; chiado = null; }
