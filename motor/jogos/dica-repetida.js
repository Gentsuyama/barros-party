// 25. Dica Repetida: um adivinha; os outros dão dicas de uma palavra e as iguais somem. Jogo em grupo, 10 rodadas.
import { Recusa,                                       } from "./contrato.js?v=02de06fb7f";
import { PALAVRAS } from "./conteudo/dica-repetida.js?v=02de06fb7f";
import { ACERTOU, conferido, daIdade, estaoJuntos, FALEI, lerEscolha, lerTexto, nomeDe, normal, quemFalta, seg } from "./util.js?v=02de06fb7f";

               
                                                                                                                                                                                                 
                                                                                           
  

const RODADAS = 10, MAX = 20, META = 5;

/** A palavra e suas formas no singular (plural simples). */
function formas(s        )           {
  const w = normal(s).replace(/ /g, "");
  const r = [w];
  if (w.length > 2 && w.endsWith("s")) r.push(w.slice(0, -1));
  if (/[rzs]es$/.test(w)) r.push(w.slice(0, -2));
  for (const [plural, singular] of [["oes", "ao"], ["aes", "ao"], ["ais", "al"], ["eis", "el"], ["ois", "ol"], ["uis", "ul"], ["ns", "m"]]) {
    if (w.endsWith(plural)) r.push(w.slice(0, -plural.length) + singular);
  }
  return r.filter(Boolean);
}
export const iguais = (a        , b        ) => { const fb = formas(b); return formas(a).some((x) => fb.includes(x)); };

const palavra = (e        ) => e.palavras[e.rodada];
const quemAdivinha = (e        ) => e.ordem[e.rodada % e.ordem.length];
const daDicas = (e        ) => e.js.filter((j) => j.id !== quemAdivinha(e));
const sobrou = (e        , id        ) => Object.entries(e.dicas).every(([outro, d]) => outro === id || !iguais(d, e.dicas[id]));
const sobras = (e        ) => e.ordem.filter((id) => Object.hasOwn(e.dicas, id) && sobrou(e, id)).map((id) => e.dicas[id]).sort((a, b) => a.localeCompare(b, "pt"));

function adivinhar(e        , agora        ) { e.fase = "adivinhar"; e.prazo = agora + seg(40); }
/** Palpite vazio = falado em voz alta; aí vale o que os outros conferiram. */
function ver(e        , palpite               , agora        , falado = false) {
  e.palpite = palpite; e.acertou = falado || (!!palpite && iguais(palpite, palavra(e)));
  if (e.acertou) e.acertos++;
  e.fase = "ver"; e.prazo = agora + seg(10);
}
function seguir(e        , agora        ) {
  if (e.rodada + 1 >= RODADAS) { e.fase = "fim"; return; }
  e.rodada++; e.fase = "dicas"; e.prazo = agora + seg(35); e.dicas = {}; e.conferem = {}; e.palpite = null; e.acertou = false;
}
const textoFim = (e        ) =>
  `${e.acertos >= META ? "O grupo venceu!" : "Quase!"} Vocês acertaram ${e.acertos} de ${RODADAS} palavras.`;

