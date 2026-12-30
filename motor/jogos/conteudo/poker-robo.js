// Os robôs do poker: quatro níveis e quatro jeitos. Cada um decide só com `Vista`: as próprias cartas e o que está na mesa para todos verem.
                                              
import { FAM, maxTroca, noPote, podeFazer, vivos,                                                  } from "./poker-mesa.js?v=02de06fb7f";
import { forca, valor } from "../../../especiais/poker/cartas.js?v=02de06fb7f";

/** O que uma pessoa naquela cadeira sabe. Nada de carta dos outros, baralho nem semente. */
                     
                                                                                                                                                                                                                                            
                                                                                                                                                                                                                            
                             
  
export function vistaDe(m      , i        )        {
  const l = m.lugares[i], q = m.lugares.length, dist = (k        ) => (k - m.botao - 1 + 2 * q) % q, eles = vivos(m).filter((k) => k !== i);
  return {
    eu: i, cartas: [...l.cartas], mesa: [...m.mesa], variante: m.variante, rua: m.rua, pote: noPote(m), aposta: m.aposta, ficha: m.ficha, grande: m.grande || FAM.passo, pode: podeFazer(m, i), nivel: l.nivel, estilo: l.estilo,
    depois: eles.filter((k) => dist(k) > dist(i)).length, agressor: m.agressor, maxTroca: maxTroca(m), fichas: l.fichas, na: l.na,
    eles: eles.map((k) => { const o = m.lugares[k]; return { i: k, fichas: o.fichas, na: o.na, pos: o.pos, tudo: o.st === "tudo", subidas: m.subidas[k], trocou: o.trocou, maos: o.maos, entrou: o.entrou, subiu: o.subiu, encarou: o.encarou, largou: o.largou }; }),
  };
}

export const NIVEIS = ["", "Aprendiz", "Esperto", "Bom de mesa", "Craque"];
/** solto: joga mais mãos; bravo: aposta em vez de só pagar. */
export const ESTILOS = [{ nome: "tranquilo", solto: 0.6, bravo: 0.25 }, { nome: "atrevido", solto: 0.7, bravo: 0.9 }, { nome: "cauteloso", solto: -0.7, bravo: 0.25 }, { nome: "certeiro", solto: -0.5, bravo: 0.85 }];

/** Antes das cartas da mesa: uma nota para as cartas da mão (fórmula de Chen, com ajuste). */
function nota2(a        , b        )         {
  let x = a >> 2, y = b >> 2; if (x < y) [x, y] = [y, x];
  const base = x === 12 ? 10 : x === 11 ? 8 : x === 10 ? 7 : x === 9 ? 6 : (x + 2) / 2;
  if (x === y) return Math.max(5, base * 2);
  const vao = x - y - 1; return base + ((a & 3) === (b & 3) ? 2 : 0) - [0, 1, 2, 4][Math.min(3, vao)] - (vao > 3 ? 1 : 0) + (vao < 2 && x < 10 ? 1 : 0) + y / 20;
}
const notaDaMao = (cs          , v          ) => {
  if (v === "troca") return valor(cs)          ;
  if (cs.length === 2) return nota2(cs[0], cs[1]);
  let t = 0; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) t += Math.max(0, nota2(cs[i], cs[j])); return t;
};
const NA_MESA                           = { texas: 5, omaha: 5, troca: 0, familia: 3 };

/** Chance de ganhar contra `rivais`. Quem subiu a aposta recebe a melhor de várias mãos sorteadas: quem aposta costuma ter jogo. */
function chanceContra(v       , rivais          , vezes        , s         )         {
  const visto = new Set([...v.cartas, ...v.mesa]), resto           = []; for (let c = 0; c < 52; c++) if (!visto.has(c)) resto.push(c);
  const k = v.cartas.length, falta = NA_MESA[v.variante] - v.mesa.length, notaR = (cs          ) => (v.mesa.length ? (forca(cs, v.mesa, v.variante)          ) : notaDaMao(cs, v.variante)); let soma = 0;
  const pega = (de        ) => { const j = de + Math.floor(s.real() * (resto.length - de)), c = resto[j]; resto[j] = resto[de]; resto[de] = c; };
  for (let q = 0; q < vezes; q++) {
    let topo = 0; const maos             = [];
    for (const m of rivais) {
      let boa                  = null, nb = -Infinity; const inteiras = Math.floor(m) + (s.real() < m % 1 ? 1 : 0);
      for (let t = 0; t < Math.max(1, inteiras); t++) { for (let i = 0; i < k; i++) pega(topo + i); const cs = resto.slice(topo, topo + k); if (inteiras <= 1) { boa = cs; break; } const n = notaR(cs); if (n > nb) { nb = n; boa = cs; } }
      for (const c of boa ) { const j = resto.indexOf(c, topo); resto[j] = resto[topo]; resto[topo++] = c; }
      maos.push(boa );
    }
    const mesa = v.mesa.slice(); for (let i = 0; i < falta; i++) { pega(topo); mesa.push(resto[topo++]); }
    const eu = forca(v.cartas, mesa, v.variante)          ; let iguais = 1;
    for (const h of maos) { const x = forca(h, mesa, v.variante)          ; if (x > eu) { iguais = 0; break; } if (x === eu) iguais++; }
    if (iguais) soma += 1 / iguais;
  }
  return soma / vezes;
}

