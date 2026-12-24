// 1. Cidade Dorme: culpados atacam à noite, a cidade vota de dia. Na idade 8 o ladrão rouba bolo e ninguém morre.
import { Recusa,                                                                            } from "./contrato.js";
import { PERGUNTAS, PISTAS } from "./conteudo/cidade-dorme.js";
import { contar, daIdade, escolhaDeJogador, lerEscolha, nomeDe, quemFalta, seg } from "./util.js";

                                                         
                                                                              
               
                                                                                                                        
                                                                                                                           
                                                                                                                                   
                                                        
  

export const quantosCulpados = (n        ) => (n >= 12 ? 2 : 1);
const CARTA = (p       , idade       ) =>
  ({ culpado: idade === 8 ? "Você é o LADRÃO" : "Você é CULPADO", detetive: "Você é o DETETIVE", anjo: "Você é o ANJO", morador: "Você é MORADOR" })[p];
const vilao = (e        ) => (e.idade === 8 ? "ladrão" : "culpado");
const saida = (e        , id        ) => (e.idade === 8 ? `${nomeDe(e.js, id)} vai dormir mais cedo.` : `${nomeDe(e.js, id)} saiu do jogo.`);
const culpadosVivos = (e        ) => e.vivos.filter((i) => e.papel[i] === "culpado");

function mudar(e        , fase      , segundos        , agora        ) {
  e.fase = fase; e.prazo = agora + seg(segundos); e.prontos = [];
}
function anoitecer(e        , s         , agora        ) {
  e.rodada++; e.escolhas = {}; e.votos = {}; e.saiu = null;
  e.pergunta = s.um(daIdade(PERGUNTAS, e.idade)).t;
  mudar(e, "noite", 35, agora);
}
function acabou(e        )          {
  const c = culpadosVivos(e).length;
  const cidade = c === 0;
  if (!cidade && c < e.vivos.length - c) return false;
  const nomes = e.js.filter((j) => e.papel[j.id] === "culpado").map((j) => j.nome).join(" e ");
  e.fase = "fim";
  e.vencedores = e.js.map((j) => j.id).filter((i) => (e.papel[i] !== "culpado") === cidade);
  e.texto = cidade ? `A cidade venceu! ${nomes}: fim da linha.` : `Os culpados venceram! Era ${nomes} o tempo todo.`;
  return true;
}
function amanhecer(e        , s         , agora        ) {
  const escolhaDe = (p       ) => e.vivos.filter((i) => e.papel[i] === p && e.escolhas[i]).map((i) => e.escolhas[i]);
  const { mais } = contar(Object.fromEntries(culpadosVivos(e).filter((i) => e.escolhas[i]).map((i) => [i, e.escolhas[i]])));
  const alvo = s.um(mais.length ? mais : e.vivos.filter((i) => e.papel[i] !== "culpado"));
  const visto = escolhaDe("detetive")[0];
  if (visto) e.notas.push(`Noite ${e.rodada}: ${nomeDe(e.js, visto)} ${e.papel[visto] === "culpado" ? "É" : "não é"} ${vilao(e)}.`);
  if (escolhaDe("anjo").includes(alvo)) {
    e.anuncio = e.idade === 8 ? "O anjo vigiou o bolo certo. Ninguém foi roubado!" : "O anjo protegeu a pessoa certa. Ninguém saiu!";
  } else {
    e.vivos = e.vivos.filter((i) => i !== alvo); e.saiu = alvo;
    e.anuncio = e.idade === 8 ? `O ladrão roubou o bolo de ${nomeDe(e.js, alvo)}. ${saida(e, alvo)}` : `Atacaram ${nomeDe(e.js, alvo)} durante a noite. ${saida(e, alvo)}`;
  }
  if (!acabou(e)) mudar(e, "manha", 15, agora);
}
function apurar(e        , agora        ) {
  const { lider } = contar(e.votos);
  e.saiu = lider;
  if (lider) {
    e.vivos = e.vivos.filter((i) => i !== lider);
    e.anuncio = `${saida(e, lider)} ${e.papel[lider] === "culpado" ? `Era ${vilao(e)}!` : `Não era ${vilao(e)}...`}`;
  } else e.anuncio = "Empate ou ninguém votou. Ninguém sai hoje.";
  // Apostas dos fantasmas valem ponto na rodada.
  for (const [quem, em] of Object.entries(e.apostas)) if (!e.vivos.includes(quem) && e.papel[em] === "culpado") e.pontos[quem] = (e.pontos[quem] ?? 0) + 1;
  if (!acabou(e)) mudar(e, "veredito", 12, agora);
}
function fecharSePronto(e        , s         , agora        ) {
  if (e.fase === "noite") { if (e.vivos.every((i) => e.escolhas[i])) amanhecer(e, s, agora); }
  else if (e.fase === "voto") { if (e.vivos.every((i) => e.votos[i])) apurar(e, agora); }
  else if (e.fase === "papel" && e.prontos.length === e.js.length) anoitecer(e, s, agora);
  else if (e.fase === "dia" && e.vivos.every((i) => e.prontos.includes(i))) mudar(e, "voto", 40, agora);
}

