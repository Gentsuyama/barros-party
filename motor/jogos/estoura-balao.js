// 14. Estoura Balão: cada um na sua faixa, encosta nos balões da sua cor e foge dos espinhos.
import { acabarPorPontos, atrasada, encerrarGrupo, fabricar, lerMarcas, limite, mudar, ritmo,                           } from "./camera.js?v=76cacd76d3";

                                                                                                  
                                                                                                                                                                        // meta = pontos que acabam o jogo quando se joga sem tempo

const DURA = 100, CURTA = 60, META = 60; // uma partida só, que vai apertando. CURTA: com mais de um grupo na fila. META: sem tempo, ganha quem chegar primeiro.
// Do começo ao fim: tempo entre dois balões e tempo de queda, em ms. É para ter uma chuva deles.
const CADA = [380, 240], QUEDA = [4800, 3500];
const entre = ([a, b]          , f        ) => Math.round(a + (b - a) * Math.min(1, Math.max(0, f)));
const FOLGA = 500; // ms de tolerância da rede

function jogar(e        , agora        ) {
  e.rodada++; e.baloes = []; e.foi = {}; e.proximo = agora + 1500; e.meta = META;
  mudar(e, "jogo", limite(e, e.dura), agora);
}

const regras                    = {
  numero: 14, cena: "balao", detector: "corpo", senta: true, porVez: 4,
  novo: (_js, _op, _s, grupos) => ({ dura: grupos > 1 ? CURTA : DURA, baloes: [], foi: {}, proximo: 0, conta: 0, espinhos: {} }),
  comecar(e, agora) { e.rodada = 0; jogar(e, agora); },
  andar(e, agora, s) {
    if (e.fase !== "jogo") return;
    if (e.baloes.some((b) => agora > b.t0 + b.dur + 2 * FOLGA)) {
      e.baloes = e.baloes.filter((b) => agora <= b.t0 + b.dur + 2 * FOLGA);
      for (const id of Object.keys(e.foi)) e.foi[id] = e.foi[id].filter((i) => e.baloes.some((b) => b.i === i));
    }
    // Os mesmos balões, na mesma hora, em todas as faixas: a disputa é justa.
    while (agora >= e.proximo && e.proximo < e.prazo - 2500) {
      const f = (e.proximo - e.de) / (e.dura * 1000), r = s.real(), perto = e.baloes.slice(-2).map((b) => b.x);
      let x = 0;
      for (let k = 0; k < 20; k++) { x = s.int(-145, 145) / 100; if (perto.every((p) => Math.abs(p - x) > 0.5)) break; } // espalha, para o espinho não nascer em cima do balão
      e.baloes.push({ i: ++e.conta, x, t0: e.proximo + 400, dur: entre(QUEDA, f) + s.int(-400, 400), tipo: r < 0.62 ? "cor" : r < 0.7 ? "outro" : "espinho" });
      e.proximo += entre(CADA, f);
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
  passar(e, agora) {
    encerrarGrupo(e, regras, agora);
  },
  final(e) {
    const furou = Object.values(e.espinhos).reduce((t, x) => t + x, 0);
    acabarPorPontos(e, "balões", furou ? `Espinhos cutucados: ${furou}. Ai!` : "E ninguém encostou em espinho!");
  },
  titulo: (e) => (e.op.semTempo ? `Estoure a sua cor! Até ${e.meta}` : "Estoure a sua cor!"),
  som: (e) => `tambor:${e.grupo}`,
  dados: (e) => ({ baloes: e.baloes, foi: e.foi }),
  bot(e, _id, s) {
    const i = e.fase === "jogo" && e.baloes.length ? s.um(e.baloes).i : 0;
    return i ? { tipo: "estouro", v: [[e.cam.modo === "palco" ? s.int(0, e.cam.lugares.length - 1) : 0, i]] } : null;
  },
};
export const jogo = fabricar(regras);
