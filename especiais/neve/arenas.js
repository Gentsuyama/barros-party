// As arenas de gelo do Bola de Neve: cada uma é só dados. Peças com a hora de cair, mais o que ela tem de próprio (ladeira, giro, vento, bonecos de neve, ilhas que se soltam).
// Só contas exatas (nada de Math.sin): a sala e todos os aparelhos montam a mesma arena.
import { CAIXA, cos, FATIA, HEXA, PRATO, sen } from "../ultimo/conta.js?v=4dcc2e86f7";

const PI = 3.141592653589793;
/** Junta as peças. `e`: a escala (mais gente, mais gelo); `sorte(k)`: de 0 a 1, da semente; `f`: quanto o relógio estica sem tempo. Horas em segundos. */
export class Monta {
  constructor(e, sorte, f = 1) { this.e = e; this.sorte = sorte; this.ft = f; this.p = []; this.raio = 0; this.nasce = 5.6; this.postes = []; this.q = 0; }
  poe(f, x, z, a, b, h, ang, cai, o = {}) { this.p.push({ f, x: x * this.e, z: z * this.e, a: a * this.e, b: b * this.e, h, ang, cai: Math.round((o.solta ? o.solta * this.ft + (cai - o.solta) * Math.min(1.45, this.ft) : cai * this.ft) * 30), solta: o.solta ? Math.round(o.solta * this.ft * 30) : 0, enc: o.enc ? Math.round(o.enc * this.ft * 30) : 0, w: (o.w ?? 0) / 30, t: o.t ?? 0, ponte: o.ponte ?? 0 }); return this.p.length - 1; }
  disco(a, cai, o) { return this.poe(PRATO, 0, 0, a, 0, 0, 0, cai, o); }
  /** Um anel em `n` fatias. Cada fatia cai entre t0 e t1, em ordem sorteada (ou na ordem dada por `ordem(i)`). */
  anel(a, b, n, t0, t1, o = {}) {
    const meia = PI / n, h = sen(meia) / cos(meia), ordem = Array.from({ length: n }, (_, i) => i).sort((x, y) => (o.ordem ? o.ordem(x) - o.ordem(y) : this.sorte(this.q + x) - this.sorte(this.q + y)) || x - y); this.q += n;
    ordem.forEach((i, k) => this.poe(FATIA, 0, 0, a, b, h, (i + (o.gira ?? 0)) * 2 * meia, t0 + ((t1 - t0) * k) / Math.max(1, n - 1), { ...o, t: (o.t ?? 0) + (i % 2) }));
  }
}
const roda = (r, i, n, gira = 0) => { const a = ((i + gira) / n) * 2 * PI; return [r * sen(a), r * cos(a)]; };

/** alt(x, z, raio): altura e inclinação do gelo, em H. */
export const H = { y: 0, gx: 0, gz: 0 };
const plano = (x, z, y, gx, gz) => { H.y = y; H.gx = gx; H.gz = gz; };

