// 38. Não Ria: um segura o riso na câmera, outro conta piadas e faz graça. Sorriu, acabou o tempo.
import { Recusa,            } from "./contrato.js?v=e68027fb61";
import { abrirTurno, acabarPorPontos, calibrar, fabricar, limite, mudar,           } from "./camera.js?v=e68027fb61";
import { PIADAS } from "./conteudo/nao-ria.js?v=e68027fb61";
import { daIdade, nomeDe } from "./util.js?v=e68027fb61";

                                                                                                                                                       

const DURA = 45, PEDRA = 120; // PEDRA: sem tempo, quem segura isto tudo já provou
const SORRISO = 50; // a partir daqui (0 a 100) é sorriso; precisa de duas leituras seguidas

function novaDupla(e        , agora        ) {
  const [serio, graca] = e.duplas[e.vez];
  e.rodada++; e.ms = 0; e.lida = 0; e.riso = 0; e.riu = false; e.qual++;
  abrirTurno(e.cam, e.cam.modo === "palco" ? [serio, graca] : [serio]);
  calibrar(e, agora);
}
function fechar(e        , riu         , agora        ) {
  e.riu = riu;
  e.pontos[e.duplas[e.vez][0]] += Math.round(e.ms / 1000);
  mudar(e, "nota", 6, agora);
}
const piada = (e        ) => PIADAS[e.piadas[e.qual % e.piadas.length]].v;

export const jogo = fabricar        ({
  numero: 38, cena: "naoria", detector: "rosto", medida: { n: 1, max: 100 },
  novo(js, op, s) {
    const ids = s.embaralhar(js.map((j) => j.id));
    const voltas = ids.length === 2 ? 3 : ids.length <= 4 ? 2 : 1;
    const duplas                     = [];
    // A cada volta muda quem faz a graça.
    for (let v = 0; v < voltas; v++) for (let i = 0; i < ids.length; i++) duplas.push([ids[i], ids[(i + 1 + (v % (ids.length - 1))) % ids.length]]);
    return { duplas, vez: 0, piadas: s.embaralhar(daIdade(PIADAS, op.idade).map((p) => PIADAS.indexOf(p))), qual: -1, ms: 0, lida: 0, riso: 0, riu: false };
  },
  abrir: (e, agora) => novaDupla(e, agora),
  comecar(e, agora) { mudar(e, "segurar", limite(e, e.js.length > 8 ? 25 : DURA), agora); e.lida = agora; },
  receber(e, m, agora) {
    if (e.fase !== "segurar") return;
    const eu = m.find((x) => x.id === e.duplas[e.vez][0]);
    if (!eu) return; // rosto escondido: o tempo não corre
    e.ms += Math.min(1000, agora - e.lida);
    e.lida = agora;
    e.riso = eu.n[0] >= SORRISO ? e.riso + 1 : 0;
    if (e.riso >= 2) fechar(e, true, agora);
    else if (e.op.semTempo && e.ms >= PEDRA * 1000) fechar(e, false, agora);
  },
  agir(e, id, a) {
    if (a.tipo !== "outra") return false;
    if ((e.fase !== "segurar" && e.fase !== "calibrar") || id !== e.duplas[e.vez][1]) throw new Recusa("Quem conta é outra pessoa.");
    e.qual++;
    return true;
  },
  passar(e, agora) {
    if (e.fase === "segurar") return fechar(e, false, agora);
    if (++e.vez < e.duplas.length) return novaDupla(e, agora);
    acabarPorPontos(e, "segundos sem rir");
  },
  titulo: (e) => (e.fase === "segurar" ? `${nomeDe(e.js, e.duplas[e.vez][0])}, não ria!` : e.riu ? "RIU!" : e.ms > 0 ? "Que cara de pedra!" : "Cadê o rosto?"),
  som: (e) => (e.fase === "nota" ? (e.riu ? `errado:${e.rodada}` : `aplauso:${e.rodada}`) : e.fase === "segurar" ? `tambor:${e.rodada}` : undefined),
  dados: (e) => ({ serio: e.duplas[e.vez][0], graca: e.duplas[e.vez][1], segundos: Math.floor(e.ms / 1000), riu: e.riu, total: e.duplas.length, limite: SORRISO }),
  celular(e, id) {
    const [serio, graca] = e.duplas[e.vez];
    if (id === graca && (e.fase === "segurar" || e.fase === "calibrar")) {
      const blocos          = [
        { t: "texto", v: piada(e), tom: "grande" },
        { t: "botao", id: "outra", rotulo: "Outra piada" },
        { t: "texto", v: e.fase === "calibrar" ? `Leia baixinho e espere: ${nomeDe(e.js, serio)} está se preparando.` : "Leia em voz alta, faça voz engraçada e careta!", tom: "fraco" },
      ];
      if (e.fase === "calibrar" && e.cam.demora) blocos.push({ t: "botao", id: "pular", rotulo: "Pular este jogo" });
      return { titulo: `Faça ${nomeDe(e.js, serio)} rir`, prazo: e.prazo, blocos };
    }
    if (id === serio && e.fase === "segurar") return { titulo: "Não ria!", prazo: e.prazo, blocos: [{ t: "emoji", v: "😐" }, { t: "texto", v: "Pense em boleto." }] };
    return null;
  },
  palco: (e) => (e.cam.modo === "aparelho" && e.fase === "segurar" ? { titulo: `${nomeDe(e.js, e.duplas[e.vez][0])}, não ria!`, prazo: e.prazo, blocos: [{ t: "emoji", v: "😐" }, { t: "texto", v: `${Math.floor(e.ms / 1000)} segundos`, tom: "grande" }] } : null),
  segredos: (e) => (e.fase === "segurar" || e.fase === "calibrar" ? [{ texto: piada(e), podem: [e.duplas[e.vez][1]] }] : []),
  bot: (e, _id, s) => (e.fase === "segurar" ? { tipo: "medida", v: e.cam.lugares.map((_, i) => [i, s.int(0, 60)]).slice(0, e.cam.modo === "palco" ? 2 : 1) } : null),
});
