// A trava: cada marca tem um dono, escolhido na preparação, e a câmera segue só ele. Tudo em funções puras (testes/rastreio.test.ts).
// Quem passa, quem está no sofá ou quem entra no quadro nunca toma a vaga: se o dono some, ela fica guardada até ele voltar.
// O dono é reconhecido por onde deveria estar, pelo tamanho do corpo e pela cor da roupa. A cor é um punhado de números que só
// existe na memória deste aparelho enquanto o jogo está aberto: não é gravada nem enviada.
import { espacoDaMarca, faixasDaCamera, P } from "./medidas.js?v=f77ef1637f";

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const limite = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const subida = (v, a, b) => limite((v - a) / (b - a));

// ---------- Cor da roupa ----------

/** Largura e altura da miniatura do quadro inteiro de onde saem as cores: ler uma imagem grande de volta da GPU dobraria o tempo da leitura. */
export const MINI = { w: 240, h: 135 };
/**
 * De onde tirar a cor, em pontos da miniatura: [peito, coxa E, coxa D] como { x, y, l, a }, ou null no que não aparece.
 * `p` = pontos crus do MediaPipe (0 a 1) no quadro, que na miniatura tem w por h. O peito vale até para quem só aparece da cintura para cima.
 */
export function caixasDaRoupa(p, w, h) {
  const q = (k) => ({ x: p[k].x * w, y: p[k].y * h }), v = (k) => (p[k].visibility ?? 1) >= 0.5;
  const meio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), cabe = (c) => (c.l >= 2 && c.a >= 2 && c.x >= 0 && c.y >= 0 && c.x + c.l <= w && c.y + c.a <= h ? c : null);
  const oe = q(11), od = q(12), o = meio(oe, od), largo = dist(oe, od), cintura = v(23) && v(24), quadril = meio(q(23), q(24));
  const t = Math.max(cintura ? dist(o, quadril) : largo / 0.72, largo * 1.1, 1), rumo = cintura ? { x: (quadril.x - o.x) / t, y: (quadril.y - o.y) / t } : { x: 0, y: 1 };
  const l = Math.max(largo * 0.55, t * 0.2), a = t * 0.5, c = { x: o.x + rumo.x * t * 0.4, y: o.y + rumo.y * t * 0.4 };
  const coxa = (k, j) => { if (!cintura || !v(j)) return null; const m = meio(q(k), q(j)), z = Math.max(2, t * 0.16); return cabe({ x: m.x - z / 2, y: m.y - z, l: z, a: z * 2 }); };
  return [cabe({ x: c.x - l / 2, y: c.y - a / 2, l, a }), coxa(23, 25), coxa(24, 26)];
}
/** No jogo de careta a roupa é a que aparece logo abaixo do queixo. */
export function caixaDaGola(testa, queixo, w, h) {
  const t = Math.hypot((testa.x - queixo.x) * w, (testa.y - queixo.y) * h), c = { x: queixo.x * w - t * 0.5, y: queixo.y * h + t * 0.45, l: t, a: t * 0.4 };
  return c.x >= 0 && c.y >= 0 && c.x + c.l <= w && c.y + c.a <= h ? c : null;
}
/** A roupa de uma pessoa: [cima, baixo], cada um null ou `coresDe`. `mini` = { data, width, height } da miniatura. */
export function roupaDe(mini, caixas) {
  const [cima, e, d] = caixas.map((c) => {
    if (!c) return null;
    const x0 = Math.floor(c.x), y0 = Math.floor(c.y), x1 = Math.min(mini.width, Math.ceil(c.x + c.l)), y1 = Math.min(mini.height, Math.ceil(c.y + c.a)), r = [];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = (y * mini.width + x) * 4; r.push(mini.data[k], mini.data[k + 1], mini.data[k + 2], 255); }
    return coresDe(r);
  });
  return [cima, e && d ? e.map((x, k) => (x + d[k]) / 2) : e ?? d];
}
/** Pontos RGBA -> 8 cores em roda e 3 cinzas, somando 1. Sombra e luz mudam pouco a conta; estampa vira mistura. */
export function coresDe(rgba) {
  const h = Array(11).fill(0), n = rgba.length / 4;
  for (let i = 0; i < rgba.length; i += 4) {
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2], M = Math.max(r, g, b), d = M - Math.min(r, g, b), v = M / 255;
    const forte = d ? subida(d / M, 0.15, 0.45) * subida(v, 0.12, 0.3) : 0;
    if (forte) {
      const giro = (((M === r ? (g - b) / d : M === g ? 2 + (b - r) / d : 4 + (r - g) / d) + 6) % 6) * (8 / 6), k = Math.floor(giro);
      h[k % 8] += forte * (1 - giro + k); h[(k + 1) % 8] += forte * (giro - k);
    }
    const c = subida(v, 0.1, 0.9) * 2, k = Math.min(1, Math.floor(c));
    h[8 + k] += (1 - forte) * (1 - c + k); h[9 + k] += (1 - forte) * (c - k);
  }
  return h.map((x) => x / n);
}
const igual = (a, b) => a.reduce((s, x, i) => s + Math.min(x, b[i]), 0); // o tanto de cor que as duas têm em comum
/** Quão parecidas são duas roupas, de 0 a 1 (null = não dá para saber). `cor` = [cima, baixo], cada um null ou `coresDe`. A calça só tira nota, nunca dá: calça todo mundo tem escura. */
export function roupaIgual(a, b) {
  if (!a?.[0] || !b?.[0]) return null;
  const cima = igual(a[0], b[0]);
  return a[1] && b[1] ? cima * (0.8 + igual(a[1], b[1]) * 0.2) : cima;
}
const misturar = (a, b, k) => (!a ? b : !b ? a : a.map((x, i) => x + k * (b[i] - x)));

