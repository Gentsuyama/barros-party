// Ouve uma música e escreve as teclas dela. Só conta, sem tela: o navegador usa e testes/teclas.test.ts prova.
// Entrada: som mono (Float32Array). Saída: [[ms, pista 0..3, nível 1..3], ...]; quem joga no nível N toca as teclas de nível até N.
const JANELA = 1024, PULO = 256;

function preparar(n) {
  const bits = Math.log2(n), volta = new Uint16Array(n), cos = new Float32Array(n / 2), sen = new Float32Array(n / 2);
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); volta[i] = r; }
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / n); sen[i] = Math.sin((2 * Math.PI * i) / n); }
  return (re, im) => {
    for (let i = 0; i < n; i++) { const j = volta[i]; if (j > i) { const a = re[i]; re[i] = re[j]; re[j] = a; const b = im[i]; im[i] = im[j]; im[j] = b; } }
    for (let t = 2; t <= n; t *= 2) for (let i = 0, m = t / 2, p = n / t; i < n; i += t) for (let k = 0; k < m; k++) {
      const c = cos[k * p], s = sen[k * p], a = i + k, b = a + m, x = re[b] * c + im[b] * s, y = im[b] * c - re[b] * s;
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  };
}
const mediana = (l) => { const o = [...l].sort((a, b) => a - b); return o[o.length >> 1] ?? 0; };

/** Quanto o som "ataca" em cada instante, e em que altura (grave ou agudo) foi o ataque. */
function ataques(som, taxa) {
  const n = Math.max(0, Math.floor((som.length - JANELA) / PULO)), fft = preparar(JANELA), re = new Float32Array(JANELA), im = new Float32Array(JANELA);
  const F = 40, borda = Array.from({ length: F + 1 }, (_, i) => Math.max(1, Math.round(((70 * (9000 / 70) ** (i / F)) * JANELA) / taxa)));
  const forca = new Float32Array(n), altura = new Float32Array(n);
  let antes = new Float32Array(F), antes2 = new Float32Array(F);
  for (let q = 0; q < n; q++) {
    for (let i = 0; i < JANELA; i++) { re[i] = som[q * PULO + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / JANELA)); im[i] = 0; }
    fft(re, im);
    const agora = new Float32Array(F); let soma = 0, peso = 0;
    for (let f = 0; f < F; f++) {
      let e = 0; const b = Math.max(borda[f] + 1, borda[f + 1]);
      for (let k = borda[f]; k < b; k++) e += Math.hypot(re[k], im[k]);
      agora[f] = Math.log1p((8 * e) / (b - borda[f]));
      const d = agora[f] - Math.max(antes[f], antes2[f]);
      if (d > 0 && q > 1) { soma += d; if (f > 8 && f < 34) peso += d * f; }
    }
    forca[q] = soma; altura[q] = soma ? peso / soma : 0;
    antes2 = antes; antes = agora;
  }
  // Tira a média em volta: trecho calmo e trecho cheio contam igual.
  const raio = Math.round((0.6 * taxa) / PULO), limpa = new Float32Array(n), ac = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) ac[i + 1] = ac[i] + forca[i];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - raio), b = Math.min(n, i + raio); limpa[i] = Math.max(0, forca[i] / ((ac[b] - ac[a]) / (b - a) + 0.3) - 1); }
  return { forca: limpa, altura, passo: (PULO / taxa) * 1000, inicio: ((JANELA * 0.5) / taxa) * 1000 };
}