export const NOMES_TEMAS = ["Manhã no gelo", "Fim de tarde", "Noite de aurora", "Baía de menta"];
export const ARENAS = [
  { nome: "Lago Redondo", emoji: "⛸️", tema: 0, regra: "O gelo quebra da beirada para o meio.", dica: "Quem chega cedo ao meio escolhe para onde atirar.",
    monta(m) { m.disco(2.5, 54, { t: 1, enc: 40 }); m.anel(2.5, 4.8, 6, 29, 40); m.anel(4.8, 7, 9, 17, 28, { t: 1 }); m.anel(7, 9.2, 12, 6, 16); } },
  { nome: "Rosquinha", emoji: "🍩", tema: 1, regra: "Tem um buraco bem no meio. E ele não perdoa!", dica: "Empurre os outros para o meio: é mais perto que a beirada.",
    monta(m) { const s = Math.floor(m.sorte(99) * 8); m.anel(1.9, 5.2, 8, 28, 58, { ordem: (i) => { const d = (i - s + 8) % 8; return -Math.min(d, 8 - d) * 2 - (d > 4 ? 1 : 0); } }); m.anel(5.2, 9, 12, 10, 27, { t: 1 }); m.nasce = 6; } },
  { nome: "Ladeira", emoji: "🎿", tema: 0, regra: "O gelo é inclinado: tudo escorrega para baixo.", dica: "Atire de cima para baixo: a bola ganha velocidade.",
    monta(m) { for (let l = 0; l < 6; l++) for (let c = 0; c < 3; c++) m.poe(CAIXA, (c - 1) * 3.9, 7.25 - l * 2.9, 1.95, 1.45, 0, 0, l === 5 ? 54 - 5 * Math.abs(c - 1) : 7 + l * 8 + m.sorte(l * 3 + c) * 4, { enc: l === 5 ? 42 : 0, t: (l + c) % 2 }); m.nasce = 4.6; m.raio = 9.4; },
    alt: (x, z) => plano(x, z, -0.17 * z, 0, -0.17) },
  { nome: "Quatro Pontes", emoji: "🌉", tema: 3, regra: "Quatro ilhas e quatro pontes. As ilhas afundam uma a uma.", dica: "Ponte é apertada: ótima para acertar, péssima para ficar.",
    monta(m) { m.disco(2.2, 55, { t: 1, enc: 43 }); m.anel(2.2, 4.1, 8, 34, 44); const s = [0, 1, 2, 3].sort((a, b) => m.sorte(a) - m.sorte(b)); s.forEach((i, k) => { const [x, z] = roda(7.5, i, 4), [u, v] = roda(4.85, i, 4), t = 13 + k * 6; m.poe(PRATO, x, z, 2.75, 0, 0, 0, t, { t: 1 }); m.poe(CAIXA, u, v, x ? 1.1 : 1.35, x ? 1.35 : 1.1, 0, 0, t + 1.6, { ponte: 1 }); }); m.nasce = 7.3; m.raio = 10; },
    lugar(i, n) { const v = i % 4, q = Math.floor(i / 4), t = Math.ceil((n - v) / 4), [x, z] = roda(7.5, v, 4), [u, w] = t > 1 ? roda(1.35, q, t, 0.25) : [0, 0]; return [x + u, z + w]; } },
  { nome: "Ilhas Soltas", emoji: "🏝️", tema: 1, regra: "As ilhas se soltam, vão embora e afundam.", dica: "Rachou? Você ainda tem um tempinho para voltar ao meio.",
    monta(m) { const a = 1.86, V = [[2, 0], [1, 1.7320508], [-1, 1.7320508], [-2, 0], [-1, -1.7320508], [1, -1.7320508]], fora = [], dentro = []; m.poe(HEXA, 0, 0, a, 0, 0, 0, 55, { t: 1, enc: 44 });
      V.forEach(([x, z], i) => { const [p, q] = V[(i + 1) % 6]; dentro.push([x, z]); fora.push([x * 2, z * 2], [x + p, z + q]); });
      const bota = (l, t0, t1, d) => l.map((p, i) => [p, m.sorte(d + i)]).sort((x, y) => x[1] - y[1]).forEach(([[x, z]], k) => { const t = t0 + ((t1 - t0) * k) / (l.length - 1); m.poe(HEXA, x * a, z * a, a, 0, 0, 0, t + 3.2, { solta: t, t: k % 2 }); }); bota(fora, 5, 22, 0); bota(dentro, 26, 41, 20); m.nasce = 5; m.raio = 9.4; } },
  { nome: "Morrinho", emoji: "🏔️", tema: 0, regra: "O meio é alto e todo o resto escorrega para fora.", dica: "Lá de cima a bola desce mais rápido. Tome o morro!",
    monta(m) { m.disco(2.2, 54, { t: 1, enc: 40 }); m.anel(2.2, 4.6, 8, 29, 40); m.anel(4.6, 6.9, 10, 17, 28, { t: 1 }); m.anel(6.9, 9.2, 12, 6, 16); },
    alt(x, z, e) { const d = Math.sqrt(x * x + z * z), r = 2.2 * e; if (d <= r) return plano(x, z, 1.1, 0, 0); plano(x, z, 1.1 - 0.16 * (d - r), (-0.16 * x) / d, (-0.16 * z) / d); } },
  { nome: "Ralo", emoji: "🌀", tema: 3, regra: "O gelo é uma tigela com um furo no fundo.", dica: "Parado você escorrega para o furo. Não pare!",
    monta(m) { const s = Math.floor(m.sorte(99) * 6); m.anel(1.7, 4.3, 6, 37, 57, { ordem: (i) => { const d = (i - s + 6) % 6; return -Math.min(d, 6 - d) * 2 - (d > 3 ? 1 : 0); } }); m.anel(4.3, 6.7, 9, 23, 36, { t: 1 }); m.anel(6.7, 9.1, 12, 9, 22); m.nasce = 6.2; },
    alt(x, z) { const d = Math.sqrt(x * x + z * z) || 1; plano(x, z, 0.12 * d, (0.12 * x) / d, (0.12 * z) / d); } },
  { nome: "Carrossel", emoji: "🎠", tema: 2, regra: "Os anéis giram, cada um para um lado.", dica: "Mire um pouco na frente de quem está girando.",
    monta(m) { m.disco(2.5, 54, { t: 1, enc: 40 }); m.anel(2.5, 5.7, 8, 26, 40, { w: 0.42 }); m.anel(5.7, 9, 12, 7, 23, { w: -0.27, t: 1 }); } },
  { nome: "Praça dos Bonecos", emoji: "⛄", tema: 2, regra: "A bola bate no boneco de neve e volta!", dica: "Boneco de neve serve de escudo. E de tabela.",
    monta(m) { let k = 0; for (let l = -2; l <= 2; l++) for (let c = -2; c <= 2; c++, k++) { const d = Math.max(Math.abs(l), Math.abs(c)), q = m.sorte(k); m.poe(CAIXA, c * 3.3, l * 3.3, 1.65, 1.65, 0, 0, d === 2 ? 6 + q * 15 : d === 1 ? 25 + q * 15 : 54, { enc: d ? 0 : 41, t: (l + c) & 1 }); } for (const [x, z] of [[3.3, 3.3], [-3.3, 3.3], [3.3, -3.3], [-3.3, -3.3], [0, 6.6], [0, -6.6]]) m.postes.push([x, z, 0.72]); m.nasce = 5.4; m.raio = 9.6; } },
  { nome: "Cruz do Vento", emoji: "🌬️", tema: 1, regra: "De tempos em tempos o vento empurra todo mundo.", dica: "Olhe as setas no gelo: elas avisam para onde vem o vento.",
    monta(m) { m.poe(CAIXA, 0, 0, 2.9, 2.9, 0, 0, 54, { t: 1, enc: 36 }); for (let i = 0; i < 4; i++) for (let d = 0; d < 3; d++) { const [x, z] = roda(3.9 + d * 2, i, 4), deitado = i % 2 === 1; m.poe(CAIXA, Math.round(x * 100) / 100, Math.round(z * 100) / 100, deitado ? 1 : 2.9 - d * 0.2, deitado ? 2.9 - d * 0.2 : 1, 0, 0, 28 - d * 10 + 2.5 * i + m.sorte(i * 3 + d) * 2, { t: d % 2 }); } m.nasce = 6; m.raio = 9.2; },
    lugar(i, n) { const v = i % 4, q = Math.floor(i / 4), t = Math.ceil((n - v) / 4), [x, z] = roda(6.1, v, 4), [u, w] = t === 1 ? [0, 0] : t === 2 ? [[-1.3, 0], [1.3, 0]][q] : t === 3 ? [[-1.7, 0], [1.7, 0], [0, 1]][q] : [[-1.7, -0.9], [1.7, -0.9], [-1.7, 0.9], [1.7, 0.9]][q]; return v % 2 ? [x + w, z + u] : [x + u, z + w]; },
    /** Ciclo de 7 s: 2 s de aviso, 2,4 s de vento. */
    vento(t, sorte) { const c = Math.floor(t / 210), f = t % 210; if (c < 1 && f < 60 || f < 80 || f > 212) return null; const a = Math.floor(sorte(200 + c) * 8) * (PI / 4), aviso = f < 140; return { x: sen(a), z: cos(a), forca: aviso ? 0 : 5.2, aviso }; } },
];
