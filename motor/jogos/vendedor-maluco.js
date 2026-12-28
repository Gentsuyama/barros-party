// 31. Vendedor Maluco: desenhe uma invenção, venda e receba investimento.
import { Recusa,                                                              } from "./contrato.js?v=e68027fb61";
import { PROBLEMAS } from "./conteudo/vendedor-maluco.js?v=e68027fb61";
import { daIdade, estaoJuntos, lerDesenho, lerEscolha, lerTexto, melhores, nomeDe, placar, quemFalta, seg, pontosDe } from "./util.js?v=e68027fb61";

                                                                                                          
               
                                                                                                                   
                                                                                  
                                                                                                                   
  

const MOEDAS = 5;
const daPessoa = (e        , id        ) => e.inv.find((i) => i.dono === id) ;
const prontas = (e        ) => e.inv.filter((i) => i.tracos);
const nomeInv = (e        , i          ) => i.nome || `Invenção de ${nomeDe(e.js, i.dono)}`;
const gastas = (e        , id        ) => Object.values(e.apostas[id] ?? {}).reduce((a, b) => a + b, 0);
const opcoesDe = (e        , id        ) => prontas(e).filter((i) => i.dono !== id);

function abrirRodada(e        , agora        ) {
  const ini = e.rodada * e.js.length;
  e.inv = e.js.map((j, k) => ({ dono: j.id, problema: e.baralho[(ini + k) % e.baralho.length], tracos: null, nome: "", recebeu: 0 }));
  e.apostas = {}; e.vez = 0; e.fase = "desenhar"; e.prazo = agora + seg(120);
}
function vender(e        , agora        ) {
  if (!prontas(e).length) return parcial(e, agora);
  e.fase = "vender"; e.vez = 0; e.prazo = agora + seg(30);
}
function proximaVenda(e        , agora        ) {
  if (++e.vez < prontas(e).length) e.prazo = agora + seg(30);
  else { e.fase = "investir"; e.prazo = agora + seg(60); }
}
function parcial(e        , agora        ) {
  for (const a of Object.values(e.apostas)) for (const [alvo, n] of Object.entries(a)) {
    e.pontos[alvo] = (e.pontos[alvo] ?? 0) + n;
    daPessoa(e, alvo).recebeu += n;
  }
  e.apostas = {}; e.fase = "parcial"; e.prazo = agora + seg(10);
}
function seguir(e        , agora        ) {
  if (e.rodada + 1 < e.rodadas) { e.rodada++; abrirRodada(e, agora); return; }
  e.fase = "fim";
  e.vencedores = melhores(e.js, e.pontos);
  e.texto = e.vencedores.length
    ? `${e.vencedores.map((i) => nomeDe(e.js, i)).join(" e ")} ${e.vencedores.length > 1 ? "venderam mais e levaram" : "vendeu mais e levou"} ${e.pontos[e.vencedores[0]]} moedas${e.vencedores.length > 1 ? " cada" : ""}!`
    : "A feira fechou sem nenhuma venda.";
}

