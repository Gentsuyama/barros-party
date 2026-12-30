// 5. Expedição: o líder monta a equipe, todos aprovam, quem vai ajuda ou sabota em segredo.
import { Recusa,                                                                            } from "./contrato.js?v=02de06fb7f";
import { escolhaDeJogador, explicar, lerEscolha, lerEscolhas, lista, nomeDe, quemFalta, seg } from "./util.js?v=02de06fb7f";

                                                                                     
               
                                                                                                                   
                                                                                                                         
                                                       
  

export const quantosTraidores = (n        ) => (n >= 10 ? 4 : n >= 7 ? 3 : 2);
export const tamanhoDaEquipe = (n        , missao        ) =>
  (n <= 5 ? [2, 3, 2, 3, 3] : n === 6 ? [2, 3, 4, 3, 4] : n === 7 ? [2, 3, 3, 4, 4] : [3, 4, 4, 5, 5])[missao];
const TRAIDOR = "Você é TRAIDOR";
const LEAL = "Você é LEAL";
const REGRA = "São até 5 missões. Missão que dá certo: 1 ponto para os leais. Missão que falha: 1 ponto para os traidores. Ganha quem fizer 3. E 5 equipes recusadas seguidas dão a vitória aos traidores.";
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
  if (boas(e) < 3 && ruins(e) < 3) return mudar(e, "balanco", 12, agora);
  acabar(e, boas(e) >= 3, anuncio);
}
function acabar(e        , leais         , anuncio        ) {
  e.fase = "fim";
  e.vencedores = e.js.map((j) => j.id).filter((i) => e.traidores.includes(i) !== leais);
  const quem = lista(e.traidores.map((i) => nomeDe(e.js, i)));
  e.texto = `${anuncio} ${leais ? "Os leais venceram!" : "Os traidores venceram!"} Os traidores eram ${quem}.`;
}
function contarVotos(e        , agora        ) {
  const sim = Object.values(e.votos).filter(Boolean).length;
  const nao = Object.keys(e.votos).length - sim;
  if (sim > nao) { e.anuncio = `${sim} sim, ${nao} não: a equipe vai.`; e.recusas = 0; }
  else { e.recusas++; e.anuncio = `${sim} sim, ${nao} não: a equipe não vai.`; }
  mudar(e, "contagem", 8, agora);
}
function depoisDaContagem(e        , agora        ) {
  if (!e.recusas) mudar(e, "missao", 30, agora);
  else if (e.recusas >= 5) acabar(e, false, "5 equipes recusadas seguidas: a expedição acabou.");
  else montar(e, agora);
}
function voltar(e        , agora        ) {
  const n = Object.values(e.cartas).filter((x) => !x).length;
  fecharMissao(e, n === 0, n === 0 ? `A missão ${e.missoes.length + 1} deu certo: nenhuma sabotagem.` : `A missão ${e.missoes.length + 1} falhou: ${n} ${n > 1 ? "sabotagens" : "sabotagem"}.`, agora);
}
function fecharSePronto(e        , agora        ) {
  if (e.fase === "papel" && e.prontos.length === e.js.length) montar(e, agora);
  else if (e.fase === "contagem" && e.prontos.length === e.js.length) depoisDaContagem(e, agora);
  else if (e.fase === "balanco" && e.prontos.length === e.js.length) montar(e, agora);
  else if (e.fase === "votar" && Object.keys(e.votos).length === e.js.length) contarVotos(e, agora);
  else if (e.fase === "missao" && e.equipe.every((i) => i in e.cartas)) voltar(e, agora);
}

