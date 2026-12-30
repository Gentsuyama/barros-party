// Os sons do lago, sintetizados na hora: cada patinho que entra na fila canta uma nota mais alta. Respeitam o botão de som do app.
import { estaMudo } from "../../comum/som.js?v=f77ef1637f";
let ctx = null, chuva = null; const ultimo = {}, ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // sem nota que briga com outra
const nota = (n, base = 880) => base * Math.pow(2, ESCALA[Math.min(n, ESCALA.length - 1)] / 12);
function toca(f0, f1, dura, tipo, vol, atraso = 0, meio = null) { const t = ctx.currentTime + atraso + 0.005, o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); if (meio) o.frequency.exponentialRampToValueAtTime(meio, t + dura * 0.35); o.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dura + 0.03); }
function ruido() { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function agua(vol, dura, f0, f1) { const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = agua.b?.ctx === ctx ? agua.b.b : (agua.b = { ctx, b: ruido() }).b; f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); s.connect(f).connect(g).connect(ctx.destination); s.start(t, Math.random()); s.stop(t + dura); }
const piu = (f, v, a = 0) => { toca(f, f * 1.08, 0.09, "sine", 0.1 * v, a, f * 1.35); };
const SONS = {
  junta: (v, n) => { const f = nota((n - 1) % 11, 740); piu(f, v); piu(f * 1.12, v * 0.7, 0.09); }, chama: (v) => piu(1250 + Math.random() * 350, v * 0.35), nasceu: (v) => { toca(500, 900, 0.05, "triangle", 0.06 * v); piu(1500, v * 0.5, 0.08); },
  qua: (v) => { for (const a of [0, 0.15]) { toca(430, 250, 0.13, "sawtooth", 0.055 * v, a, 520); toca(860, 500, 0.12, "square", 0.018 * v, a, 1040); } }, ninho: (v, n) => { const f = nota((n - 1) % 11, 523); toca(f, f, 0.16, "triangle", 0.11 * v); toca(f * 2, f * 2, 0.1, "sine", 0.05 * v, 0.03); },
  cresce: (v) => [523, 659, 784, 1047].forEach((f, i) => toca(f, f, 0.24, "triangle", 0.1 * v, i * 0.09)), susto: (v) => { for (let i = 0; i < 4; i++) piu(1500 + (i % 2) * 300, v * 0.8, i * 0.07); agua(0.12 * v, 0.3, 900, 300); }, olho: (v) => toca(300, 380, 0.14, "sine", 0.12 * v), bocejo: (v) => { toca(190, 90, 0.8, "sawtooth", 0.035 * v, 0, 260); toca(190, 90, 0.8, "sine", 0.12 * v, 0, 260); },
  sombra: (v) => { toca(1100, 760, 0.22, "triangle", 0.06 * v, 0, 1350); toca(1000, 700, 0.26, "triangle", 0.05 * v, 0.24, 1250); }, desceu: (v) => { agua(0.18 * v, 0.35, 1400, 300); }, espantou: (v) => { toca(1200, 1700, 0.18, "triangle", 0.07 * v); piu(1300, v, 0.15); }, gira: (v) => agua(0.07 * v, 0.9, 300, 700), rodou: (v) => { toca(300, 700, 0.5, "sine", 0.1 * v, 0, 220); agua(0.12 * v, 0.5, 500, 900); }, onda: (v) => agua(0.12 * v, 1.1, 250, 900),
  conta: (v) => toca(660, 660, 0.09, "triangle", 0.12 * v), vai: (v) => { toca(990, 990, 0.3, "triangle", 0.13 * v); }, plim: (v) => toca(1568, 1568, 0.3, "sine", 0.08 * v), festa: (v) => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { toca(f, f, 0.2, "triangle", 0.11 * v, i * 0.13); toca(f / 2, f / 2, 0.2, "sine", 0.07 * v, i * 0.13); }), grilo: (v) => { for (let i = 0; i < 3; i++) toca(4200, 4200, 0.035, "sine", 0.018 * v, i * 0.06); },
};
const pode = () => !estaMudo() && !(navigator.userActivation && !navigator.userActivation.hasBeenActive);
export function barulho(nome, volume = 1, n = 1) {
  if (volume < 0.06 || !pode()) return; const agora = performance.now(); if (agora - (ultimo[nome] ?? 0) < 45) return; ultimo[nome] = agora;
  try { ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume().catch(() => {}); if (ctx.state === "running") SONS[nome]?.(Math.min(1, volume), n); } catch { /* sem som */ }
}
/** Chuvinha de fundo, baixinha. Chamada de vez em quando: acompanha o botão de som. */
export function chover(liga) {
  const quer = liga && pode() && ctx?.state === "running"; if (quer === !!chuva) return; if (!quer) { try { chuva.stop(); } catch { /* já parou */ } chuva = null; return; }
  try { chuva = ctx.createBufferSource(); chuva.buffer = ruido(); chuva.loop = true; const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "lowpass"; f.frequency.value = 1500; g.gain.value = 0.018; chuva.connect(f).connect(g).connect(ctx.destination); chuva.start(); } catch { chuva = null; }
}
export function calar() { chuva = null; ctx?.close().catch(() => {}); ctx = null; }
