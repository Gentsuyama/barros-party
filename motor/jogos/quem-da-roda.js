// 9. Quem da Roda?: voto secreto em quem combina mais; ponto para quem votou com a maioria.
import { Recusa,                           } from "./contrato.js?v=f77ef1637f";
import { PERGUNTAS } from "./conteudo/quem-da-roda.js?v=f77ef1637f";
import { contar, daIdade, escolhaDeJogador, lerEscolha, melhores, nomeDe, placar, quemFalta, seg, pontosDe } from "./util.js?v=f77ef1637f";

               
                                                                                                   
                                                                                   
  

const RODADAS = 10;

/** Os mais votados, só quando alguém recebeu pelo menos dois votos. */
function maioria(e        ) {
  const c = contar(e.votos);
  return c.mais.length && c.total[c.mais[0]] >= 2 ? c.mais : [];
}
function ver(e        , agora        ) {
  const top = maioria(e);
  for (const [id, v] of Object.entries(e.votos)) if (top.includes(v)) e.pontos[id] = (e.pontos[id] ?? 0) + 1;
  e.fase = "ver"; e.prazo = agora + seg(25); e.prontos = [];
}
function seguir(e        , agora        ) {
  if (e.rodada + 1 >= e.perguntas.length) { e.fase = "fim"; return; }
  e.rodada++; e.fase = "votar"; e.prazo = agora + seg(30); e.votos = {}; e.prontos = [];
}
const manchete = (e        ) => {
  const top = maioria(e);
  return top.length ? top.map((i) => nomeDe(e.js, i)).join(" e ") + "!" : "Votos espalhados!";
};
const textoFim = (e        ) => {
  const v = melhores(e.js, e.pontos);
  if (!v.length) return "Ninguém concordou com ninguém. Que roda diferente!";
  return `${v.map((i) => nomeDe(e.js, i)).join(" e ")} ${v.length > 1 ? "conhecem" : "conhece"} melhor a roda, com ${e.pontos[v[0]]} pontos!`;
};

export const jogo                 = {
  numero: 9,
  iniciar(js, op, s, agora) {
    return {
      js, perguntas: s.varios(daIdade(PERGUNTAS, op.idade), RODADAS).map((p) => p.pergunta), rodada: 0, fase: "votar", prazo: agora + seg(30),
      votos: {}, prontos: [], pontos: {},
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "votar" && a.tipo === "voto") {
      e.votos[id] = lerEscolha(a, e.js.map((j) => j.id));
      if (Object.keys(e.votos).length === e.js.length) ver(e, agora);
    } else if (e.fase === "ver" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === e.js.length) seguir(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "votar") ver(e, agora);
    else seguir(e, agora);
  },
  visaoDoJogador(e, id) {
    if (e.fase === "votar") return {
      titulo: "Vote em segredo", prazo: e.prazo,
      blocos: [{ t: "texto", v: e.perguntas[e.rodada], tom: "grande" }, escolhaDeJogador("voto", e.js, e.votos[id])],
    };
    if (e.fase === "ver") {
      const com = maioria(e).includes(e.votos[id]);
      return { titulo: com ? "Ponto para você!" : "Sem ponto", som: (com ? "certo:" : "errado:") + e.rodada, blocos: [
        { t: "texto", v: "Conversem e se defendam!" }, { t: "botao", id: "pronto", rotulo: "Próxima pergunta", off: e.prontos.includes(id) }] };
    }
    return { titulo: "Fim de jogo", blocos: [{ t: "texto", v: textoFim(e) }, placar(e.js, e.pontos)] };
  },
  visaoDoPalco(e) {
    const pergunta = { t: "texto"         , v: e.perguntas[e.rodada], tom: "grande"          };
    if (e.fase === "votar") return { titulo: `Pergunta ${e.rodada + 1} de ${e.perguntas.length}`, prazo: e.prazo, blocos: [pergunta, quemFalta(e.js, (i) => i in e.votos)] };
    if (e.fase === "ver") {
      const { total } = contar(e.votos);
      const top = maioria(e);
      const votados = e.js.filter((j) => total[j.id]).sort((a, b) => total[b.id] - total[a.id]);
      return { titulo: manchete(e), prazo: e.prazo, som: "aplauso:" + e.rodada, fundo: "festa", blocos: [
        pergunta,
        { t: "jogadores", itens: votados
          .map((j) => ({ id: j.id, nota: `${total[j.id]} ${total[j.id] > 1 ? "votos" : "voto"}`, destaque: top.includes(j.id) })) },
        { t: "texto", v: votados.length ? "Agora se defendam!" : "Ninguém votou desta vez." },
      ] };
    }
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: textoFim(e), tom: "grande" }, placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: melhores(e.js, e.pontos), texto: textoFim(e), pontos: e.pontos } : null),
  faltam: (e) => (e.fase === "votar" ? e.js.filter((j) => !(j.id in e.votos)).map((j) => j.id) : []),
  placar: (e) => pontosDe(e.js, e.pontos),
  segredos: () => [],
};
