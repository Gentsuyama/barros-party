// 13. Molde na Parede: a parede vem com um buraco em forma de pose. Encaixe o corpo antes de ela chegar.
import { acabarPorPontos, encerrarGrupo, fabricar, mudar,                           } from "./camera.js?v=2917761bb5";
import { POSES } from "./conteudo/molde-na-parede.js?v=2917761bb5";
import { daIdade, nomeDe } from "./util.js?v=2917761bb5";

                                                                                                                                                                     

const PAREDES = [18, 12, 8, 6]; // por número de grupos; de 5 em diante, 4, e de 9 em diante, 3
const PASSOU = 60; // encaixe (0 a 100) para atravessar

function vir(e        , agora        ) {
  e.rodada++; e.melhor = {}; e.nota = {};
  // As primeiras vêm devagar.
  const segundos = e.rodada <= 4 ? 10 : e.rodada <= 11 ? 8.5 : 7;
  mudar(e, "vindo", segundos + 0.6, agora); // folga para a última leitura chegar pela rede
  e.chega = agora + segundos * 1000;
}

const pose = (e        ) => POSES[e.ordem[(e.grupo * e.total + Math.max(0, e.rodada - 1)) % e.ordem.length]]; // cada grupo pega outras paredes
const regras                    = {
  numero: 13, cena: "molde", detector: "corpo", medida: { n: 1, max: 100 }, porVez: 2, escolhe: [1, 2, 3],
  novo(_js, op, s, grupos) {
    const validas = daIdade(POSES, op.idade).map((p) => POSES.indexOf(p));
    return { ordem: s.embaralhar(validas), total: PAREDES[grupos - 1] ?? (grupos > 8 ? 3 : 4), melhor: {}, nota: {}, chega: 0, certas: {} };
  },
  comecar(e, agora) { e.rodada = 0; vir(e, agora); },
  receber(e, m, agora) {
    // Só vale a pose de quando a parede chega.
    if (e.fase === "vindo" && agora >= e.chega - 900) for (const { id, n: [v] } of m) e.melhor[id] = Math.max(e.melhor[id] ?? 0, v);
  },
  passar(e, agora) {
    if (e.fase === "vindo") {
      for (const id of e.cam.lugares) {
        const v = e.melhor[id] ?? 0;
        e.nota[id] = v;
        if (v >= PASSOU) { e.pontos[id] += v; e.certas[id] = (e.certas[id] ?? 0) + 1; }
      }
      return mudar(e, "bateu", 4, agora);
    }
    if (e.rodada < e.total) return vir(e, agora);
    encerrarGrupo(e, regras, agora);
  },
  final(e) {
    acabarPorPontos(e, "pontos", e.js.map((j) => `${nomeDe(e.js, j.id)} passou por ${e.certas[j.id] ?? 0} de ${e.total}.`).slice(0, 4).join(" "));
  },
  titulo: (e) => (e.fase === "vindo" ? `${pose(e).nome}!` : e.js.some((j) => e.nota[j.id] >= PASSOU) ? "Passou!" : "Ploft!"),
  som: (e) => (e.fase === "bateu" ? (e.js.some((j) => e.nota[j.id] >= PASSOU) ? `certo:${e.rodada}` : `errado:${e.rodada}`) : `tambor:${e.rodada}`),
  dados: (e) => ({ pose: pose(e).p, chega: e.chega, nota: e.nota, total: e.total, passou: PASSOU }),
};
export const jogo = fabricar(regras);