export const jogo                 = {
  numero: 25,
  iniciar(js, op, s, agora) {
    return {
      js, juntos: estaoJuntos(op), conferem: {}, palavras: s.varios(daIdade(PALAVRAS, op.idade), RODADAS).map((p) => p.palavra), ordem: s.embaralhar(js.map((j) => j.id)),
      rodada: 0, fase: "dicas", prazo: agora + seg(35), dicas: {}, palpite: null, acertou: false, acertos: 0,
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "dicas" && a.tipo === "dica") {
      if (id === quemAdivinha(e)) throw new Recusa("Você adivinha. Feche os olhos!");
      if (Object.hasOwn(e.dicas, id)) throw new Recusa("Você já enviou.");
      const v = lerTexto(a, MAX);
      if (/\s/.test(v) || !normal(v)) throw new Recusa("Só uma palavra.");
      const junta = normal(v).replace(/ /g, "");
      if (formas(palavra(e)).some((f) => junta.includes(f)) || iguais(v, palavra(e))) throw new Recusa("A dica não pode ter a palavra.");
      e.dicas[id] = v;
      if (Object.keys(e.dicas).length === daDicas(e).length) adivinhar(e, agora);
    } else if (e.fase === "adivinhar" && (a.tipo === "palpite" || a.tipo === "passar")) {
      if (id !== quemAdivinha(e)) throw new Recusa("Só quem adivinha responde.");
      ver(e, a.tipo === "passar" ? null : lerTexto(a, 30), agora);
    } else if (e.fase === "adivinhar" && a.tipo === "falei" && e.juntos) {
      if (id !== quemAdivinha(e)) throw new Recusa("Só quem adivinha responde.");
      e.fase = "conferir"; e.prazo = agora + seg(20); e.conferem = {};
    } else if (e.fase === "conferir" && a.tipo === "conferir") {
      if (id === quemAdivinha(e)) throw new Recusa("Os outros conferem.");
      e.conferem[id] = lerEscolha(a, ["sim", "nao"]);
      const r = conferido(e.conferem, daDicas(e).length);
      if (r !== null) ver(e, "", agora, r);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "dicas") adivinhar(e, agora);
    else if (e.fase === "adivinhar") ver(e, null, agora);
    else if (e.fase === "conferir") ver(e, "", agora, conferido(e.conferem, daDicas(e).length, true) );
    else seguir(e, agora);
  },
  visaoDoJogador(e, id) {
    const adivinho = id === quemAdivinha(e);
    const carta = { t: "segredo"         , titulo: "A palavra", v: palavra(e) };
    if (e.fase === "dicas") {
      if (adivinho) return { titulo: "Feche os olhos!", prazo: e.prazo, blocos: [{ t: "emoji", v: "🙈" }, { t: "texto", v: "Você vai adivinhar." }] };
      if (Object.hasOwn(e.dicas, id)) return { titulo: "Dica enviada", prazo: e.prazo, blocos: [{ t: "texto", v: `Você escreveu: ${e.dicas[id]}` }, carta] };
      return { titulo: "Dê uma dica", prazo: e.prazo, blocos: [carta, { t: "entrada", id: "dica", dica: "Uma palavra só", max: MAX, botao: "Enviar" }] };
    }
    if (e.fase === "adivinhar") {
      const dicas = sobras(e);
      const lista = dicas.length ? { t: "lista"         , itens: dicas.map((d) => ({ texto: d })) } : { t: "texto"         , v: "Não sobrou dica. Arrisque!", tom: "alerta"          };
      if (adivinho) return { titulo: "Adivinhe!", prazo: e.prazo, som: "tambor:" + e.rodada, blocos: [
        lista, ...(e.juntos ? [FALEI] : []), { t: "entrada", id: "palpite", dica: e.juntos ? "Ou escreva a palavra" : "A palavra é...", max: 30, botao: "Chutar" }, { t: "botao", id: "passar", rotulo: "Passar" }] };
      return { titulo: "Silêncio!", prazo: e.prazo, blocos: [{ t: "texto", v: `${nomeDe(e.js, quemAdivinha(e))} está pensando.` }, carta] };
    }
    if (e.fase === "conferir") return adivinho
      ? { titulo: "Será?", prazo: e.prazo, blocos: [{ t: "texto", v: "Os outros estão conferindo a palavra que você falou." }] }
      : { titulo: "Acertou?", prazo: e.prazo, blocos: [carta, { ...ACERTOU, opcoes: [...ACERTOU.opcoes], marcada: e.conferem[id] }         ] };
    if (e.fase === "ver") return {
      titulo: e.acertou ? "Acertou!" : "Não foi", som: (e.acertou ? "certo:" : "errado:") + e.rodada,
      blocos: [{ t: "texto", v: `Era: ${palavra(e)}`, tom: "grande" }, ...(Object.hasOwn(e.dicas, id) ? [{ t: "texto"         , v: sobrou(e, id) ? "Sua dica valeu!" : "Sua dica sumiu: repetida." }] : [])],
    };
    return { titulo: "Fim de jogo", blocos: [{ t: "texto", v: textoFim(e) }] };
  },
  visaoDoPalco(e) {
    const nome = nomeDe(e.js, quemAdivinha(e));
    const conta = { t: "barra"         , valor: e.acertos, max: RODADAS, rotulo: `Acertos: ${e.acertos}` };
    if (e.fase === "dicas") return { titulo: `${nome}, feche os olhos!`, prazo: e.prazo, fundo: "noite", blocos: [
      { t: "texto", v: `Rodada ${e.rodada + 1} de ${RODADAS}. Os outros escrevem uma dica.` }, quemFalta(daDicas(e), (i) => Object.hasOwn(e.dicas, i)), conta] };
    if (e.fase === "conferir") return { titulo: `${nome} acertou?`, prazo: e.prazo, fundo: "dia", blocos: [{ t: "texto", v: "Quem deu dica confere no celular." }, quemFalta(daDicas(e), (i) => Object.hasOwn(e.conferem, i)), conta] };
    if (e.fase === "adivinhar") {
      const dicas = sobras(e);
      return { titulo: `${nome} adivinha`, prazo: e.prazo, fundo: "dia", blocos: [
        dicas.length ? { t: "lista", itens: dicas.map((d) => ({ texto: d })) } : { t: "texto", v: "Todas as dicas sumiram!", tom: "alerta" }, conta] };
    }
    if (e.fase === "ver") return {
      titulo: e.acertou ? "Acertou!" : "Não foi", som: (e.acertou ? "aplauso:" : "errado:") + e.rodada, fundo: e.acertou ? "festa" : "perigo",
      blocos: [
        { t: "texto", v: `Era: ${palavra(e)}`, tom: "grande" },
        { t: "texto", v: e.palpite === null ? "Sem palpite." : !e.palpite ? "Palpite falado em voz alta." : `Palpite: ${e.palpite}` },
        ...(Object.keys(e.dicas).length ? [{ t: "lista"         , itens: Object.keys(e.dicas).map((i) => ({ texto: e.dicas[i], jogador: i, riscado: !sobrou(e, i) })) }] : []),
        conta,
      ],
    };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: textoFim(e), tom: "grande" }, conta] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.acertos >= META ? e.js.map((j) => j.id) : [], texto: textoFim(e) } : null),
  faltam: (e) => (e.fase === "adivinhar" ? [quemAdivinha(e)] : e.fase === "dicas" || e.fase === "conferir" ? daDicas(e).filter((j) => !Object.hasOwn(e.fase === "dicas" ? e.dicas : e.conferem, j.id)).map((j) => j.id) : []),
  placar: (e) => [{ nome: "Acertos do grupo", pontos: e.acertos }],
  segredos: (e) => (e.fase === "dicas" || e.fase === "adivinhar" || e.fase === "conferir" ? [{ texto: palavra(e), podem: daDicas(e).map((j) => j.id) }] : []),
};