// ---------- Quem é repetido ----------

const FIRMES = [P.nariz, P.ombroE, P.ombroD, P.quadrilE, P.quadrilD];
/** A mesma pessoa lida duas vezes (pelo leitor dela e pela procura): fica a primeira. Duas pessoas se cruzando continuam duas. */
export function semRepetidos(lista) {
  const ficam = [];
  lista.forEach((c, i) => {
    if (!ficam.some((j) => {
      const o = lista[j], t = Math.max(c.corpo.t, o.corpo.t);
      if (Math.abs(Math.log(c.corpo.t / o.corpo.t)) > 0.35) return false;
      return (c.pontos && o.pontos ? FIRMES.reduce((s, k) => s + dist(c.pontos[k], o.pontos[k]), 0) / FIRMES.length : dist(c.corpo, o.corpo)) < 0.35 * t;
    })) ficam.push(i);
  });
  return ficam;
}

// ---------- A trava ----------

const SEGUE = 400;      // ms sem ver o dono em que ainda é "a mesma leitura"; depois disso ele precisa provar que é ele
const PARADO = 900;     // ms parado na marca para ser escolhido
const DESISTE = 8000;   // ms sumido até a mão levantada, na marca, valer como "sou eu" (trocou de casaco, mudou a luz)
const DE_FORA = 4;      // custo de deixar uma marca vazia

export class Trava {
  constructor(marcas, { detector = "corpo", sentados = [] } = {}) {
    Object.assign(this, { marcas, detector, sentados, jogando: false, vez: 0, olhou: -Infinity });
    this.donos = Array(marcas).fill(null); this.rondas = Array(marcas).fill(0); this.vistos = Array.from({ length: marcas }, () => []); this.perto = [];
  }
  /** Acabou a preparação: daqui em diante ninguém troca de dono. */
  comecar() { this.jogando = true; for (const d of this.donos) if (d) d.firme = true; }
  /** "sem" = ninguém escolhido ainda, "seguindo" ou "sumido". */
  situacao(m, t) { const d = this.donos[m]; return !d ? "sem" : t - d.quando > 600 ? "sumido" : "seguindo"; }
  /** Muda quando a marca troca de dono: as medidas guardadas do anterior não servem mais. */
  vezDe(m) { return this.donos[m]?.vez ?? 0; }
  /** Sumido há tanto tempo que a mão levantada na marca vale como "sou eu". */
  aceitaMao(m, t) { const d = this.donos[m]; return !!d && t - d.quando > DESISTE; }

