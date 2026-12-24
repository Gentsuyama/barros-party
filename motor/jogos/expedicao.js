// 5. Expedição: o líder monta a equipe, todos aprovam, quem vai ajuda ou sabota em segredo.
import { Recusa,                                                     } from "./contrato.js";
import { escolhaDeJogador, lerEscolha, lerEscolhas, nomeDe, quemFalta, seg } from "./util.js";

                                                                                     
               
                                                                                                                   
                                                                                                                         
                                                       
  

export const quantosTraidores = (n        ) => (n >= 10 ? 4 : n >= 7 ? 3 : 2);
export const tamanhoDaEquipe = (n        , missao        ) =>
  (n <= 5 ? [2, 3, 2, 3, 3] : n === 6 ? [2, 3, 4, 3, 4] : n === 7 ? [2, 3, 3, 4, 4] : [3, 4, 4, 5, 5])[missao];
const TRAIDOR = "Você é TRAIDOR";
const LEAL = "Você é LEAL";
const falhas = (e        ) => e.missoes.filter((x) => !x).length;
const chefe = (e        ) => e.ordem[e.lider % e.ordem.length];

function mudar(e        , fase      , segundos        , agora        ) {
  e.fase = fase; e.prazo = agora + seg(segundos); e.prontos = [];
}
function montar(e        , agora        ) {
  e.lider++; e.equipe = []; e.votos = {}; e.cartas = {};
  mudar(e, "montar", 90, agora);
}
function fecharMissao(e        , ok         , anuncio        , agora        ) {
  e.missoes.push(ok); e.recusas = 0; e.anuncio = anuncio;
  const boas = e.missoes.filter(Boolean).length;
  if (boas < 3 && falhas(e) < 3) return mudar(e, "balanco", 12, agora);
  const leais = boas >= 3;
  e.fase = "fim";
  e.vencedores = e.js.map((j) => j.id).filter((i) => e.traidores.includes(i) !== leais);
  const nomes = e.traidores.map((i) => nomeDe(e.js, i)).join(", ");
  e.texto = `${anuncio} ${leais ? "Os leais venceram!" : "Os traidores venceram!"} Os traidores eram: ${nomes}.`;
}
function contarVotos(e        , agora        ) {
  const sim = Object.values(e.votos).filter(Boolean).length;
  const nao = Object.keys(e.votos).length - sim;
  if (sim > nao) { e.anuncio = `Equipe aprovada: ${sim} a ${nao}.`; e.recusas = 0; }
  else { e.recusas++; e.anuncio = `Equipe recusada: ${sim} a ${nao}.`; }
  mudar(e, "contagem", 8, agora);
}
function depoisDaContagem(e        , agora        ) {
  if (!e.recusas) mudar(e, "missao", 30, agora);
  else if (e.recusas >= 5) fecharMissao(e, false, "Cinco equipes recusadas: a missão falhou.", agora);
  else montar(e, agora);
}
function voltar(e        , agora        ) {
  const n = Object.values(e.cartas).filter((x) => !x).length;
  fecharMissao(e, n === 0, n === 0 ? "Missão completa! Nenhuma sabotagem." : `Missão falhou: ${n} ${n > 1 ? "sabotagens" : "sabotagem"}.`, agora);
}
function fecharSePronto(e        , agora        ) {
  if (e.fase === "papel" && e.prontos.length === e.js.length) montar(e, agora);
  else if (e.fase === "votar" && Object.keys(e.votos).length === e.js.length) contarVotos(e, agora);
  else if (e.fase === "missao" && e.equipe.every((i) => i in e.cartas)) voltar(e, agora);
}

function carta(e        , id        )        {
  const t = e.traidores.includes(id);
  const outros = e.traidores.filter((i) => i !== id).map((i) => nomeDe(e.js, i)).join(", ");
  return { t: "segredo", titulo: "Seu lado", v: t ? TRAIDOR : LEAL, ajuda: t ? `Com você: ${outros}. Sabotem sem dar na vista.` : "Descubra em quem confiar." };
}
const nomes = (e        ) => e.equipe.map((i) => nomeDe(e.js, i)).join(", ");
const placarDeMissoes = (e        )        => ({
  t: "texto", tom: "grande",
  v: [0, 1, 2, 3, 4].map((i) => (i < e.missoes.length ? (e.missoes[i] ? "✅" : "❌") : "⬜")).join(" "),
});
const votosAbertos = (e        )        => ({
  t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: j.id in e.votos ? (e.votos[j.id] ? "sim" : "não") : "sem voto", apagado: e.votos[j.id] === false })),
});

