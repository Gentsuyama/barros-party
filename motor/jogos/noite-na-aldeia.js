// 2. Noite na Aldeia: lobos, vidente, bruxa, caçador, cupido e a menina que espia.
import { Recusa,                                                                } from "./contrato.js";
import { contar, escolhaDeJogador, lerEscolha, lerEscolhas, nomeDe, quemFalta, seg } from "./util.js";

                                                                                       
                                                                                                              
               
                                                                                                                             
                                                                                                                   
                                                                                                              
                                                                                                                        
                                      
  

export const quantosLobos = (n        ) => (n >= 10 ? 2 : 1);
const EXTRAS                    = [["vidente", 6], ["bruxa", 7], ["cacador", 8], ["cupido", 9], ["menina", 10]];
const CARTA                        = {
  lobo: "Você é LOBO", vidente: "Você é a VIDENTE", bruxa: "Você é a BRUXA", cacador: "Você é o CAÇADOR",
  cupido: "Você é o CUPIDO", menina: "Você é a MENINA QUE ESPIA", aldeao: "Você é ALDEÃO",
};
const NOME                        = { lobo: "lobo", vidente: "vidente", bruxa: "bruxa", cacador: "caçador", cupido: "cupido", menina: "a menina que espia", aldeao: "aldeão" };
const PODER                        = {
  lobo: "À noite, escolha quem atacar.", vidente: "À noite, veja se alguém é lobo.",
  bruxa: "Você tem uma poção de cura e uma de sono eterno.", cacador: "Se você sair, leva alguém junto.",
  cupido: "Na primeira noite, junte um casal.", menina: "Toda noite você vê um vulto.", aldeao: "Ache os lobos na conversa.",
};
const BOBAS = ["Quem uiva melhor?", "Quem tem mais sono?", "Quem cozinha melhor?", "Quem contaria histórias?", "Quem é mais corajoso?", "Quem se perde fácil?"];

const tem = (e        , p       ) => Object.values(e.papel).includes(p);
const lobosVivos = (e        ) => e.vivos.filter((i) => e.papel[i] === "lobo");
const vivoCom = (e        , p       ) => e.vivos.find((i) => e.papel[i] === p);

