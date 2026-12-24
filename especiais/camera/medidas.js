// Toda a conta da câmera, em funções puras: o navegador usa e os testes provam (testes/camera.test.ts).
// Pontos: os 33 do MediaPipe, já espelhados (como a pessoa se vê num espelho) e com a mesma escala em x e y.
// "E" é o lado esquerdo DA TELA, que no espelho é a esquerda da própria pessoa (pontos ímpares do MediaPipe).
// "Corpo normalizado": origem no meio do quadril e unidade = o tronco da pessoa. Criança e adulto ficam iguais.

export const P = { nariz: 0, ombroE: 11, ombroD: 12, cotoveloE: 13, cotoveloD: 14, punhoE: 15, punhoD: 16, dedoE: 19, dedoD: 20, quadrilE: 23, quadrilD: 24, joelhoE: 25, joelhoD: 26, pePE: 27, pePD: 28, pontaE: 31, pontaD: 32 };
const VISTO = 0.5;
const limite = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const meio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const vistos = (p, ...ks) => ks.every((k) => p[k].v >= VISTO);

// ---------- Leitura crua -> corpo ----------

/** Pontos do MediaPipe (0 a 1 no quadro cru) -> espelhados e sem deformar. */
export const espelhar = (cru, aspecto) => cru.map((q) => ({ x: (1 - q.x) * aspecto, y: q.y, v: q.visibility ?? 1 }));

/** Tamanho (tronco) e centro (quadril). A largura dos ombros segura a conta quando a pessoa se curva. */
export function medirCorpo(p) {
  const o = meio(p[P.ombroE], p[P.ombroD]), q = meio(p[P.quadrilE], p[P.quadrilD]);
  return { x: q.x, y: q.y, t: Math.max(dist(o, q), dist(p[P.ombroE], p[P.ombroD]) * 1.1, 1e-3) };
}
export const temTronco = (p) => vistos(p, P.ombroE, P.ombroD, P.quadrilE, P.quadrilD);
/** De corpo inteiro: tronco e pés vistos e dentro do quadro. */
export const temCorpoInteiro = (p) => temTronco(p) && vistos(p, P.pePE, P.pePD) && Math.max(p[P.pePE].y, p[P.pePD].y) < 1.02 && p[P.nariz].y > 0;

/**
 * Quem joga sentado: só ombros, braços e cabeça são lidos. O quadril é calculado pela largura dos ombros, e as pernas são
 * de enfeite (v 0,4: o boneco desenha, mas nenhuma medida conta). Assim os jogos usam o mesmo corpo de quem está em pé.
 */
export function sentar(p) {
  const o = meio(p[P.ombroE], p[P.ombroD]), t = Math.max(dist(p[P.ombroE], p[P.ombroD]) / 0.72, 1e-3);
  const molde = { [P.quadrilE]: [-0.2, 1], [P.quadrilD]: [0.2, 1], [P.joelhoE]: [-0.25, 1.85], [P.joelhoD]: [0.25, 1.85], [P.pePE]: [-0.3, 2.7], [P.pePD]: [0.3, 2.7], 29: [-0.3, 2.7], 30: [0.3, 2.7], [P.pontaE]: [-0.42, 2.7], [P.pontaD]: [0.42, 2.7] };
  return p.map((q, k) => (molde[k] ? { x: o.x + molde[k][0] * t, y: o.y + molde[k][1] * t, v: 0.4 } : q));
}
export const temBusto = (p) => vistos(p, P.ombroE, P.ombroD, P.nariz);

/** O que falta para a câmera ler a pessoa, ou null. `largura` = a parte do quadro que é dela, na medida dos pontos. */
export function oQueFalta(p, { sentado = false, pes = false, largura = Infinity } = {}) {
  if (!vistos(p, P.ombroE, P.ombroD)) return "ombros";
  if (sentado) return !temBusto(p) || p[P.nariz].y < 0.02 ? "cabeca" : dist(p[P.ombroE], p[P.ombroD]) > 0.5 * largura ? "perto" : null;
  if (!temTronco(p)) return "quadril";
  return !pes || temCorpoInteiro(p) ? null : p[P.nariz].y <= 0 ? "cabeca" : "pes";
}

