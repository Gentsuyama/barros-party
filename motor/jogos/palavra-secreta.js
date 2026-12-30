// 3. Palavra Secreta: todos recebem a palavra, menos o impostor (dois a partir de 7 pessoas).
import { Recusa,                                                              } from "./contrato.js?v=f77ef1637f";
import { PALAVRAS } from "./conteudo/palavras.js?v=f77ef1637f";
import { ACERTOU, conferido, contar, daIdade, escolhaDeJogador, estaoJuntos, explicar, FALEI, lerEscolha, lerTexto, nomeDe, normal, quemFalta, seg } from "./util.js?v=f77ef1637f";

               
                                                                                                                                                      
                                                                                                                                    
                                                                               
  

const VOLTAS = 2;
const FRASE_IMPOSTOR = "Você é o IMPOSTOR";

function mudar(e        , fase                , segundos        , agora        ) {
  e.fase = fase; e.prazo = agora + seg(segundos); e.prontos = [];
}
function proximaVez(e        , agora        ) {
  e.vez++;
  if (e.vez >= e.ordem.length * VOLTAS) mudar(e, "votar", 60, agora);
  else e.prazo = agora + seg(30);
}
function acabar(e        , grupoVence         , texto        ) {
  e.fase = "fim"; e.texto = texto;
  e.vencedores = e.js.map((j) => j.id).filter((id) => e.impostores.includes(id) !== grupoVence);
}
function apurar(e        , agora        ) {
  // Os mais votados, tantos quantos são os impostores; empate na linha de corte não pega ninguém dela.
  const { total } = contar(e.votos);
  const fila = Object.keys(total).sort((a, b) => total[b] - total[a]);
  const n = e.impostores.length;
  e.pegos = fila.filter((id, i) => i < n && (fila.length <= n || total[id] > total[fila[n]]));
  if (e.impostores.every((i) => e.pegos.includes(i))) mudar(e, "palpite", 40, agora);
  else acabar(e, false, `O grupo errou! ${e.impostores.map((i) => nomeDe(e.js, i)).join(" e ")} ${e.impostores.length > 1 ? "enganaram" : "enganou"} todo mundo. A palavra era "${e.palavra}".`);
}

const inocentes = (e        ) => e.js.filter((j) => !e.impostores.includes(j.id));
/** O impostor falou a palavra em voz alta, e quem a conhece disse se era ela. */
function fimFalado(e        , acertou         ) {
  acabar(e, !acertou, acertou ? `O impostor foi pego, mas adivinhou: "${e.palavra}"!` : `Impostor pego! Ele chutou errado: a palavra era "${e.palavra}".`);
}

const papeis = (n        )          => { const i = n >= 7 ? 2 : 1; return [
  { nome: "Sabe a palavra", emoji: "🔑", lado: "Grupo", faz: "Tem a palavra na carta. Dá dicas e procura quem não sabe.", vence: `O grupo vence se pegar ${i > 1 ? "os 2 impostores" : "o impostor"} e o palpite final sair errado.`, quantos: n - i },
  { nome: "Impostor", emoji: "🎭", lado: "Impostor", faz: "Só conhece o tema. Finge que sabe a palavra.", vence: "Vence se não for pego, ou se for pego e adivinhar a palavra.", quantos: i },
]; };
/** O que fazer agora. Igual para quem sabe a palavra e para o impostor, até ele ser pego. */
function fazer(e        , id               )                {
  const tv = id === null, dois = e.impostores.length > 1;
  if (e.fase === "ler") return !tv && e.prontos.includes(id)
    ? { agora: "Espere os outros lerem.", porque: "Depois, cada um dá uma dica na sua vez." }
    : { agora: tv ? "Segurem o dedo na carta do celular e leiam." : "Segure o dedo na carta e leia.", porque: `Quase todos têm a mesma palavra. ${dois ? "Os 2 impostores não têm" : "O impostor não tem"} nenhuma.` };
  if (e.fase === "dicas") {
    const vez = e.ordem[e.vez % e.ordem.length];
    return vez === id ? { agora: "Diga UMA dica curta em voz alta.", porque: "Clara demais, ajuda o impostor. Vaga demais, desconfiam de você." }
      : { agora: `${tv ? "Escutem" : "Escute"} a dica de ${nomeDe(e.js, vez)}.`, porque: "Dica estranha pode ser do impostor. Depois de 2 voltas, todos votam." };
  }
  if (e.fase === "votar") return !tv && id in e.votos
    ? { agora: "Voto feito. Espere os outros.", porque: "Dá para mudar até todos votarem." }
    : { agora: tv ? "Conversem e votem: quem é o impostor?" : "Toque em quem você acha que é o impostor.", porque: dois ? "São 2: os dois mais votados são pegos. Se um escapar, os impostores vencem." : "O mais votado é pego. Se não for o impostor, ele vence." };
  if (e.fase === "palpite") return !tv && e.impostores.includes(id)
    ? { agora: "Diga qual era a palavra.", porque: "Se acertar, você vence. Se errar, o grupo vence." }
    : { agora: `${tv ? "Façam" : "Faça"} silêncio: o impostor vai dizer a palavra.`, porque: "Se ele acertar, vence mesmo tendo sido pego." };
  if (e.fase === "conferir") return !tv && e.impostores.includes(id)
    ? { agora: "Espere os outros conferirem.", porque: "Quem sabe a palavra diz se o seu palpite estava certo." }
    : { agora: tv ? "Quem sabe a palavra confere no celular." : "O impostor disse a palavra certa?", porque: "Vale o que a maioria marcar." };
}