/** Só dentro da carta, que também explica o papel (`papeis`): de que lado a pessoa está, o que esse lado faz e como ganha. Fora dela, a tela é igual para os dois lados. */
function carta(e        , id        )        {
  const t = e.traidores.includes(id), outros = lista(e.traidores.filter((i) => i !== id).map((i) => nomeDe(e.js, i)));
  return {
    t: "segredo", titulo: "Seu lado", v: t ? TRAIDOR : LEAL,
    ajuda: t ? `Junto com você: ${outros}. Sabotar faz a missão falhar. Ajudar esconde você, mas dá ponto aos leais.`
      : "Na missão, toque em Ajudar. Leal não sabota: isso daria ponto aos traidores.",
  };
}
const papeis = (n        )          => [
  { nome: "Leal", emoji: "🧭", lado: "Leais", faz: "Descobre quem são os traidores. Na missão, sempre ajuda.", vence: "Os leais ganham quando 3 missões dão certo.", quantos: n - quantosTraidores(n) },
  { nome: "Traidor", emoji: "🎭", lado: "Traidores", faz: "Sabe quem são os outros traidores. Na missão, sabota ou ajuda para se esconder.", vence: "Os traidores ganham quando 3 missões falham, ou com 5 equipes recusadas seguidas.", quantos: quantosTraidores(n) },
];
const vao = (e        ) => tamanhoDaEquipe(e.js.length, Math.min(4, e.missoes.length));
const nomes = (e        ) => lista(e.equipe.map((i) => nomeDe(e.js, i)));
const boas = (e        ) => e.missoes.filter(Boolean).length;
const ruins = (e        ) => e.missoes.length - boas(e);
const FASES = ["Líder escolhe", "Todos votam", "Missão"];
/** As 5 missões, quantas pessoas vão em cada uma, em que passo estamos e quanto falta para cada lado. */
function trilha(e        )        {
  const fase = e.fase === "montar" ? 0 : e.fase === "votar" || e.fase === "contagem" ? 1 : e.fase === "missao" ? 2 : undefined, fim = e.fase === "fim";
  return {
    t: "trilha", fases: fim ? undefined : FASES, fase,
    passos: [0, 1, 2, 3, 4].map((i) => ({ rotulo: `${tamanhoDaEquipe(e.js.length, i)} pessoas`, estado: i < e.missoes.length ? (e.missoes[i] ? "bom" : "ruim") : i === e.missoes.length && !fim && e.fase !== "balanco" ? "agora" : "vem" })),
    placar: [{ nome: "Leais", pontos: boas(e), max: 3, cor: "#48c774" }, { nome: "Traidores", pontos: ruins(e), max: 3, cor: "#ff5a4f" }],
    risco: { rotulo: fim ? "Recusas seguidas" : "Recusas seguidas (na 5ª, os traidores vencem)", valor: e.recusas, max: 5 },
  };
}
/** O que acabou de acontecer, enquanto a próxima equipe é escolhida. */
const antes = (e        )          => (e.anuncio ? [{ t: "texto", v: "Antes: " + e.anuncio, tom: "fraco" }] : []);
const votosAbertos = (e        )        => ({
  t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: j.id in e.votos ? (e.votos[j.id] ? "👍 sim" : "👎 não") : "sem voto", apagado: e.votos[j.id] === false })),
});
const continuar = (e        , id        )        => ({ t: "botao", id: "seguir", rotulo: "Continuar", nota: "Quando todos tocarem, o jogo segue", off: e.prontos.includes(id) });