export const normalizar = (p, ref) => p.map((q) => ({ x: (q.x - ref.x) / ref.t, y: (q.y - ref.y) / ref.t, v: q.v }));

/** Uma faixa do quadro por pessoa, com sobra para os braços abertos: { x, l } de 0 a 1. */
export const faixasDaCamera = (n, sobra = 0.3) => Array.from({ length: n }, (_, i) => {
  const x = Math.max(0, (i - sobra) / n);
  return { x, l: Math.min(1, (i + 1 + sobra) / n) - x };
});

/** A mesma pessoa lida duas vezes: fica só uma. `centros` = [{x, y, t}]; devolve os índices que valem. */
export function semRepetidos(centros) {
  const ficam = [];
  centros.forEach((c, i) => { if (!ficam.some((j) => dist(c, centros[j]) < 0.45 * Math.max(c.t, centros[j].t))) ficam.push(i); });
  return ficam;
}

/**
 * Quem é quem: liga cada pessoa vista a uma marca do chão, pela menor distância somada.
 * `xs` = posição horizontal (0 a 1) de cada pessoa; `antes[m]` = onde a marca m foi vista por último, ou null.
 * Devolve, por marca, o índice da pessoa ou -1.
 */
export function quemEQuem(xs, marcas, antes = []) {
  const custo = (i, m) => {
    const marca = Math.abs(xs[i] - (m + 0.5) / marcas);
    return antes[m] == null ? marca : Math.abs(xs[i] - antes[m]) + marca * 0.25;
  };
  let melhor = null;
  const usar = Array(marcas).fill(-1);
  (function tentar(m, livres, total, sentados) {
    if (m === marcas) {
      const nota = total + (Math.min(xs.length, marcas) - sentados) * 10; // deixar gente de fora custa caro
      if (!melhor || nota < melhor.nota) melhor = { nota, usar: [...usar] };
      return;
    }
    for (const i of livres) {
      usar[m] = i;
      tentar(m + 1, livres.filter((x) => x !== i), total + custo(i, m), sentados + 1);
    }
    usar[m] = -1;
    tentar(m + 1, livres, total, sentados);
  })(0, xs.map((_, i) => i), 0, 0);
  // Longe demais de onde a pessoa estava: é outra pessoa passando.
  return melhor.usar.map((i, m) => (i >= 0 && antes[m] != null && Math.abs(xs[i] - antes[m]) > 0.4 ? -1 : i));
}

// ---------- Suavização (filtro One Euro: firme parado, rápido em movimento) ----------

const alfa = (corte, dt) => 1 / (1 + 1 / (2 * Math.PI * corte * dt));
export class Suave {
  constructor(minimo = 1.6, beta = 1.2) { this.minimo = minimo; this.beta = beta; this.antes = null; }
  por(t, pontos, escala = 1) {
    const a = this.antes;
    if (!a || t - a.t > 500 || t <= a.t) { this.antes = { t, p: pontos.map((q) => ({ ...q, dx: 0, dy: 0 })) }; return pontos; }
    const dt = (t - a.t) / 1000, ad = alfa(1.2, dt);
    const p = pontos.map((q, i) => {
      const o = a.p[i];
      const dx = o.dx + ad * ((q.x - o.x) / dt / escala - o.dx), dy = o.dy + ad * ((q.y - o.y) / dt / escala - o.dy);
      const k = alfa(this.minimo + this.beta * Math.hypot(dx, dy), dt);
      return { x: o.x + k * (q.x - o.x), y: o.y + k * (q.y - o.y), v: q.v, dx, dy };
    });
    this.antes = { t, p };
    return p.map(({ x, y, v }) => ({ x, y, v }));
  }
}

// ---------- Mexida ----------

const DO_CORPO = [P.nariz, P.ombroE, P.ombroD, P.cotoveloE, P.cotoveloD, P.punhoE, P.punhoD, P.quadrilE, P.quadrilD, P.joelhoE, P.joelhoD, P.pePE, P.pePD];
export const DOS_BRACOS = [P.cotoveloE, P.cotoveloD, P.punhoE, P.punhoD];

