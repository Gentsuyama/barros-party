// 35. Caça em Casa: ache o objeto pedido, mostre e os outros aprovam. Os três primeiros pontuam.
import { Recusa,                                                  } from "./contrato.js?v=e68027fb61";
import { PEDIDOS } from "./conteudo/caca-em-casa.js?v=e68027fb61";
import { daIdade, lerEscolha, melhores, nomeDe, placar, seg, pontosDe } from "./util.js?v=e68027fb61";

               
                                                                                                               
                                                                     
                                                                                                         
  

const RODADAS = 7;
const PREMIO = [3, 2, 1];
const CUIDADO        = { t: "texto", v: "Sem correr na escada!", tom: "alerta" };
const pedido = (e        )        => ({ t: "texto", v: e.pedidos[e.rodada], tom: "grande" });
const juizes = (e        ) => e.js.map((j) => j.id).filter((i) => i !== e.fila[e.vez]);

function fechar(e        , agora        ) {
  e.fase = "resultado"; e.prazo = agora + seg(8);
  if (!e.fila.length) e.aviso = "Ninguém achou desta vez.";
  else if (!e.aprovados.length) e.aviso = "Nada foi aprovado desta vez.";
  else e.aviso = e.aprovados.map((i, k) => `${nomeDe(e.js, i)} +${PREMIO[k]}`).join(", ");
}
function mostrar(e        , agora        ) {
  if (e.vez >= e.fila.length || e.aprovados.length >= PREMIO.length) return fechar(e, agora);
  e.fase = "mostrar"; e.votos = {}; e.prazo = agora + seg(20);
}
function julgar(e        , agora        ) {
  const v = Object.values(e.votos);
  const nao = v.filter((x) => x === "nao").length;
  if (nao <= v.length - nao) { // empate ou silêncio: aprovado
    const id = e.fila[e.vez];
    e.pontos[id] = (e.pontos[id] ?? 0) + PREMIO[e.aprovados.length];
    e.aprovados.push(id);
  }
  e.vez++;
  mostrar(e, agora);
}
function proxima(e        , agora        ) {
  if (e.rodada + 1 < RODADAS) {
    e.rodada++; e.fila = []; e.vez = 0; e.aprovados = []; e.fase = "procurar"; e.prazo = agora + seg(60);
    return;
  }
  e.fase = "fim";
  e.vencedores = melhores(e.js, e.pontos);
  e.texto = e.vencedores.length
    ? `${e.vencedores.map((i) => nomeDe(e.js, i)).join(" e ")} ${e.vencedores.length > 1 ? "venceram" : "venceu"} a caçada com ${e.pontos[e.vencedores[0]]} pontos!`
    : "A caçada acabou e os objetos continuam escondidos.";
}

export const jogo                 = {
  numero: 35,
  iniciar(js, op, s, agora) {
    return {
      js, pedidos: s.varios(daIdade(PEDIDOS, op.idade), RODADAS).map((p) => p.texto), rodada: 0, fila: [], vez: 0, votos: {},
      aprovados: [], pontos: {}, aviso: "", fase: "procurar", prazo: agora + seg(60), vencedores: [], texto: "",
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "procurar" && a.tipo === "achei") {
      if (e.fila.includes(id)) throw new Recusa("Você já avisou.");
      e.fila.push(id);
      if (e.fila.length === e.js.length) mostrar(e, agora);
      // Com três na fila, quem ainda procura tem só mais um instante.
      else if (e.fila.length === PREMIO.length) e.prazo = Math.min(e.prazo, agora + seg(10));
    } else if (e.fase === "mostrar" && a.tipo === "voto") {
      if (!juizes(e).includes(id)) throw new Recusa("Você não vota no seu.");
      e.votos[id] = lerEscolha(a, ["sim", "nao"]);
      if (juizes(e).every((i) => i in e.votos)) julgar(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "procurar") mostrar(e, agora);
    else if (e.fase === "mostrar") julgar(e, agora);
    else proxima(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Fim da caçada", blocos: [{ t: "texto", v: e.texto }] };
    if (e.fase === "procurar") {
      const pos = e.fila.indexOf(id);
      if (pos >= 0) return { titulo: `Você foi o ${pos + 1}º`, prazo: e.prazo, blocos: [pedido(e), { t: "texto", v: "Segure o objeto. Já vão te chamar." }] };
      return { titulo: "Ache isto!", prazo: e.prazo, som: "tique:" + e.rodada, blocos: [pedido(e), { t: "botao", id: "achei", rotulo: "ACHEI!", cor: "#5ed3b8" }, CUIDADO] };
    }
    if (e.fase === "mostrar") {
      const q = e.fila[e.vez];
      if (q === id) return { titulo: "Mostre agora!", prazo: e.prazo, som: "certo:" + e.rodada + "." + e.vez, blocos: [pedido(e), { t: "texto", v: "Mostre para todo mundo." }] };
      return { titulo: "Vale ou não vale?", prazo: e.prazo, blocos: [
        { t: "texto", v: `${nomeDe(e.js, q)}: ${e.pedidos[e.rodada]}` },
        { t: "escolha", id: "voto", marcada: e.votos[id], colunas: 2, opcoes: [{ v: "sim", rotulo: "Vale", emoji: "👍", cor: "#5ed3b8" }, { v: "nao", rotulo: "Não vale", emoji: "👎", cor: "#ff6b5e" }] }] };
    }
    return { titulo: e.aprovados.includes(id) ? "Você pontuou!" : "Rodada encerrada", prazo: e.prazo, blocos: [{ t: "texto", v: e.aviso }] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Fim da caçada", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placar(e.js, e.pontos)] };
    if (e.fase === "procurar") return { titulo: `Caçada ${e.rodada + 1} de ${RODADAS}`, prazo: e.prazo, som: "tambor:" + e.rodada, blocos: [
      pedido(e), CUIDADO,
      { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: e.fila.includes(j.id) ? `${e.fila.indexOf(j.id) + 1}º` : "procurando", apagado: !e.fila.includes(j.id) })) }] };
    if (e.fase === "mostrar") return { titulo: `Mostra: ${nomeDe(e.js, e.fila[e.vez])}`, prazo: e.prazo, blocos: [
      { t: "jogadores", itens: [{ id: e.fila[e.vez], destaque: true }] }, pedido(e), { t: "texto", v: "Vale? Votem no celular." }] };
    return { titulo: "Placar", prazo: e.prazo, som: (e.aprovados.length ? "aplauso:" : "errado:") + e.rodada, blocos: [{ t: "texto", v: e.aviso }, placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  faltam: (e) => (e.fase === "procurar" ? e.js.filter((j) => !e.fila.includes(j.id)).map((j) => j.id) : e.fase === "mostrar" ? juizes(e).filter((i) => !(i in e.votos)) : []),
  placar: (e) => pontosDe(e.js, e.pontos),
  segredos: () => [],
};