/** O que fazer agora e o que isso muda. Nada aqui depende do lado da pessoa: o celular fica à vista dos outros. */
function fazer(e        , id               )                {
  const tv = id === null, L = nomeDe(e.js, chefe(e)), n = vao(e), T = quantosTraidores(e.js.length), k = e.missoes.length + 1;
  if (e.fase === "papel") return !tv && e.prontos.includes(id)
    ? { agora: "Espere os outros lerem.", porque: "Depois, um líder escolhe quem vai à primeira missão." }
    : { agora: tv ? "Segurem o dedo na carta do celular para ver seu lado." : "Segure o dedo na carta roxa e leia seu lado.", porque: `Há ${T} traidores escondidos entre ${e.js.length} pessoas. ${tv ? "Não mostrem" : "Não mostre"} a tela a ninguém.` };
  if (e.fase === "montar") return id === chefe(e)
    ? { agora: `Escolha ${n} pessoas para a missão ${k} de 5.`, porque: "Pode ser você também. Depois, todos votam se essa equipe vai." }
    : { agora: tv ? `${L} escolhe ${n} pessoas para a missão ${k} de 5.` : "Converse: quem deve ir à missão?", porque: tv ? "Deem palpites! Um traidor na equipe pode fazer a missão falhar." : `${L} é o líder e escolhe ${n}. Um traidor na equipe pode fazer a missão falhar.` };
  if (e.fase === "votar") return !tv && id in e.votos
    ? { agora: "Voto feito. Espere os outros.", porque: "Dá para mudar até todos votarem. Depois, todos veem quem votou em quê." }
    : { agora: tv ? "Votem no celular: essa equipe vai à missão?" : "Vote: essa equipe vai à missão?", porque: e.recusas === 4
      ? "Cuidado! Já foram 4 recusas seguidas. Na 5ª, os traidores vencem o jogo. Empate vale não."
      : tv ? `Empate vale não. Se recusarem 5 seguidas, os traidores vencem o jogo.` : "Desconfia de alguém dela? Vote não. Depois, todos veem seu voto. Empate vale não." };
  if (e.fase === "contagem") return { agora: tv ? "Vejam quem votou sim e quem votou não." : "Veja quem votou sim e quem votou não.", porque: !e.recusas ? "A maioria quis: agora a equipe vai à missão e escolhe em segredo." : e.recusas >= 5 ? "Foram 5 recusas seguidas: os traidores vencem o jogo." : `A equipe não vai. O próximo líder escolhe outra. Já são ${e.recusas} de 5 recusas seguidas. Na 5ª, os traidores vencem.` };
  if (e.fase === "missao") return !tv && e.equipe.includes(id)
    ? id in e.cartas ? { agora: "Escolha feita. Espere a equipe.", porque: "A tela não mostra o que você tocou, para ninguém espiar. Dá para trocar tocando de novo." }
      : { agora: "Escolha em segredo: ajudar ou sabotar?", porque: "Ninguém saberá o que você tocou. Só aparece quantas sabotagens houve." }
    : { agora: tv ? "A equipe escolhe em segredo no celular." : "Converse: em quem você confia?", porque: `${tv ? "" : `${nomes(e)} ${e.equipe.length > 1 ? "estão" : "está"} na missão. `}Se um só sabotar, a missão falha.` };
  if (e.fase === "balanco") return e.missoes.at(-1)
    ? { agora: tv ? "Conversem: dá para confiar nessa equipe?" : "Converse: dá para confiar nessa equipe?", porque: "1 ponto para os leais! Mas um traidor pode ter ajudado só para se esconder." }
    : { agora: tv ? "Conversem: quem pode ter feito isso?" : "Converse: quem pode ter feito isso?", porque: Object.keys(e.cartas).length ? `1 ponto para os traidores. Quem sabotou estava na equipe: ${nomes(e)}.` : "1 ponto para os traidores. Lembre: quem votou não tantas vezes?" };
}

