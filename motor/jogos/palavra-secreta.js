// 3. Palavra Secreta: todos recebem a palavra, menos o impostor (dois a partir de 7 pessoas).
import { Recusa,                                       } from "./contrato.js";
import { PALAVRAS } from "./conteudo/palavras.js";
import { ACERTOU, conferido, contar, daIdade, escolhaDeJogador, estaoJuntos, FALEI, lerEscolha, lerTexto, nomeDe, normal, quemFalta, seg } from "./util.js";

               
                                                                                                                                                      
                                                                                                                                    
                                                                               
  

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

export const jogo                 = {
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
      ajuda: imp ? `Tema: ${e.tema}. Finja que sabe a palavra.` : `Tema: ${e.tema}. Dê dicas sem entregar a palavra.`,
    };
    if (e.fase === "ler") return { titulo: "Leia em segredo", prazo: e.prazo, blocos: [carta, { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }] };
    if (e.fase === "dicas") {
      const vez = e.ordem[e.vez % e.ordem.length];
      if (vez === id) return { titulo: "Sua vez!", prazo: e.prazo, som: "tique:" + e.vez, blocos: [{ t: "texto", v: "Diga UMA dica curta em voz alta.", tom: "grande" }, carta, { t: "botao", id: "falei", rotulo: "Já falei" }] };
      return { titulo: `Vez de ${nomeDe(e.js, vez)}`, prazo: e.prazo, blocos: [{ t: "texto", v: "Escute com atenção." }, carta] };
    }
    if (e.fase === "votar") return { titulo: "Quem é o impostor?", prazo: e.prazo, blocos: [escolhaDeJogador("voto", e.js.filter((j) => j.id !== id), e.votos[id]), carta] };
    if (e.fase === "palpite") {
      if (imp) return { titulo: "Pegaram você!", prazo: e.prazo, blocos: [{ t: "texto", v: "Última chance: qual era a palavra?" }, ...(e.juntos ? [FALEI] : []), { t: "entrada", id: "palpite", dica: e.juntos ? "Ou escreva a palavra" : "A palavra é...", max: 30, botao: "Chutar" }] };
      return { titulo: "Pegaram!", prazo: e.prazo, blocos: [{ t: "texto", v: "O impostor tem uma chance de adivinhar a palavra. Silêncio!" }] };
    }
    if (e.fase === "conferir") return imp
      ? { titulo: "Será?", prazo: e.prazo, blocos: [{ t: "texto", v: "Os outros estão conferindo o palpite falado." }] }
      : { titulo: "O impostor acertou?", prazo: e.prazo, blocos: [carta, { ...ACERTOU, opcoes: [...ACERTOU.opcoes], marcada: e.conferem[id] }         ] };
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
    if (e.fase === "votar") return { titulo: "Quem é o impostor?", prazo: e.prazo, fundo: "perigo", blocos: [{ t: "texto", v: "Discutam e votem no celular." }, quemFalta(e.js, (i) => i in e.votos)] };
    if (e.fase === "palpite") return { titulo: "Pegaram o impostor!", prazo: e.prazo, som: "certo", blocos: [{ t: "jogadores", itens: e.pegos.map((i) => ({ id: i, destaque: true })) }, { t: "texto", v: "Ele ainda pode adivinhar a palavra..." }] };
    if (e.fase === "conferir") return { titulo: "O impostor acertou?", prazo: e.prazo, blocos: [{ t: "texto", v: "Quem sabe a palavra confere no celular." }, quemFalta(inocentes(e), (i) => i in e.conferem)] };
    return { titulo: "Fim da rodada", som: "fim", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, { t: "jogadores", itens: e.impostores.map((i) => ({ id: i, nota: "impostor", destaque: true })) }] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return [
      { texto: e.palavra, podem: e.js.map((j) => j.id).filter((i) => !e.impostores.includes(i)) },
      { texto: FRASE_IMPOSTOR, podem: e.impostores },
    ];
  },
};
