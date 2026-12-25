// 39. Orquestra Maluca: cada corpo é um instrumento; o maestro pede forte, fraco ou silêncio. O grupo ganha estrelas junto.
import { acabar, encerrarGrupo, fabricar, mudar,                           } from "./camera.js";
                                             

                                             
                                                                                                                                                               

const MUSICAS = 3, PEDIDOS = 12, DURA = 6;
const REACAO = 1300;
/** O som (0 a 100) serve para o pedido? As faixas se encostam de propósito: dúvida conta a favor. */
export const serve = (p        , v        ) => (p === "silencio" ? v <= 14 : p === "fraco" ? v >= 8 && v <= 55 : v >= 45);

function partitura(s         , musicas        )           {
  const p           = [];
  for (let i = 0; i < PEDIDOS * musicas; i++) p.push(s.um((["forte", "fraco", "silencio"]         ).filter((x) => x !== p.at(-1) && !(i % PEDIDOS === 0 && x === "silencio"))));
  return p;
}
const estrelas = (e        ) => {
  const f = e.juntos / e.pedidos.length;
  return f >= 0.8 ? 5 : f >= 0.62 ? 4 : f >= 0.45 ? 3 : f >= 0.25 ? 2 : f > 0 ? 1 : 0;
};
function pedir(e        , agora        ) { e.rodada++; e.conta = {}; mudar(e, "tocar", DURA, agora); }

const regras                    = {
  numero: 39, cena: "orquestra", detector: "corpo", senta: true, medida: { n: 1, max: 100 }, porVez: 4,
  novo: (_js, _op, s, grupos) => ({ pedidos: partitura(s, grupos * Math.max(1, Math.round(MUSICAS / grupos))), porGrupo: PEDIDOS * Math.max(1, Math.round(MUSICAS / grupos)), conta: {}, juntos: 0, ultimo: null, semente: s.int(1, 9999) }),
  comecar(e, agora) { e.rodada = e.grupo * e.porGrupo; pedir(e, agora); },
  receber(e, m, agora) {
    if (e.fase !== "tocar" || agora < e.de + REACAO) return;
    for (const { id, n: [v] } of m) {
      const c = (e.conta[id] ??= [0, 0]);
      c[0]++;
      if (serve(e.pedidos[e.rodada - 1], v)) c[1]++;
    }
  },
  passar(e, agora) {
    if (e.fase === "tocar") {
      // Junto é junto: vale a média do grupo que está na câmera; quem sumiu conta como erro.
      const quem = e.cam.vistos;
      const media = quem.reduce((t, id) => t + (e.conta[id] ? e.conta[id][1] / e.conta[id][0] : 0), 0) / Math.max(1, quem.length);
      e.ultimo = media >= 0.6;
      if (e.ultimo) e.juntos++;
      if (e.rodada % e.porGrupo === 0) return encerrarGrupo(e, regras, agora);
      return e.rodada % PEDIDOS === 0 ? mudar(e, "aplauso", 10, agora) : pedir(e, agora);
    }
    pedir(e, agora);
  },
  final(e) {
    const n = estrelas(e);
    acabar(e, n >= 3 ? e.js.map((j) => j.id) : [], `${"⭐".repeat(n) || "Nenhuma estrela"}${n ? "" : " desta vez"}. A orquestra acertou ${e.juntos} de ${e.pedidos.length} pedidos do maestro. ${n >= 3 ? "Bravo!" : "O maestro pede mais um ensaio!"}`);
  },
  para: (e) => e.fase === "aplauso",
  placar: (e) => [{ nome: "Acertos da orquestra", pontos: e.juntos }],
  titulo: (e) => (e.fase === "tocar" ? { forte: "FORTE!", fraco: "Fraquinho...", silencio: "SILÊNCIO!" }[e.pedidos[e.rodada - 1]] : "Bravo! Descansem."),
  som: (e) => (e.fase === "aplauso" ? `aplauso:${e.rodada}` : undefined),
  dados: (e) => ({
    pedido: e.pedidos[Math.max(0, e.rodada - 1)], depois: e.rodada % PEDIDOS ? e.pedidos[e.rodada] ?? "" : "", ultimo: e.ultimo, estrelas: estrelas(e),
    juntos: e.juntos, total: e.pedidos.length, semente: e.semente + Math.floor(Math.max(0, e.rodada - 1) / PEDIDOS),
  }),
};
export const jogo = fabricar(regras);