function mudar(e        , fase      , segundos        , agora        ) {
  e.fase = fase; e.prazo = agora + seg(segundos); e.prontos = [];
}
function anoitecer(e        , agora        ) {
  e.rodada++; e.escolhas = {}; e.votos = {}; e.alvo = null; e.anuncio = [];
  mudar(e, "noite", 40, agora);
}
/** Tira da aldeia, com o par apaixonado junto e o caçador na fila. */
function sair(e        , id        , como        ) {
  if (!e.vivos.includes(id)) return;
  e.vivos = e.vivos.filter((i) => i !== id);
  e.anuncio.push(`${como} ${nomeDe(e.js, id)}, que era ${NOME[e.papel[id]]}.`);
  if (e.papel[id] === "cacador") e.cacador = id;
  if (e.par.includes(id)) sair(e, e.par.find((i) => i !== id) , "De saudade, saiu também");
}
function acabou(e        )          {
  const l = lobosVivos(e).length;
  if (l && l < e.vivos.length - l) return false;
  const nomes = e.js.filter((j) => e.papel[j.id] === "lobo").map((j) => j.nome).join(" e ");
  e.fase = "fim";
  e.vencedores = e.js.map((j) => j.id).filter((i) => (e.papel[i] === "lobo") === l > 0);
  e.texto = l ? `Os lobos venceram! A alcateia era ${nomes}.` : `A aldeia venceu! Sem mais lobos: ${nomes}.`;
  return true;
}
/** Depois de alguém sair: primeiro o caçador, depois o fim ou o anúncio. */
function seguir(e        , depois                  , agora        ) {
  e.depois = depois;
  if (e.cacador && e.vivos.length) return mudar(e, "cacada", 25, agora);
  e.cacador = null;
  if (!acabou(e)) mudar(e, depois, depois === "manha" ? 18 : 12, agora);
}
function fimDaNoite(e        , s         , agora        ) {
  const lobos = lobosVivos(e);
  const { mais } = contar(Object.fromEntries(lobos.filter((i) => e.escolhas[i]).map((i) => [i, e.escolhas[i]])));
  e.alvo = s.um(mais.length ? mais : e.vivos.filter((i) => e.papel[i] !== "lobo"));
  const vid = vivoCom(e, "vidente");
  const visto = vid && e.escolhas[vid];
  if (visto) e.visoes.push(`Noite ${e.rodada}: ${nomeDe(e.js, visto)} ${e.papel[visto] === "lobo" ? "É" : "não é"} lobo.`);
  const menina = vivoCom(e, "menina");
  if (menina) {
    const lobo = s.um(lobos);
    const outro = s.um(e.vivos.filter((i) => i !== menina && i !== lobo));
    const dupla = s.embaralhar([lobo, outro]).map((i) => nomeDe(e.js, i));
    e.vultos.push(`Noite ${e.rodada}: vulto de lobo, era ${dupla.join(" ou ")}.`);
  }
  if (tem(e, "bruxa")) { e.escolhas = {}; mudar(e, "pocao", 30, agora); }
  else amanhecer(e, null, agora);
}
function amanhecer(e        , veneno               , agora        ) {
  const bruxa = vivoCom(e, "bruxa");
  const usou = bruxa ? e.escolhas[bruxa] : undefined;
  if (usou === "curar") e.curou = true;
  else if (e.alvo) sair(e, e.alvo, "Os lobos pegaram");
  if (veneno) { e.veneno = true; sair(e, veneno, "Caiu no sono eterno"); }
  if (!e.anuncio.length) e.anuncio.push("Noite calma. Ninguém saiu!");
  seguir(e, "manha", agora);
}
function fimDaPocao(e        , agora        ) {
  const bruxa = vivoCom(e, "bruxa");
  const v = bruxa ? e.escolhas[bruxa] : undefined;
  amanhecer(e, v && v !== "nada" && v !== "curar" ? v : null, agora);
}
function formarPar(e        , s         , agora        ) {
  const cupido = vivoCom(e, "cupido") ;
  e.par = e.amores[cupido] ?? s.varios(e.vivos, 2);
  anoitecer(e, agora);
}
function apurar(e        , agora        ) {
  const { lider } = contar(e.votos);
  e.anuncio = [];
  for (const [quem, em] of Object.entries(e.apostas)) if (!e.vivos.includes(quem) && e.vivos.includes(em) && e.papel[em] === "lobo") e.pontos[quem] = (e.pontos[quem] ?? 0) + 1;
  if (lider) sair(e, lider, "A aldeia mandou embora");
  else e.anuncio.push("Empate ou ninguém votou. Ninguém sai.");
  seguir(e, "veredito", agora);
}
function atirar(e        , alvo               , agora        ) {
  const quem = e.cacador ;
  e.cacador = null;
  if (alvo) sair(e, alvo, `${nomeDe(e.js, quem)} levou junto`);
  seguir(e, e.depois, agora);
}
function fecharSePronto(e        , s         , agora        ) {
  const todos = (m                         ) => e.vivos.every((i) => i in m);
  if (e.fase === "papel" && e.prontos.length === e.js.length) { if (tem(e, "cupido")) mudar(e, "amores", 35, agora); else anoitecer(e, agora); }
  else if (e.fase === "amores" && todos(e.amores)) formarPar(e, s, agora);
  else if (e.fase === "noite" && todos(e.escolhas)) fimDaNoite(e, s, agora);
  else if (e.fase === "pocao" && todos(e.escolhas)) fimDaPocao(e, agora);
  else if (e.fase === "voto" && todos(e.votos)) apurar(e, agora);
  else if (e.fase === "dia" && e.vivos.every((i) => e.prontos.includes(i))) mudar(e, "voto", 45, agora);
}

function carta(e        , id        )                                   {
  const p = e.papel[id];
  const linhas = [PODER[p]];
  if (p === "lobo") {
    const outros = e.js.filter((j) => j.id !== id && e.papel[j.id] === "lobo").map((j) => j.nome);
    if (outros.length) linhas.push(`Alcateia: ${outros.join(", ")}.`);
  }
  if (p === "vidente") linhas.push(...e.visoes);
  if (p === "menina") linhas.push(...e.vultos);
  if (e.par.includes(id)) linhas.push(`Seu amor é ${nomeDe(e.js, e.par.find((i) => i !== id) )}. Se um sair, o outro sai.`);
  return { t: "segredo", titulo: "Seu papel", v: CARTA[p], ajuda: linhas.join(" ") };
}
const boba = (e        , id        ) => BOBAS[(e.rodada + e.js.findIndex((j) => j.id === id)) % BOBAS.length];
const vivosDe = (e        ) => e.js.filter((j) => e.vivos.includes(j.id));