/**
 * Quanto o corpo se mexeu no último meio segundo, de 0 a 1 (null = ainda sem leitura bastante).
 * Usa o tamanho do caminho, não a velocidade, sobre a média de 3 leituras: o tremor da leitura fica abaixo de `folga`.
 */
export class Mexida {
  constructor({ pontos = DO_CORPO, cheio = 0.6, folga = 0.085, janela = 500 } = {}) { Object.assign(this, { pontos, cheio, folga, janela, l: [] }); }
  por(t, corpo) {
    if (this.l.length && t - this.l.at(-1).t > 400) this.l = [];
    this.l.push({ t, p: this.pontos.map((k) => corpo[k]) });
    while (this.l.length > 4 && t - this.l[0].t > this.janela) this.l.shift(); // aparelho lento: no mínimo 4 leituras
  }
  valor() {
    const l = this.l;
    if (l.length < 4 || l.at(-1).t - l[0].t < this.janela * 0.5) return null;
    const notas = this.pontos.map((_, k) => {
      if (l.some((q) => q.p[k].v < VISTO)) return 0;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let i = 2; i < l.length; i++) {
        const x = (l[i].p[k].x + l[i - 1].p[k].x + l[i - 2].p[k].x) / 3, y = (l[i].p[k].y + l[i - 1].p[k].y + l[i - 2].p[k].y) / 3;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return limite((Math.hypot(x1 - x0, y1 - y0) - this.folga) / this.cheio);
    }).sort((a, b) => b - a);
    return (notas[0] + notas[1]) / 2; // os dois pontos que mais se mexeram: um só pode ser erro de leitura
  }
}

// ---------- Pose ----------

/** Pares de cada membro, na ordem das poses de jogos/conteudo/molde-na-parede.ts. */
export const MEMBROS = [[P.ombroE, P.cotoveloE], [P.cotoveloE, P.punhoE], [P.ombroD, P.cotoveloD], [P.cotoveloD, P.punhoD], [P.quadrilE, P.joelhoE], [P.joelhoE, P.pePE], [P.quadrilD, P.joelhoD], [P.joelhoD, P.pePD]];

/** Ângulo de cada membro em graus (0 = para baixo, 90 = direita da tela, 180 = para cima); null = não dá para ver. */
export const angulos = (corpo) => {
  const { t } = medirCorpo(corpo);
  return MEMBROS.map(([a, b]) => (!vistos(corpo, a, b) || dist(corpo[a], corpo[b]) < 0.15 * t ? null
    : (Math.atan2(corpo[b].x - corpo[a].x, corpo[b].y - corpo[a].y) * 180) / Math.PI));
};
export const diferenca = (a, b) => Math.abs(((a - b + 540) % 360 + 360) % 360 - 180);

/** 0 a 100. Até 15 graus de erro é perfeito, 60 é zero. Os dois piores membros pesam metade: braço errado não se esconde na média. */
export function encaixe(pose, angs) {
  const n = pose.map((a, i) => (angs[i] === null ? 0 : limite(1 - (diferenca(a, angs[i]) - 15) / 45))).sort((a, b) => a - b);
  const media = n.reduce((t, x) => t + x, 0) / n.length;
  return Math.round(100 * (0.5 * media + 0.25 * (n[0] + n[1])));
}

/** O contrário de `angulos`: monta um corpo de 33 pontos com aqueles ângulos. Serve à simulação, ao desenho do molde e aos testes. */
export function esqueleto(angs, { x = 0, y = 0, t = 1, inclina = 0 } = {}) {
  const p = Array.from({ length: 33 }, () => ({ x, y, v: 1 }));
  const por = (k, dx, dy) => { p[k] = { x: x + dx * t, y: y + dy * t, v: 1 }; };
  const anda = (de, para, graus, tam) => { const g = (graus * Math.PI) / 180; p[para] = { x: p[de].x + Math.sin(g) * tam * t, y: p[de].y + Math.cos(g) * tam * t, v: 1 }; };
  por(P.quadrilE, -0.2, 0); por(P.quadrilD, 0.2, 0);
  por(P.ombroE, -0.36 + inclina, -1); por(P.ombroD, 0.36 + inclina, -1);
  por(P.nariz, inclina * 1.3, -1.45);
  for (let k = 1; k <= 10; k++) por(k, inclina * 1.3 + (k % 2 ? -1 : 1) * 0.05 * ((k + 1) >> 1) * 0.6, k > 8 ? -1.36 : -1.52);
  const tam = [0.58, 0.52, 0.58, 0.52, 0.85, 0.85, 0.85, 0.85];
  MEMBROS.forEach(([a, b], i) => anda(a, b, angs[i], tam[i]));
  for (const k of [17, 19, 21]) anda(P.punhoE, k, angs[1], 0.14);
  for (const k of [18, 20, 22]) anda(P.punhoD, k, angs[3], 0.14);
  p[29] = p[P.pePE]; p[30] = p[P.pePD];
  p[P.pontaE] = { ...p[P.pePE], x: p[P.pePE].x - 0.12 * t }; p[P.pontaD] = { ...p[P.pePD], x: p[P.pePD].x + 0.12 * t };
  return p;
}

