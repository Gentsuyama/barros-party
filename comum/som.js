// Sons e música sintetizados na hora: nada gravado, nada de terceiros.
import { gaveta, quemSimula } from "./gaveta.js?v=02de06fb7f";
let ctx, geral;
// No simulador só a TV faz som: dez telinhas tocando juntas ninguém aguenta. O botão de som de cada uma continua valendo.
let mudo = (localStorage.getItem(gaveta("bp-mudo")) ?? (quemSimula && quemSimula !== "tv" ? "1" : "0")) === "1";
function abrir() {
  if (!ctx) { ctx = new AudioContext(); geral = ctx.createGain(); geral.gain.value = mudo ? 0 : 0.5; geral.connect(ctx.destination); }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}
// O navegador só libera o som depois de um toque.
for (const e of ["pointerdown", "keydown"]) addEventListener(e, abrir, { passive: true });
/** O navegador ainda não deixou tocar: falta um toque nesta página. */
export const somPreso = () => !ctx || ctx.state !== "running";
export const estaMudo = () => mudo;
export function calarSom(v) { mudo = v; localStorage.setItem(gaveta("bp-mudo"), v ? "1" : "0"); if (geral) geral.gain.value = v ? 0 : 0.5; }

function nota(f, t, dura, tipo = "triangle", vol = 0.25, ate = f) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate !== f) o.frequency.exponentialRampToValueAtTime(ate, t + dura);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  o.connect(g).connect(geral); o.start(t); o.stop(t + dura + 0.02);
  return o;
}
let ruidoPronto;
function ruido(t, dura, vol = 0.2, corte = 3000, tipo = "highpass") {
  if (!ruidoPronto) { ruidoPronto = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = ruidoPronto.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = ruidoPronto; s.loop = true; f.type = tipo; f.frequency.value = corte;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  s.connect(f).connect(g).connect(geral); s.start(t); s.stop(t + dura);
  return s;
}
const SONS = {
  certo: (t) => [523, 659, 784].forEach((f, i) => nota(f, t + i * 0.09, 0.25)),
  errado: (t) => { nota(220, t, 0.25, "sawtooth", 0.15, 140); nota(150, t + 0.2, 0.35, "sawtooth", 0.15, 90); },
  tambor: (t) => { nota(150, t, 0.25, "sine", 0.7, 45); ruido(t, 0.05, 0.15, 1500); },
  tique: (t) => nota(980, t, 0.07, "square", 0.08),
  fim: (t) => [392, 523, 659, 784, 1047].forEach((f, i) => nota(f, t + i * 0.12, i === 4 ? 0.8 : 0.25)),
  bolinhas: (t) => { for (let i = 0; i < 7; i++) ruido(t + Math.random() * 0.3, 0.03, 0.1 + Math.random() * 0.12, 1800 + Math.random() * 2600, "bandpass"); }, // bolas batendo dentro do globo
  noite: (t) => [330, 262, 220].forEach((f, i) => nota(f, t + i * 0.35, 0.9, "sine", 0.25)),
  dia: (t) => [392, 494, 587, 784].forEach((f, i) => nota(f, t + i * 0.12, 0.4, "triangle", 0.2)),
  aplauso: (t) => { for (let i = 0; i < 28; i++) ruido(t + Math.random() * 1.6, 0.06, 0.12, 1200, "bandpass"); },
  susto: (t) => { nota(90, t, 0.8, "sawtooth", 0.3, 45); nota(740, t, 0.5, "square", 0.12, 180); ruido(t, 0.3, 0.2, 800); },
};
export function som(nome, volume = 1) {
  const s = SONS[String(nome).split(":")[0]];
  if (!s) return;
  abrir();
  if (ctx.state !== "running") return; // ainda sem toque na página
  if (volume === 1) return s(ctx.currentTime + 0.01);
  // As notas saem por "geral": troca por uma saída mais baixa ou mais alta só para este som.
  const saida = geral, g = ctx.createGain();
  g.gain.value = Math.max(0, Math.min(2, volume)); g.connect(saida); geral = g;
  try { s(ctx.currentTime + 0.01); } finally { geral = saida; }
}

// Música: baixo, palmas e uma melodia em escala pentatônica, sorteada pela semente.
let laco = null;
export const musica = {
  tocar(bpm = 120, semente = 1) {
    this.parar();
    abrir();
    let s = semente >>> 0 || 1;
    const sorte = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const escala = [0, 2, 4, 7, 9, 12, 14, 16], raiz = 220 * 2 ** (Math.floor(sorte() * 5) / 12);
    const acordes = [[0, 5, 7, 5], [0, 9, 5, 7], [0, 7, 9, 5]][Math.floor(sorte() * 3)];
    const melodia = Array.from({ length: 32 }, () => (sorte() < 0.62 ? escala[Math.floor(sorte() * 8)] : null));
    const meio = 30 / bpm, vivos = new Set();
    let passo = 0, prox = ctx.currentTime + 0.05;
    const guarda = (o) => { vivos.add(o); o.onended = () => vivos.delete(o); };
    const agenda = () => {
      while (prox < ctx.currentTime + 0.2) {
        const a = acordes[Math.floor(passo / 8) % 4], n = melodia[passo % 32];
        if (passo % 2 === 0) guarda(nota(120, prox, 0.16, "sine", 0.5, 45));
        if (passo % 4 === 2) guarda(ruido(prox, 0.1, 0.18, 1800, "bandpass"));
        guarda(ruido(prox, 0.03, 0.06, 7000));
        if (passo % 2 === 1 || passo % 8 === 0) guarda(nota((raiz / 2) * 2 ** (a / 12), prox, meio * 0.9, "triangle", 0.3));
        if (n !== null) guarda(nota(raiz * 2 * 2 ** ((n + (a === 5 ? 5 : a === 7 ? -5 : 0)) / 12), prox, meio * 0.9, "square", 0.07));
        passo++; prox += meio;
      }
    };
    agenda();
    laco = { relogio: setInterval(agenda, 60), vivos };
  },
  parar() {
    if (!laco) return;
    clearInterval(laco.relogio);
    for (const o of laco.vivos) try { o.stop(); } catch { /* já parou */ }
    laco = null;
  },
};