function telaDeNoite(e        , id        )       {
  const p = e.papel[id];
  const c = carta(e, id);
  if (e.fase === "amores") {
    const titulo = p === "cupido" ? "Quem vai se apaixonar?" : "Quem faria uma boa dupla?";
    return { titulo: "Noite dos amores", prazo: e.prazo, fundo: "noite", blocos: [
      { t: "texto", v: titulo + " Escolha 2.", tom: "grande" },
      { t: "escolha", id: "amores", opcoes: vivosDe(e).map((j) => ({ v: j.id, rotulo: j.nome, jogador: j.id })), marcada: e.amores[id], min: 2, max: 2, botao: "Pronto", colunas: 2 }, c] };
  }
  if (e.fase === "noite") {
    const pergunta = p === "lobo" ? "Quem atacar?" : p === "vidente" ? "Quem você quer ver?" : boba(e, id);
    if (p === "lobo") c.ajuda += lobosVivos(e).filter((i) => i !== id && e.escolhas[i]).map((i) => ` ${nomeDe(e.js, i)} escolheu ${nomeDe(e.js, e.escolhas[i])}.`).join("");
    return { titulo: "Noite", prazo: e.prazo, fundo: "noite", blocos: [{ t: "texto", v: pergunta, tom: "grande" }, escolhaDeJogador("noite", vivosDe(e), e.escolhas[id]), c] };
  }
  // Poção: todo mundo recebe a mesma forma de tela.
  const bruxa = p === "bruxa";
  if (bruxa) c.ajuda += ` Os lobos escolheram ${nomeDe(e.js, e.alvo )}.`;
  const opcoes = [
    { v: "nada", rotulo: bruxa ? "Não usar nada" : "Ninguém" },
    { v: "curar", rotulo: bruxa ? "Poção de cura" : "Todo mundo", off: bruxa && e.curou },
    ...vivosDe(e).map((j) => ({ v: j.id, rotulo: j.nome, jogador: j.id, off: bruxa && (e.veneno || j.id === id) })),
  ];
  return { titulo: "Ainda é noite", prazo: e.prazo, fundo: "noite", blocos: [
    { t: "texto", v: bruxa ? "Qual poção? Nome = sono eterno." : "Quem você levaria num passeio?", tom: "grande" },
    { t: "escolha", id: "pocao", opcoes, marcada: e.escolhas[id], colunas: 2 }, c] };
}

