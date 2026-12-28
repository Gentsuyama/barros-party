// 33. Cabo de Guerra: uma puxada só. Toque no ritmo do tambor. Equipe junta puxa mais que equipe apressada.
import { PALCO, Recusa,                                      } from "./contrato.js?v=e68027fb61";
import { DOIS_TIMES, repartir, seg, timeEm, pontosDosTimes } from "./util.js?v=e68027fb61";

                                      
               
                                                                                                               
                                                                                                                     
                                                                                                                                                                                       
  

const TIMES = DOIS_TIMES.map((t) => t.nome);
const BPM = 96;
const DURA = 80;
const FORCA = 3; // a equipe perfeita contra ninguém leva uns 13 s para vencer; cada batida vale mais que a anterior, para a corda decidir sozinha

const meu = (e        , id        ) => (e.times[0].includes(id) ? 0 : 1);

function preparar(e        , agora        ) {
  e.fase = "preparar"; e.prazo = agora + seg(5); e.t0 = e.prazo; e.periodo = Math.round(60000 / BPM);
  e.pos = 0; e.fechadas = 0; e.batidas = {}; e.ultimo = {}; e.ganhou = -1;
}

/** Quanto uma equipe puxa numa batida: precisão vezes união. A rapidez não conta. */
export function forca(time          , toques                       )         {
  const bons = time.map((i) => toques[i]).filter((t) => t && t.q > 0);
  if (!bons.length) return 0;
  const n = time.length, soma = bons.reduce((a, t) => a + t.q, 0);
  let f = (soma / n) * (0.4 + 0.6 * (bons.length / n));
  const instantes = bons.map((t) => t.v);
  if (n > 1 && bons.length === n && Math.max(...instantes) - Math.min(...instantes) <= 130) f *= 1.25;
  return f;
}

function fecharBatidas(e        , agora        ) {
  // Uma batida fecha meio tempo depois, mais uma folga para o toque chegar pela rede.
  while (agora >= e.t0 + e.fechadas * e.periodo + e.periodo / 2 + 500 && Math.abs(e.pos) < 100) {
    const toques = e.batidas[e.fechadas] ?? {};
    e.pos = Math.max(-100, Math.min(100, e.pos + (forca(e.times[1], toques) - forca(e.times[0], toques)) * FORCA * (1 + e.fechadas / 9)));
    delete e.batidas[e.fechadas];
    e.fechadas++;
  }
}
function fecharRodada(e        , agora        ) {
  e.ganhou = Math.abs(e.pos) < 1 ? -1 : e.pos > 0 ? 1 : 0;
  if (e.ganhou >= 0) e.vitorias[e.ganhou]++;
  e.fase = "placar"; e.prazo = agora + seg(6);
}
function acabar(e        ) {
  e.fase = "fim"; const v = e.ganhou;
  if (v < 0) { e.vencedores = []; e.texto = "Empate! A corda não quis escolher ninguém."; return; }
  e.vencedores = [...e.times[v]];
  e.texto = `${TIMES[v]} venceu o Cabo de Guerra${Math.abs(e.pos) >= 100 ? "" : ", com a corda mais perto"}!`;
}

const dadosCorda = (e        ) => ({
  t: "especial"         , nome: "corda",
  dados: { fase: e.fase, pos: Math.round(e.pos), t0: e.t0, periodo: e.periodo, times: e.times, equipes: DOIS_TIMES, vitorias: e.vitorias, ganhou: e.ganhou },
});
const deQuem = (e        ) => (Math.abs(e.pos) < 5 ? "A corda está no meio." : `A corda está com ${TIMES[e.pos > 0 ? 1 : 0]}.`);

