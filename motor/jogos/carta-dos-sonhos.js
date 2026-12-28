// 43. Carta dos Sonhos: o narrador diz uma frase para uma carta da mão; os outros põem cartas parecidas e todos tentam achar a dele.
import { Recusa,                                                                } from "./contrato.js?v=e68027fb61";
import { ALT, CARTAS, FRASES, figuraDe } from "./conteudo/cartas.js?v=e68027fb61";
import { daIdade, estaoJuntos, FALEI, lerEscolha, lerTexto, melhores, nomeDe, placar, quemFalta, seg, pontosDe } from "./util.js?v=e68027fb61";

                                          
               
                                                                                                                                                        
                                                                                                                           
                                                                                                                                                  
  

const MAX = 60;
const narrador = (e        ) => e.ordem[e.rodada % e.ordem.length];
const outros = (e        ) => e.js.filter((j) => j.id !== narrador(e));
/** Com 3 pessoas cada um põe duas cartas: com uma só, a mesa ficaria fácil demais. */
const quantasPoe = (e        ) => (e.js.length === 3 ? 2 : 1);
const podeVotar = (e        , id        ) => e.mesa.flatMap((c, i) => (c.dono === id ? [] : [String(i)]));

function abrir(e        , s         , agora        ) {
  const tamanho = e.js.length > 8 ? 5 : 6;
  for (const id of e.ordem) while (e.maos[id].length < tamanho) {
    if (!e.monte.length) { e.monte = s.embaralhar(e.descarte); e.descarte = []; }
    e.maos[id].push(e.monte.pop() );
  }
  e.fase = "contar"; e.prazo = agora + seg(80); e.carta = 0; e.frase = ""; e.pelaMaquina = false; e.postas = {}; e.mesa = []; e.votos = {}; e.ganhos = {};
}
function contada(e        , frase        , agora        ) { e.frase = frase; e.fase = "escolher"; e.prazo = agora + seg(60); }
function abrirMesa(e        , s         , agora        ) {
  // Quem não escolheu a tempo põe carta sorteada: a mesa nunca fica pela metade.
  for (const j of outros(e)) if (!Object.hasOwn(e.postas, j.id)) e.postas[j.id] = s.varios(e.maos[j.id], quantasPoe(e));
  e.postas[narrador(e)] = [e.carta];
  e.mesa = s.embaralhar(Object.entries(e.postas).flatMap(([dono, ns]) => ns.map((n) => ({ n, dono }))));
  for (const c of e.mesa) e.maos[c.dono] = e.maos[c.dono].filter((n) => n !== c.n);
  e.fase = "votar"; e.prazo = agora + seg(60);
}
/** Todos ou ninguém acharam: narrador não ganha, e quem votou leva 2. Senão, 3 para ele e para quem achou. Cada enganado dá 1. */
export function apurar(quemConta        , mesa          , votos                        , pelaMaquina = false)                         {
  const g                         = {}, soma = (id        , n        ) => { g[id] = (g[id] ?? 0) + n; };
  const lista = Object.entries(votos), certos = lista.filter(([, v]) => mesa[Number(v)].dono === quemConta);
  if (!lista.length) return g;
  if (certos.length === 0 || certos.length === lista.length) for (const [id] of lista) soma(id, 2);
  else { for (const [id] of certos) soma(id, 3); if (!pelaMaquina) soma(quemConta, 3); }
  for (const [, v] of lista) if (mesa[Number(v)].dono !== quemConta) soma(mesa[Number(v)].dono, 1);
  return g;
}
function ver(e        , agora        ) {
  e.ganhos = apurar(narrador(e), e.mesa, e.votos, e.pelaMaquina);
  for (const [id, n] of Object.entries(e.ganhos)) e.pontos[id] = (e.pontos[id] ?? 0) + n;
  e.descarte.push(...e.mesa.map((c) => c.n));
  e.fase = "ver"; e.prazo = agora + seg(16);
}
function seguir(e        , s         , agora        ) {
  if (e.rodada + 1 >= e.rodadas) { e.fase = "fim"; return; }
  e.rodada++; abrir(e, s, agora);
}
const textoFim = (e        ) => {
  const v = melhores(e.js, e.pontos);
  return v.length ? `${v.map((i) => nomeDe(e.js, i)).join(" e ")} ${v.length > 1 ? "venceram" : "venceu"} com ${e.pontos[v[0]]} pontos!` : "Ninguém pontuou. Foi só um sonho bom!";
};
const mao = (e        , id        , extra                          = {})        =>
  ({ t: "especial", nome: "cartas", dados: { grande: true, cartas: e.maos[id].map((n) => ({ v: String(n), src: figuraDe(n), alt: ALT.get(n) })), ...extra } });