// ---------- Corrida e salto ----------

/** Troca de lado de um sinal que sobe e desce; devolve o tamanho da volta (0 = não trocou). */
class Balanco {
  constructor(minimo) { this.minimo = minimo; this.lado = 0; this.topo = 0; }
  por(v) {
    if (this.lado && Math.sign(v) === this.lado) this.topo = Math.max(this.topo, Math.abs(v));
    if (Math.abs(v) < this.minimo || Math.sign(v) === this.lado) return 0;
    const volta = this.topo; // a altura que o lado anterior alcançou: joelho alto vale mais
    this.lado = Math.sign(v); this.topo = Math.abs(v);
    return volta;
  }
}

/** Velocidade de quem corre parado, de 0 a 1: joelhos que se alternam, quadril que quica, ou só os braços (para quem não pode pular). */
export class Corrida {
  constructor() {
    this.sinais = [
      { b: new Balanco(0.1), cheio: 0.3, passos: [], le: (c) => (vistos(c, P.joelhoE, P.joelhoD) ? c[P.joelhoE].y - c[P.joelhoD].y : null) },
      { b: new Balanco(0.3), cheio: 0.8, passos: [], le: (c) => (vistos(c, P.punhoE, P.punhoD) ? c[P.punhoE].y - c[P.punhoD].y : null) },
      { b: new Balanco(0.06), cheio: 0.12, passos: [], le: (c) => (vistos(c, P.quadrilE, P.quadrilD) ? this.quique((c[P.quadrilE].y + c[P.quadrilD].y) / 2) : null) },
    ];
    this.media = null;
  }
  quique(y) { this.media = this.media === null ? y : this.media + 0.08 * (y - this.media); return y - this.media; }
  por(t, corpo) {
    for (const s of this.sinais) {
      const v = s.le(corpo);
      const volta = v === null ? 0 : s.b.por(v);
      if (volta) s.passos.push({ t, f: limite(volta / s.cheio, 0.4, 1) });
      s.passos = s.passos.filter((x) => t - x.t <= 1500);
    }
  }
  /** Três passadas cheias por segundo já é o máximo: dá para uma criança. Um passo solto não conta. */
  valor() { return Math.max(...this.sinais.map((s) => (s.passos.length < 2 ? 0 : limite(s.passos.reduce((n, x) => n + x.f, 0) / 1.5 / 3)))); }
}

/** Salto: os DOIS punhos sobem acima da testa. Para saltar de novo é preciso baixar os braços. */
export class Salto {
  constructor() { this.armado = true; this.firme = 0; this.quando = -Infinity; }
  por(t, c) {
    if (!vistos(c, P.punhoE, P.punhoD)) { this.firme = 0; return false; }
    const alto = Math.max(c[P.punhoE].y, c[P.punhoD].y), testa = c[P.nariz].y - 0.1;
    if (alto > c[P.nariz].y + 0.25) this.armado = true;
    this.firme = alto < testa ? this.firme + 1 : 0;
    if (!this.armado || this.firme < 2) return false;
    this.armado = false; this.quando = t;
    return true;
  }
}

// ---------- Três pistas ----------

/** Igual ao de jogos/disparada-na-feira.ts (o teste compara os dois): "0" nada, "1" moeda, "2" caixote, "3" faixa, "4" carro, "5" ímã. */
export const valeNaPista = (c, acao) => (c === "4" || (c === "2" && acao !== 1) || (c === "3" && acao !== 2) ? -1 : c === "0" ? 0 : 1);

