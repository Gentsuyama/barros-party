// Gente de mentira para testar sem câmera (?simular=1). Sai no mesmo formato cru do MediaPipe, com tremor de leitura,
// e passa pelo mesmo caminho da câmera de verdade.
import { esqueleto } from "./medidas.js?v=e68027fb61";

export const PARADO = [-10, -6, 10, 6, -3, -3, 3, 3];
const sino = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.random() * 6.2832);

/** `perto`: como quem senta na frente do notebook, só cabeça, ombros e braços aparecem.
 *  `intruso`: gente de mentira atrapalha o jogo: um adulto passa na frente e, quando o jogador 1 some, para na marca dele.
 *  `pista(m, t)` diz o que a pessoa da marca m faz: { angs, dx, dy, inclina } ou { formas, tomba }; null = saiu da câmera. */
export function abrirSimulado({ detector, n, aoLer, pista, perto = false, tremor = 1, intruso = null }) {
  const aspecto = 16 / 9, atual = [], roupa = (k) => [Array.from({ length: 11 }, (_, i) => (i === k ? 1 : 0)), null];
  let comeco;
  const relogio = setInterval(() => {
    const t = performance.now(), pessoas = [], volta = intruso?.() ? (t - (comeco ??= t)) % 16000 : -1;
    for (let m = 0; m < n; m++) {
      const p = pista(m, t);
      if (!p || (m === 0 && volta > 8500 && volta < 13000)) continue;
      const cx = ((m + 0.5) / n) * aspecto, tam = (perto ? Math.min(0.55, 0.75 / n) : Math.min(0.2, 0.36 / n + 0.06)) * (m % 2 ? 0.8 : 1); // criança e adulto
      if (detector === "corpo") {
        // Corpo de gente não pula de pose: chega nela aos poucos.
        const alvo = [...(p.angs ?? PARADO), p.dx ?? 0, p.dy ?? 0];
        const a = (atual[m] ??= alvo);
        alvo.forEach((v, i) => { a[i] += (i < 8 ? ((v - a[i] + 540) % 360) - 180 : v - a[i]) * (p.rapido ? 0.6 : 0.3); });
        const c = esqueleto(a, { x: cx + a[8] * tam, y: (perto ? 0.55 + tam : 0.52) + a[9] * tam, t: tam, inclina: p.inclina ?? 0 });
        for (const [k, sobe] of Object.entries(p.sobe ?? {})) c[k].y -= sobe * tam;
        pessoas.push({ cor: roupa(m * 2), pontos: c.map((q, k) => ({ x: 1 - (q.x + sino() * 0.012 * tam * tremor) / aspecto, y: q.y + sino() * 0.012 * tam * tremor, z: 0, visibility: perto && k > 22 ? 0.1 : 0.98 })) });
      } else {
        const f = (atual[m] ??= { tomba: 0 }), formas = { mouthSmileLeft: 0.04, mouthSmileRight: 0.04, browDownLeft: 0.08, browDownRight: 0.08, eyeBlinkLeft: 0.06, eyeBlinkRight: 0.06, jawOpen: 0.02, ...p.formas };
        f.tomba += ((p.tomba ?? 0) - f.tomba) * 0.3;
        for (const k of new Set([...Object.keys(formas), ...Object.keys(f)])) if (k !== "tomba") f[k] = Math.max(0, (f[k] ?? 0) + ((formas[k] ?? 0) - (f[k] ?? 0)) * 0.35 + sino() * 0.008);
        const r = tam * 0.8, g = (f.tomba * 25 * Math.PI) / 180;
        const ponto = (dx, dy) => ({ x: 1 - (cx + (dx * Math.cos(g) - dy * Math.sin(g)) * r) / aspecto, y: 0.5 + (dx * Math.sin(g) + dy * Math.cos(g)) * r });
        const { tomba, ...so } = f;
        pessoas.push({ cor: roupa(m * 2), formas: so, pontos: { 1: ponto(0, 0.1), 10: ponto(0, -1), 152: ponto(0, 1), 263: ponto(-0.5, -0.2), 33: ponto(0.5, -0.2) } });
      }
    }
    if (volta >= 0 && detector === "corpo") {
      // De 2 a 6 s atravessa a sala; de 9 a 12,5 s fica parado na marca do jogador 1, que saiu.
      const x = volta > 2000 && volta < 6000 ? ((volta - 2000) / 4000) * aspecto : volta > 9000 && volta < 12500 ? (0.5 / n) * aspecto : null, tam = 0.23;
      if (x !== null) pessoas.push({ intruso: true, cor: roupa(9), pontos: esqueleto(PARADO, { x, y: 0.55, t: tam }).map((q) => ({ x: 1 - (q.x + sino() * 0.012 * tam) / aspecto, y: q.y + sino() * 0.012 * tam, z: 0, visibility: 0.98 })) });
    }
    aoLer({ t, aspecto, pessoas });
  }, 40);
  return { fechar: () => clearInterval(relogio), pronto: Promise.resolve("simulado") };
}

/** Canais da careta -> números do MediaPipe, para a simulação imitar o alvo. */
export function formasDe(alvo, forca = 1) {
  const f = {}, v = (k) => (alvo[k] ?? 0) * forca;
  if (alvo.boca) f.jawOpen = v("boca");
  if (alvo.sorriso) f.mouthSmileLeft = f.mouthSmileRight = v("sorriso");
  if (alvo.bico) f.mouthPucker = v("bico");
  if (alvo.sobe) f.browInnerUp = v("sobe");
  if (alvo.desce) f.browDownLeft = f.browDownRight = v("desce") + 0.08;
  if (alvo.piscaE) f.eyeBlinkLeft = v("piscaE") + 0.06;
  if (alvo.piscaD) f.eyeBlinkRight = v("piscaD") + 0.06;
  return { formas: f, tomba: v("tombaD") - v("tombaE") };
}
