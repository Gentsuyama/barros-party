// 7. Mentira Boa: cada um inventa uma resposta falsa; depois todos procuram a verdadeira.
import { Recusa,                                         } from "./contrato.js?v=4ee0696329";
import { PERGUNTAS,               } from "./conteudo/mentira-boa.js?v=4ee0696329";
import { daIdade, lerEscolha, lerTexto, melhores, normal, placar, quemFalta, seg, pontosDe } from "./util.js?v=4ee0696329";

                                                                        
               
                                                                                                                      
                                                                                                                               
  

const RODADAS = 8, MAX = 40, ACHOU = 1000, ENGANOU = 500;

/** Compara respostas sem artigo, acento, espaço nem "s" do fim. */
export const chave = (s        ) => normal(s).replace(/^(o|a|os|as|um|uma) /, "").replace(/ /g, "").replace(/(..)s$/, "$1") || s.trim().toLowerCase();

const atual = (e        ) => e.perguntas[e.rodada];

function abrirVotacao(e        , s         , agora        ) {
  const q = atual(e);
  const grupos = new Map                     ();
  for (const [id, texto] of Object.entries(e.mentiras)) {
    const g = grupos.get(chave(texto));
    if (g) g.autores.push(id);
    else grupos.set(chave(texto), { texto, autores: [id], certa: false });
  }
  for (const texto of q.casa) if (grupos.size < 2 && !grupos.has(chave(texto))) grupos.set(chave(texto), { texto, autores: [], certa: false });
  e.alternativas = s.embaralhar([...grupos.values(), { texto: q.certa, autores: [], certa: true }]);
  e.fase = "votar"; e.prazo = agora + seg(40);
}
function revelar(e        , agora        ) {
  for (const [id, v] of Object.entries(e.votos)) {
    const a = e.alternativas[Number(v)];
    if (a.certa) e.pontos[id] = (e.pontos[id] ?? 0) + ACHOU;
    else for (const autor of a.autores) e.pontos[autor] = (e.pontos[autor] ?? 0) + ENGANOU;
  }
  e.fase = "revelar"; e.prazo = agora + seg(15);
}
function seguir(e        , agora        ) {
  if (e.rodada + 1 >= e.perguntas.length) { e.fase = "fim"; return; }
  e.rodada++; e.fase = "escrever"; e.prazo = agora + seg(60);
  e.mentiras = {}; e.alternativas = []; e.votos = {};
}
const textoFim = (e        ) => {
  const v = melhores(e.js, e.pontos);
  if (!v.length) return "Ninguém pontuou: a verdade ficou bem escondida!";
  return `${v.map((id) => e.js.find((j) => j.id === id) .nome).join(" e ")} ${v.length > 1 ? "venceram" : "venceu"} com ${e.pontos[v[0]]} pontos de boa lábia!`;
};
const nomes = (e        , ids          ) => ids.map((i) => e.js.find((j) => j.id === i) .nome).join(" e ");

