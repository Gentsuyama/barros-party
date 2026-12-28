// 23. Leilão dos Mentirosos: só o vendedor sabe o valor; os lances são secretos.
import { Recusa,                                                                } from "./contrato.js?v=e68027fb61";
import { OBJETOS,             } from "./conteudo/leilao-dos-mentirosos.js?v=e68027fb61";
import { daIdade, explicar, lerEscolha, melhores, nomeDe, placar, quemFalta, seg } from "./util.js?v=e68027fb61";

               
                                                                                       
                                                                                                   
                                                                                                
  

const INICIAL = 100, T_PROPAGANDA = 60, T_LANCES = 35, T_REVELAR = 12;
const DEGRAUS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 100, 120, 150, 200];

const vendedor = (e        ) => e.ordem[e.rodada % e.ordem.length];
const frase = (e        ) => `Vale de verdade: ${e.valores[e.rodada]} moedas.`;
const opcoesDeLance = (moedas        ) => [...new Set([...DEGRAUS.filter((v) => v <= moedas), moedas])];
const nomeObjeto = (e        ) => e.objetos[e.rodada].nome;

function sortearValor(s         )         {
  const x = s.real();
  return x < 0.3 ? s.int(0, 5) : x < 0.8 ? s.int(10, 40) : s.int(45, 90);
}

function arrematar(e        , s         , agora        ) {
  const topo = Math.max(0, ...Object.values(e.lances));
  e.comprador = topo > 0 ? s.um(Object.keys(e.lances).filter((i) => e.lances[i] === topo)) : null;
  if (e.comprador) {
    e.moedas[e.comprador] += e.valores[e.rodada] - topo;
    e.moedas[vendedor(e)] += topo;
  }
  e.fase = "revelar"; e.prazo = agora + seg(T_REVELAR);
}
function seguir(e        , agora        ) {
  if (e.rodada + 1 < e.objetos.length) {
    e.rodada++; e.fase = "propaganda"; e.prazo = agora + seg(T_PROPAGANDA); e.lances = {}; e.comprador = null;
    return;
  }
  e.fase = "fim";
  e.vencedores = melhores(e.js, e.moedas);
  e.texto = `${e.vencedores.map((i) => nomeDe(e.js, i)).join(" e ")} ${e.vencedores.length > 1 ? "empataram" : "venceu"} com ${e.moedas[e.vencedores[0]]} moedas!`;
}

function resumo(e        )         {
  const v = e.valores[e.rodada];
  if (!e.comprador) return `Ninguém quis. Valia ${v} moedas.`;
  const pago = e.lances[e.comprador];
  return `${nomeDe(e.js, e.comprador)} pagou ${pago} e valia ${v}. ${v > pago ? "Que pechincha!" : v < pago ? "Caiu na conversa!" : "Preço justo."}`;
}
const carteira = (e        , id        )        => ({ t: "texto", v: `Suas moedas: ${e.moedas[id]} 🪙`, tom: "fraco" });

function fazer(e        , id               )                {
  const tv = id === null, v = vendedor(e), V = nomeDe(e.js, v), C = e.comprador && nomeDe(e.js, e.comprador);
  if (e.fase === "propaganda") return id === v ? { agora: "Fale bem do objeto em voz alta. Vale mentir!", porque: "Só você sabe quanto vale. Você ganha o que pagarem por ele." }
    : { agora: tv ? `Escutem a propaganda de ${V}. Será verdade?` : `Escute ${V}. Será verdade?`, porque: "Quem comprar paga o lance e recebe quanto o objeto vale de verdade." };
  if (e.fase === "lances") return id === v ? { agora: "Espere os lances. Torça para pagarem caro!", porque: "O maior lance vira moedas suas." }
    : !tv && id in e.lances ? { agora: "Lance feito. Espere os outros.", porque: "Dá para mudar até todos darem o seu." }
    : { agora: tv ? "Compradores: escolham o lance no celular." : "Quanto você paga por isto?", porque: "O maior lance leva. Se o objeto valer mais que o lance, dá lucro. Se valer menos, prejuízo." };
  if (e.fase === "revelar") return { agora: C ? `${id === e.comprador ? "Você" : C} pagou o lance e recebeu o valor do objeto.` : "Ninguém comprou. As moedas não mudam.", porque: e.rodada + 1 < e.objetos.length ? `${C ? `${id === v ? "Você" : V} ficou com o que foi pago. ` : ""}Agora outra pessoa vende.` : "Este foi o último objeto." };
}

