// Sons feitos na hora: chute, apito, trave, rede e a torcida, que é um ruído que cresce e baixa com o jogo. O jeito de ligar veio do ramo esquadrao.
import { estaMudo } from "../../comum/som.js?v=4dcc2e86f7";
let cx = null, geral, ruido, torcida = null;
export function abrirSom() {
  try { if (!cx) { cx = new AudioContext(); const p = cx.createDynamicsCompressor(); geral = cx.createGain(); geral.gain.value = 0.5; geral.connect(p).connect(cx.destination); ruido = cx.createBuffer(1, cx.sampleRate * 2, cx.sampleRate); const d = ruido.getChannelData(0); let a = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = a * 0.96 + w * 0.12; d[i] = a * 0.7 + w * 0.3; }
    const s = cx.createBufferSource(), f = cx.createBiquadFilter(), g = cx.createGain(); s.buffer = ruido; s.loop = true; f.type = "bandpass"; f.frequency.value = 520; f.Q.value = 0.45; g.gain.value = 0; s.connect(f).connect(g).connect(geral); s.start(); torcida = { g, f }; }
    if (cx.state === "suspended") cx.resume().catch(() => {}); } catch { cx = null; }
}
export function fecharSom() { cx?.close().catch(() => {}); cx = null; torcida = null; }
const pode = () => cx && cx.state === "running" && !estaMudo();
/** O volume da torcida, de 0 a 1. */
export function animar(v) { if (!torcida) return; const q = estaMudo() ? 0 : 0.03 + v * 0.25; torcida.g.gain.setTargetAtTime(q, cx.currentTime, 0.35); torcida.f.frequency.setTargetAtTime(430 + v * 520, cx.currentTime, 0.4); }
function tom(f0, f1, dura, vol, tipo = "sine", em = 0) { const t = cx.currentTime + em, o = cx.createOscillator(), g = cx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dura); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0006, t + dura); o.connect(g).connect(geral); o.start(t); o.stop(t + dura + 0.02); }
function chia(corte, dura, vol, tipo = "bandpass", em = 0, sobe = 0.004) { const t = cx.currentTime + em, s = cx.createBufferSource(), f = cx.createBiquadFilter(), g = cx.createGain(); s.buffer = ruido; s.loop = true; f.type = tipo; f.frequency.value = corte; f.Q.value = 0.7; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + sobe); g.gain.exponentialRampToValueAtTime(0.0006, t + dura); s.connect(f).connect(g).connect(geral); s.start(t, Math.random()); s.stop(t + dura + 0.02); }
const apito = (n, l) => { for (let i = 0; i < n; i++) { const em = i * 0.26, d = i === n - 1 ? l : 0.16; tom(2350, 2300, d, 0.16, "square", em); tom(2480, 2440, d, 0.12, "square", em); chia(3200, d, 0.12, "bandpass", em); } };
export const SOM = Object.fromEntries(Object.entries({
  passe: () => { tom(190, 90, 0.09, 0.35); chia(1200, 0.05, 0.18); }, chute: (p = 0.5) => { tom(170, 55, 0.16, 0.6 + p * 0.3); chia(900, 0.09, 0.45); }, cabeca: () => { tom(260, 150, 0.08, 0.35, "triangle"); }, domina: () => tom(140, 90, 0.06, 0.18), dividida: () => { chia(700, 0.12, 0.3); tom(120, 60, 0.1, 0.3); }, trave: () => { tom(620, 600, 0.6, 0.4, "triangle"); tom(1240, 1210, 0.35, 0.16); }, rede: () => chia(2600, 0.35, 0.28, "highpass"), luva: () => { chia(600, 0.1, 0.5); tom(110, 70, 0.1, 0.35); },
  apito1: () => apito(1, 0.35), apito2: () => apito(2, 0.5), apito3: () => apito(3, 0.9), quase: () => chia(520, 1.2, 0.5, "bandpass", 0, 0.25), gol: () => { chia(700, 3.2, 0.95, "bandpass", 0, 0.12); chia(1500, 2.4, 0.35, "bandpass", 0.05, 0.2); [392, 523, 659, 784].forEach((f, i) => tom(f, f, 0.24, 0.2, "sawtooth", 0.1 + i * 0.13)); }, bumbo: () => tom(95, 48, 0.22, 0.3), botao: () => tom(700, 900, 0.05, 0.08),
}).map(([k, f]) => [k, (...a) => { if (pode()) f(...a); }]));
