// Os sons, feitos na hora, com lado e distância. A saída e as duas vozes (chiado e tom) vieram de esquadrao/som.js (ramo esquadrao, 20baeb1).
import { estaMudo } from "../../comum/som.js?v=02de06fb7f";

let cx = null, mestre, branco, vivos = 0;
export function abrirSom() { try { if (!cx) { cx = new AudioContext(); mestre = cx.createDynamicsCompressor(); const g = cx.createGain(); g.gain.value = 0.55; mestre.connect(g).connect(cx.destination); branco = cx.createBuffer(1, cx.sampleRate, cx.sampleRate); const d = branco.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (cx.state === "suspended") cx.resume().catch(() => {}); } catch { cx = null; } }
export function fecharSom() { cx?.close().catch(() => {}); cx = null; vivos = 0; }
let ouvido = { x: 0, z: 0, yaw: 0 };
export const ouvirDe = (x, z, yaw) => { ouvido = { x, z, yaw }; };
/** A saída deste som: mais baixo e abafado de longe, e do lado certo. Sem lugar = aqui mesmo. */
function saida(lugar, vol, longe = 60) {
  if (!cx || cx.state !== "running" || estaMudo() || vivos > 26) return null; let pan = 0, abafa = 18000;
  if (lugar) { const dx = lugar[0] - ouvido.x, dz = lugar[1] - ouvido.z, d = Math.hypot(dx, dz); if (d > longe) return null; vol *= Math.min(1, 6 / (4 + d)) * (1 - d / longe) ** 0.4; pan = d < 0.5 ? 0 : ((dx * Math.cos(ouvido.yaw) - dz * Math.sin(ouvido.yaw)) / d) * 0.8; abafa = 16000 / (1 + d / 12); }
  const g = cx.createGain(); g.gain.value = vol; const f = cx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = abafa; const p = cx.createStereoPanner?.(); if (p) { p.pan.value = pan; g.connect(f).connect(p).connect(mestre); } else g.connect(f).connect(mestre); return g;
}
const conta = (o) => { vivos++; o.onended = () => { vivos--; }; };
function chia(s, t, dura, vol, corte, tipo = "bandpass", q = 0.8, ate = corte) { const b = cx.createBufferSource(), f = cx.createBiquadFilter(), g = cx.createGain(); b.buffer = branco; b.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(corte, t); if (ate !== corte) f.frequency.exponentialRampToValueAtTime(ate, t + dura); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dura); b.connect(f).connect(g).connect(s); b.start(t, Math.random()); b.stop(t + dura); conta(b); }
function tom(s, t, f0, f1, dura, vol, tipo = "sine") { const o = cx.createOscillator(), g = cx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dura); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dura); o.connect(g).connect(s); o.start(t); o.stop(t + dura); conta(o); }
// [começo, fim, duração, volume, forma, chiado (corte ou 0)]: a voz de cada arma.
const VOZ = [[620, 240, 0.09, 0.5, "triangle", 0], [900, 500, 0.06, 0.22, "sine", 2600], [260, 90, 0.16, 0.8, "square", 1500], [340, 150, 0.09, 0.45, "sawtooth", 900], [150, 60, 0.14, 0.8, "sine", 500], [420, 980, 0.14, 0.45, "sine", 0], [500, 760, 0.2, 0.4, "triangle", 1800], [1300, 260, 0.2, 0.6, "triangle", 3000], [200, 230, 0.12, 0.2, "sawtooth", 1200], [720, 420, 0.05, 0.32, "square", 0], [1500, 1900, 0.1, 0.22, "sine", 5200], [130, 45, 0.3, 1, "sine", 700], [700, 1700, 0.18, 0.4, "sawtooth", 0], [300, 60, 0.45, 1, "sawtooth", 900], [300, 200, 0.2, 0.25, "sine", 1000]];
let ultPloc = 0;
export const SOM = {
  tiro(a, lugar) { const v = VOZ[a], s = saida(lugar, lugar ? v[3] * 0.45 : v[3] * 0.7, 40); if (!s) return; const t = cx.currentTime; tom(s, t, v[0], v[1], v[2], 0.8, v[4]); if (v[5]) chia(s, t, v[2] * 0.9, 0.5, v[5]); },
  ploc(lugar, grande) { const agora = cx?.currentTime ?? 0; if (!grande && agora - ultPloc < 0.045) return; ultPloc = agora; const s = saida(lugar, grande ? 1.2 : 0.55, 45); if (!s) return; const t = cx.currentTime, k = 0.8 + Math.random() * 0.5; tom(s, t, 260 * k, 820 * k, 0.08, 0.8); tom(s, t + 0.07, 540 * k, 140, 0.13, 0.5); if (grande) for (const [i, f] of [523, 659, 784, 1046].entries()) tom(s, t + 0.15 + i * 0.09, f, f, 0.2, 0.5, "triangle"); },
  estouro(lugar) { const s = saida(lugar, 0.9, 60); if (!s) return; const t = cx.currentTime; tom(s, t, 140, 36, 0.4, 1); chia(s, t, 0.35, 0.7, 900, "lowpass", 0.5, 160); },
  levou() { const s = saida(null, 0.5); if (!s) return; tom(s, cx.currentTime, 220, 90, 0.13, 0.8, "triangle"); },
  bolo() { const s = saida(null, 0.7); if (!s) return; const t = cx.currentTime; for (const d of [0, 0.13]) tom(s, t + d, 330, 250, 0.1, 0.6, "square"); },
  monta() { const s = saida(null, 0.5); if (!s) return; const t = cx.currentTime; tom(s, t, 240, 420, 0.08, 0.6, "triangle"); tom(s, t + 0.08, 480, 640, 0.1, 0.6, "triangle"); },
  nao() { const s = saida(null, 0.4); if (s) tom(s, cx.currentTime, 190, 150, 0.16, 0.6, "square"); },
  moeda() { const s = saida(null, 0.3); if (!s) return; const t = cx.currentTime; tom(s, t, 1050, 1050, 0.06, 0.5, "square"); tom(s, t + 0.06, 1400, 1400, 0.1, 0.4, "square"); },
  recarrega(fim) { const s = saida(null, 0.35); if (s) tom(s, cx.currentTime, fim ? 420 : 320, fim ? 640 : 220, 0.07, 0.5, "triangle"); },
  habil() { const s = saida(null, 0.6); if (!s) return; const t = cx.currentTime; for (const [i, f] of [392, 587, 880].entries()) tom(s, t + i * 0.06, f, f * 1.2, 0.18, 0.5, "triangle"); },
  avisa(bom) { const s = saida(null, 0.45); if (!s) return; const t = cx.currentTime; for (const [i, f] of (bom ? [523, 659, 784] : [392, 330, 262]).entries()) tom(s, t + i * 0.12, f, f, 0.22, 0.6, "triangle"); },
  onda() { const s = saida(null, 0.6); if (!s) return; const t = cx.currentTime; for (const [i, f] of [262, 262, 392].entries()) { tom(s, t + i * 0.18, f, f, 0.24, 0.6, "sawtooth"); tom(s, t + i * 0.18, 90, 50, 0.14, 0.9); } },
};
