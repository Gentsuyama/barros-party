// Os sons, feitos na hora: a massinha, os passos, o farejador e os oito barulhos engraçados de quem se esconde. A base (saída com lado e distância) vem de esquadrao/som.js.
import { estaMudo } from "../../comum/som.js?v=e68027fb61";

let cx = null, mestre, branco, vivos = 0;
export function abrirSom() { try { if (!cx) { cx = new AudioContext(); mestre = cx.createDynamicsCompressor(); const g = cx.createGain(); g.gain.value = .5; mestre.connect(g).connect(cx.destination); branco = cx.createBuffer(1, cx.sampleRate, cx.sampleRate); const d = branco.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (cx.state === "suspended") cx.resume().catch(() => {}); } catch { cx = null; } }
export function fecharSom() { cx?.close().catch(() => {}); cx = null; vivos = 0; }
function saida(vol, lado = 0, abafa = 18000) { if (!cx || cx.state !== "running" || estaMudo() || vivos > 24) return null; const g = cx.createGain(), f = cx.createBiquadFilter(), p = cx.createStereoPanner?.(); g.gain.value = vol; f.type = "lowpass"; f.frequency.value = abafa; if (p) { p.pan.value = lado; g.connect(f).connect(p).connect(mestre); } else g.connect(f).connect(mestre); return g; }
const conta = (o) => { vivos++; o.onended = () => { vivos--; }; };
function chia(s, t, dura, vol, corte, ate = corte, q = .8) { const b = cx.createBufferSource(), f = cx.createBiquadFilter(), g = cx.createGain(); b.buffer = branco; b.loop = true; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(corte, t); f.frequency.exponentialRampToValueAtTime(ate, t + dura); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dura); b.connect(f).connect(g).connect(s); b.start(t, Math.random()); b.stop(t + dura); conta(b); }
function tom(s, t, f0, f1, dura, vol, tipo = "sine") { const o = cx.createOscillator(), g = cx.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dura); g.gain.setValueAtTime(.0008, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + dura); o.connect(g).connect(s); o.start(t); o.stop(t + dura); conta(o); }
/** Os barulhos engraçados: assobio, soluço, mola, pato, bolha, risadinha, buzina, miado. */
export const NOMES_SOM = ["um assobio", "um soluço", "uma mola", "um quá", "uma bolha", "uma risadinha", "uma buzina", "um miado"];
const GRACA = [
  (s, t) => { tom(s, t, 900, 1700, .22, .5); tom(s, t + .26, 1700, 1100, .32, .5); }, (s, t) => { tom(s, t, 260, 620, .09, .8, "triangle"); tom(s, t + .32, 280, 700, .08, .7, "triangle"); }, (s, t) => { for (let i = 0; i < 6; i++) tom(s, t + i * .07, 200 + (i % 2) * 260 + i * 30, 320, .07, .5, "triangle"); }, (s, t) => { for (const a of [0, .2]) { tom(s, t + a, 330, 210, .15, .35, "sawtooth"); chia(s, t + a, .12, .3, 900, 500, 3); } },
  (s, t) => { for (let i = 0; i < 4; i++) tom(s, t + i * .1, 300 + i * 90, 700 + i * 160, .08, .55); }, (s, t) => { for (let i = 0; i < 5; i++) tom(s, t + i * .11, 720 - i * 45, 520 - i * 30, .08, .5, "triangle"); }, (s, t) => { tom(s, t, 392, 385, .16, .3, "square"); tom(s, t + .2, 494, 480, .24, .3, "square"); }, (s, t) => { tom(s, t, 520, 900, .16, .45, "triangle"); tom(s, t + .15, 900, 460, .32, .45, "triangle"); },
];
export const SOM = {
  graca(qual, lado, faixa) { const s = saida([1, .75, .5, .3][faixa], lado, [18000, 7000, 3500, 1800][faixa]); if (s) GRACA[qual % 8](s, cx.currentTime); },
  tiro(longe = 0, lado = 0) { const s = saida(.5 / (1 + longe * .2), lado); if (s) { const t = cx.currentTime; tom(s, t, 240, 70, .13, .8, "triangle"); chia(s, t, .09, .5, 1400, 500); } },
  plaft(longe = 0, lado = 0) { const s = saida(.45 / (1 + longe * .15), lado); if (s) { const t = cx.currentTime; chia(s, t, .13, .8, 700, 220, 1.2); tom(s, t, 160, 60, .1, .6); } },
  passo(longe = 0) { const s = saida(.12 / (1 + longe * .3)); if (s) tom(s, cx.currentTime, 130 + Math.random() * 40, 60, .07, .7); },
  vira() { const s = saida(.5); if (s) { const t = cx.currentTime; chia(s, t, .16, .5, 500, 2400); tom(s, t, 260, 780, .15, .5, "triangle"); } },
  trava() { const s = saida(.45); if (s) { const t = cx.currentTime; tom(s, t, 520, 500, .05, .5, "triangle"); tom(s, t + .07, 780, 760, .07, .5, "triangle"); } },
  nao() { const s = saida(.4); if (s) { const t = cx.currentTime; tom(s, t, 260, 200, .1, .4, "square"); tom(s, t + .12, 200, 150, .14, .4, "square"); } },
  achou(lado = 0) { const s = saida(.6, lado); if (s) { const t = cx.currentTime; [523, 659, 784, 1047].forEach((f, i) => tom(s, t + i * .08, f, f, .16, .5, "triangle")); chia(s, t, .25, .5, 600, 2600); } },
  achado() { const s = saida(.6); if (s) { const t = cx.currentTime; [523, 440, 370, 294].forEach((f, i) => tom(s, t + i * .1, f, f * .96, .16, .5, "triangle")); } },
  fareja(v) { const s = saida(.5); if (s) { const t = cx.currentTime; for (let i = 0; i <= v; i++) { chia(s, t + i * .13, .07, .5, 1800, 2600); tom(s, t + .02 + i * .13, 400 + v * 160, 420 + v * 170, .08, .4); } } },
  aviso(bom = true) { const s = saida(.45); if (s) { const t = cx.currentTime; (bom ? [523, 784] : [440, 330]).forEach((f, i) => tom(s, t + i * .13, f, f, .2, .5, "triangle")); } },
  tique() { const s = saida(.3); if (s) tom(s, cx.currentTime, 900, 880, .05, .5, "triangle"); },
  puf() { const s = saida(.5); if (s) chia(s, cx.currentTime, .35, .7, 900, 200); },
};
