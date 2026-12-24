// 10. Quiz da Família: cada um responde a pergunta da própria faixa. As últimas rodadas são em equipes.
import { Recusa,                                                                } from "./contrato.js";
import { QUESTOES } from "./conteudo/quiz-da-familia.js";
import { lerEscolha, melhores, nomeDe, placar, quemFalta, seg } from "./util.js";

                                                                  
               
                                                                                                                           
                                                                                                                                               
  

const SOLO = 14, FINAL = 6, TEMPO = 25, VALOR = 100, BONUS = 20;
const NOMES = ["Equipe Sol", "Equipe Lua"];

const item = (e        , id        ) => e.rodadas[e.rodada][e.js.find((j) => j.id === id) .faixa] ;
const naFinal = (e        ) => e.rodada >= SOLO;
const pontosDe = (e        , id        ) => {
  const r = e.respostas[id];
  return r && r.v === item(e, id).certa ? VALOR + r.bonus : 0;
};

/** Duas equipes parelhas pelo placar: 1º e 4º de um lado, 2º e 3º do outro, e assim por diante. */
function formarEquipes(e        ) {
  const fila = [...e.js].sort((a, b) => (e.pontos[b.id] ?? 0) - (e.pontos[a.id] ?? 0));
  e.equipes = [[], []];
  fila.forEach((j, i) => e.equipes[(i + (i >> 1)) % 2].push(j.id));
}
function ver(e        , agora        ) {
  e.ganhos = {};
  // Na final, cada um ganha a média da equipe: assim equipe maior não leva vantagem.
  if (naFinal(e)) for (const time of e.equipes) {
    const media = Math.round(time.reduce((t, id) => t + pontosDe(e, id), 0) / time.length);
    for (const id of time) e.ganhos[id] = media;
  } else for (const j of e.js) e.ganhos[j.id] = pontosDe(e, j.id);
  for (const [id, n] of Object.entries(e.ganhos)) e.pontos[id] = (e.pontos[id] ?? 0) + n;
  e.fase = "ver"; e.prazo = agora + seg(9);
}
function seguir(e        , agora        ) {
  if (e.rodada + 1 >= e.rodadas.length) { e.fase = "fim"; return; }
  e.rodada++;
  if (e.rodada === SOLO) formarEquipes(e);
  e.fase = "responder"; e.prazo = agora + seg(TEMPO); e.respostas = {}; e.ganhos = {};
}
const textoFim = (e        ) => {
  const v = melhores(e.js, e.pontos);
  if (!v.length) return "Ninguém pontuou. Essas perguntas estavam danadas!";
  return `${v.map((i) => nomeDe(e.js, i)).join(" e ")} ${v.length > 1 ? "venceram" : "venceu"} o quiz com ${e.pontos[v[0]]} pontos!`;
};
const titulo = (e        ) => (naFinal(e) ? `Final ${e.rodada - SOLO + 1} de ${FINAL}` : `Pergunta ${e.rodada + 1} de ${SOLO}`);
const listaEquipes = (e        )                         => ({
  t: "lista", itens: e.equipes.map((time, i) => ({ texto: NOMES[i], extra: time.map((id) => nomeDe(e.js, id)).join(", ") })),
});

export const jogo                 = {
  numero: 10,
  iniciar(js, _op, s         , agora) {
    const faixas = [...new Set(js.map((j) => j.faixa))];
    const sorteadas = faixas.map((f) => ({ f, qs: s.varios(QUESTOES.filter((q) => q.idade === f), SOLO + FINAL) }));
    const rodadas = Array.from({ length: SOLO + FINAL }, (_, r) => Object.fromEntries(sorteadas.map(({ f, qs }) => {
      const ordem = s.embaralhar([0, 1, 2, 3]);
      return [f, { pergunta: qs[r].pergunta, opcoes: ordem.map((i) => qs[r].opcoes[i]), certa: ordem.indexOf(0) }];
    }))                             );
    return { js, rodadas, rodada: 0, fase: "responder", prazo: agora + seg(TEMPO), respostas: {}, equipes: [], pontos: {}, ganhos: {} };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase !== "responder" || a.tipo !== "resposta") throw new Recusa("Agora não dá.");
    if (Object.hasOwn(e.respostas, id)) throw new Recusa("Você já respondeu.");
    const v = Number(lerEscolha(a, ["0", "1", "2", "3"]));
    const resto = Math.max(0, Math.min(1, (e.prazo - agora) / seg(TEMPO)));
    e.respostas[id] = { v, bonus: Math.round(BONUS * resto) };
    if (Object.keys(e.respostas).length === e.js.length) ver(e, agora);
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "responder") ver(e, agora);
    else seguir(e, agora);
  },
  visaoDoJogador(e, id) {
    if (e.fase === "fim") return { titulo: "Fim do quiz", blocos: [{ t: "texto", v: textoFim(e) }, placar(e.js, e.pontos)] };
    const q = item(e, id), r = e.respostas[id];
    const equipe = naFinal(e) ? NOMES[e.equipes.findIndex((t) => t.includes(id))] : null;
    if (e.fase === "responder") return {
      titulo: titulo(e), prazo: e.prazo,
      blocos: [
        ...(equipe ? [{ t: "texto"         , v: `${equipe}: podem conversar!`, tom: "alerta"          }] : []),
        { t: "texto", v: q.pergunta, tom: "grande" },
        { t: "escolha", id: "resposta", colunas: 1, marcada: r ? String(r.v) : undefined, opcoes: q.opcoes.map((o, i) => ({ v: String(i), rotulo: o, off: !!r })) },
      ],
    };
    const acertou = r?.v === q.certa;
    return {
      titulo: acertou ? "Acertou!" : r ? "Errou" : "Sem resposta", som: (acertou ? "certo:" : "errado:") + e.rodada,
      blocos: [
        { t: "texto", v: q.pergunta },
        { t: "texto", v: `Resposta: ${q.opcoes[q.certa]}`, tom: "grande" },
        { t: "texto", v: equipe ? `Sua equipe: +${e.ganhos[id] ?? 0}` : `+${e.ganhos[id] ?? 0} pontos`, tom: e.ganhos[id] ? "bom" : "fraco" },
      ],
    };
  },
  visaoDoPalco(e) {
    if (e.fase === "responder") return {
      titulo: titulo(e), prazo: e.prazo, som: "tique:" + e.rodada, fundo: naFinal(e) ? "festa" : undefined,
      blocos: [
        { t: "texto", v: "Cada um responde a sua no celular.", tom: "grande" },
        ...(naFinal(e) ? [listaEquipes(e)] : []),
        quemFalta(e.js, (i) => Object.hasOwn(e.respostas, i)),
      ],
    };
    if (e.fase === "ver") return {
      titulo: "Quem acertou?", som: "aplauso:" + e.rodada,
      blocos: [
        { t: "jogadores", itens: e.js.map((j) => {
          const acertou = e.respostas[j.id]?.v === item(e, j.id).certa;
          return { id: j.id, nota: acertou ? "acertou" : "errou", destaque: acertou, apagado: !acertou };
        }) },
        placar(e.js, e.pontos),
      ],
    };
    return { titulo: "Fim do quiz", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: textoFim(e), tom: "grande" }, placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: melhores(e.js, e.pontos), texto: textoFim(e), pontos: e.pontos } : null),
  segredos: () => [],
};