export const jogo                 = {
  numero: 33,
  times: () => DOIS_TIMES,
  timeDe: (e, id) => timeEm(e.times, id),
  iniciar(js, op, s, agora) {
    return {
      js, times: repartir(js, 2, s), rodada: 0, t0: 0, periodo: 750, pos: 0,
      fechadas: 0, batidas: {}, ultimo: {}, vitorias: [0, 0], ganhou: -1, fase: "times", prazo: agora + seg(8), vencedores: [], texto: "", semTempo: op.semTempo,
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (a.tipo !== "toque" || (e.fase !== "puxar" && e.fase !== "preparar")) throw new Recusa("Agora não dá.");
    const v = a.v;
    // O instante vem do aparelho: só vale perto do relógio do servidor, para a frente e sem repetir.
    if (typeof v !== "number" || !Number.isFinite(v) || v < agora - 800 || v > agora + 250) throw new Recusa("Toque atrasado.");
    const k = Math.round((v - e.t0) / e.periodo);
    if (k < 0 || k < e.fechadas) throw new Recusa("Ainda não começou.");
    if (e.ultimo[id] !== undefined && v <= e.ultimo[id]) throw new Recusa("Toque repetido.");
    const apressado = e.ultimo[id] !== undefined && v - e.ultimo[id] < e.periodo * 0.6;
    const batida = (e.batidas[k] ??= {});
    const desvio = Math.abs(v - (e.t0 + k * e.periodo));
    batida[id] = { v, q: apressado || batida[id] ? 0 : desvio <= 90 ? 1 : desvio <= 180 ? 0.5 : 0 };
    e.ultimo[id] = v;
  },
  tempo(e, agora) {
    if (e.fase === "fim") return;
    if (e.fase === "puxar") {
      fecharBatidas(e, agora);
      if (Math.abs(e.pos) >= 100 || (!e.semTempo && agora >= e.prazo)) fecharRodada(e, agora);
      return;
    }
    if (agora < e.prazo) return;
    if (e.fase === "times") preparar(e, agora);
    else if (e.fase === "preparar") { e.fase = "puxar"; e.prazo = e.t0 + seg(DURA); }
    else acabar(e);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Sua equipe venceu!" : "Fim de jogo", blocos: [{ t: "texto", v: e.texto }] };
    const time = meu(e, id);
    if (e.fase === "times") return { titulo: `Você é do ${TIMES[time]}`, prazo: e.prazo, blocos: [
      { t: "emoji", v: time === 0 ? "🟡" : "🔴" }, { t: "texto", v: "Toque junto com o tambor. Juntos puxam mais." }] };
    if (e.fase === "placar") return { titulo: e.ganhou < 0 ? "Deu empate" : e.ganhou === time ? "Puxaram bem!" : "Quase!", prazo: e.prazo, blocos: [{ t: "texto", v: e.ganhou < 0 ? "Ninguém cedeu." : `${TIMES[e.ganhou]} puxou a corda!`, tom: "grande" }] };
    return { titulo: TIMES[time], prazo: e.prazo, blocos: [{ t: "especial", nome: "ritmo", dados: { fase: e.fase, t0: e.t0, periodo: e.periodo, time, pos: Math.round(e.pos) } }] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Fim do cabo", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, dadosCorda(e)] };
    const titulo = e.fase === "times" ? "Formando as equipes" : e.fase === "preparar" ? "Preparar!" : e.fase === "puxar" ? "PUXEM!" : e.ganhou < 0 ? "Empate!" : `${TIMES[e.ganhou]} puxou!`;
    return { titulo, prazo: e.prazo, som: e.fase === "placar" ? "aplauso:" + e.rodada : undefined, blocos: [dadosCorda(e), { t: "texto", v: deQuem(e), tom: "grande" }] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  relogioCorre: (e) => e.fase === "preparar" || e.fase === "puxar", // o tambor é o relógio
  continuar(e, agora) { if (e.fase !== "puxar") return false; fecharRodada(e, agora); return true; },
  placar: (e) => pontosDosTimes(e.vitorias),
  segredos: () => [],
  bot(e, id, s, agora) {
    if (id === PALCO || (e.fase !== "puxar" && e.fase !== "preparar")) return null;
    const k = Math.round((agora - e.t0) / e.periodo);
    const v = Math.round(e.t0 + k * e.periodo + s.int(-160, 160));
    if (k < 0 || v < agora - 700 || v > agora + 200) return null;
    return { tipo: "toque", v };
  },
};