function carta(e        , id        )        {
  const p = e.papel[id];
  let ajuda = "Converse e descubra quem está mentindo.";
  if (p === "culpado") {
    const outros = e.js.filter((j) => j.id !== id && e.papel[j.id] === "culpado").map((j) => j.nome);
    ajuda = outros.length ? `Com você: ${outros.join(", ")}. Disfarcem!` : "Você age sozinho. Disfarce!";
  }
  if (p === "detetive") ajuda = e.notas.length ? e.notas.join(" ") : "À noite, escolha alguém para investigar.";
  if (p === "anjo") ajuda = "À noite, escolha quem proteger. Pode ser você.";
  return { t: "segredo", titulo: "Seu papel", v: CARTA(p, e.idade), ajuda };
}
const pistasDaRodada = (e        )          => {
  const p = e.pistas.filter((x) => x.r === e.rodada).slice(-4);
  return p.length ? [{ t: "lista", itens: p.map((x) => ({ texto: x.t, extra: "👻 " + nomeDe(e.js, x.de), jogador: x.de })) }] : [];
};
function telaFantasma(e        , id        )       {
  const vivos = e.js.filter((j) => e.vivos.includes(j.id));
  const blocos          = [
    { t: "texto", v: `Aposte: quem é o ${vilao(e)}?` },
    escolhaDeJogador("aposta", vivos, e.apostas[id]),
  ];
  if (e.fase === "dia" || e.fase === "voto") {
    const ja = e.pistas.find((x) => x.r === e.rodada && x.de === id);
    if (ja) blocos.push({ t: "texto", v: "Pista enviada: " + ja.t, tom: "fraco" });
    else blocos.push({ t: "texto", v: "Mande uma pista:" }, { t: "escolha", id: "pista", opcoes: daIdade(PISTAS, e.idade).map((x) => ({ v: x.t, rotulo: x.t })), colunas: 1 });
  }
  return { titulo: "Você é um fantasma", prazo: e.prazo, fundo: "noite", blocos };
}