const naMesa = (e        , extra                          = {}, id = "")        => {
  const mostra = e.fase === "ver";
  return { t: "especial", nome: "cartas", dados: { grande: true, cartas: e.mesa.map((c, i) => ({
    v: String(i), n: i + 1, src: figuraDe(c.n), alt: ALT.get(c.n), minha: c.dono === id || undefined,
    dono: mostra ? c.dono : undefined, certa: mostra && c.dono === narrador(e), votos: mostra ? Object.keys(e.votos).filter((q) => e.votos[q] === String(i)) : [],
  })), ...extra } };
};
/** Frase vazia = o narrador falou em voz alta. */
const aFrase = (e        )        => ({ t: "texto", v: e.frase ? `“${e.frase}”` : `🗣️ A frase que ${nomeDe(e.js, narrador(e))} falou`, tom: "grande" });

export const jogo                 = {
  numero: 43,
  iniciar(js, op, s, agora) {
    const ordem = s.embaralhar(js.map((j) => j.id));
    const e         = {
      js, juntos: estaoJuntos(op), ordem, monte: s.embaralhar(daIdade(CARTAS, op.idade).map((c) => c.n)), descarte: [], maos: Object.fromEntries(ordem.map((id) => [id, []])),
      rodada: 0, rodadas: js.length <= 4 ? js.length * 2 : js.length, fase: "contar", prazo: 0, carta: 0, frase: "", pelaMaquina: false, postas: {}, mesa: [], votos: {}, ganhos: {}, pontos: {},
    };
    abrir(e, s, agora);
    return e;
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    const conta = id === narrador(e), mim = e.maos[id].map(String);
    if (e.fase === "contar" && a.tipo === "carta") {
      if (!conta) throw new Recusa("Agora é a vez do narrador.");
      e.carta = Number(lerEscolha(a, mim));
    } else if (e.fase === "contar" && (a.tipo === "frase" || (a.tipo === "falei" && e.juntos))) {
      if (!conta) throw new Recusa("Agora é a vez do narrador.");
      if (!e.carta) throw new Recusa("Escolha a carta primeiro.");
      contada(e, a.tipo === "falei" ? "" : lerTexto(a, MAX), agora);
    } else if (e.fase === "escolher" && a.tipo === "por") {
      if (conta) throw new Recusa("Sua carta já está na mesa.");
      const n = Number(lerEscolha(a, mim)), ja = e.postas[id] ?? [];
      if (ja.length >= quantasPoe(e)) throw new Recusa("Você já escolheu.");
      if (ja.includes(n)) throw new Recusa("Essa já foi. Escolha outra.");
      e.postas[id] = [...ja, n];
      if (outros(e).every((j) => (e.postas[j.id]?.length ?? 0) >= quantasPoe(e))) abrirMesa(e, s, agora);
    } else if (e.fase === "votar" && a.tipo === "voto") {
      if (conta) throw new Recusa("O narrador não vota.");
      e.votos[id] = lerEscolha(a, podeVotar(e, id));
      if (outros(e).every((j) => Object.hasOwn(e.votos, j.id))) ver(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "contar") {
      e.pelaMaquina = true;
      e.carta ||= s.um(e.maos[narrador(e)]);
      contada(e, s.um(FRASES), agora);
    } else if (e.fase === "escolher") {
      for (const j of outros(e)) if (Object.hasOwn(e.postas, j.id) && e.postas[j.id].length < quantasPoe(e)) e.postas[j.id].push(s.um(e.maos[j.id].filter((n) => !e.postas[j.id].includes(n))));
      abrirMesa(e, s, agora);
    } else if (e.fase === "votar") ver(e, agora);
    else seguir(e, s, agora);
  },
  visaoDoJogador(e, id)       {
    const conta = id === narrador(e), quem = nomeDe(e.js, narrador(e));
    if (e.fase === "contar") return conta
      ? { titulo: "Você é o narrador", prazo: e.prazo, som: "tambor:" + e.rodada, blocos: [
        { t: "texto", v: e.carta ? `Agora ${e.juntos ? "fale" : "escreva"} uma frase: nem fácil demais, nem difícil demais.` : "Escolha uma carta para contar." },
        ...(e.carta ? [...(e.juntos ? [FALEI] : []), { t: "entrada", id: "frase", dica: e.juntos ? "Ou escreva aqui" : "Uma frase, um som, um título", max: MAX, botao: "Contar" }         ] : []),
        mao(e, id, { acao: "carta", marcada: e.carta ? String(e.carta) : undefined, botao: "Contar esta" })] }
      : { titulo: "Suas cartas", prazo: e.prazo, blocos: [{ t: "texto", v: `${quem} está pensando numa frase.` }, mao(e, id)] };
    if (e.fase === "escolher") {
      const ja = e.postas[id] ?? [];
      if (conta) return { titulo: "Carta na mesa", prazo: e.prazo, blocos: [{ t: "texto", v: "Os outros procuram cartas que combinem com a sua frase." }] };
      if (ja.length >= quantasPoe(e)) return { titulo: "Carta na mesa", prazo: e.prazo, blocos: [{ t: "texto", v: "Esperando os outros..." }] };
      return { titulo: quantasPoe(e) > 1 ? `Escolha a ${ja.length + 1}ª de 2` : "Qual combina?", prazo: e.prazo, blocos: [
        { t: "texto", v: "Ponha a carta que mais parece com a frase, para enganar os outros." }, aFrase(e),
        { t: "especial", nome: "cartas", dados: { grande: true, acao: "por", botao: "Pôr esta", cartas: e.maos[id].filter((n) => !ja.includes(n)).map((n) => ({ v: String(n), src: figuraDe(n), alt: ALT.get(n) })) } }] };
    }
    if (e.fase === "votar") return conta
      ? { titulo: "Não entregue!", prazo: e.prazo, blocos: [{ t: "texto", v: "Eles procuram a sua carta. Faça cara de paisagem." }] }
      : { titulo: "Qual é a do narrador?", prazo: e.prazo, semMesa: true, blocos: [aFrase(e), naMesa(e, { acao: "voto", marcada: e.votos[id], botao: "Votar nesta" }, id)] };
    if (e.fase === "ver") {
      const n = e.ganhos[id] ?? 0;
      return { titulo: n ? `+${n} ${n > 1 ? "pontos" : "ponto"}!` : "Sem pontos agora", som: (n ? "certo:" : "errado:") + e.rodada, blocos: [{ t: "texto", v: conta ? "O segredo é a frase do meio: alguns acham, outros não." : `Você tem ${e.pontos[id] ?? 0} no total.` }] };
    }
    return { titulo: "Fim de jogo", blocos: [{ t: "texto", v: textoFim(e) }, placar(e.js, e.pontos)] };
  },
  visaoDoPalco(e) {
    const quem = narrador(e);
    if (e.fase === "contar") return { titulo: `${nomeDe(e.js, quem)} vai contar um sonho`, prazo: e.prazo, som: "noite:" + e.rodada, fundo: "noite", blocos: [
      { t: "jogadores", itens: [{ id: quem, nota: "narrador", destaque: true }] }, { t: "texto", v: `Rodada ${e.rodada + 1} de ${e.rodadas}`, tom: "fraco" }] };
    if (e.fase === "escolher") return { titulo: "Que carta combina?", prazo: e.prazo, som: "tambor:" + e.rodada, fundo: "noite", blocos: [aFrase(e), quemFalta(outros(e), (i) => (e.postas[i]?.length ?? 0) >= quantasPoe(e))] };
    if (e.fase === "votar") return { titulo: `Qual é a de ${nomeDe(e.js, quem)}?`, prazo: e.prazo, som: "tique:" + e.rodada, fundo: "noite", blocos: [aFrase(e), naMesa(e)] };
    if (e.fase === "ver") return { titulo: `Era a carta ${e.mesa.findIndex((c) => c.dono === quem) + 1}!`, som: "aplauso:" + e.rodada, fundo: "festa", blocos: [aFrase(e), naMesa(e)] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: textoFim(e), tom: "grande" }, placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: melhores(e.js, e.pontos), texto: textoFim(e), pontos: e.pontos } : null),
  faltam: (e) => (e.fase === "contar" ? [narrador(e)] : e.fase === "escolher" ? outros(e).filter((j) => (e.postas[j.id]?.length ?? 0) < quantasPoe(e)).map((j) => j.id) : e.fase === "votar" ? outros(e).filter((j) => !Object.hasOwn(e.votos, j.id)).map((j) => j.id) : []),
  /** A mão é só do dono. Depois que as cartas vão para a mesa, o segredo é de quem é cada uma, e isso nenhuma tela diz. */
  placar: (e) => pontosDe(e.js, e.pontos),
  segredos: (e) => (e.fase === "fim" ? [] : e.ordem.flatMap((id) => e.maos[id].map((n) => ({ texto: figuraDe(n), podem: [id] })))),
  bot(e, id, s) {
    if (e.fase === "contar") return id === narrador(e) ? { tipo: "carta", v: String(s.um(e.maos[id])) } : null;
    if (e.fase === "escolher") return id !== narrador(e) && (e.postas[id]?.length ?? 0) < quantasPoe(e) ? { tipo: "por", v: String(s.um(e.maos[id].filter((n) => !e.postas[id]?.includes(n)))) } : null;
    return e.fase === "votar" && id !== narrador(e) && e.js.some((j) => j.id === id) ? { tipo: "voto", v: s.um(podeVotar(e, id)) } : null;
  },
};