const redondo = (v       , x        ) => { const p = v.pode, q = Math.round(x / v.ficha) * v.ficha; return q >= p.max || p.max - q < v.grande ? p.max : Math.max(p.min, q); };
const aumentar = (v       , para        )         => ({ a: "aumentar", v: redondo(v, para) });
const ficar = (v       )         => (v.pode.pagar ? { a: "pagar" } : { a: "passar" });
const largar = (v       )         => (v.pode.passar ? { a: "passar" } : { a: "desistir" });
const vezesDe = (v       , x        ) => Math.round(v.variante === "omaha" ? x / 4 : x);

export function pensar(v       , s         )         {
  const E = ESTILOS[v.estilo] ?? ESTILOS[0], k = v.eles.length, P = v.pote, C = v.pode.pagar, preco = C / (P + C || 1), pode = v.pode.max > 0, x = s.real();
  const depoisDe = (parte        ) => v.aposta + parte * (P + C); // aumentar para: a aposta de agora mais uma parte do pote
  if (v.nivel <= 1) { // Aprendiz: gosta de ver as cartas, paga demais e quase não olha o preço
    const f = (v.mesa.length || v.variante === "troca" ? (forca(v.cartas, v.mesa, v.variante)          ) >> 20 : notaDaMao(v.cartas, v.variante) > (v.variante === "omaha" ? 45 : 9) ? 1 : 0);
    const naMesa = v.mesa.length >= 3 ? (valor(v.mesa)          ) >> 20 : 0, tem = f > naMesa;
    if (pode && x < (tem && f >= 2 ? 0.45 : tem ? 0.14 : 0.05) * (0.6 + E.bravo)) return aumentar(v, depoisDe(0.3 + s.real() * 0.7));
    if (!C) return { a: "passar" };
    const grande = C > v.fichas * 0.4 && v.variante !== "familia";
    return s.real() < (tem ? (grande ? 0.65 : 0.93) : grande ? 0.16 : preco > 0.3 ? 0.42 : 0.7) + E.solto * 0.08 ? ficar(v) : largar(v);
  }
  if (v.nivel === 2) { // Esperto: sabe a chance contra cartas quaisquer e olha o preço
    const eq = chanceContra(v, v.eles.map(() => 1), vezesDe(v, 60), s) + (s.real() - 0.5) * 0.14 + E.solto * 0.03, justo = 1 / (k + 1);
    if (!C) return pode && ((eq > justo * 1.35 && s.real() < 0.35 + E.bravo * 0.5) || s.real() < 0.05) ? aumentar(v, depoisDe(0.5)) : { a: "passar" };
    if (pode && eq > Math.max(0.5, justo * 1.9) && s.real() < 0.3 + E.bravo * 0.5) return aumentar(v, depoisDe(0.6));
    return eq > preco + 0.02 ? ficar(v) : largar(v);
  }
  // Os dois de cima leem as apostas dos outros: quem subiu tem mão melhor que a média.
  const craque = v.nivel >= 4;
  const faixa = (o                       ) => {
    let m = 1 + o.subidas * (craque ? 1.1 : 0.8) + (v.rua > 0 && o.na >= v.aposta && v.aposta > 0 && !o.subidas ? 0.5 : 0);
    if (craque) { const solto = (o.entrou + 2) / (o.maos + 6), bravo = (o.subiu + 1.5) / (o.maos + 6); m = 1 + (m - 1) * Math.max(0.45, Math.min(1.5, 0.32 / solto) * Math.min(1.35, Math.sqrt(0.25 / bravo))); if (o.pos > v.grande && !o.subidas) m += Math.max(0, 0.32 - solto) * 1.2; }
    if (v.variante === "troca" && o.trocou >= 0) m += o.trocou === 0 ? 1.6 : o.trocou === 1 ? 0.7 : 0;
    return Math.min(4, m);
  };
  const ms = v.eles.map(faixa).sort((a, b) => b - a).slice(0, 5), eq = chanceContra(v, ms, vezesDe(v, craque ? 260 : 160), s), aposRua = NA_MESA[v.variante] > v.mesa.length || (v.variante === "troca" && v.rua === 0);
  const pos = k ? 1 - v.depois / k : 1, folga = aposRua ? 0.86 + 0.12 * pos : 1; // quem joga por último aproveita melhor a chance que tem
  if (!craque) {
    const e = eq * folga + E.solto * 0.02 + (s.real() - 0.5) * 0.06, justo = 1 / (k + 1);
    if (!C) return pode && (e > justo * 1.2 ? s.real() < 0.45 + E.bravo * 0.45 : s.real() < 0.06 + E.bravo * 0.12 * (k === 1 ? 2 : 1) * pos) ? aumentar(v, depoisDe(0.55 + s.real() * 0.2)) : { a: "passar" };
    if (pode && (e > Math.max(0.5, justo * 1.6) ? s.real() < 0.35 + E.bravo * 0.5 : k === 1 && s.real() < 0.04 * E.bravo)) return aumentar(v, depoisDe(0.75));
    return e > preco + 0.01 ? ficar(v) : largar(v);
  }
  // Craque: conta sem palpite no escuro, aposta conforme a força e só blefa quando a mesa costuma largar.
  const e = eq * folga, justo = 1 / (k + 1), fam = v.variante === "familia";
  if (pode) {
    /** A chance de todos largarem uma aposta deste tamanho (em potes), pelo que cada um já fez nesta partida. */
    const largam = (r        ) => v.eles.reduce((q, o) => { const b = 0.22 + 0.28 * Math.min(1.3, r), c = (o.largou + 8 * b) / (o.encarou + 8); return q * (o.tudo || o.fichas < 2 * r * P ? 0.05 : Math.min(0.8, (c * (0.5 + 0.5 * (b / 0.42))) * (o.subidas ? 0.55 : 1))); }, 1);
    const tamanho = Math.min(1.1, 0.55 + Math.max(0, e - justo) * 0.7 + s.real() * 0.15), forte = C ? e > Math.max(0.53, justo * 1.6) : e > Math.max(justo * 1.18, 0.3), r = fam ? v.pode.max / P : tamanho;
    if (forte) {
      const alvo = redondo(v, depoisDe(tamanho)), poe = alvo - v.na, compromete = !fam && poe > v.fichas * 0.45; // aposta grande: confere a chance contra quem de fato pagaria
      if (!compromete || chanceContra(v, ms.slice(0, 2).map((m) => Math.min(4, m + 0.8)), vezesDe(v, 200), s) > 0.5) { if (s.real() < (C ? 0.75 : 0.85) + E.bravo * 0.15) return { a: "aumentar", v: alvo }; }
    } else if (!fam && k <= 2 && e < justo && (!C || v.eles.every((o) => !o.tudo)) && largam(C ? 1 : 0.6) > (C ? 0.62 : 0.42) - 0.04 * E.bravo && poeBem(v) && s.real() < 0.6) return aumentar(v, depoisDe(C ? 1 : 0.6));
    else if (fam && !C && k === 1 && largam(r) > 0.5) return aumentar(v, v.pode.max);
  }
  return !C ? { a: "passar" } : e > preco + (aposRua ? 0.015 : 0.005) ? ficar(v) : largar(v);
}
/** Blefar só com fichas de sobra dos dois lados. */
const poeBem = (v       ) => v.fichas > 1.5 * v.pote && v.eles.every((o) => o.fichas > v.pote);