/**
 * O corpo como controle. Pista: ombros para o lado (um passo ou só inclinar), com folga para não piscar na divisa.
 * Pulo: o corpo sobe de verdade ou os dois braços sobem. Abaixar: os ombros descem.
 */
export class Piloto {
  constructor() { this.pista = 1; this.base = null; this.salto = new Salto(); this.pulou = -Infinity; this.abaixado = false; this.livre = true; this.l = []; }
  por(t, c) {
    const o = meio(c[P.ombroE], c[P.ombroD]);
    const lado = this.pista - 1;
    if (Math.abs(o.x) > 0.42) this.pista = o.x > 0 ? 2 : 0;
    else if (lado && o.x * lado < 0.26) this.pista = 1;
    this.base ??= o.y;
    const dy = o.y - this.base; // para baixo é positivo
    this.base += dy * (Math.abs(dy) < 0.12 ? 0.03 : 0.004); // acompanha quem chega perto ou se afasta, devagar
    const antes = this.pulou;
    if (dy > -0.08) this.livre = true;
    if (dy < -0.2 && this.livre) { this.livre = false; this.pulou = t; }
    if (this.salto.por(t, c)) this.pulou = t;
    this.abaixado = dy > (this.abaixado ? 0.2 : 0.3);
    this.l.push({ t, pista: this.pista, pulo: t - this.pulou < 650, baixo: this.abaixado });
    while (t - this.l[0].t > 1200) this.l.shift();
    return this.pulou !== antes;
  }
  /** O melhor que a pessoa fez em volta do instante `t`: a câmera atrasa, e família não é piloto de prova. */
  melhor(t, celulas) {
    let m = null;
    const perto = this.l.filter((q) => q.t >= t - 160 && q.t <= t + 260);
    for (const q of perto.length ? perto : this.l.slice(-1)) { // aparelho lento: vale a última leitura
      for (const a of [0, ...(q.pulo ? [1] : []), ...(q.baixo ? [2] : [])]) { const v = valeNaPista(celulas[q.pista], a); if (!m || v > m.v) m = { v, pista: q.pista, acao: a }; }
    }
    return m;
  }
}

// ---------- Tocar em coisas ----------

/** Distância do corpo a um ponto, em troncos (0 = em cima). Conta braços, pernas, tronco e cabeça. */
export function distancia(c, x, y) {
  const q = { x, y };
  const ate = (a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, k = limite(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1));
    return dist(q, { x: a.x + k * dx, y: a.y + k * dy });
  };
  const n = [Math.max(0, ate(meio(c[P.ombroE], c[P.ombroD]), meio(c[P.quadrilE], c[P.quadrilD])) - 0.3), Math.max(0, dist(q, c[P.nariz]) - 0.28)];
  for (const [a, b] of [...MEMBROS, [P.punhoE, P.dedoE], [P.punhoD, P.dedoD]]) if (vistos(c, a, b)) n.push(ate(c[a], c[b]));
  return Math.min(...n);
}
/**
 * Balão sobre a imagem da câmera, na medida do quadro (altura = 1): entra por cima e desce, sempre ao alcance da pessoa.
 * `de` e `ate` = o pedaço do quadro que é dela. Devolve { x, y, r } ou null.
 */
export function balaoNoQuadro(b, agora, ref, de, ate) {
  const f = (agora - b.t0) / b.dur;
  if (f < 0 || f > 1) return null;
  const L = ate - de, k = Math.min(ref?.t ?? L, (L * 0.4) / 1.45), r = Math.min(0.12, L * 0.16, Math.max(0.06, 0.32 * k));
  const sobra = Math.min(L / 2, 1.45 * k + r), c = Math.min(ate - sobra, Math.max(de + sobra, ref?.x ?? (de + ate) / 2));
  return { x: c + b.x * k + Math.sin(f * 7 + b.i) * r * 0.2, y: -r + f * (1 + 3 * r), r };
}
const TOCAM = [P.punhoE, P.punhoD, P.dedoE, P.dedoD, P.pontaE, P.pontaD];
/** A mão, ou o pé, passou pelo balão? Olha o caminho desde a leitura anterior: tapa rápido também estoura. */
export function acertou(pontos, antes, alvo, soMaos = false) {
  return (soMaos ? TOCAM.slice(0, 4) : TOCAM).some((k) => {
    const b = pontos[k];
    if (b.v < VISTO) return false;
    const a = antes?.[k].v >= VISTO ? antes[k] : b, dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy;
    const f = q ? limite(((alvo.x - a.x) * dx + (alvo.y - a.y) * dy) / q) : 0;
    return dist({ x: a.x + dx * f, y: a.y + dy * f }, alvo) <= alvo.r * 1.35;
  });
}
export const noGol = (x, y) => ({ x: ((x - 50) / 50) * 2.2, y: -2 + (y / 100) * 3.6 });