export const jogo                 = explicar({
  numero: 3,
  iniciar(js, op, s, agora) {
    const p = s.um(daIdade(PALAVRAS, op.idade));
    const ids = js.map((j) => j.id);
    return {
      js, juntos: estaoJuntos(op), conferem: {}, palavra: p.palavra, tema: p.tema, impostores: s.varios(ids, js.length >= 7 ? 2 : 1), ordem: s.embaralhar(ids), vez: 0,
      fase: "ler", prazo: agora + seg(25), prontos: [], votos: {}, pegos: [], palpite: null, vencedores: [], texto: "",
    };
  },
  agir(e, id, a, _s, agora) {
    if (e.fase === "ler" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === e.js.length) mudar(e, "dicas", 30, agora);
    } else if (e.fase === "dicas" && a.tipo === "falei") {
      if (e.ordem[e.vez % e.ordem.length] !== id) throw new Recusa("Ainda não é a sua vez.");
      proximaVez(e, agora);
    } else if (e.fase === "votar" && a.tipo === "voto") {
      e.votos[id] = lerEscolha(a, e.js.map((j) => j.id).filter((x) => x !== id));
      if (Object.keys(e.votos).length === e.js.length) apurar(e, agora);
    } else if (e.fase === "palpite" && a.tipo === "palpite") {
      if (!e.impostores.includes(id)) throw new Recusa("Só o impostor dá o palpite.");
      const v = lerTexto(a, 30);
      e.palpite = v;
      const acertou = normal(v) === normal(e.palavra);
      acabar(e, !acertou, acertou ? `O impostor foi pego, mas adivinhou: "${e.palavra}"!` : `Impostor pego! Ele chutou "${v}", mas a palavra era "${e.palavra}".`);
    } else if (e.fase === "palpite" && a.tipo === "falei" && e.juntos) {
      if (!e.impostores.includes(id)) throw new Recusa("Só o impostor dá o palpite.");
      e.conferem = {}; mudar(e, "conferir", 25, agora);
    } else if (e.fase === "conferir" && a.tipo === "conferir") {
      if (e.impostores.includes(id)) throw new Recusa("Os outros conferem.");
      e.conferem[id] = lerEscolha(a, ["sim", "nao"]);
      const r = conferido(e.conferem, inocentes(e).length);
      if (r !== null) fimFalado(e, r);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "ler") mudar(e, "dicas", 30, agora);
    else if (e.fase === "dicas") proximaVez(e, agora);
    else if (e.fase === "votar") apurar(e, agora);
    else if (e.fase === "conferir") fimFalado(e, conferido(e.conferem, inocentes(e).length, true) );
    else acabar(e, true, `Impostor pego, e sem palpite! A palavra era "${e.palavra}".`);
  },
  visaoDoJogador(e, id) {
    const imp = e.impostores.includes(id);
    const carta = {
      t: "segredo"         , titulo: "Sua carta", v: imp ? FRASE_IMPOSTOR : e.palavra,
      ajuda: imp ? `Tema: ${e.tema}. Preste atenção nas dicas dos outros.` : `Tema: ${e.tema}. Dê dicas sem entregar a palavra.`,
    };
    if (e.fase === "ler") return { titulo: "Leia em segredo", prazo: e.prazo, blocos: [carta, { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }] };
    if (e.fase === "dicas") {
      const vez = e.ordem[e.vez % e.ordem.length];
      if (vez === id) return { titulo: "Sua vez!", prazo: e.prazo, som: "tique:" + e.vez, blocos: [{ t: "botao", id: "falei", rotulo: "Já falei", nota: "Passa a vez para a próxima pessoa" }, carta] };
      return { titulo: `Vez de ${nomeDe(e.js, vez)}`, prazo: e.prazo, blocos: [carta] };
    }
    if (e.fase === "votar") return { titulo: "Quem é o impostor?", prazo: e.prazo, blocos: [escolhaDeJogador("voto", e.js.filter((j) => j.id !== id), e.votos[id]), carta] };
    if (e.fase === "palpite") {
      if (imp) return { titulo: "Pegaram você!", prazo: e.prazo, blocos: [...(e.juntos ? [FALEI] : []), { t: "entrada", id: "palpite", dica: e.juntos ? "Ou escreva a palavra" : "A palavra é...", max: 30, botao: "Chutar" }] };
      return { titulo: "Pegaram!", prazo: e.prazo, blocos: [{ t: "jogadores", itens: e.pegos.map((i) => ({ id: i, nota: "impostor", destaque: true })) }] };
    }
    if (e.fase === "conferir") return imp
      ? { titulo: "Será?", prazo: e.prazo, blocos: [{ t: "emoji", v: "🤞" }] }
      : { titulo: "O impostor acertou?", prazo: e.prazo, blocos: [{ ...ACERTOU, opcoes: ACERTOU.opcoes.map((o) => ({ ...o, nota: o.v === "sim" ? "O impostor vence" : "O grupo vence" })), marcada: e.conferem[id] }         , carta] };
    return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Não foi dessa vez", blocos: [{ t: "texto", v: e.texto }] };
  },
  visaoDoPalco(e) {
    if (e.fase === "ler") return { titulo: "Leiam a carta no celular", prazo: e.prazo, blocos: [{ t: "texto", v: `Tema: ${e.tema}`, tom: "grande" }, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "dicas") {
      const vez = e.ordem[e.vez % e.ordem.length];
      return { titulo: `Vez de ${nomeDe(e.js, vez)}`, prazo: e.prazo, som: "tique:" + e.vez, blocos: [
        { t: "texto", v: `Volta ${Math.floor(e.vez / e.ordem.length) + 1} de ${VOLTAS} · Tema: ${e.tema}` },
        { t: "jogadores", itens: e.ordem.map((i) => ({ id: i, destaque: i === vez })) }] };
    }
    if (e.fase === "votar") return { titulo: "Quem é o impostor?", prazo: e.prazo, fundo: "perigo", blocos: [quemFalta(e.js, (i) => i in e.votos)] };
    if (e.fase === "palpite") return { titulo: "Pegaram o impostor!", prazo: e.prazo, som: "certo", blocos: [{ t: "jogadores", itens: e.pegos.map((i) => ({ id: i, destaque: true })) }] };
    if (e.fase === "conferir") return { titulo: "O impostor acertou?", prazo: e.prazo, blocos: [quemFalta(inocentes(e), (i) => i in e.conferem)] };
    return { titulo: "Fim da rodada", som: "fim", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, { t: "jogadores", itens: e.impostores.map((i) => ({ id: i, nota: "impostor", destaque: true })) }] };
  },
  papeis: (e) => papeis(e.js.length),
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return [
      { texto: e.palavra, podem: e.js.map((j) => j.id).filter((i) => !e.impostores.includes(i)) },
      { texto: FRASE_IMPOSTOR, podem: e.impostores },
    ];
  },
}, fazer, (e, id) => papeis(e.js.length)[e.impostores.includes(id) ? 1 : 0]);
