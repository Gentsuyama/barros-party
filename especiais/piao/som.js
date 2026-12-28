// Os sons da Guerra de Piões, sintetizados na hora. Respeitam o botão de som do app.
import { estaMudo } from "../../comum/som.js?v=76cacd76d3";
let ctx = null, ruido = null; const ultimo = {};
function toca(f0, f1, dura, tipo, vol, atraso = 0) { const t = ctx.currentTime + atraso + 0.005, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.03); }
function chia(dura, vol, corte, tipo = "bandpass") { if (!ruido) { ruido = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const t = ctx.currentTime + 0.003, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; f.type = tipo; f.frequency.value = corte; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); s.connect(f).connect(g).connect(ctx.destination); s.start(t, Math.random() * 0.2); s.stop(t + dura); }
const SONS = {
  // A pancada: um estalo de madeira, um tinido e, se for forte, um tombo grave. x é a força, de 0 a 1.
  bate: (v, x) => { chia(0.05 + x * 0.05, 0.3 * v, 1700 + x * 1500); toca(520 + Math.random() * 160, 380, 0.07, "triangle", 0.16 * v); toca(1900 + Math.random() * 500, 1500, 0.1 + x * 0.2, "sine", 0.05 * v * (0.4 + x)); if (x > 0.3) toca(170, 48, 0.12 + x * 0.16, "sine", 0.34 * v * x); },
  vai: (v, x) => { chia(0.14, 0.07 * v, 700 + x * 900); toca(200 + x * 120, 420 + x * 320, 0.13, "sine", 0.08 * v); }, mola: (v) => { toca(190, 560, 0.2, "sine", 0.16 * v); toca(380, 900, 0.14, "triangle", 0.05 * v); },
  fieira: (v) => [660, 880, 1175].forEach((f, i) => toca(f, f * 1.02, 0.11, "triangle", 0.09 * v, i * 0.05)), cresceu: (v) => [392, 523, 659, 880].forEach((f, i) => toca(f, f, 0.14, "triangle", 0.11 * v, i * 0.06)),
  caiu: (v) => toca(640, 110, 0.5, "sine", 0.13 * v), parou: (v) => { for (let i = 0; i < 5; i++) toca(260 - i * 25, 180 - i * 20, 0.06, "triangle", 0.1 * v, i * (0.07 + i * 0.015)); }, volta: (v) => { toca(392, 392, 0.1, "triangle", 0.09 * v); toca(587, 587, 0.16, "triangle", 0.09 * v, 0.1); },
  anel: (v) => { toca(130, 45, 0.45, "sine", 0.22 * v); chia(0.35, 0.12 * v, 400, "lowpass"); }, alerta: (v) => { toca(740, 740, 0.09, "square", 0.03 * v); toca(740, 740, 0.09, "square", 0.03 * v, 0.16); }, fraco: (v) => toca(330, 250, 0.09, "triangle", 0.07 * v), conta: (v) => toca(660, 660, 0.09, "triangle", 0.12 * v), ja: (v) => toca(990, 990, 0.3, "triangle", 0.14 * v),
};
export function barulho(nome, volume = 1, x = 0.5) {
  if (estaMudo() || volume < 0.07 || !navigator.userActivation?.hasBeenActive && navigator.userActivation) return; const agora = performance.now(); if (agora - (ultimo[nome] ?? 0) < 45) return; ultimo[nome] = agora;
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); if (ctx.state === "running") SONS[nome]?.(Math.min(1, volume), x); } catch { /* sem som */ }
}
export function calar() { ctx?.close().catch(() => {}); ctx = null; ruido = null; }