  /**
   * `lista` = gente lida agora: [{ corpo: {x, y, t}, cor, mao, bom, m }], com m = de qual leitor veio (-1 = da procura), na medida dos pontos
   * (altura do quadro = 1). `seguidos` = marcas cujo leitor olhou nesta vez. Devolve, por marca, o índice da pessoa ou -1.
   */
  por(t, lista, aspecto, seguidos = []) {
    const livres = this.ligar(t, lista);
    this.perto = [...this.perto.filter((v) => t - v.t < 300), ...lista.map((c) => ({ x: c.corpo.x, y: c.corpo.y, t }))];
    seguidos.forEach((m) => {
      const d = this.donos[m];
      if (!d || d.quando === t) return;
      // O leitor dele não viu ninguém (pode ser só um piscar) ou está preso em outra pessoa: aí a procura começa já.
      d.falhas += lista.some((c) => c.m === m) ? 2 : 1;
      if (d.falhas >= 2) d.busca = true;
    });
    for (let m = 0; m < this.marcas; m++) this.escolher(m, t, lista, livres, aspecto);
    return this.donos.map((d) => (d && d.quando === t ? d.i : -1));
  }
  /** Liga cada dono à leitura que é dele, todos de uma vez, pelo menor custo somado. Devolve os índices que sobraram. */
  ligar(t, lista) {
    const custos = this.donos.map((d) => lista.map((c) => (d && c.bom ? this.custo(d, c, t) : null)));
    let melhor = { nota: Infinity, usar: [] };
    const usar = [];
    (function tentar(m, nota) {
      if (nota >= melhor.nota) return;
      if (m === custos.length) { melhor = { nota, usar: [...usar] }; return; }
      custos[m].forEach((c, i) => { if (c !== null && !usar.includes(i)) { usar[m] = i; tentar(m + 1, nota + c); } });
      usar[m] = -1; tentar(m + 1, nota + DE_FORA); usar.length = m;
    })(0, 0);
    melhor.usar.forEach((i, m) => { if (i >= 0) this.seguir(this.donos[m], lista[i], i, t, m); });
    return lista.map((_, i) => i).filter((i) => !melhor.usar.includes(i));
  }
  /** null = não pode ser ele. */
  custo(d, c, t) {
    const dt = t - d.quando, k = Math.min(dt, 250) / 1000, longe = dist(c.corpo, { x: d.x + d.vx * k, y: d.y + d.vy * k }) / d.t;
    const porte = Math.abs(Math.log(c.corpo.t / d.t)), roupa = roupaIgual(d.cor, c.cor), alcance = 0.8 + 6 * (dt / 1000);
    // Seguindo: basta não pular longe demais nem trocar de roupa. Voltando: precisa parecer mesmo com ele.
    if (dt <= SEGUE ? longe > alcance || porte > 0.45 || (roupa !== null && roupa < 0.45) : (dt < 1500 && longe > alcance) || porte > 0.4 || (roupa === null ? longe > 1.2 : roupa < 0.6)) return null;
    return Math.min(1, longe / alcance) + porte * 1.5 + (roupa === null ? 0.5 : (1 - roupa) * 3);
  }
  seguir(d, c, i, t, m) {
    const dt = t - d.quando;
    if (dt > SEGUE) { // voltando: três leituras seguidas da mesma pessoa, para um vulto não tomar a vaga
      const v = d.volta;
      d.volta = v && t - v.t < 700 && dist(v, c.corpo) < (0.6 + 5 * ((t - v.t) / 1000)) * d.t ? { ...c.corpo, t, n: v.n + 1 } : { ...c.corpo, t, n: 1 };
      if (d.volta.n < 3) return;
      d.vx = d.vy = 0;
    } else if (dt > 0) {
      const a = 0.5, s = Math.max(dt, 30) / 1000;
      d.vx += a * (limite((c.corpo.x - d.x) / s, -8 * d.t, 8 * d.t) - d.vx); d.vy += a * (limite((c.corpo.y - d.y) / s, -8 * d.t, 8 * d.t) - d.vy);
    }
    const roupa = roupaIgual(d.cor, c.cor);
    // Aprende devagar a luz que muda, mas só quando tem certeza: braço na frente ou gente passando não ensina nada.
    if (!d.cor?.[0]) d.cor = c.cor; else if (c.cor && roupa > 0.8) d.cor = d.cor.map((x, k) => misturar(x, c.cor[k], d.firme ? 0.03 : 0.15));
    d.t += (c.corpo.t - d.t) * (d.firme ? 0.05 : 0.2);
    // Achado pela procura: o leitor dele larga quem estava seguindo e recomeça, já no lugar certo.
    if (c.m !== m) { d.zerar = true; d.area = null; }
    Object.assign(d, { x: c.corpo.x, y: c.corpo.y, quando: t, i, falhas: 0, busca: false, volta: null });
  }
  /** Marca sem dono (ou, na preparação, com dono ainda não firme): escolhe quem levantou a mão ou quem ficou parado na marca. */
  escolher(m, t, lista, livres, aspecto) {
    const d = this.donos[m], sou = this.jogando && this.aceitaMao(m, t);
    if (d?.firme && !sou) return;
    const larga = aspecto / this.marcas, cx = larga * (m + 0.5), alvo = espacoDaMarca(this.detector, larga, this.sentados[m]);
    const nota = (c) => Math.abs(c.x - cx) / larga + 0.6 * Math.abs(Math.log(c.t / alvo));
    const antes = this.vistos[m].filter((v) => t - v.t < 2500); // celular simples passa por cada marca uma vez por segundo
    this.vistos[m] = antes;
    for (const i of livres) {
      const c = lista[i];
      if (!c.bom || Math.abs(c.corpo.x - cx) > larga * 0.5) continue;
      let v = antes.find((o) => t !== o.t && dist(o, c.corpo) < 0.35 * c.corpo.t && Math.abs(Math.log(o.tam / c.corpo.t)) < 0.35);
      if (!v) antes.push((v = { x: c.corpo.x, y: c.corpo.y, tam: c.corpo.t, desde: t, mao: null }));
      v.t = t; v.i = i; v.mao = c.mao ? v.mao ?? t : null;
    }
    const agora = antes.filter((v) => v.t === t).map((v) => ({ ...v, nota: nota(lista[v.i].corpo), acena: v.mao !== null && t - v.mao >= 200 }));
    const bons = agora.filter((v) => v.acena || (!sou && t - v.desde >= PARADO)).sort((a, b) => b.acena - a.acena || a.nota - b.nota), eleito = bons[0];
    if (!eleito || (d && !sou && !eleito.acena && nota(d) - eleito.nota < 0.25)) return;
    livres.splice(livres.indexOf(eleito.i), 1);
    const c = lista[eleito.i];
    this.donos[m] = { ...c.corpo, vx: 0, vy: 0, cor: c.cor, quando: t, i: eleito.i, falhas: 0, busca: false, volta: null, zerar: true, area: null, espera: 1500, firme: this.jogando || eleito.acena, vez: (d?.vez ?? 0) + 1 };
  }