export const jogo                 = {
  numero: 2,
  iniciar(js, _op, s, agora) {
    const n = js.length;
    const baralho          = [...Array       (quantosLobos(n)).fill("lobo"), ...EXTRAS.filter(([, min]) => n >= min).map(([p]) => p)];
    while (baralho.length < n) baralho.push("aldeao");
    const ids = s.embaralhar(js.map((j) => j.id));
    const papel                        = Object.fromEntries(ids.map((id, i) => [id, baralho[i]]));
    return {
      js, papel, vivos: js.map((j) => j.id), fase: "papel", prazo: agora + seg(35), rodada: 0, prontos: [], escolhas: {}, votos: {},
      amores: {}, par: [], alvo: null, curou: false, veneno: false, anuncio: [], visoes: [], vultos: [], cacador: null, depois: "manha",
      apostas: {}, pontos: {}, vencedores: [], texto: "",
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id) || e.fase === "fim") throw new Recusa("Agora não dá.");
    const vivo = e.vivos.includes(id);
    if (e.fase === "cacada" && id === e.cacador && a.tipo === "tiro") return atirar(e, lerEscolha(a, e.vivos), agora);
    if (!vivo && a.tipo === "aposta" && e.fase !== "papel") {
      e.apostas[id] = lerEscolha(a, e.vivos);
    } else if (e.fase === "papel" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
    } else if (vivo && e.fase === "amores" && a.tipo === "amores") {
      e.amores[id] = lerEscolhas(a, e.vivos, 2, 2);
    } else if (vivo && e.fase === "noite" && a.tipo === "noite") {
      const v = lerEscolha(a, e.vivos);
      if (e.papel[id] === "lobo" && e.papel[v] === "lobo") throw new Recusa("Escolha outra pessoa.");
      e.escolhas[id] = v;
    } else if (vivo && e.fase === "pocao" && a.tipo === "pocao") {
      const v = lerEscolha(a, ["nada", "curar", ...e.vivos]);
      if (e.papel[id] === "bruxa") {
        if (v === "curar" && e.curou) throw new Recusa("A cura já acabou.");
        if (v !== "curar" && v !== "nada" && (e.veneno || v === id)) throw new Recusa("Essa poção não dá.");
      }
      e.escolhas[id] = v;
    } else if (vivo && e.fase === "dia" && a.tipo === "falei") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
    } else if (vivo && e.fase === "voto" && a.tipo === "voto") {
      e.votos[id] = lerEscolha(a, e.vivos.filter((x) => x !== id));
    } else throw new Recusa("Agora não dá.");
    fecharSePronto(e, s, agora);
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "papel") { if (tem(e, "cupido")) mudar(e, "amores", 35, agora); else anoitecer(e, agora); }
    else if (e.fase === "amores") formarPar(e, s, agora);
    else if (e.fase === "noite") fimDaNoite(e, s, agora);
    else if (e.fase === "pocao") fimDaPocao(e, agora);
    else if (e.fase === "manha") mudar(e, "dia", 120, agora);
    else if (e.fase === "dia") mudar(e, "voto", 45, agora);
    else if (e.fase === "voto") apurar(e, agora);
    else if (e.fase === "cacada") atirar(e, null, agora);
    else anoitecer(e, agora);
  },
  visaoDoJogador(e, id) {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Não foi dessa vez", blocos: [{ t: "texto", v: e.texto }, carta(e, id)] };
    if (e.fase === "papel") return { titulo: "Leia em segredo", prazo: e.prazo, blocos: [carta(e, id), { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }] };
    if (e.fase === "cacada" && id === e.cacador) return { titulo: "Último tiro!", prazo: e.prazo, fundo: "perigo", blocos: [{ t: "texto", v: "Quem você leva junto?" }, escolhaDeJogador("tiro", vivosDe(e))] };
    if (!e.vivos.includes(id)) return { titulo: "Você é um fantasma", prazo: e.prazo, fundo: "noite", blocos: [{ t: "texto", v: "Aposte: quem é lobo? Não fale nada." }, escolhaDeJogador("aposta", vivosDe(e), e.apostas[id]), carta(e, id)] };
    if (e.fase === "amores" || e.fase === "noite" || e.fase === "pocao") return telaDeNoite(e, id);
    if (e.fase === "cacada") return { titulo: "O caçador!", prazo: e.prazo, blocos: [{ t: "texto", v: "O caçador vai atirar." }, carta(e, id)] };
    if (e.fase === "dia") return { titulo: "Conversem!", prazo: e.prazo, fundo: "dia", blocos: [carta(e, id), { t: "botao", id: "falei", rotulo: "Vamos votar", off: e.prontos.includes(id) }] };
    if (e.fase === "voto") return { titulo: "Quem é lobo?", prazo: e.prazo, blocos: [escolhaDeJogador("voto", vivosDe(e).filter((j) => j.id !== id), e.votos[id]), carta(e, id)] };
    return { titulo: e.fase === "manha" ? "Amanheceu" : "Resultado", prazo: e.prazo, blocos: [{ t: "texto", v: e.anuncio.join(" ") }, carta(e, id)] };
  },
  visaoDoPalco(e) {
    const gente        = { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, apagado: !e.vivos.includes(j.id) })) };
    const anuncio        = { t: "texto", v: e.anuncio.join(" "), tom: "grande" };
    if (e.fase === "papel") return { titulo: "Noite na Aldeia", prazo: e.prazo, blocos: [{ t: "emoji", v: "🐺" }, { t: "texto", v: `Vejam o papel. Lobos: ${quantosLobos(e.js.length)}.`, tom: "grande" }, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "amores" || e.fase === "noite" || e.fase === "pocao") return { titulo: "A aldeia dorme...", prazo: e.prazo, fundo: "noite", som: "noite:" + e.rodada, blocos: [{ t: "emoji", v: "🌙" }, { t: "texto", v: "Todos tocam na tela.", tom: "grande" }, gente] };
    if (e.fase === "manha") return { titulo: "Amanheceu!", prazo: e.prazo, fundo: "dia", som: "dia:" + e.rodada, blocos: [anuncio, gente] };
    if (e.fase === "dia") return { titulo: "Quem é lobo?", prazo: e.prazo, fundo: "dia", blocos: [{ t: "texto", v: "Conversem em voz alta.", tom: "grande" }, gente] };
    if (e.fase === "voto") return { titulo: "Votem no celular", prazo: e.prazo, fundo: "perigo", som: "tambor:" + e.rodada, blocos: [quemFalta(vivosDe(e), (i) => i in e.votos)] };
    if (e.fase === "cacada") return { titulo: "O caçador!", prazo: e.prazo, fundo: "perigo", som: "susto:" + e.rodada, blocos: [anuncio, { t: "texto", v: `${nomeDe(e.js, e.cacador )} leva alguém junto...` }] };
    if (e.fase === "veredito") return { titulo: "A aldeia decidiu", prazo: e.prazo, som: "susto:" + e.rodada, blocos: [anuncio, gente] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: NOME[e.papel[j.id]].replace("a menina que espia", "menina"), destaque: e.papel[j.id] === "lobo" })) }] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    const donos = (p       ) => e.js.map((j) => j.id).filter((i) => e.papel[i] === p);
    return [
      ...e.js.map((j) => ({ texto: CARTA[e.papel[j.id]], podem: donos(e.papel[j.id]) })),
      ...e.visoes.map((v) => ({ texto: v, podem: donos("vidente") })),
      ...e.vultos.map((v) => ({ texto: v, podem: donos("menina") })),
      ...e.par.map((i) => ({ texto: `Seu amor é ${nomeDe(e.js, e.par.find((x) => x !== i) )}.`, podem: [i] })),
    ];
  },
};
