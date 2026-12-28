// Os sons do Lambança, feitos na hora: ploc, chuá, bolha. A base (saída com lado e distância) veio de web/especiais/esquadrao/som.js (ramo esquadrao).
import { estaMudo } from "../../comum/som.js?v=2917761bb5";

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
const aqui = (vol, f) => { const s = saida(null, vol); if (s) f(s, cx.currentTime); }, la = (lugar, vol, longe, f) => { const s = saida(lugar, vol, longe); if (s) f(s, cx.currentTime); }, r = (a, b) => a + Math.random() * (b - a);
let ultimoPloc = 0;
export const SOM = {
  usa(tipo, lugar) {
    la(lugar, lugar ? 0.35 : 0.3, 26, (s, t) => {
      if (tipo === "balao") { tom(s, t, 190, 420, 0.12, 0.8); chia(s, t, 0.08, 0.3, 900); } else if (tipo === "canudo") { chia(s, t, 0.28, 0.9, 2600, "bandpass", 0.7, 700); tom(s, t, 620, 180, 0.2, 0.5); } else if (tipo === "disco") { for (let q = 0; q < 3; q++) chia(s, t + q * 0.09, 0.08, 0.5, 1500 + q * 300, "bandpass", 2); }
      else if (tipo === "rolo" || tipo === "guarda" || tipo === "balde") { chia(s, t, 0.2, 0.8, 1200, "bandpass", 0.7, 420); tom(s, t, 260, 110, 0.12, 0.5); } else { chia(s, t, 0.07, 0.6, r(1100, 1700), "bandpass", 1.1, 600); tom(s, t, r(330, 440), 170, 0.06, 0.5); }
    });
  },
  ploc(lugar, grande) { const a = performance.now(); if (!grande && a - ultimoPloc < 70) return; ultimoPloc = a; la(lugar, grande ? 0.9 : 0.25, grande ? 34 : 16, (s, t) => { tom(s, t, r(180, 260), r(420, 620), 0.07, 0.8); if (grande) { chia(s, t, 0.3, 0.8, 900, "lowpass", 0.6, 200); tom(s, t + 0.03, 150, 55, 0.24, 0.9); } }); },
  mergulha() { aqui(0.35, (s, t) => { tom(s, t, 520, 160, 0.16, 0.7); chia(s, t, 0.18, 0.4, 700, "lowpass", 1, 250); }); }, sai() { aqui(0.25, (s, t) => tom(s, t, 200, 520, 0.12, 0.7)); }, pula() { aqui(0.22, (s, t) => tom(s, t, 260, 520, 0.12, 0.8, "triangle")); },
  seco() { aqui(0.3, (s, t) => { tom(s, t, 340, 260, 0.06, 0.6, "triangle"); tom(s, t + 0.08, 260, 200, 0.08, 0.6, "triangle"); }); }, levou() { aqui(0.5, (s, t) => { tom(s, t, 300, 120, 0.1, 0.8); chia(s, t, 0.09, 0.4, 800, "lowpass"); }); }, acertou() { aqui(0.28, (s, t) => tom(s, t, 820, 1040, 0.05, 0.6, "triangle")); }, molhou() { aqui(0.4, (s, t) => { tom(s, t, 660, 990, 0.09, 0.6, "triangle"); tom(s, t + 0.09, 990, 1320, 0.14, 0.6, "triangle"); }); },
  poca(lugar) { la(lugar, 0.8, 34, (s, t) => { for (let q = 0; q < 4; q++) tom(s, t + q * 0.05, 520 - q * 90, 180, 0.09, 0.6); chia(s, t, 0.35, 0.5, 700, "lowpass", 0.7, 180); }); }, volta() { aqui(0.4, (s, t) => [330, 440, 660].forEach((f, q) => tom(s, t + q * 0.07, f, f * 1.05, 0.12, 0.6, "triangle"))); },
  cheio() { aqui(0.4, (s, t) => [784, 988, 1319].forEach((f, q) => tom(s, t + q * 0.08, f, f, 0.2, 0.5, "triangle"))); }, especial(lugar) { la(lugar, 0.9, 50, (s, t) => { tom(s, t, 220, 880, 0.3, 0.7, "triangle"); chia(s, t, 0.45, 0.6, 500, "bandpass", 0.7, 2600); }); },
  avisa(bom) { aqui(0.45, (s, t) => (bom ? [523, 659, 784] : [392, 349, 294]).forEach((f, q) => tom(s, t + q * 0.12, f, f, 0.22, 0.6, "triangle"))); }, tique(alto) { aqui(0.4, (s, t) => tom(s, t, alto ? 1046 : 659, alto ? 1046 : 659, alto ? 0.4 : 0.12, 0.7, "triangle")); }, conta(k) { aqui(0.3, (s, t) => tom(s, t, 280 + k * 620, 300 + k * 660, 0.06, 0.7, "triangle")); },
};