// ---------- Rosto ----------

/** Dos 52 números do MediaPipe para poucos canais firmes, de 0 a 1. `tomba` vem dos cantos dos olhos (radianos, positivo = direita da tela). */
export function canais(f, tomba = 0) {
  const g = (k) => f[k] ?? 0, par = (k) => (g(k + "Left") + g(k + "Right")) / 2;
  const graus = limite((tomba * 180) / Math.PI / 25, -1, 1);
  return {
    boca: g("jawOpen"), sorriso: par("mouthSmile"), bico: Math.max(g("mouthPucker"), g("mouthFunnel")),
    sobe: Math.max(g("browInnerUp"), par("browOuterUp")), desce: par("browDown"),
    piscaE: g("eyeBlinkLeft"), piscaD: g("eyeBlinkRight"), tombaE: Math.max(0, -graus), tombaD: Math.max(0, graus),
  };
}
export const tombaDe = (p) => Math.atan2(p[33].y - p[263].y, p[33].x - p[263].x); // cantos de fora dos olhos, já espelhados

// Cada rosto parado já marca um pouco em alguns canais: desconta o que foi visto na calibração.
const semBase = (c, base) => (base ? Object.fromEntries(Object.entries(c).map(([k, v]) => { const b = Math.min(0.4, base[k] ?? 0); return [k, limite((v - b) / (1 - b))]; })) : c);

/** Quão parecida (0 a 100) a careta está com o alvo. A parte mais fraca pesa mais; canal errado desconta. */
export function parecida(alvo, c, base) {
  const v = semBase(c, base);
  const notas = Object.entries(alvo).map(([k, a]) => limite(v[k] / a));
  const sobra = Object.keys(v).filter((k) => !(k in alvo)).reduce((t, k) => {
    // Piscar um olho quase sempre puxa o outro: só desconta se forem os dois iguais.
    const par = { piscaE: "piscaD", piscaD: "piscaE" }[k];
    const perdoa = par && par in alvo ? Math.max(0.3, v[par] * 0.6) : 0.25;
    return t + Math.max(0, v[k] - perdoa);
  }, 0);
  return Math.round(limite(100 * (0.35 * (notas.reduce((t, x) => t + x, 0) / notas.length) + 0.65 * Math.min(...notas)) - 150 * sobra, 0, 100));
}

/** 0 a 100, com 50 = já é sorriso. Mede a diferença para o rosto sério da própria pessoa. */
export function sorriso(c, base) {
  return Math.round(limite(((c.sorriso - Math.min(0.35, base?.sorriso ?? 0)) / 0.7) * 100, 0, 100));
}

// ---------- Calibração ----------

