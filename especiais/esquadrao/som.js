// Os sons do jogo, feitos na hora: tiro de cada arma, passo, recarga, estouro. Com lado e distância.
import { estaMudo } from "../../comum/som.js?v=f77ef1637f";
import { ARMAS } from "./armas.js?v=f77ef1637f";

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
// [grave, corpo do estalo, brilho, duração, volume]: cada arma com a sua voz.
const VOZ = { 1: [210, 1700, 5200, 0.12, 0.6], 2: [240, 2100, 6000, 0.09, 0.5], 3: [120, 900, 3600, 0.26, 1], 4: [270, 2400, 6800, 0.08, 0.5], 5: [200, 1700, 5000, 0.1, 0.6], 6: [300, 2700, 7200, 0.075, 0.5], 7: [85, 620, 2600, 0.32, 1.05], 8: [105, 800, 3000, 0.22, 0.9], 9: [170, 1500, 4600, 0.13, 0.75], 10: [190, 1250, 3000, 0.11, 0.55], 11: [130, 1150, 4200, 0.17, 0.95], 12: [150, 1350, 4400, 0.13, 0.85], 13: [140, 1600, 5600, 0.3, 0.85], 14: [70, 700, 3800, 0.6, 1.2] };
export const SOM = {
  tiro(arma, lugar) { const v = VOZ[arma], s = v && saida(lugar, v[4], 80); if (!s) return; const t = cx.currentTime; tom(s, t, v[0] * 1.6, v[0] * 0.45, v[3] * 0.9, 0.9, "triangle"); chia(s, t, v[3], 0.95, v[1], "bandpass", 0.6, v[1] * 0.4); chia(s, t, v[3] * 0.35, 0.5, v[2], "highpass"); if (v[3] > 0.25) chia(s, t + 0.03, v[3] * 1.8, 0.25, 420, "lowpass"); },
  seco() { const s = saida(null, 0.4); if (s) tom(s, cx.currentTime, 1500, 900, 0.03, 0.4, "square"); },
  passo(lugar, meu) { const s = saida(lugar, meu ? 0.16 : 0.75, 20); if (!s) return; const t = cx.currentTime; tom(s, t, 130 + Math.random() * 40, 60, 0.07, 0.7); chia(s, t, 0.06, 0.25, 700 + Math.random() * 500); },
  recarrega(arma, parte) { const s = saida(null, 0.4); if (!s) return; const t = cx.currentTime; if (parte === 0) { chia(s, t, 0.05, 0.5, 2200); tom(s, t, 420, 260, 0.05, 0.4, "square"); } else { tom(s, t, 300, 520, 0.04, 0.5, "square"); chia(s, t + 0.05, 0.05, 0.6, 3000); } void ARMAS[arma]; },
  troca() { const s = saida(null, 0.25); if (s) chia(s, cx.currentTime, 0.09, 0.5, 1600, "bandpass", 1, 3200); },
  golpe(lugar) { const s = saida(lugar, 0.5, 18); if (s) chia(s, cx.currentTime, 0.16, 0.7, 900, "bandpass", 1.2, 2600); },
  acerto(cabeca, saiu) { const s = saida(null, 0.5); if (!s) return; const t = cx.currentTime; tom(s, t, cabeca ? 1500 : 900, cabeca ? 2100 : 700, 0.07, 0.6, "triangle"); if (saiu) { tom(s, t + 0.07, 780, 1170, 0.1, 0.6, "triangle"); tom(s, t + 0.15, 1170, 1560, 0.14, 0.5, "triangle"); } },
  levou() { const s = saida(null, 0.6); if (!s) return; const t = cx.currentTime; tom(s, t, 180, 70, 0.14, 0.9); chia(s, t, 0.08, 0.4, 500, "lowpass"); },
  ploc(lugar) { const s = saida(lugar, 0.9, 40); if (!s) return; const t = cx.currentTime; tom(s, t, 240, 720, 0.09, 0.8); tom(s, t + 0.08, 520, 130, 0.16, 0.6); },
  estouro(tipo, lugar) { const s = saida(lugar, tipo === 19 ? 2.4 : tipo === 15 ? 1.6 : 0.9, 120); if (!s) return; const t = cx.currentTime; if (tipo === 16) return chia(s, t, 1.2, 0.5, 2600, "highpass"); if (tipo === 18) { chia(s, t, 0.9, 0.7, 700, "bandpass", 0.5, 300); return; } if (tipo === 17) { chia(s, t, 0.22, 1, 3200, "highpass"); tom(s, t, 2600, 2400, 1.1, 0.14); return; } const d = tipo === 19 ? 2 : 0.7; tom(s, t, 120, 28, d, 1.1); chia(s, t, d, 1, 900, "lowpass", 0.5, 120); },
  bipe(lugar, agudo) { const s = saida(lugar, 0.6, 45); if (s) tom(s, cx.currentTime, agudo ? 1900 : 1350, agudo ? 1900 : 1350, 0.07, 0.6, "square"); },
  avisa(bom) { const s = saida(null, 0.4); if (!s) return; const t = cx.currentTime; for (const [i, f] of (bom ? [523, 659, 784] : [392, 330, 262]).entries()) tom(s, t + i * 0.12, f, f, 0.22, 0.6, "triangle"); },
  moeda() { const s = saida(null, 0.3); if (!s) return; const t = cx.currentTime; tom(s, t, 1050, 1050, 0.06, 0.5, "square"); tom(s, t + 0.06, 1400, 1400, 0.1, 0.4, "square"); },
};