  /**
   * O que olhar na próxima leitura, em pedaços da imagem crua (0 a 1): `seguir` = [{ m, area, zerar }], um leitor por dono, só em volta dele;
   * `olhar` = um pedaço para procurar gente, ou null. Procurar custa o triplo de seguir: só quando falta alguém.
   */
  pedido(t, aspecto) {
    const seguir = [];
    this.donos.forEach((d, m) => {
      if (!d || d.busca) return;
      const corpo = this.detector === "corpo", lado = d.t * (corpo ? 7 : 5), cy = d.y - (corpo ? 0.15 * d.t : 0), a = d.area;
      // Quem está colado fica fora do recorte: ao recomeçar, o leitor pega o corpo mais forte que vir.
      let e = d.x - lado / 2, f = d.x + lado / 2, justo = false;
      for (const v of this.perto) { const k = Math.abs(v.x - d.x); if (k < 0.4 * d.t || k > lado / 2) continue; const corte = Math.max(k / 2, 0.8 * d.t); justo = true; if (v.x < d.x) e = Math.max(e, d.x - corte); else f = Math.min(f, d.x + corte); }
      // O recorte fica parado o quanto der. Mudou, o leitor recomeça: ele guarda onde o corpo estava NO RECORTE e, sem isso, erraria a leitura seguinte.
      const folga = (a?.justo ? 0.5 : 1.5) * d.t, sobrando = a?.justo && !justo && t - a.t > d.espera;
      if (sobrando) d.espera = Math.min(30_000, d.espera * 2); // se o vizinho continua lá, tenta abrir o recorte cada vez menos
      if (!a || sobrando || Math.abs(d.x - a.cx) > folga || Math.abs(cy - a.cy) > folga || Math.abs(Math.log(lado / a.lado)) > 0.3) { d.area = { cx: d.x, cy, lado, justo, t, ...recorte(e, f, cy, lado, aspecto) }; d.zerar = true; }
      seguir.push({ m, area: d.area, zerar: d.zerar });
      d.zerar = false;
    });
    // Primeiro quem falta; de vez em quando, na preparação, também as marcas já escolhidas: alguém pode levantar a mão nelas.
    const todas = [...this.donos.keys()], faltam = todas.filter((m) => !this.donos[m] || this.donos[m].busca), frouxas = todas.filter((m) => !faltam.includes(m) && !this.donos[m].firme);
    const falta = faltam.length > 0, alvos = falta && !(frouxas.length && this.vez % 4 === 3) ? faltam : frouxas;
    let olhar = null;
    if (alvos.length && (!seguir.length || t - this.olhou >= (falta ? 120 : 300))) {
      const m = alvos[this.vez++ % alvos.length], d = this.donos[m], volta = this.rondas[m]++;
      this.olhou = t;
      const f = faixasDaCamera(this.marcas)[this.marcas - 1 - m], marca = { x: f.x, y: 0, l: f.l, a: 1 };
      olhar = !d || !d.busca ? marca : [recorte(d.x - d.t * 3.2, d.x + d.t * 3.2, d.y, d.t * 6.4, aspecto), marca, { x: 0, y: 0, l: 1, a: 1 }][volta % 3];
    }
    return { seguir, olhar };
  }
}
/** Do lado `e` ao lado `f`, na medida dos pontos (já espelhada) -> pedaço da imagem crua. Na beirada ele encolhe, para não puxar o vizinho. */
function recorte(e, f, cy, alto, aspecto) {
  const x = limite(1 - f / aspecto, 0, 0.95), y = limite(cy - alto / 2, 0, 0.9);
  return { x, l: Math.max(0.05, limite(1 - e / aspecto) - x), y, a: Math.max(0.1, limite(cy + alto / 2) - y) };
}
