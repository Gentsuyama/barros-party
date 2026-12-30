// Barulhinhos de praia, sintetizados na hora. Respeitam o botão de som do app. A base veio do Bola de Neve (neve/som.js).
import { estaMudo } from "../../comum/som.js?v=f77ef1637f";
let ctx = null, chiado = null; const ultimo = {};
function toca(f0, f1, dura, tipo, vol, atraso = 0) { const t = ctx.currentTime + atraso + 0.005, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.03); }
/** Chiado abafado: vento do bumerangue e água. */
function sopro(f0, f1, dura, vol, tipo = "lowpass", atraso = 0) {
  if (!chiado) { chiado = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + 0.005 + atraso, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = chiado; s.loop = true; f.type = tipo; f.Q.value = tipo === "bandpass" ? 2.5 : 0.7; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); s.connect(f).connect(g).connect(ctx.destination); s.start(t); s.stop(t + dura + 0.02);
}
const nota = (l, dura, vol, passo) => l.forEach((f, i) => toca(f, f, dura, "triangle", vol, i * passo));
const SONS = {
  lanca: (v) => { sopro(700, 2200, 0.14, 0.22 * v, "bandpass"); sopro(900, 2400, 0.12, 0.14 * v, "bandpass", 0.13); }, bate: (v) => { toca(210, 75, 0.2, "triangle", 0.24 * v); sopro(1400, 400, 0.12, 0.16 * v); }, pega: (v) => { toca(520, 780, 0.07, "triangle", 0.1 * v); toca(150, 120, 0.05, "sine", 0.12 * v); }, clang: (v) => { toca(880, 700, 0.1, "square", 0.035 * v); toca(1320, 1000, 0.09, "triangle", 0.08 * v); },
  poste: (v) => toca(300, 180, 0.1, "square", 0.05 * v), splash: (v) => { sopro(1800, 300, 0.45, 0.3 * v); toca(300, 90, 0.25, "sine", 0.12 * v); }, voltou: (v) => nota([392, 587], 0.1, 0.09 * v, 0.08), foi: (v) => { toca(160, 55, 0.3, "sine", 0.13 * v); sopro(600, 200, 0.3, 0.08 * v); },
  cartas: (v) => nota([659, 784, 1047], 0.1, 0.09 * v, 0.07), ouro: (v) => nota([784, 988, 1175, 1568], 0.1, 0.09 * v, 0.06), melhorou: (v) => toca(440, 1100, 0.22, "triangle", 0.11 * v), derrubou: (v) => nota([523, 659, 988], 0.12, 0.11 * v, 0.06), conta: (v) => toca(660, 660, 0.09, "triangle", 0.12 * v), vai: (v) => toca(990, 990, 0.3, "triangle", 0.14 * v),
};
export function barulho(nome, volume = 1) {
  if (estaMudo() || volume < 0.08 || !navigator.userActivation?.hasBeenActive && navigator.userActivation) return; const agora = performance.now(); if (agora - (ultimo[nome] ?? 0) < 45) return; ultimo[nome] = agora;
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); if (ctx.state === "running") SONS[nome]?.(Math.min(1, volume)); } catch { /* sem som */ }
}
export function calar() { ctx?.close().catch(() => {}); ctx = null; chiado = null; }