export const jogo                 = {
  numero: 5,
  iniciar(js, _op, s         , agora) {
    const ids = js.map((j) => j.id);
    return {
      js, traidores: s.varios(ids, quantosTraidores(js.length)), ordem: s.embaralhar(ids), lider: -1, fase: "papel", prazo: agora + seg(30),
      prontos: [], equipe: [], votos: {}, cartas: {}, recusas: 0, missoes: [], anuncio: "", vencedores: [], texto: "",
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id) || e.fase === "fim") throw new Recusa("Agora não dá.");
    if (e.fase === "papel" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
    } else if (e.fase === "montar" && a.tipo === "equipe") {
      if (id !== chefe(e)) throw new Recusa("Só o líder escolhe.");
      const n = tamanhoDaEquipe(e.js.length, e.missoes.length);
      e.equipe = [...lerEscolhas(a, e.js.map((j) => j.id), n, n)];
      mudar(e, "votar", 45, agora);
      return;
    } else if (e.fase === "votar" && a.tipo === "voto") {
      e.votos[id] = lerEscolha(a, ["sim", "nao"]) === "sim";
    } else if (e.fase === "missao" && a.tipo === "carta" && e.equipe.includes(id)) {
      const ajuda = lerEscolha(a, ["ajudar", "sabotar"]) === "ajudar";
      if (!ajuda && !e.traidores.includes(id)) throw new Recusa("Leal só pode ajudar.");
      e.cartas[id] = ajuda;
    } else throw new Recusa("Agora não dá.");
    fecharSePronto(e, agora);
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "papel" || e.fase === "balanco") montar(e, agora);
    else if (e.fase === "montar") { e.equipe = s.varios(e.js.map((j) => j.id), tamanhoDaEquipe(e.js.length, e.missoes.length)); mudar(e, "votar", 45, agora); }
    else if (e.fase === "votar") contarVotos(e, agora);
    else if (e.fase === "contagem") depoisDaContagem(e, agora);
    else voltar(e, agora);
  },
  visaoDoJogador(e, id) {
    const c = carta(e, id);
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Não foi dessa vez", blocos: [{ t: "texto", v: e.texto }, c] };
    if (e.fase === "papel") return { titulo: "Leia em segredo", prazo: e.prazo, blocos: [c, { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }] };
    if (e.fase === "montar") {
      if (id !== chefe(e)) return { titulo: `Líder: ${nomeDe(e.js, chefe(e))}`, prazo: e.prazo, blocos: [{ t: "texto", v: "O líder está montando a equipe. Opinem!" }, c] };
      const n = tamanhoDaEquipe(e.js.length, e.missoes.length);
      const b = escolhaDeJogador("equipe", e.js)                                    ;
      return { titulo: "Você é o líder", prazo: e.prazo, som: "tique:" + e.lider, blocos: [{ t: "texto", v: `Escolha ${n} para a missão.` }, { ...b, min: n, max: n, botao: "Levar" }, c] };
    }
    if (e.fase === "votar") return { titulo: "Aprova a equipe?", prazo: e.prazo, blocos: [{ t: "texto", v: nomes(e), tom: "grande" }, { t: "escolha", id: "voto", opcoes: [{ v: "sim", rotulo: "Sim", emoji: "👍" }, { v: "nao", rotulo: "Não", emoji: "👎" }], marcada: id in e.votos ? (e.votos[id] ? "sim" : "nao") : undefined, colunas: 2 }, c] };
    if (e.fase === "missao") {
      if (!e.equipe.includes(id)) return { titulo: "Missão em curso", prazo: e.prazo, blocos: [{ t: "texto", v: "Espere a equipe voltar." }, c] };
      return { titulo: "Você foi à missão", prazo: e.prazo, fundo: "perigo", blocos: [{ t: "texto", v: "Escolha sem mostrar a ninguém." }, { t: "escolha", id: "carta", opcoes: [{ v: "ajudar", rotulo: "Ajudar", emoji: "🤝" }, { v: "sabotar", rotulo: "Sabotar", emoji: "💣" }], marcada: id in e.cartas ? (e.cartas[id] ? "ajudar" : "sabotar") : undefined, colunas: 2 }, c] };
    }
    return { titulo: e.fase === "contagem" ? "Votação" : "Resultado", prazo: e.prazo, blocos: [{ t: "texto", v: e.anuncio }, c] };
  },
  visaoDoPalco(e) {
    const n = e.fase === "fim" ? 0 : tamanhoDaEquipe(e.js.length, e.missoes.length);
    const info        = { t: "texto", v: `Missão ${e.missoes.length + 1}: vão ${n}. Recusas: ${e.recusas} de 5.` };
    const equipe        = { t: "jogadores", itens: e.equipe.map((i) => ({ id: i, destaque: true })) };
    if (e.fase === "papel") return { titulo: "Expedição", prazo: e.prazo, blocos: [{ t: "emoji", v: "🧭" }, { t: "texto", v: `Há ${quantosTraidores(e.js.length)} traidores. Vejam seu lado.`, tom: "grande" }, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "montar") return { titulo: `Líder: ${nomeDe(e.js, chefe(e))}`, prazo: e.prazo, blocos: [placarDeMissoes(e), info, { t: "jogadores", itens: e.ordem.map((i) => ({ id: i, destaque: i === chefe(e) })) }] };
    if (e.fase === "votar") return { titulo: "Aprovam a equipe?", prazo: e.prazo, som: "tambor:" + e.lider, blocos: [equipe, info, quemFalta(e.js, (i) => i in e.votos)] };
    if (e.fase === "contagem") return { titulo: "Votação", prazo: e.prazo, som: (e.recusas ? "errado:" : "certo:") + e.lider, blocos: [{ t: "texto", v: e.anuncio, tom: "grande" }, votosAbertos(e)] };
    if (e.fase === "missao") return { titulo: "A equipe partiu", prazo: e.prazo, fundo: "perigo", blocos: [{ t: "emoji", v: "⛺" }, placarDeMissoes(e), equipe] };
    if (e.fase === "balanco") return { titulo: "A equipe voltou", prazo: e.prazo, som: "susto:" + e.missoes.length, blocos: [{ t: "texto", v: e.anuncio, tom: "grande" }, placarDeMissoes(e)] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [placarDeMissoes(e), { t: "texto", v: e.texto, tom: "grande" }, { t: "jogadores", itens: e.traidores.map((i) => ({ id: i, nota: "traidor", destaque: true })) }] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return [
      { texto: TRAIDOR, podem: e.traidores },
      { texto: LEAL, podem: e.js.map((j) => j.id).filter((i) => !e.traidores.includes(i)) },
    ];
  },
};