export const jogo                 = explicar({
  numero: 23,
  iniciar(js, op, s, agora) {
    const ordem = s.embaralhar(js.map((j) => j.id));
    // cada pessoa vende o mesmo número de vezes
    const total = js.length * (js.length <= 3 ? 3 : js.length <= 5 ? 2 : 1);
    return {
      js, ordem, objetos: s.varios(daIdade(OBJETOS, op.idade), total), valores: Array.from({ length: total }, () => sortearValor(s)), rodada: 0,
      fase: "propaganda", prazo: agora + seg(T_PROPAGANDA), moedas: Object.fromEntries(js.map((j) => [j.id, INICIAL])), lances: {},
      comprador: null, vencedores: [], texto: "",
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "propaganda" && a.tipo === "vendi") {
      if (id !== vendedor(e)) throw new Recusa("Só quem vende pode abrir os lances.");
      e.fase = "lances"; e.prazo = agora + seg(T_LANCES);
    } else if (e.fase === "lances" && a.tipo === "lance") {
      if (id === vendedor(e)) throw new Recusa("Você está vendendo.");
      e.lances[id] = Number(lerEscolha(a, opcoesDeLance(e.moedas[id]).map(String)));
      if (Object.keys(e.lances).length === e.js.length - 1) arrematar(e, s, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "propaganda") { e.fase = "lances"; e.prazo = agora + seg(T_LANCES); }
    else if (e.fase === "lances") arrematar(e, s, agora);
    else seguir(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Fim do leilão", blocos: [{ t: "texto", v: e.texto }, placar(e.js, e.moedas)] };
    const v = vendedor(e);
    const carta        = { t: "segredo", titulo: "Valor do objeto", v: frase(e), ajuda: "Diga o que quiser. Quem comprar recebe este valor." };
    if (e.fase === "propaganda") {
      if (id === v) return { titulo: "Você vende!", prazo: e.prazo, som: "tambor:" + e.rodada, blocos: [{ t: "texto", v: `${e.objetos[e.rodada].emoji} ${nomeObjeto(e)}`, tom: "grande" }, carta, { t: "botao", id: "vendi", rotulo: "Abrir os lances", nota: "Acaba a propaganda e todos dão o seu lance" }, carteira(e, id)] };
      return { titulo: `${nomeDe(e.js, v)} vende`, prazo: e.prazo, blocos: [{ t: "texto", v: `${e.objetos[e.rodada].emoji} ${nomeObjeto(e)}`, tom: "grande" }, carteira(e, id)] };
    }
    if (e.fase === "lances") {
      if (id === v) return { titulo: "Lances secretos", prazo: e.prazo, blocos: [carta, carteira(e, id)] };
      return {
        titulo: "Seu lance secreto", prazo: e.prazo, blocos: [
          { t: "texto", v: `${e.objetos[e.rodada].emoji} ${nomeObjeto(e)}` },
          { t: "escolha", id: "lance", colunas: 3, marcada: id in e.lances ? String(e.lances[id]) : undefined, opcoes: opcoesDeLance(e.moedas[id]).map((n) => ({ v: String(n), rotulo: n ? String(n) : "Passo", ...(!n && { nota: "Não compro" }) })) },
          carteira(e, id),
        ],
      };
    }
    return { titulo: e.comprador === id ? "É seu!" : "Vendido?", prazo: e.prazo, blocos: [{ t: "texto", v: resumo(e), tom: "grande" }, carteira(e, id)] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Fim do leilão", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placar(e.js, e.moedas)] };
    const o = e.objetos[e.rodada];
    const cabeca          = [{ t: "emoji", v: o.emoji }, { t: "texto", v: o.nome, tom: "grande" }];
    if (e.fase === "propaganda") return { titulo: `Objeto ${e.rodada + 1} de ${e.objetos.length}`, prazo: e.prazo, som: "tambor:" + e.rodada, blocos: [...cabeca, placar(e.js, e.moedas)] };
    if (e.fase === "lances") return { titulo: "Lances secretos", prazo: e.prazo, fundo: "perigo", blocos: [...cabeca, quemFalta(e.js.filter((j) => j.id !== vendedor(e)), (i) => i in e.lances)] };
    return { titulo: "Martelo batido!", prazo: e.prazo, som: (e.comprador && e.valores[e.rodada] < e.lances[e.comprador] ? "errado:" : "aplauso:") + e.rodada, blocos: [{ t: "texto", v: `${o.emoji} ${o.nome}` }, { t: "texto", v: resumo(e), tom: "grande" }, placar(e.js, e.moedas)] };
  },
  placar: (e) => e.js.map((j) => ({ nome: j.nome, jogador: j.id, pontos: e.moedas[j.id] })),
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.moedas } : null),
  segredos(e) {
    if (e.fase !== "propaganda" && e.fase !== "lances") return [];
    return [{ texto: frase(e), podem: [vendedor(e)] }];
  },
}, fazer);