export const jogo                 = explicar({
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
    if ((e.fase === "papel" && a.tipo === "pronto") || ((e.fase === "contagem" || e.fase === "balanco") && a.tipo === "seguir")) {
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
      if (!ajuda && !e.traidores.includes(id)) throw new Recusa("Só traidor pode sabotar. Toque em Ajudar.");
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
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Não foi dessa vez", blocos: [{ t: "texto", v: e.texto }, trilha(e)] };
    if (e.fase === "papel") return { titulo: "De que lado você está?", prazo: e.prazo, blocos: [c, { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }, { t: "texto", v: REGRA }] };
    // A própria tela já diz tudo da mesa: sem TV, ela não se repete em cima dos botões.
    const tela = { prazo: e.prazo, semMesa: true };
    if (e.fase === "montar") {
      if (id !== chefe(e)) return { ...tela, titulo: `Líder: ${nomeDe(e.js, chefe(e))}`, blocos: [...antes(e), trilha(e), c] };
      const n = vao(e), b = escolhaDeJogador("equipe", e.js)                                    ;
      return { ...tela, titulo: "Você é o líder", som: "tique:" + e.lider, blocos: [{ ...b, min: n, max: n, botao: "Levar para a votação" }, ...antes(e), trilha(e), c] };
    }
    if (e.fase === "votar") return { ...tela, titulo: "Essa equipe vai?", blocos: [{ t: "texto", v: nomes(e), tom: "grande" }, { t: "escolha", id: "voto", opcoes: [
      { v: "sim", rotulo: "Sim", emoji: "👍", nota: "A equipe vai à missão" },
      { v: "nao", rotulo: "Não", emoji: "👎", nota: e.recusas === 4 ? "Com mais não, a missão falha" : `Outro líder escolhe. Recusa ${e.recusas + 1} de 5` },
    ], marcada: id in e.votos ? (e.votos[id] ? "sim" : "nao") : undefined, colunas: 1 }, trilha(e), c] };
    if (e.fase === "missao") {
      if (!e.equipe.includes(id)) return { ...tela, titulo: "A equipe partiu", blocos: [trilha(e), c] };
      // Sem `marcada`: o botão Sabotar aceso seria visto do outro lado da mesa.
      return { ...tela, titulo: "Você está na missão", fundo: "perigo", blocos: [{ t: "escolha", id: "carta", opcoes: [
        { v: "ajudar", rotulo: "Ajudar", emoji: "🤝", nota: "Se todos ajudarem, a missão dá certo" },
        { v: "sabotar", rotulo: "Sabotar", emoji: "💣", nota: "Só traidor pode. Uma só faz falhar" },
      ], colunas: 1 }, trilha(e), c] };
    }
    if (e.fase === "contagem") return { ...tela, titulo: e.recusas ? "Equipe recusada" : "Equipe aprovada", blocos: [{ t: "texto", v: e.anuncio, tom: "grande" }, continuar(e, id), votosAbertos(e), trilha(e), c] };
    return { ...tela, titulo: e.missoes.at(-1) ? "A missão deu certo!" : "A missão falhou", blocos: [{ t: "texto", v: e.anuncio, tom: "grande" }, continuar(e, id), trilha(e), c] };
  },
  visaoDoPalco(e) {
    const equipe        = { t: "jogadores", itens: e.equipe.map((i) => ({ id: i, destaque: true })) };
    if (e.fase === "papel") return { titulo: "Expedição", prazo: e.prazo, blocos: [{ t: "emoji", v: "🧭" }, { t: "texto", v: REGRA }, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "montar") return { titulo: `Líder: ${nomeDe(e.js, chefe(e))}`, prazo: e.prazo, blocos: [trilha(e), ...antes(e), { t: "jogadores", itens: e.ordem.map((i) => ({ id: i, destaque: i === chefe(e), nota: i === chefe(e) ? "líder" : undefined })) }] };
    if (e.fase === "votar") return { titulo: "Essa equipe vai?", prazo: e.prazo, som: "tambor:" + e.lider, blocos: [trilha(e), { t: "texto", v: nomes(e), tom: "grande" }, quemFalta(e.js, (i) => i in e.votos)] };
    if (e.fase === "contagem") return { titulo: e.recusas ? "Equipe recusada" : "Equipe aprovada", prazo: e.prazo, som: (e.recusas ? "errado:" : "certo:") + e.lider, blocos: [trilha(e), { t: "texto", v: e.anuncio, tom: "grande" }, votosAbertos(e)] };
    if (e.fase === "missao") return { titulo: "A equipe partiu", prazo: e.prazo, fundo: "perigo", blocos: [trilha(e), equipe] };
    if (e.fase === "balanco") return { titulo: e.missoes.at(-1) ? "A missão deu certo!" : "A missão falhou", prazo: e.prazo, som: "susto:" + e.missoes.length, blocos: [trilha(e), { t: "texto", v: e.anuncio, tom: "grande" }, ...(Object.keys(e.cartas).length ? [equipe] : [])] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [trilha(e), { t: "texto", v: e.texto, tom: "grande" }, { t: "jogadores", itens: e.traidores.map((i) => ({ id: i, nota: "traidor", destaque: true })) }] };
  },
  papeis: (e) => papeis(e.js.length),
  // Nas telas de resultado não falta ninguém: o "Continuar" da sala segue direto. Na missão, dizer quem falta entregaria demais.
  faltam: (e) => (e.fase === "contagem" || e.fase === "balanco" ? [] : e.fase === "montar" ? [chefe(e)] : e.fase === "votar" ? e.js.filter((j) => !(j.id in e.votos)).map((j) => j.id) : e.fase === "papel" ? e.js.filter((j) => !e.prontos.includes(j.id)).map((j) => j.id) : null),
  // Sem `placar`: a trilha das missões, em todas as telas, já mostra quem está na frente.
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return [
      { texto: TRAIDOR, podem: e.traidores },
      { texto: LEAL, podem: e.js.map((j) => j.id).filter((i) => !e.traidores.includes(i)) },
    ];
  },
}, fazer, (e, id) => papeis(e.js.length)[e.traidores.includes(id) ? 1 : 0]);