export const jogo                 = {
  numero: 7,
  iniciar(js, op, s, agora) {
    return {
      js, perguntas: s.varios(daIdade(PERGUNTAS, op.idade), RODADAS), rodada: 0, fase: "escrever", prazo: agora + seg(60),
      mentiras: {}, alternativas: [], votos: {}, pontos: {},
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "escrever" && a.tipo === "mentira") {
      if (Object.hasOwn(e.mentiras, id)) throw new Recusa("Você já enviou.");
      const v = lerTexto(a, MAX);
      const q = atual(e);
      if ([q.certa, ...q.tambem].some((c) => chave(c) === chave(v))) throw new Recusa("Essa é a verdade! Invente uma mentira.");
      e.mentiras[id] = v;
      if (Object.keys(e.mentiras).length === e.js.length) abrirVotacao(e, s, agora);
    } else if (e.fase === "votar" && a.tipo === "voto") {
      e.votos[id] = lerEscolha(a, e.alternativas.flatMap((x, i) => (x.autores.includes(id) ? [] : [String(i)])));
      if (Object.keys(e.votos).length === e.js.length) revelar(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "escrever") abrirVotacao(e, s, agora);
    else if (e.fase === "votar") revelar(e, agora);
    else seguir(e, agora);
  },
  visaoDoJogador(e, id) {
    const pergunta = { t: "texto"         , v: atual(e).pergunta, tom: "grande"          };
    if (e.fase === "escrever") {
      const minha = e.mentiras[id];
      return {
        titulo: "Invente uma mentira", prazo: e.prazo,
        blocos: minha === undefined
          ? [pergunta, { t: "entrada", id: "mentira", dica: "Sua resposta falsa", max: MAX, botao: "Enviar" }]
          : [{ t: "texto", v: `Você escreveu: ${minha}` }, { t: "texto", v: "Esperando os outros...", tom: "fraco" }],
      };
    }
    if (e.fase === "votar") return {
      titulo: "Qual é a verdade?", prazo: e.prazo,
      blocos: [pergunta, { t: "escolha", id: "voto", colunas: 1, marcada: e.votos[id], opcoes: e.alternativas.map((x, i) => ({ v: String(i), rotulo: x.texto, off: x.autores.includes(id) })) }],
    };
    if (e.fase === "revelar") {
      const meu = e.votos[id] === undefined ? null : e.alternativas[Number(e.votos[id])];
      const enganados = e.alternativas.flatMap((x, i) => (x.autores.includes(id) ? Object.values(e.votos).filter((v) => v === String(i)) : [])).length;
      return {
        titulo: meu?.certa ? "Achou a verdade!" : meu ? "Era mentira!" : "Sem voto", som: (meu?.certa ? "certo:" : "errado:") + e.rodada,
        blocos: [{ t: "texto", v: `Verdade: ${atual(e).certa}`, tom: "grande" }, { t: "texto", v: `Você enganou ${enganados} ${enganados === 1 ? "pessoa" : "pessoas"}.` }],
      };
    }
    return { titulo: "Fim de jogo", blocos: [{ t: "texto", v: textoFim(e) }, placar(e.js, e.pontos)] };
  },
  visaoDoPalco(e) {
    const num = `Pergunta ${e.rodada + 1} de ${e.perguntas.length}`;
    const pergunta = { t: "texto"         , v: atual(e).pergunta, tom: "grande"          };
    if (e.fase === "escrever") return { titulo: num, prazo: e.prazo, blocos: [pergunta, { t: "texto", v: "Invente uma resposta falsa no celular." }, quemFalta(e.js, (i) => Object.hasOwn(e.mentiras, i))] };
    if (e.fase === "votar") return {
      titulo: "Qual é a verdade?", prazo: e.prazo, som: "tambor:" + e.rodada,
      blocos: [pergunta, { t: "lista", itens: e.alternativas.map((x) => ({ texto: x.texto })) }, quemFalta(e.js, (i) => i in e.votos)],
    };
    if (e.fase === "revelar") return {
      titulo: `Verdade: ${atual(e).certa}`, som: "certo:" + e.rodada, fundo: "festa",
      blocos: [
        pergunta,
        { t: "lista", itens: e.alternativas.map((x, i) => {
          const votos = Object.keys(e.votos).filter((q) => e.votos[q] === String(i));
          return { texto: x.texto, extra: (x.certa ? "VERDADE" : x.autores.length ? `mentira de ${nomes(e, x.autores)}` : "mentira do app") + (votos.length ? ` · ${votos.length} ${votos.length > 1 ? "votos" : "voto"}` : ""), tom: x.certa ? "bom"          : "normal"          };
        }) },
        placar(e.js, e.pontos),
      ],
    };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: textoFim(e), tom: "grande" }, placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: melhores(e.js, e.pontos), texto: textoFim(e), pontos: e.pontos } : null),
  placar: (e) => pontosDe(e.js, e.pontos),
  segredos: (e) => (e.fase === "escrever" ? [{ texto: atual(e).certa, podem: [] }] : []),
};