/** De quanto em quanto tempo a música bate (em passos), preferindo perto de 120 por minuto. */
function andamento(f, passo) {
  let melhor = 0, quem = 500 / passo;
  for (let l = Math.round(300 / passo); l <= 1000 / passo; l++) {
    let s = 0; for (const [m, p] of [[1, 1], [2, 0.5]]) for (let i = l * m; i < f.length; i++) s += p * f[i] * (f[i - l * m] + 0.5 * (f[i - l * m + 1] + f[Math.max(0, i - l * m - 1)]));
    s *= Math.exp(-0.5 * (Math.log2((l * passo) / 500) / 0.7) ** 2);
    if (s > melhor) { melhor = s; quem = l; }
  }
  return quem;
}
/** As batidas, escolhendo o caminho que soma mais ataque com intervalo mais regular. */
function pulsos(f, cada) {
  const n = f.length, pontos = new Float32Array(n), de = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    let m = 0;
    for (let j = Math.max(0, Math.round(i - cada * 1.6)); j <= i - cada * 0.6; j++) { const v = pontos[j] - 6 * Math.log((i - j) / cada) ** 2; if (v > m) { m = v; de[i] = j; } }
    pontos[i] = f[i] + m;
  }
  let i = n - 1; for (let k = Math.max(0, Math.round(n - cada)); k < n; k++) if (pontos[k] > pontos[i]) i = k;
  const l = []; for (; i >= 0; i = de[i]) l.push(i);
  return l.reverse();
}

export function escreverTeclas(som, taxa) {
  const { forca, altura, passo, inicio } = ataques(som, taxa), n = forca.length;
  if (n < 200) return { teclas: [], bpm: 0 };
  const cada = andamento(forca, passo), batidas = pulsos(forca, cada);
  const naBatida = new Float32Array(n); // 1 em cima da batida, 0,5 no meio dela
  batidas.forEach((b, k) => { const prox = batidas[k + 1] ?? b + cada; for (let d = -4; d <= 4; d++) { const c = 1 - Math.abs(d) / 6, meio = Math.round((b + prox) / 2); if (b + d >= 0 && b + d < n) naBatida[b + d] = Math.max(naBatida[b + d], c); if (meio + d >= 0 && meio + d < n) naBatida[meio + d] = Math.max(naBatida[meio + d], c * 0.5); } });
  const cand = [];
  for (let i = 3; i < n - 3; i++) if (forca[i] > 0.35 && [1, 2, 3].every((d) => forca[i] >= forca[i - d] && forca[i] > forca[i + d] - 1e-9)) cand.push({ i, v: Math.min(4, forca[i]) * (0.45 + naBatida[i]) });
  for (const b of batidas) if (forca[b] <= 0.35) cand.push({ i: b, v: 0.12 }); // batida sem ataque só tapa buraco
  cand.sort((a, b) => b.v - a.v);
  const fica = [], fim = n - 900 / passo, corte = mediana(cand.map((c) => c.v));
  for (const [nivel, folga, minimo] of [[1, 430, 0.1], [2, 250, corte * 0.6], [3, 165, corte * 0.35]]) for (const c of cand) {
    if (c.nivel || c.v < minimo || c.i * passo < 250 || c.i > fim) continue;
    if (fica.every((o) => Math.abs(o.i - c.i) * passo >= folga)) { c.nivel = nivel; fica.push(c); }
  }
  fica.sort((a, b) => a.i - b.i);
  // Pista: a melodia sobe, a mão vai para a direita; nunca três seguidas na mesma.
  const teclas = []; const ordem = fica.map((c) => altura[c.i]).sort((a, b) => a - b), p25 = ordem[ordem.length >> 2], p50 = ordem[ordem.length >> 1], p75 = ordem[(ordem.length * 3) >> 2];
  for (const c of fica) {
    const a = altura[c.i]; let p = a < p25 ? 0 : a < p50 ? 1 : a < p75 ? 2 : 3;
    const x = teclas.at(-1)?.[1], y = teclas.at(-2)?.[1];
    if (p === x && (p === y || c.i % 3)) p = (p + (c.i % 2 ? 1 : 3)) % 4;
    teclas.push([Math.round(inicio + c.i * passo), p, c.nivel]);
  }
  return { teclas, bpm: Math.round(60000 / (cada * passo)) };
}
