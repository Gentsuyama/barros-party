// 45. Disparada na Feira: corrida sem fim em três pistas. O corpo é o controle: para o lado troca de pista, pular salta, abaixar passa por baixo.
import { acabarPorPontos, encerrarGrupo, fabricar, mudar,                           } from "./camera.js";
                                             

                                                                                            
/** Uma linha da pista: quando ela chega a quem corre (ms desde o começo do trecho) e o que há em cada uma das três pistas. */
                              
                                                                                          

/** O que pode haver numa pista. O mesmo quadro está em web/especiais/camera/medidas.js (`valeNaPista`). */
export const NADA = "0", MOEDA = "1", CAIXOTE = "2", FAIXA = "3", CARRO = "4", IMA = "5";
const DURA = 60, CONTA = 3000, BATIDA = 3, IMA_LINHAS = 9;

/** Sempre há por onde passar, e o caminho nunca pula de uma ponta à outra. */
export function fazerPista(s         )          {
  const l          = [];
  let t = CONTA + 1500, livre = 1, k = 0, antes = "";
  const com = (f                       ) => [0, 1, 2].map(f).join("");
  while (t < CONTA + DURA * 1000 - 1500) {
    if (k % 3 === 2) {
      let tipo = s.um(["carros", "carros", "caixotes", "faixas", "mistura"]);
      if (tipo === antes) tipo = tipo === "caixotes" ? "faixas" : "caixotes";
      antes = tipo;
      if (tipo === "carros") { const outra = s.int(0, 2); l.push([t, com((p) => (p === livre ? MOEDA : p === outra ? NADA : CARRO))]); }
      else if (tipo === "caixotes") l.push([t, com(() => CAIXOTE)]);
      else if (tipo === "faixas") l.push([t, com(() => FAIXA)]);
      else l.push([t, com((p) => (p === livre ? s.um([CAIXOTE, FAIXA]) : CARRO))]);
    } else {
      if (k % 3 === 0) livre = Math.min(2, Math.max(0, livre + s.um([-1, 1])));
      l.push([t, com((p) => (p === livre ? (k % 24 === 12 ? IMA : MOEDA) : NADA))]);
    }
    k++;
    t += Math.round(1000 - 330 * Math.min(1, t / (DURA * 900))); // aperta aos poucos
  }
  return l;
}

/** Vale de uma pista para quem passou por ela correndo (0), saltando (1) ou abaixado (2). */
export const valeNaPista = (c        , acao        ) => (c === CARRO || (c === CAIXOTE && acao !== 1) || (c === FAIXA && acao !== 2) ? -1 : c === NADA ? 0 : 1);

function correr(e        , agora        ) {
  e.rodada++;
  for (const id of e.cam.lugares) Object.assign(e.corre[id], { linha: -1, ima: -1, tombo: 0 });
  mudar(e, "corrida", DURA + CONTA / 1000, agora);
}

const regras                    = {
  numero: 45, cena: "feira", detector: "corpo", senta: true, medida: { n: 3, max: 200 }, porVez: 2,
  novo(js, _op, s, grupos) {
    const trechos = grupos === 1 ? 2 : 1;
    return { trechos, pistas: Array.from({ length: trechos }, () => fazerPista(s)), corre: Object.fromEntries(js.map((j) => [j.id, { moedas: 0, linha: -1, batidas: 0, ima: -1, tombo: 0 }])) };
  },
  comecar(e, agora) { e.rodada = 0; correr(e, agora); },
  receber(e, m, agora) {
    if (e.fase !== "corrida") return;
    const pista = e.pistas[e.rodada - 1];
    for (const { id, n: [linha, onde, acao] } of m) {
      const c = e.corre[id], l = pista[linha];
      // Cada linha vale uma vez, só depois que ela chega, e leitura velha demais não conta.
      if (!l || linha <= c.linha || onde > 2 || acao > 2 || agora < e.de + l[0] - 300 || agora > e.de + l[0] + 4000) continue;
      c.linha = linha;
      const aqui = l[1][onde], v = valeNaPista(aqui, acao);
      if (v < 0) { c.batidas++; c.tombo = agora; c.moedas = Math.max(0, c.moedas - BATIDA); continue; }
      const ima = linha <= c.ima;
      if (aqui === IMA) c.ima = linha + IMA_LINHAS;
      if (aqui === CAIXOTE || aqui === FAIXA) c.moedas += 2;
      else if (aqui === MOEDA || aqui === IMA || (ima && l[1].includes(MOEDA))) c.moedas++;
    }
  },
  passar(e, agora) {
    if (e.fase === "corrida") return mudar(e, "descanso", e.rodada < e.trechos ? 12 : 6, agora);
    if (e.rodada < e.trechos) return correr(e, agora);
    encerrarGrupo(e, regras, agora);
  },
  para: (e) => e.fase === "descanso" && e.rodada < e.trechos,
  placar: (e) => e.js.map((j) => ({ nome: j.nome, pontos: e.corre[j.id].moedas, jogador: j.id })),
  final(e) {
    for (const j of e.js) e.pontos[j.id] = e.corre[j.id].moedas;
    const b = e.js.reduce((t, j) => t + e.corre[j.id].batidas, 0);
    acabarPorPontos(e, "moedas", b ? `Trombadas na feira: ${b}.` : "E ninguém trombou!");
  },
  titulo: (e) => (e.fase === "corrida" ? "Corra pela feira!" : e.rodada < e.trechos ? "Respire! Já vem mais" : "Fim da corrida!"),
  som: (e) => (e.fase === "corrida" ? `tambor:${e.rodada}` : `aplauso:${e.rodada}`),
  fundo: (e) => (e.fase === "corrida" ? "dia" : "festa"),
  dados: (e) => ({ corre: e.corre, pista: e.pistas[Math.max(0, e.rodada - 1)], total: e.trechos }),
  bot(e, _id, s, agora) {
    if (e.fase !== "corrida") return null;
    const linha = e.pistas[e.rodada - 1].findLastIndex((l) => e.de + l[0] <= agora);
    return linha < 0 ? null : { tipo: "medida", v: (e.cam.modo === "palco" ? e.cam.lugares : [0]).map((_, i) => [i, linha, s.int(0, 2), s.int(0, 2)]) };
  },
};
export const jogo = fabricar(regras);
