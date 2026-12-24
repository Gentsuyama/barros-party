// 18. Detetive da Piscada: na roda, o culpado pisca; quem leva a piscada sai. Três rodadas.
import { Recusa,                                                     } from "./contrato.js";
import { escolhaDeJogador, lerEscolha, melhores, nomeDe, placar, quemFalta, seg } from "./util.js";

               
                                                                                                                      
                                                                                                                               
                                                                          
  

const RODADAS = 3;
const CULPADO = "Você é o CULPADO";
const INOCENTE = "Você é INOCENTE";

/** Quem ainda pode levar piscada. */
const alvos = (e        ) => e.js.map((j) => j.id).filter((i) => i !== e.culpado && i !== e.detetive && !e.pegos.includes(i));

function sortear(e        , s         , agora        ) {
  const ids = e.js.map((j) => j.id);
  // Ninguém repete como detetive enquanto houver quem não foi.
  e.detetive = s.um(ids.filter((i) => !e.antes.includes(i)));
  e.antes.push(e.detetive);
  e.culpado = s.um(ids.filter((i) => i !== e.detetive));
  e.rodada++; e.pegos = []; e.erros = []; e.apostas = {}; e.prontos = [];
  e.fase = "papel"; e.prazo = agora + seg(20);
}
function fecharRodada(e        , como                                  , agora        ) {
  const soma = (i        , n        ) => { e.pontos[i] = (e.pontos[i] ?? 0) + n; };
  const c = nomeDe(e.js, e.culpado);
  if (como === "detetive") { soma(e.detetive, 3); e.anuncio = `O detetive acertou: era ${c}!`; }
  else if (como === "culpado") { soma(e.culpado, 3); e.anuncio = `${c} enganou o detetive!`; }
  else { if (e.pegos.length) soma(e.culpado, 2); e.anuncio = `Acabou o tempo. Quem piscava era ${c}.`; }
  for (const i of alvos(e)) if (e.pegos.length) soma(i, 1);
  for (const [quem, em] of Object.entries(e.apostas)) if (e.pegos.includes(em) && quem !== em) soma(quem, 1);
  e.fase = "balanco"; e.prazo = agora + seg(12);
}
function depois(e        , s         , agora        ) {
  if (e.rodada < RODADAS) return sortear(e, s, agora);
  e.fase = "fim";
  e.vencedores = melhores(e.js, e.pontos);
  e.texto = e.vencedores.length
    ? `Melhor da roda: ${e.vencedores.map((i) => nomeDe(e.js, i)).join(" e ")}! ${e.anuncio}`
    : `Ninguém pontuou. ${e.anuncio}`;
}

function carta(e        , id        )        {
  const c = id === e.culpado;
  return { t: "segredo", titulo: "Seu papel", v: c ? CULPADO : INOCENTE, ajuda: c ? "Pisque sem ninguém ver. No detetive não vale." : "Se piscarem para você, espere 5 segundos." };
}