export const jogo                 = {
  numero: 1,
  iniciar(js, op, s, agora) {
    const ids = s.embaralhar(js.map((j) => j.id));
    const c = quantosCulpados(js.length);
    const papel                        = {};
    ids.forEach((id, i) => { papel[id] = i < c ? "culpado" : i === c ? "detetive" : i === c + 1 && js.length >= 6 ? "anjo" : "morador"; });
    return {
      js, idade: op.idade, papel, vivos: js.map((j) => j.id), fase: "papel", prazo: agora + seg(25), rodada: 0, prontos: [], escolhas: {},
      votos: {}, anuncio: "", saiu: null, notas: [], apostas: {}, pontos: {}, pistas: [], pergunta: "", vencedores: [], texto: "",
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id) || e.fase === "fim") throw new Recusa("Agora não dá.");
    const vivo = e.vivos.includes(id);
    if (!vivo && e.fase !== "papel" && a.tipo === "aposta") {
      e.apostas[id] = lerEscolha(a, e.vivos);
    } else if (!vivo && (e.fase === "dia" || e.fase === "voto") && a.tipo === "pista") {
      if (e.pistas.some((x) => x.r === e.rodada && x.de === id)) throw new Recusa("Uma pista por rodada.");
      const t = lerEscolha(a, daIdade(PISTAS, e.idade).map((x) => x.t));
      e.pistas.push({ de: id, t, r: e.rodada });
    } else if (e.fase === "papel" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
    } else if (vivo && e.fase === "noite" && a.tipo === "noite") {
      const v = lerEscolha(a, e.vivos);
      if (e.papel[id] === "culpado" && e.papel[v] === "culpado") throw new Recusa("Escolha outra pessoa.");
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
    if (e.fase === "papel" || e.fase === "veredito") anoitecer(e, s, agora);
    else if (e.fase === "noite") amanhecer(e, s, agora);
    else if (e.fase === "manha") mudar(e, "dia", 90, agora);
    else if (e.fase === "dia") mudar(e, "voto", 40, agora);
    else apurar(e, agora);
  },
  visaoDoJogador(e, id) {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Não foi dessa vez", blocos: [{ t: "texto", v: e.texto }, carta(e, id)] };
    if (e.fase === "papel") return { titulo: "Leia em segredo", prazo: e.prazo, blocos: [carta(e, id), { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }] };
    if (!e.vivos.includes(id)) return telaFantasma(e, id);
    const vivos = e.js.filter((j) => e.vivos.includes(j.id));
    if (e.fase === "noite") {
      const p = e.papel[id];
      const pergunta = p === "culpado" ? (e.idade === 8 ? "De quem pegar o bolo?" : "Quem sai esta noite?") : p === "detetive" ? "Quem investigar?" : p === "anjo" ? "Quem proteger?" : e.pergunta;
      const comparsas = p === "culpado" ? culpadosVivos(e).filter((i) => i !== id && e.escolhas[i]).map((i) => ` ${nomeDe(e.js, i)} escolheu ${nomeDe(e.js, e.escolhas[i])}.`).join("") : "";
      const c = carta(e, id)                                    ;
      return { titulo: "Noite", prazo: e.prazo, fundo: "noite", blocos: [{ t: "texto", v: pergunta, tom: "grande" }, escolhaDeJogador("noite", vivos, e.escolhas[id]), { ...c, ajuda: c.ajuda + comparsas }] };
    }
    if (e.fase === "dia") return { titulo: "Conversem!", prazo: e.prazo, fundo: "dia", blocos: [{ t: "texto", v: e.anuncio }, carta(e, id), { t: "botao", id: "falei", rotulo: "Vamos votar", off: e.prontos.includes(id) }] };
    if (e.fase === "voto") return { titulo: "Quem você suspeita?", prazo: e.prazo, blocos: [escolhaDeJogador("voto", vivos.filter((j) => j.id !== id), e.votos[id]), carta(e, id)] };
    return { titulo: e.fase === "manha" ? "Amanheceu" : "Resultado", prazo: e.prazo, blocos: [{ t: "texto", v: e.anuncio }, carta(e, id)] };
  },
  visaoDoPalco(e) {
    const gente        = { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, apagado: !e.vivos.includes(j.id) })) };
    if (e.fase === "papel") return { titulo: "A cidade vai dormir", prazo: e.prazo, blocos: [{ t: "emoji", v: "🏘️" }, { t: "texto", v: "Vejam o papel no celular.", tom: "grande" }, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "noite") return { titulo: "A cidade dorme...", prazo: e.prazo, fundo: "noite", som: "noite:" + e.rodada, blocos: [{ t: "emoji", v: "🌙" }, { t: "texto", v: "Todos tocam na tela.", tom: "grande" }, gente] };
    if (e.fase === "manha") return { titulo: "Amanheceu!", prazo: e.prazo, fundo: "dia", som: "dia:" + e.rodada, blocos: [{ t: "emoji", v: e.saiu ? (e.idade === 8 ? "🎂" : "🚨") : "😇" }, { t: "texto", v: e.anuncio, tom: "grande" }, gente] };
    if (e.fase === "dia") return { titulo: "Quem foi?", prazo: e.prazo, fundo: "dia", blocos: [{ t: "texto", v: "Conversem em voz alta.", tom: "grande" }, ...pistasDaRodada(e), gente] };
    if (e.fase === "voto") return { titulo: "Votem no celular", prazo: e.prazo, fundo: "perigo", som: "tambor:" + e.rodada, blocos: [quemFalta(e.js.filter((j) => e.vivos.includes(j.id)), (i) => i in e.votos), ...pistasDaRodada(e)] };
    if (e.fase === "veredito") return { titulo: "A cidade decidiu", prazo: e.prazo, som: "susto:" + e.rodada, blocos: [{ t: "texto", v: e.anuncio, tom: "grande" }, gente] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: e.papel[j.id] === "culpado" ? vilao(e) : e.papel[j.id], destaque: e.papel[j.id] === "culpado" })) }] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return [
      ...e.js.map((j) => ({ texto: CARTA(e.papel[j.id], e.idade), podem: e.js.filter((x) => e.papel[x.id] === e.papel[j.id]).map((x) => x.id) })),
      ...e.notas.map((n) => ({ texto: n, podem: e.js.map((j) => j.id).filter((i) => e.papel[i] === "detetive") })),
    ];
  },
};
