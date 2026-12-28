// 37. Careta Espelho: imite a careta da tela e segure por 2 segundos. Cinco rodadas.
import { acabarPorPontos, encerrarGrupo, fabricar, limite, mudar,                           } from "./camera.js?v=76cacd76d3";
import { CARETAS } from "./conteudo/careta-espelho.js?v=76cacd76d3";
import { daIdade } from "./util.js?v=76cacd76d3";

                                                                                                                      

const RODADAS = 5;
const SEGURAR = 2000;
const BOA = 92, BOA_SEM_TEMPO = 80; // todos fizeram esta nota: não precisa esperar o fim

function ver(e        , agora        ) {
  e.rodada++; e.ultimas = {}; e.melhor = {};
  mudar(e, "ver", e.grupos.length > 1 ? 5 : 7, agora);
}
function fechar(e        , agora        ) {
  for (const id of e.cam.lugares) e.pontos[id] += e.melhor[id] ?? 0;
  mudar(e, "nota", e.grupos.length > 1 ? 6 : 9, agora);
}

const careta = (e        ) => CARETAS[e.ordem[(e.grupo * RODADAS + Math.max(0, e.rodada - 1)) % e.ordem.length]]; // cada grupo vê outras caretas
const regras                    = {
  numero: 37, cena: "careta", detector: "rosto", medida: { n: 1, max: 100 }, porVez: 4,
  novo: (_js, op, s) => ({ ordem: s.embaralhar(daIdade(CARETAS, op.idade).map((c) => CARETAS.indexOf(c))), ultimas: {}, melhor: {} }),
  comecar(e, agora) { e.rodada = 0; ver(e, agora); },
  receber(e, m, agora) {
    if (e.fase !== "imitar") return;
    for (const { id, n: [v] } of m) {
      // A nota é a pior leitura de uma janela de 2 segundos sem buraco; careta que não segurou vale metade.
      const antes = e.ultimas[id] ?? [];
      const l = [...(antes.length && agora - antes.at(-1) [0] > 1000 ? [] : antes), [agora, v]                    ];
      while (l.length > 2 && agora - l[1][0] >= SEGURAR) l.shift();
      e.ultimas[id] = l;
      const segurou = agora - l[0][0] >= SEGURAR && l.length >= 4;
      e.melhor[id] = Math.max(e.melhor[id] ?? 0, segurou ? Math.min(...l.map((x) => x[1])) : 0, Math.round(v / 2));
    }
    if (e.cam.vistos.length && e.cam.lugares.every((id) => (e.melhor[id] ?? 0) >= (e.op.semTempo ? BOA_SEM_TEMPO : BOA) || e.cam.fora.includes(id))) fechar(e, agora);
  },
  passar(e, agora) {
    if (e.fase === "ver") return mudar(e, "imitar", limite(e, e.grupos.length > 1 ? 14 : 22), agora);
    if (e.fase === "imitar") return fechar(e, agora);
    if (e.rodada < RODADAS) return ver(e, agora);
    encerrarGrupo(e, regras, agora);
  },
  final(e) {
    acabarPorPontos(e, "pontos de careta");
  },
  titulo: (e) => (e.fase === "nota" ? `Careta ${e.rodada} de ${RODADAS}` : careta(e).nome),
  som: (e) => (e.fase === "imitar" ? `tambor:${e.rodada}` : e.fase === "nota" ? `aplauso:${e.rodada}` : `tique:${e.rodada}`),
  fundo: (e) => (e.fase === "nota" ? "festa" : undefined),
  dados: (e) => ({ alvo: careta(e).alvo, melhor: e.melhor, total: RODADAS }),
};
export const jogo = fabricar(regras);