export const jogo                 = {
  numero: 31,
  iniciar(js, op, s, agora) {
    const e         = {
      js, juntos: estaoJuntos(op), baralho: s.embaralhar(daIdade(PROBLEMAS, op.idade)).map((p) => p.texto), rodada: 0,
      rodadas: js.length <= 4 ? 3 : js.length <= 7 ? 2 : 1, inv: [], vez: 0, apostas: {}, pontos: {},
      fase: "desenhar", prazo: 0, vencedores: [], texto: "",
    };
    abrirRodada(e, agora);
    return e;
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    const todosProntos = () => e.inv.every((i) => i.tracos && i.nome);
    if (e.fase === "desenhar" && a.tipo === "desenho") {
      if (daPessoa(e, id).tracos) throw new Recusa("Seu desenho já foi.");
      daPessoa(e, id).tracos = lerDesenho(a);
      if (todosProntos()) vender(e, agora);
    } else if (e.fase === "desenhar" && (a.tipo === "nome" || (a.tipo === "falar" && e.juntos))) {
      const i = daPessoa(e, id);
      if (!i.tracos) throw new Recusa("Desenhe primeiro.");
      i.nome = a.tipo === "falar" ? `Invenção de ${nomeDe(e.js, id)}` : lerTexto(a, 24);
      if (todosProntos()) vender(e, agora);
    } else if (e.fase === "vender" && a.tipo === "vendi") {
      if (prontas(e)[e.vez].dono !== id) throw new Recusa("Ainda não é a sua vez.");
      proximaVenda(e, agora);
    } else if (e.fase === "investir" && a.tipo === "investir") {
      const alvo = lerEscolha(a, opcoesDe(e, id).map((i) => i.dono));
      if (gastas(e, id) >= MOEDAS) throw new Recusa("Suas moedas acabaram.");
      const minhas = (e.apostas[id] ??= {});
      minhas[alvo] = (minhas[alvo] ?? 0) + 1;
      if (e.js.every((j) => !opcoesDe(e, j.id).length || gastas(e, j.id) >= MOEDAS)) parcial(e, agora);
    } else if (e.fase === "investir" && a.tipo === "zerar") {
      if (!gastas(e, id)) throw new Recusa("Você ainda não investiu.");
      delete e.apostas[id];
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "desenhar") vender(e, agora);
    else if (e.fase === "vender") proximaVenda(e, agora);
    else if (e.fase === "investir") parcial(e, agora);
    else seguir(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Feira encerrada", blocos: [{ t: "texto", v: e.texto }] };
    const meu = daPessoa(e, id);
    if (e.fase === "desenhar") {
      const problema        = { t: "texto", v: `Problema: ${meu.problema}`, tom: "grande" };
      if (!meu.tracos) return { titulo: "Invente!", prazo: e.prazo, blocos: [problema, { t: "desenhar", id: "desenho", botao: "Desenho pronto" }] };
      if (!meu.nome) return { titulo: "Dê um nome", prazo: e.prazo, blocos: [problema, { t: "desenho", tracos: meu.tracos }, ...(e.juntos ? [{ t: "botao", id: "falar", rotulo: "🗣️ Falo o nome na hora de vender" }         ] : []), { t: "entrada", id: "nome", dica: "Nome bem chamativo", max: 24, botao: "Batizar" }] };
      return { titulo: "Invenção pronta", prazo: e.prazo, blocos: [{ t: "texto", v: meu.nome, tom: "grande" }, { t: "desenho", tracos: meu.tracos }] };
    }
    if (e.fase === "vender") {
      const atual = prontas(e)[e.vez];
      if (atual.dono === id) return { titulo: "Venda agora!", prazo: e.prazo, som: "tique:" + e.vez, blocos: [
        { t: "texto", v: `Mostre como resolve: ${atual.problema}` }, { t: "desenho", tracos: atual.tracos  }, { t: "botao", id: "vendi", rotulo: "Já vendi" }] };
      return { titulo: "Escute a oferta", prazo: e.prazo, blocos: [{ t: "texto", v: `${nomeDe(e.js, atual.dono)} está vendendo.` }, { t: "desenho", tracos: atual.tracos  }] };
    }
    if (e.fase === "investir") {
      const lista = opcoesDe(e, id), resto = MOEDAS - gastas(e, id);
      if (!lista.length) return { titulo: "Aguarde", prazo: e.prazo, blocos: [{ t: "texto", v: "Os outros estão investindo." }] };
      const blocos          = [
        { t: "texto", v: resto ? `Moedas na mão: ${resto}. Toque para dar uma.` : "Todas as moedas investidas!", tom: "grande" },
        { t: "escolha", id: "investir", colunas: 1, opcoes: lista.map((i) => ({ v: i.dono, rotulo: `${nomeInv(e, i)}: ${e.apostas[id]?.[i.dono] ?? 0}`, jogador: i.dono, off: !resto })) },
      ];
      if (resto < MOEDAS) blocos.push({ t: "botao", id: "zerar", rotulo: "Começar de novo" });
      return { titulo: "Invista", prazo: e.prazo, blocos };
    }
    return { titulo: `Você recebeu ${meu.recebeu}`, prazo: e.prazo, blocos: [{ t: "emoji", v: meu.recebeu ? "💰" : "🪙" }, { t: "texto", v: meu.recebeu ? "Moedas investidas em você." : "Ninguém comprou desta vez." }] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Feira encerrada", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placar(e.js, e.pontos)] };
    if (e.fase === "desenhar") return { titulo: "Inventando...", prazo: e.prazo, blocos: [{ t: "texto", v: "Desenhe no celular e dê um nome." }, quemFalta(e.js, (i) => !!daPessoa(e, i).tracos)] };
    if (e.fase === "vender") {
      const atual = prontas(e)[e.vez];
      return { titulo: nomeInv(e, atual), prazo: e.prazo, som: "tambor:" + e.rodada + "." + e.vez, blocos: [
        { t: "texto", v: `${nomeDe(e.js, atual.dono)} resolve: ${atual.problema}` }, { t: "desenho", tracos: atual.tracos  }] };
    }
    if (e.fase === "investir") return { titulo: "Hora de investir", prazo: e.prazo, blocos: [
      { t: "lista", itens: prontas(e).map((i) => ({ texto: nomeInv(e, i), jogador: i.dono, extra: i.problema })) }] };
    return { titulo: "Caixa da feira", prazo: e.prazo, som: "certo:" + e.rodada, blocos: [placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  faltam: (e) => (e.fase === "desenhar" ? e.inv.filter((i) => !i.tracos || !i.nome).map((i) => i.dono) : e.fase === "vender" ? [prontas(e)[e.vez].dono] : e.fase === "investir" ? e.js.filter((j) => opcoesDe(e, j.id).length && gastas(e, j.id) < MOEDAS).map((j) => j.id) : []),
  placar: (e) => pontosDe(e.js, e.pontos),
  segredos: () => [],
};