/** Cinco segundos de todo mundo no lugar. Devolve a referência (centro e tamanho, ou rosto sério) de cada marca. */
export class Calibragem {
  constructor(marcas, { segundos = 5, espera = 18 } = {}) { Object.assign(this, { marcas, segundos, espera, de: null, desde: null, ultima: Array(marcas).fill(-Infinity), amostras: Array.from({ length: marcas }, () => []) }); }
  /** `leituras[m]` = null ou { pronto, ref: {chave: número} }. Devolve { falta, faltam, vistos, refs } com refs só no fim. */
  por(t, leituras) {
    this.de ??= t;
    leituras.forEach((l, m) => {
      if (!l?.pronto) return;
      this.ultima[m] = t;
      this.amostras[m].push({ t, ref: l.ref });
      while (t - this.amostras[m][0].t > 1500) this.amostras[m].shift();
    });
    const vistos = this.ultima.map((u) => t - u < 700);
    // Passou da espera e alguém não apareceu: começa com quem está.
    const bom = vistos.every(Boolean) || (t - this.de > this.espera * 1000 && vistos.some(Boolean));
    if (!bom) { this.desde = null; return { falta: this.segundos, vistos, refs: null }; }
    this.desde ??= t;
    const falta = this.segundos - (t - this.desde) / 1000;
    if (falta > 0) return { falta, vistos, refs: null };
    return { falta: 0, vistos, refs: this.amostras.map((l, m) => {
      if (!vistos[m]) return null;
      return Object.fromEntries(Object.keys(l[0].ref).map((k) => { const o = l.map((a) => a.ref[k]).sort((a, b) => a - b); return [k, o[o.length >> 1]]; }));
    }) };
  }
}

/** Sala escura? `rgba` = os pontos de uma miniatura do quadro. */
export function escuro(rgba) {
  let s = 0;
  for (let i = 0; i < rgba.length; i += 4) s += 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
  return s / (rgba.length / 4) < 45;
}

/**
 * Onde a imagem mexeu, sem reconhecer ninguém. Recebe quadros pequenos (w x h, RGBA) e compara com o de `atras` ms antes.
 * A luz que muda por igual é descontada, e o chuvisco da câmera define o limite. Devolve null até ter com o que comparar,
 * ou { v: 0 a 1, manchas: [{ x, y, l, a }] } de 0 a 1 no quadro, da maior para a menor.
 */
export class Movimento {
  constructor(w = 48, h = 27, { atras = 250, cheio = 26 } = {}) { Object.assign(this, { w, h, atras, cheio, fila: [] }); }
  por(t, rgba) {
    const { w, h, fila } = this, n = w * h, g = new Float32Array(n);
    for (let i = 0; i < n; i++) g[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
    if (fila.length && t - fila.at(-1).t > 700) fila.length = 0; // a câmera engasgou: não compara com imagem velha
    fila.push({ t, g });
    while (fila.length > 1 && t - fila[1].t >= this.atras) fila.shift();
    if (t - fila[0].t < this.atras) return null;
    const p = fila[0].g, d = g.map((v, i) => v - p[i]), meio = (a) => Float32Array.from(a).sort()[n >> 1], luz = meio(d);
    for (let i = 0; i < n; i++) d[i] = Math.abs(d[i] - luz);
    const lim = Math.min(28, Math.max(12, meio(d) * 6)), vivo = d.map((v) => (v > lim ? 1 : 0));
    // Quadradinho sozinho é chuvisco; o resto vira mancha.
    const viz = (i) => { const x = i % w, y = (i / w) | 0, r = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && x + a >= 0 && x + a < w && y + b >= 0 && y + b < h) r.push(i + a + b * w); return r; };
    const visto = new Uint8Array(n), manchas = [];
    let soma = 0;
    for (let i = 0; i < n; i++) {
      if (!vivo[i] || visto[i]) continue;
      const pilha = [i], eu = []; visto[i] = 1;
      while (pilha.length) { const k = pilha.pop(); eu.push(k); for (const j of viz(k)) if (vivo[j] && !visto[j]) { visto[j] = 1; pilha.push(j); } }
      if (eu.length < 3) continue;
      soma += eu.length;
      const xs = eu.map((k) => k % w), ys = eu.map((k) => (k / w) | 0), x = Math.min(...xs), y = Math.min(...ys);
      manchas.push({ x: x / w, y: y / h, l: (Math.max(...xs) + 1 - x) / w, a: (Math.max(...ys) + 1 - y) / h, n: eu.length });
    }
    return { v: limite(soma / this.cheio), manchas: manchas.sort((a, b) => b.n - a.n).slice(0, 6) };
  }
}

/** Solta no máximo uma mensagem a cada `espaco` ms. */
export class Porteiro {
  constructor(espaco = 230) { this.espaco = espaco; this.ultima = -Infinity; }
  livre(t) { return t - this.ultima >= this.espaco; }
  passou(t) { this.ultima = t; }
}
