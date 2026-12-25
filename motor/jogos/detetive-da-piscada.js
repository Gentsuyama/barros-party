// 18. Detetive da Piscada: na roda, o culpado pisca; quem leva a piscada sai. Três rodadas.
import { Recusa,                                                                            } from "./contrato.js";
import { escolhaDeJogador, explicar, lerEscolha, melhores, nomeDe, placar, quemFalta, seg } from "./util.js";

               
                                                                                                                      
                                                                                                                               
                                                                          
  

const RODADAS = 3;
const CULPADO = "Você é o CULPADO";
const INOCENTE = "Você é INOCENTE";

/** Em quem quem já caiu pode apostar: todos de pé, o culpado junto. Faltar um nome na lista diria quem ele é. */
const dePe = (e        ) => e.js.filter((j) => j.id !== e.detetive && !e.pegos.includes(j.id));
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
  return { t: "segredo", titulo: "Seu papel", v: c ? CULPADO : INOCENTE, ajuda: c ? `Não pisque para ${nomeDe(e.js, e.detetive)}, que é o detetive.` : "Se piscarem para você, não conte quem foi." };
}

const papeis = (n        )          => [
  { nome: "Inocente", emoji: "🙂", lado: "Roda", faz: "Olha nos olhos dos outros. Se levar uma piscada, conta até 5 e toca em Fui pego.", vence: "Ganha 1 ponto se escapar até o fim da rodada.", quantos: n - 2 },
  { nome: "Culpado", emoji: "😉", lado: "Culpado", faz: "Pisca para um de cada vez, sem ninguém ver. No detetive não vale.", vence: "Ganha 3 pontos se pegar todos ou se o detetive errar 2 vezes.", quantos: 1 },
  { nome: "Detetive", emoji: "🔎", lado: "Detetive", faz: "Observa a roda e tem 2 palpites para dizer quem pisca. Todos sabem quem ele é.", vence: "Ganha 3 pontos se acertar.", quantos: 1 },
];
/** O que fazer agora. Culpado e inocente leem o mesmo; o detetive todos conhecem. */
function fazer(e        , id               )                {
  const tv = id === null, det = id === e.detetive, D = nomeDe(e.js, e.detetive);
  if (e.fase === "fim") return;
  if (e.fase === "papel") return !tv && e.prontos.includes(id) ? { agora: "Espere os outros na roda.", porque: "Quando todos estiverem prontos, vale piscar." }
    : det ? { agora: "Sente na roda e toque em Pronto.", porque: "Alguém vai piscar escondido de você. Descubra quem é." }
    : { agora: tv ? "Sentem em roda e vejam o papel no celular." : "Sente na roda, segure o dedo na carta e leia.", porque: `Um de vocês é o culpado e vai piscar escondido. ${D} é o detetive.` };
  if (e.fase === "piscar") return tv ? { agora: "Olhem nos olhos uns dos outros.", porque: "Levou uma piscada? Conte até 5, em silêncio, e toque em Fui pego." }
    : det ? { agora: "Observe os olhos. Toque em quem está piscando.", porque: e.erros.length ? "Cuidado: se errar de novo, a rodada acaba e o culpado ganha 3 pontos." : "Se acertar, ganha 3 pontos. Você pode errar só uma vez." }
    : e.pegos.includes(id) ? { agora: "Fique em silêncio e aposte: quem cai agora?", porque: "Se essa pessoa também for pega, você ganha 1 ponto." }
    : { agora: "Piscaram para você? Conte até 5 e toque no botão.", porque: "Quem escapa até o fim ganha 1 ponto. Não conte quem piscou!" };
  return !tv && e.prontos.includes(id) ? { agora: "Espere os outros.", porque: "" }
    : { agora: tv ? "Vejam os pontos e toquem em Continuar." : "Veja quem era e toque em Continuar.", porque: e.rodada < RODADAS ? `Vem aí a rodada ${e.rodada + 1} de ${RODADAS}, com outro detetive.` : "Esta foi a última rodada." };
}

export const jogo                 = explicar({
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
      e.apostas[id] = lerEscolha(a, dePe(e).map((j) => j.id));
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
      return { titulo: "Quem está piscando?", prazo: e.prazo, blocos: [{ t: "texto", v: `Palpites que restam: ${2 - e.erros.length}` }, escolhaDeJogador("palpite", podem)] };
    }
    if (e.pegos.includes(id)) return { titulo: "Pegaram você!", prazo: e.prazo, fundo: "noite", blocos: [escolhaDeJogador("aposta", dePe(e), e.apostas[id])] };
    return { titulo: "Olhos abertos!", prazo: e.prazo, blocos: [{ t: "botao", id: "pego", rotulo: "Fui pego", nota: "Você sai da roda e passa a apostar" }, carta(e, id)] };
  },
  visaoDoPalco(e) {
    const det        = { t: "texto", v: `Detetive: ${nomeDe(e.js, e.detetive)}`, tom: "grande" };
    const roda        = { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, apagado: e.pegos.includes(j.id), destaque: j.id === e.detetive, nota: e.pegos.includes(j.id) ? "pego" : j.id === e.detetive ? "detetive" : undefined })) };
    if (e.fase === "papel") return { titulo: `Rodada ${e.rodada} de ${RODADAS}`, prazo: e.prazo, blocos: [{ t: "emoji", v: "😉" }, det, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "piscar") return { titulo: "Cuidado com a piscada", prazo: e.prazo, fundo: "perigo", som: "susto:" + e.rodada + "-" + e.pegos.length, blocos: [det, roda, { t: "texto", v: `Palpites do detetive: ${2 - e.erros.length}` }] };
    if (e.fase === "balanco") return { titulo: "Fim da rodada", prazo: e.prazo, som: "certo:" + e.rodada, blocos: [{ t: "texto", v: e.anuncio, tom: "grande" }, placar(e.js, e.pontos)] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placar(e.js, e.pontos)] };
  },
  papeis: (e) => papeis(e.js.length),
  placar: (e) => e.js.map((j) => ({ nome: j.nome, jogador: j.id, pontos: e.pontos[j.id] ?? 0 })),
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  segredos(e) {
    if (e.fase === "fim" || e.fase === "balanco") return [];
    return [
      { texto: CULPADO, podem: [e.culpado] },
      { texto: INOCENTE, podem: e.js.map((j) => j.id).filter((i) => i !== e.culpado && i !== e.detetive) },
    ];
  },
}, fazer, (e, id) => papeis(e.js.length)[id === e.detetive ? 2 : id === e.culpado ? 1 : 0]);