export const jogo                 = {
  numero: 18,
  iniciar(js, _op, s, agora) {
    const e         = {
      js, rodada: 0, detetive: "", culpado: "", antes: [], pegos: [], erros: [], apostas: {}, pontos: {}, fase: "papel", prazo: 0,
      prontos: [], anuncio: "", vencedores: [], texto: "",
    };
    sortear(e, s, agora);
    return e;
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id) || e.fase === "fim") throw new Recusa("Agora não dá.");
    if (e.fase === "papel" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === e.js.length) { e.fase = "piscar"; e.prazo = agora + seg(150); }
    } else if (e.fase === "piscar" && a.tipo === "pego") {
      if (id === e.detetive || id === e.culpado || e.pegos.includes(id)) throw new Recusa("Essa não vale para você.");
      e.pegos.push(id);
      if (!alvos(e).length) fecharRodada(e, "culpado", agora);
    } else if (e.fase === "piscar" && a.tipo === "palpite") {
      if (id !== e.detetive) throw new Recusa("Só o detetive acusa.");
      const v = lerEscolha(a, e.js.map((j) => j.id).filter((i) => i !== id && !e.pegos.includes(i) && !e.erros.includes(i)));
      if (v === e.culpado) fecharRodada(e, "detetive", agora);
      else { e.erros.push(v); if (e.erros.length >= 2) fecharRodada(e, "culpado", agora); }
    } else if (e.fase === "piscar" && a.tipo === "aposta") {
      if (!e.pegos.includes(id)) throw new Recusa("Só quem já foi pego aposta.");
      e.apostas[id] = lerEscolha(a, alvos(e));
    } else if (e.fase === "balanco" && a.tipo === "seguir") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === e.js.length) depois(e, s, agora);
    } else throw new Recusa("Agora não dá.");
    if (e.fase === "balanco" && a.tipo !== "seguir") e.prontos = [];
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "papel") { e.fase = "piscar"; e.prazo = agora + seg(150); }
    else if (e.fase === "piscar") { fecharRodada(e, "tempo", agora); e.prontos = []; }
    else depois(e, s, agora);
  },
  visaoDoJogador(e, id) {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Fim da roda", blocos: [{ t: "texto", v: e.texto }, placar(e.js, e.pontos)] };
    if (e.fase === "balanco") return { titulo: "Fim da rodada", prazo: e.prazo, blocos: [{ t: "texto", v: e.anuncio }, { t: "botao", id: "seguir", rotulo: "Continuar", off: e.prontos.includes(id) }] };
    const det = id === e.detetive;
    const c        = det ? { t: "texto", v: "Você é o detetive desta rodada.", tom: "grande" } : carta(e, id);
    if (e.fase === "papel") return { titulo: "Sentem em roda", prazo: e.prazo, blocos: [c, { t: "botao", id: "pronto", rotulo: "Pronto", off: e.prontos.includes(id) }] };
    if (det) {
      const podem = e.js.filter((j) => j.id !== id && !e.pegos.includes(j.id) && !e.erros.includes(j.id));
      return { titulo: "Quem está piscando?", prazo: e.prazo, blocos: [{ t: "texto", v: `Palpites que restam: ${2 - e.erros.length}. Tenha certeza!` }, escolhaDeJogador("palpite", podem)] };
    }
    if (e.pegos.includes(id)) return { titulo: "Pegaram você!", prazo: e.prazo, fundo: "noite", blocos: [{ t: "texto", v: "Não conte nada. Quem cai agora?" }, escolhaDeJogador("aposta", e.js.filter((j) => alvos(e).includes(j.id)), e.apostas[id])] };
    return { titulo: "Olhos abertos!", prazo: e.prazo, blocos: [carta(e, id), { t: "botao", id: "pego", rotulo: "Fui pego" }] };
  },
  visaoDoPalco(e) {
    const det        = { t: "texto", v: `Detetive: ${nomeDe(e.js, e.detetive)}`, tom: "grande" };
    const roda        = { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, apagado: e.pegos.includes(j.id), destaque: j.id === e.detetive, nota: e.pegos.includes(j.id) ? "pego" : j.id === e.detetive ? "detetive" : undefined })) };
    if (e.fase === "papel") return { titulo: `Rodada ${e.rodada} de ${RODADAS}`, prazo: e.prazo, blocos: [{ t: "emoji", v: "😉" }, det, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "piscar") return { titulo: "Cuidado com a piscada", prazo: e.prazo, fundo: "perigo", som: "susto:" + e.rodada + "-" + e.pegos.length, blocos: [det, roda, { t: "texto", v: `Palpites do detetive: ${2 - e.erros.length}` }] };
    if (e.fase === "balanco") return { titulo: "Fim da rodada", prazo: e.prazo, som: "certo:" + e.rodada, blocos: [{ t: "texto", v: e.anuncio, tom: "grande" }, placar(e.js, e.pontos)] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  segredos(e) {
    if (e.fase === "fim" || e.fase === "balanco") return [];
    return [
      { texto: CULPADO, podem: [e.culpado] },
      { texto: INOCENTE, podem: e.js.map((j) => j.id).filter((i) => i !== e.culpado && i !== e.detetive) },
    ];
  },
};
