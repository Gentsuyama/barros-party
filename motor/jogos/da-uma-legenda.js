// 27. Dá uma Legenda: uma ilustração maluca, legendas sem nome e voto na melhor (nunca na própria).
import { Recusa,                                                     } from "./contrato.js?v=4ee0696329";
import { IMAGENS,             } from "./conteudo/da-uma-legenda.js?v=4ee0696329";
import { daIdade, lerEscolha, lerTexto, melhores, nomeDe, placar, quemFalta, seg, pontosDe } from "./util.js?v=4ee0696329";

               
                                                                                                              
                                                                                                                   
  

const RODADAS = 7, MAX = 70;

const figura = (e        )        => ({ t: "imagem", src: `img/legendas/${e.imagens[e.rodada].n}.jpg`, alt: e.imagens[e.rodada].alt });
/** Em quais legendas (pela posição) a pessoa pode votar. */
const podeVotar = (e        , id        ) => e.ordem.flatMap((autor, i) => (autor === id ? [] : [String(i)]));
const votantes = (e        ) => e.js.filter((j) => podeVotar(e, j.id).length);
const votosDe = (e        , autor        ) => Object.values(e.votos).filter((v) => e.ordem[Number(v)] === autor).length;

function abrirVotos(e        , s         , agora        ) {
  e.ordem = s.embaralhar(Object.keys(e.legendas));
  if (e.ordem.length < 2) return ver(e, agora);
  e.fase = "votar"; e.prazo = agora + seg(40);
}
function ver(e        , agora        ) {
  for (const v of Object.values(e.votos)) {
    const autor = e.ordem[Number(v)];
    e.pontos[autor] = (e.pontos[autor] ?? 0) + 1;
  }
  e.fase = "ver"; e.prazo = agora + seg(15);
}
function seguir(e        , agora        ) {
  if (e.rodada + 1 >= e.imagens.length) { e.fase = "fim"; return; }
  e.rodada++; e.fase = "escrever"; e.prazo = agora + seg(60); e.legendas = {}; e.ordem = []; e.votos = {};
}
const textoFim = (e        ) => {
  const v = melhores(e.js, e.pontos);
  if (!v.length) return "Sem votos desta vez. As imagens ficaram sem palavras!";
  const n = e.pontos[v[0]];
  return `${v.map((i) => nomeDe(e.js, i)).join(" e ")} ${v.length > 1 ? "venceram" : "venceu"} com ${n} ${n > 1 ? "votos" : "voto"}!`;
};

export const jogo                 = {
  numero: 27,
  iniciar(js, op, s, agora) {
    return { js, imagens: s.varios(daIdade(IMAGENS, op.idade), RODADAS), rodada: 0, fase: "escrever", prazo: agora + seg(60), legendas: {}, ordem: [], votos: {}, pontos: {} };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "escrever" && a.tipo === "legenda") {
      if (Object.hasOwn(e.legendas, id)) throw new Recusa("Você já enviou.");
      e.legendas[id] = lerTexto(a, MAX);
      if (Object.keys(e.legendas).length === e.js.length) abrirVotos(e, s, agora);
    } else if (e.fase === "votar" && a.tipo === "voto") {
      e.votos[id] = lerEscolha(a, podeVotar(e, id));
      if (votantes(e).every((j) => j.id in e.votos)) ver(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "escrever") abrirVotos(e, s, agora);
    else if (e.fase === "votar") ver(e, agora);
    else seguir(e, agora);
  },
  visaoDoJogador(e, id) {
    if (e.fase === "escrever") return Object.hasOwn(e.legendas, id)
      ? { titulo: "Enviada!", prazo: e.prazo, blocos: [{ t: "texto", v: `Sua legenda: ${e.legendas[id]}` }] }
      : { titulo: "Escreva a legenda", prazo: e.prazo, blocos: [{ t: "entrada", id: "legenda", dica: "Curta e engraçada", max: MAX, botao: "Enviar" }] };
    if (e.fase === "votar") return { titulo: "Vote na melhor", prazo: e.prazo, blocos: [
      { t: "escolha", id: "voto", colunas: 1, marcada: e.votos[id], opcoes: e.ordem.map((autor, i) => ({ v: String(i), rotulo: e.legendas[autor], off: autor === id })) }] };
    if (e.fase === "ver") {
      const n = votosDe(e, id);
      return { titulo: n ? "Gostaram!" : "Fica para a próxima", som: "certo:" + e.rodada, blocos: [{ t: "texto", v: `Votos para você: ${n}` }] };
    }
    return { titulo: "Fim de jogo", blocos: [{ t: "texto", v: textoFim(e) }, placar(e.js, e.pontos)] };
  },
  visaoDoPalco(e) {
    const num = `Imagem ${e.rodada + 1} de ${e.imagens.length}`;
    if (e.fase === "escrever") return { titulo: num, prazo: e.prazo, blocos: [figura(e), quemFalta(e.js, (i) => Object.hasOwn(e.legendas, i))] };
    if (e.fase === "votar") return { titulo: "Qual é a melhor?", prazo: e.prazo, som: "tambor:" + e.rodada, blocos: [
      figura(e), { t: "lista", itens: e.ordem.map((autor) => ({ texto: e.legendas[autor] })) }] };
    if (e.fase === "ver") return { titulo: "Votos!", som: "aplauso:" + e.rodada, fundo: "festa", blocos: [
      figura(e),
      e.ordem.length
        ? { t: "lista", itens: [...e.ordem].sort((a, b) => votosDe(e, b) - votosDe(e, a)).map((autor) => ({ texto: e.legendas[autor], jogador: autor, extra: `${nomeDe(e.js, autor)} · ${votosDe(e, autor)}` })) }
        : { t: "texto", v: "Ninguém escreveu desta vez." },
    ] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: textoFim(e), tom: "grande" }, placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: melhores(e.js, e.pontos), texto: textoFim(e), pontos: e.pontos } : null),
  faltam: (e) => (e.fase === "escrever" ? e.js.filter((j) => !Object.hasOwn(e.legendas, j.id)) : e.fase === "votar" ? votantes(e).filter((j) => !(j.id in e.votos)) : []).map((j) => j.id),
  placar: (e) => pontosDe(e.js, e.pontos),
  segredos(e) {
    if (e.fase !== "escrever") return [];
    const todas = Object.values(e.legendas);
    const alt = e.imagens[e.rodada].alt; // uma legenda igual a um pedaço da descrição não conta como vazamento
    return Object.entries(e.legendas).filter(([, x]) => x.length > 3 && !alt.includes(x) && todas.filter((t) => t.includes(x)).length === 1).map(([id, texto]) => ({ texto, podem: [id] }));
  },
};