/** Que cartas trocar. O aprendiz guarda qualquer figura; os outros procuram a melhor mão e o que está quase pronto. */
export function pensarTroca(v       , s         )           {
  const cs = v.cartas, idx = cs.map((_, i) => i), t = (valor(cs)          ) >> 20, conta = (r        ) => cs.filter((c) => c >> 2 === r).length, ate = (l          ) => l.sort((a, b) => cs[a] - cs[b]).slice(0, v.maxTroca);
  if (t >= 4) return [];
  if (v.nivel <= 1) return ate(idx.filter((i) => conta(cs[i] >> 2) === 1 && (cs[i] >> 2 < 9 || s.real() < 0.3)));
  if (t === 0 || (t === 1 && v.nivel >= 3 && Math.max(...idx.map((i) => (conta(cs[i] >> 2) === 2 ? cs[i] >> 2 : -1))) < 8)) {
    const nps = [0, 1, 2, 3].map((n) => idx.filter((i) => (cs[i] & 3) === n)), quatro = nps.find((l) => l.length === 4); if (quatro) return idx.filter((i) => !quatro.includes(i));
    if (t === 0) for (const fora of idx) { const r = idx.filter((i) => i !== fora).map((i) => cs[i] >> 2).sort((a, b) => a - b); if (r[3] - r[0] === 3 && r[3] < 12) return [fora]; }
  }
  if (t === 0) { const ordem = [...idx].sort((a, b) => cs[b] - cs[a]), guarda = v.nivel >= 3 ? 2 : ordem.filter((i) => cs[i] >> 2 >= 9).length || 1; return ate(ordem.slice(Math.min(4, Math.max(guarda, 5 - v.maxTroca)))); }
  return ate(idx.filter((i) => conta(cs[i] >> 2) === 1)); // par, dois pares e trinca: fica com o que já tem
}
