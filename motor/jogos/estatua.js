// 12. Estátua: dance enquanto toca, congele quando parar. A câmera não reconhece ninguém: só vê onde a imagem mexeu.
// Na tela grande a turma toda joga junta e soma os mesmos pontos; com a câmera de cada aparelho, cada um tem a sua nota.
import { acabar, acabarPorPontos, encerrarGrupo, fabricar, mudar,                           } from "./camera.js?v=2917761bb5";
import { nomeDe } from "./util.js?v=2917761bb5";

                                                      
                                                                                                                                                                                                                              

const RODADAS = 8, META = 60; // média por parada para a turma vencer a câmera
const REACAO = 1200;   // ms depois de a música parar: ninguém congela na hora
const PREGUICA = 12;   // média de mexida (0 a 100) abaixo disto é não dançar
const MULTA = 30;

/** De quem é a medida: da turma inteira ou de um aparelho. */
const TURMA = "turma", dono = (e        , id        ) => (e.cam.modo === "palco" ? TURMA : id);

function dancar(e        , agora        , segundos        ) {
  e.rodada++; e.danca = {}; e.parada = {}; e.nota = {};
  mudar(e, "danca", segundos, agora);
}
function somar(onde                      , id        , v        ) {
  const x = (onde[id] ??= { soma: 0, pico: 0, n: 0 });
  x.soma += v; x.n++; x.pico = Math.max(x.pico, v);
}

const regras                    = {
  numero: 12, cena: "estatua", detector: "movimento", medida: { n: 1, max: 100 },
  novo: (_js, _op, s) => ({ total: RODADAS, danca: {}, parada: {}, nota: {}, semente: s.int(1, 9999), tremeu: {} }),
  comecar(e, agora, s) { e.rodada = 0; dancar(e, agora, s.int(9, 15)); },
  receber(e, m, agora) {
    for (const { id: quem, n: [v] } of m) {
      const id = dono(e, quem);
      if (e.fase === "danca" && agora > e.de + 1500) somar(e.danca, id, v);
      if (e.fase === "parada" && agora > e.de + REACAO) somar(e.parada, id, v);
    }
  },
  passar(e, agora, s) {
    if (e.fase === "danca") return mudar(e, "parada", 6, agora);
    if (e.fase === "parada") {
      for (const id of new Set(e.cam.lugares.map((i) => dono(e, i)))) {
        const p = e.parada[id], d = e.danca[id];
        const parado = !!d && d.soma / d.n < PREGUICA;
        // Quem saiu da câmera na hora de congelar não ganha nada.
        const ganhou = p ? Math.max(0, Math.round(100 - p.soma / p.n - p.pico * 0.5) - (parado ? MULTA : 0)) : 0;
        e.nota[id] = { ganhou, parado, visto: !!p };
        for (const i of id === TURMA ? e.cam.lugares : [id]) e.pontos[i] += ganhou;
        if (p) e.tremeu[id] = Math.max(e.tremeu[id] ?? 0, p.pico);
      }
      return mudar(e, "nota", 5, agora);
    }
    if (e.rodada < e.total) return dancar(e, agora, s.int(7, 15));
    encerrarGrupo(e, regras, agora);
  },
  final(e) {
    if (e.cam.modo === "palco") {
      const media = Math.round((e.pontos[e.js[0].id] ?? 0) / e.total);
      return acabar(e, media >= META ? e.js.map((j) => j.id) : [], media >= META ? `A turma venceu a câmera! Média de ${media} por parada.` : `A câmera venceu: média de ${media} por parada, e precisava de ${META}. Revanche?`);
    }
    const pior = Object.keys(e.tremeu).sort((a, b) => e.tremeu[b] - e.tremeu[a])[0];
    acabarPorPontos(e, "pontos", e.js.length > 1 && pior && e.tremeu[pior] > 30 ? `A maior tremida foi de ${nomeDe(e.js, pior)}.` : "");
  },
  titulo: (e) => (e.fase === "danca" ? "Dance!" : e.fase === "parada" ? "ESTÁTUA!" : `Parada ${e.rodada} de ${e.total}`),
  semRelogio: (e) => e.fase === "danca", // o fim da música é surpresa
  som: (e) => (e.fase === "parada" ? `susto:${e.rodada}` : e.fase === "nota" ? `certo:${e.rodada}` : undefined),
  fundo: (e) => (e.fase === "danca" ? "festa" : e.fase === "parada" ? "perigo" : undefined),
  placar: (e) => (e.cam.modo === "palco" ? [{ nome: "Pontos da turma", pontos: e.pontos[e.js[0].id] ?? 0 }] : e.js.map((j) => ({ nome: j.nome, pontos: e.pontos[j.id] ?? 0, jogador: j.id }))),
  dados: (e) => ({ nota: e.nota, turma: e.cam.modo === "palco", semente: e.semente + e.rodada, total: e.total }),
};
export const jogo = fabricar(regras);
