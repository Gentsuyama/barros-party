// 14. Estoura Balão: cada um na sua faixa, encosta nos balões da sua cor e foge dos espinhos.
import { acabarPorPontos, atrasada, encerrarGrupo, fabricar, lerMarcas, limite, mudar, ritmo,                           } from "./camera.js";

                                                                                                  
                                                                                                                                                                         // meta = pontos que acabam a rodada quando se joga sem tempo

const RODADAS = [3, 2], DURA = 60, META = 30; // META: sem tempo, a rodada vai até alguém passar quem ia na frente por este tanto. Rodadas por número de grupos; de 3 em diante, 1
// Por rodada: tempo entre dois balões e tempo de queda, em ms. É para ter uma chuva deles.
const CADA = [380, 300, 240], QUEDA = [4800, 4100, 3500];
const FOLGA = 500; // ms de tolerância da rede

function jogar(e        , agora        ) {
  e.rodada++; e.baloes = []; e.foi = {}; e.proximo = agora + 1500; e.meta = Math.max(...e.cam.lugares.map((i) => e.pontos[i])) + META;
  mudar(e, "jogo", limite(e, DURA), agora);
}

const regras                    = {
  numero: 14, cena: "balao", detector: "corpo", senta: true, porVez: 4,
  novo: (_js, _op, _s, grupos) => ({ total: RODADAS[grupos - 1] ?? 1, baloes: [], foi: {}, proximo: 0, conta: 0, espinhos: {} }),
  comecar(e, agora) { e.rodada = 0; jogar(e, agora); },
  andar(e, agora, s) {
    if (e.fase !== "jogo") return;
    if (e.baloes.some((b) => agora > b.t0 + b.dur + 2 * FOLGA)) {
      e.baloes = e.baloes.filter((b) => agora <= b.t0 + b.dur + 2 * FOLGA);
      for (const id of Object.keys(e.foi)) e.foi[id] = e.foi[id].filter((i) => e.baloes.some((b) => b.i === i));
    }
    // Os mesmos balões, na mesma hora, em todas as faixas: a disputa é justa.
    while (agora >= e.proximo && e.proximo < e.prazo - 2500) {
      const r = s.real(), perto = e.baloes.slice(-2).map((b) => b.x);
      let x = 0;
      for (let k = 0; k < 20; k++) { x = s.int(-145, 145) / 100; if (perto.every((p) => Math.abs(p - x) > 0.5)) break; } // espalha, para o espinho não nascer em cima do balão
      e.baloes.push({ i: ++e.conta, x, t0: e.proximo + 400, dur: QUEDA[e.rodada - 1] + s.int(-400, 400), tipo: r < 0.62 ? "cor" : r < 0.7 ? "outro" : "espinho" });
      e.proximo += CADA[e.rodada - 1];
    }
  },
  agir(e, id, a, agora, s) {
    if (a.tipo !== "estouro") return false;
    if (e.fase !== "jogo" && atrasada(e, id)) return true;
    const m = lerMarcas(e.cam, id, a.v, 1, 12, 1e6);
    if (!ritmo(e.cam, id, agora)) return true; // o aparelho repete até ser confirmado
    for (const { id: quem, n } of m) for (const i of new Set(n)) {
      const b = e.baloes.find((x) => x.i === i);
      const foi = (e.foi[quem] ??= []);
      if (!b || foi.includes(i) || agora < b.t0 - FOLGA || agora > b.t0 + b.dur + FOLGA) continue; // atrasado: só não conta
      foi.push(i);
      if (b.tipo === "cor") e.pontos[quem]++;
      if (b.tipo === "espinho") { e.pontos[quem] = Math.max(0, e.pontos[quem] - 1); e.espinhos[quem] = (e.espinhos[quem] ?? 0) + 1; }
    }
    if (e.op.semTempo && e.cam.lugares.some((i) => e.pontos[i] >= e.meta )) regras.passar(e, agora, s);
    return true;
  },
  para: (e) => e.fase === "descanso",
  passar(e, agora) {
    if (e.fase === "jogo" && e.rodada < e.total) return mudar(e, "descanso", 12, agora);
    if (e.fase === "descanso") return jogar(e, agora);
    encerrarGrupo(e, regras, agora);
  },
  final(e) {
    const furou = Object.values(e.espinhos).reduce((t, x) => t + x, 0);
    acabarPorPontos(e, "balões", furou ? `Espinhos cutucados: ${furou}. Ai!` : "E ninguém encostou em espinho!");
  },
  titulo: (e) => (e.fase === "jogo" ? e.op.semTempo ? `Estoure a sua cor! Até ${e.meta}` : "Estoure a sua cor!" : "Respira!"),
  som: (e) => (e.fase === "descanso" ? `aplauso:${e.rodada}` : `tambor:${e.rodada}`),
  dados: (e) => ({ baloes: e.baloes, foi: e.foi, total: e.total }),
  bot(e, _id, s) {
    const i = e.fase === "jogo" && e.baloes.length ? s.um(e.baloes).i : 0;
    return i ? { tipo: "estouro", v: [[e.cam.modo === "palco" ? s.int(0, e.cam.lugares.length - 1) : 0, i]] } : null;
  },
};
export const jogo = fabricar(regras);
